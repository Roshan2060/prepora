
from rest_framework import serializers

from .models import (
    Quiz,
    Question,
    QuizAttempt,
    AttemptAnswer,
)


# ============================================================
# QUESTION SERIALIZER (STUDENT-FACING)
# ============================================================

class QuestionSerializer(serializers.ModelSerializer):

    class Meta:
        model = Question
        fields = [
            "id",
            "question_text",
            "question_type",
            "options",
            "marks",
            "order",
        ]
        read_only_fields = fields


# ============================================================
# QUESTION RESULT SERIALIZER
# ============================================================

class QuestionResultSerializer(serializers.ModelSerializer):

    class Meta:
        model = Question
        fields = [
            "id",
            "question_text",
            "question_type",
            "options",
            "correct_answer",
            "explanation",
            "source_references",
            "marks",
            "order",
        ]
        read_only_fields = fields


# ============================================================
# QUIZ SERIALIZER
# ============================================================

class QuizSerializer(serializers.ModelSerializer):

    questions = QuestionSerializer(
        many=True,
        read_only=True
    )

    question_count = serializers.IntegerField(
        source="questions.count",
        read_only=True
    )

    class Meta:
        model = Quiz
        fields = [
            "id",
            "subject",
            "chapter",
            "title",
            "topic",
            "difficulty",
            "is_ai_generated",
            "question_count",
            "questions",
            "created_at",
        ]
        read_only_fields = fields


# ============================================================
# QUIZ GENERATION REQUEST
# ============================================================

class QuizGenerateSerializer(serializers.Serializer):

    subject_id = serializers.UUIDField()

    chapter_id = serializers.UUIDField(
        required=False,
        allow_null=True
    )

    topic = serializers.CharField(
        max_length=255
    )

    difficulty = serializers.ChoiceField(
        choices=Quiz.Difficulty.choices,
        default=Quiz.Difficulty.MEDIUM
    )

    number_of_questions = serializers.IntegerField(
        min_value=1,
        max_value=20,
        default=5
    )

    question_type = serializers.ChoiceField(
        choices=Question.QuestionType.choices,
        default=Question.QuestionType.MCQ
    )


# ============================================================
# QUIZ ATTEMPT SERIALIZER
# ============================================================

class QuizAttemptSerializer(serializers.ModelSerializer):

    class Meta:
        model = QuizAttempt
        fields = [
            "id",
            "quiz",
            "status",
            "score",
            "total_marks",
            "started_at",
            "completed_at",
        ]
        read_only_fields = fields


# ============================================================
# ANSWER SUBMISSION
# ============================================================

class SubmittedAnswerSerializer(serializers.Serializer):

    question_id = serializers.UUIDField()

    answer = serializers.JSONField()


class QuizSubmitSerializer(serializers.Serializer):

    answers = SubmittedAnswerSerializer(
        many=True,
        allow_empty=False
    )

    def validate_answers(self, answers):
        question_ids = [
            item["question_id"]
            for item in answers
        ]

        if len(question_ids) != len(set(question_ids)):
            raise serializers.ValidationError(
                "Duplicate answers for the same question "
                "are not allowed."
            )

        return answers


# ============================================================
# ATTEMPT ANSWER RESULT
# ============================================================

class AttemptAnswerResultSerializer(serializers.ModelSerializer):

    question = QuestionResultSerializer(
        read_only=True
    )

    class Meta:
        model = AttemptAnswer
        fields = [
            "id",
            "question",
            "submitted_answer",
            "is_correct",
            "marks_awarded",
        ]
        read_only_fields = fields


# ============================================================
# QUIZ RESULT SERIALIZER
# ============================================================

class QuizResultSerializer(serializers.ModelSerializer):

    answers = AttemptAnswerResultSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = QuizAttempt
        fields = [
            "id",
            "quiz",
            "status",
            "score",
            "total_marks",
            "started_at",
            "completed_at",
            "answers",
        ]
        read_only_fields = fields
