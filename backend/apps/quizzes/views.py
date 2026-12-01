
from django.db import transaction
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Quiz, Question, QuizAttempt, AttemptAnswer
from .serializers import (
    QuizSerializer,
    QuizAttemptSerializer,
    QuizSubmitSerializer,
    QuizResultSerializer,
    QuizGenerateSerializer
)
from apps.subjects.models import Subject, Chapter
from .services.generator import generate_quiz_questions
# ============================================================
# QUIZ LIST
# ============================================================

class QuizListView(generics.ListAPIView):
    serializer_class = QuizSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Quiz.objects.filter(
            user=self.request.user
        ).prefetch_related("questions")

        subject_id = self.request.query_params.get("subject")

        if subject_id:
            queryset = queryset.filter(subject_id=subject_id)

        return queryset


# ============================================================
# QUIZ DETAIL
# ============================================================

class QuizDetailView(generics.RetrieveAPIView):
    serializer_class = QuizSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = "id"

    def get_queryset(self):
        return Quiz.objects.filter(
            user=self.request.user
        ).prefetch_related("questions")


# ============================================================
# START QUIZ ATTEMPT
# ============================================================

class StartQuizAttemptView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, quiz_id):
        quiz = get_object_or_404(
            Quiz.objects.filter(user=request.user),
            id=quiz_id,
        )

        if not quiz.questions.exists():
            return Response(
                {"detail": "This quiz has no questions."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        attempt = QuizAttempt.objects.create(
            quiz=quiz,
            user=request.user,
            status=QuizAttempt.Status.IN_PROGRESS,
        )

        serializer = QuizAttemptSerializer(attempt)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )


# ============================================================
# GRADE ANSWERS
# ============================================================

def grade_answer(question, submitted_answer):
    """
    Grade MCQ and True/False answers.

    Expected formats:

    MCQ:
        {"option_id": "B"}

    True/False:
        {"value": true}

    Short Answer:
        {"text": "Student explanation"}

    Returns:
        (is_correct, marks_awarded)
    """

    if not isinstance(submitted_answer, dict):
        return None, 0

    if question.question_type == Question.QuestionType.MCQ:
        selected = submitted_answer.get("option_id")
        expected = question.correct_answer.get("option_id")

        if (
            not isinstance(selected, str)
            or not isinstance(expected, str)
        ):
            return False, 0

        is_correct = selected == expected

        return (
            is_correct,
            question.marks if is_correct else 0,
        )

    if question.question_type == Question.QuestionType.TRUE_FALSE:
        selected = submitted_answer.get("value")
        expected = question.correct_answer.get("value")

        if (
            not isinstance(selected, bool)
            or not isinstance(expected, bool)
        ):
            return False, 0

        is_correct = selected == expected

        return (
            is_correct,
            question.marks if is_correct else 0,
        )

    # Short-answer grading will be implemented separately.
    return None, 0


# ============================================================
# SUBMIT QUIZ ATTEMPT
# ============================================================

class SubmitQuizAttemptView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, attempt_id):
        serializer = QuizSubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            attempt = get_object_or_404(
                QuizAttempt.objects.select_for_update().filter(
                    user=request.user,
                    quiz__user=request.user,
                ),
                id=attempt_id,
            )

            if attempt.status == QuizAttempt.Status.COMPLETED:
                return Response(
                    {"detail": "This attempt is already completed."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            questions = list(
                attempt.quiz.questions.all()
            )

            question_map = {
                str(question.id): question
                for question in questions
            }

            submitted_answers = serializer.validated_data["answers"]

            # Ensure the student answers every question.
            submitted_ids = {
                str(item["question_id"])
                for item in submitted_answers
            }

            expected_ids = set(question_map.keys())

            if submitted_ids != expected_ids:
                return Response(
                    {
                        "detail": (
                            "Submit exactly one answer "
                            "for every quiz question."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            answer_objects = []
            total_score = 0

            for item in submitted_answers:
                question = question_map[str(item["question_id"])]
                submitted_answer = item["answer"]

                # Validate answer shape for each question type.
                if not isinstance(submitted_answer, dict):
                    return Response(
                        {"detail": "Each answer must be an object."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if question.question_type == Question.QuestionType.MCQ:
                    option_id = submitted_answer.get("option_id")

                    valid_option_ids = {
                        option.get("id")
                        for option in question.options
                        if isinstance(option, dict)
                    }

                    if option_id not in valid_option_ids:
                        return Response(
                            {"detail": "Invalid MCQ option selected."},
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                elif question.question_type == Question.QuestionType.TRUE_FALSE:
                    if not isinstance(
                        submitted_answer.get("value"), bool
                    ):
                        return Response(
                            {"detail": "True/False answer must be boolean."},
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                elif question.question_type == Question.QuestionType.SHORT_ANSWER:
                    if not isinstance(
                        submitted_answer.get("text"), str
                    ):
                        return Response(
                            {"detail": "Short answer must contain text."},
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                is_correct, marks_awarded = grade_answer(
                    question,
                    submitted_answer,
                )

                total_score += marks_awarded

                answer_objects.append(
                    AttemptAnswer(
                        attempt=attempt,
                        question=question,
                        submitted_answer=submitted_answer,
                        is_correct=is_correct,
                        marks_awarded=marks_awarded,
                    )
                )

            AttemptAnswer.objects.bulk_create(answer_objects)

            attempt.score = total_score
            attempt.total_marks = sum(
                question.marks for question in questions
            )
            attempt.status = QuizAttempt.Status.COMPLETED
            attempt.completed_at = timezone.now()

            attempt.save(
                update_fields=[
                    "score",
                    "total_marks",
                    "status",
                    "completed_at",
                ]
            )

        return Response(
            QuizResultSerializer(attempt).data,
            status=status.HTTP_200_OK,
        )


# ============================================================
# QUIZ ATTEMPT DETAIL / RESULT
# ============================================================

class QuizAttemptDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, attempt_id):
        attempt = get_object_or_404(
            QuizAttempt.objects.filter(
                user=request.user,
                quiz__user=request.user,
            ),
            id=attempt_id,
        )

        if attempt.status == QuizAttempt.Status.COMPLETED:
            serializer = QuizResultSerializer(attempt)
        else:
            serializer = QuizAttemptSerializer(attempt)

        return Response(serializer.data)




class GenerateQuizView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = QuizGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        subject = get_object_or_404(
            Subject,
            id=data["subject_id"],
            user=request.user,
        )

        chapter = None

        if data.get("chapter_id"):
            chapter = get_object_or_404(
                Chapter,
                id=data["chapter_id"],
                subject=subject,
            )

        try:
            generated_questions = generate_quiz_questions(
                subject=subject,
                topic=data["topic"],
                difficulty=data["difficulty"],
                number_of_questions=data["number_of_questions"],
                question_type=data["question_type"],
            )

        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            quiz = Quiz.objects.create(
                user=request.user,
                subject=subject,
                chapter=chapter,
                title=f"{data['topic']} Quiz",
                topic=data["topic"],
                difficulty=data["difficulty"],
                is_ai_generated=True,
            )

            questions = [
                Question(
                    quiz=quiz,
                    question_text=item["question_text"],
                    question_type=item["question_type"],
                    options=item["options"],
                    correct_answer=item["correct_answer"],
                    explanation=item["explanation"],
                    source_references=item["source_references"],
                    marks=item["marks"],
                    order=index,
                )
                for index, item in enumerate(
                    generated_questions,
                    start=1,
                )
            ]

            Question.objects.bulk_create(questions)

        return Response(
            QuizSerializer(quiz).data,
            status=status.HTTP_201_CREATED,
        )


# ============================================================
# QUIZ ATTEMPT HISTORY
# ============================================================

class QuizAttemptHistoryView(generics.ListAPIView):
    serializer_class = QuizAttemptSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = (
            QuizAttempt.objects
            .filter(
                user=self.request.user,
                quiz__user=self.request.user,
            )
            .select_related("quiz", "quiz__subject")
            .order_by("-started_at")
        )

        subject_id = self.request.query_params.get("subject")
        quiz_id = self.request.query_params.get("quiz")

        if subject_id:
            queryset = queryset.filter(
                quiz__subject_id=subject_id
            )

        if quiz_id:
            queryset = queryset.filter(
                quiz_id=quiz_id
            )

        return queryset
