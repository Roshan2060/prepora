
import json
import logging

from django.conf import settings
from groq import Groq, BadRequestError

from apps.rag.services.retrieval import search_subject

logger = logging.getLogger(__name__)


QUIZ_GENERATION_PROMPT = """
You are StudyAI, an AI-powered exam preparation assistant.

Generate accurate quiz questions using ONLY the supplied
textbook passages.

Return a valid JSON object with this structure:

{
  "questions": [
    {
      "question_text": "Question text",
      "question_type": "mcq",
      "options": [
        {"id": "A", "text": "Option A"},
        {"id": "B", "text": "Option B"},
        {"id": "C", "text": "Option C"},
        {"id": "D", "text": "Option D"}
      ],
      "correct_answer": {"option_id": "A"},
      "explanation": "Explanation with [Source 1]",
      "source_references": ["Source 1"],
      "marks": 1
    }
  ]
}

Requirements:

1. Generate questions only from the supplied passages.
2. Do not invent facts or equations.
3. Match the requested difficulty.
4. Generate exactly the requested number of questions.
5. Use the requested question type for every question.
6. For MCQ, provide four distinct options with one correct answer.
7. For True/False, use options [] and
   correct_answer {"value": true} or {"value": false}.
8. For short answers, use options [] and
   correct_answer {"text": "Expected answer"}.
9. Include an explanation for each question.
10. Include supporting source references.
11. Use $...$ for inline LaTeX.
12. Escape LaTeX backslashes correctly in JSON.
13. Return JSON only, without code fences.
"""


def build_context(chunks):
    parts = []

    for index, chunk in enumerate(chunks, start=1):
        parts.append(
            f"[Source {index}]\n"
            f"Document: {chunk.get('document_title', 'Unknown')}\n"
            f"Page: {chunk.get('page_start', 'Unknown')}\n"
            f"Content:\n{chunk.get('content', '')}"
        )

    return "\n\n".join(parts)


def validate_questions(data, number_of_questions, question_type):
    if not isinstance(data, dict):
        raise ValueError("AI response must be a JSON object.")

    questions = data.get("questions")

    if not isinstance(questions, list):
        raise ValueError("AI returned invalid questions.")

    if len(questions) != number_of_questions:
        raise ValueError(
            f"Expected {number_of_questions} questions, "
            f"received {len(questions)}."
        )

    validated = []

    for question in questions:
        if not isinstance(question, dict):
            raise ValueError("Invalid question structure.")

        text = question.get("question_text")
        explanation = question.get("explanation")
        options = question.get("options", [])
        correct_answer = question.get("correct_answer")

        if not isinstance(text, str) or not text.strip():
            raise ValueError("Question text is missing.")

        if not isinstance(explanation, str):
            raise ValueError("Question explanation is invalid.")

        if question.get("question_type") != question_type:
            raise ValueError("Unexpected question type.")

        if not isinstance(options, list):
            raise ValueError("Invalid question options.")

        if not isinstance(correct_answer, dict):
            raise ValueError("Invalid correct answer.")

        if question_type == "mcq":
            if len(options) != 4:
                raise ValueError("MCQ must have four options.")

            option_ids = [
                option.get("id")
                for option in options
                if isinstance(option, dict)
            ]

            if sorted(option_ids) != ["A", "B", "C", "D"]:
                raise ValueError("Invalid MCQ option IDs.")

            if correct_answer.get("option_id") not in option_ids:
                raise ValueError("Invalid MCQ correct answer.")

        elif question_type == "true_false":
            if not isinstance(correct_answer.get("value"), bool):
                raise ValueError("Invalid True/False answer.")

        elif question_type == "short_answer":
            if not isinstance(correct_answer.get("text"), str):
                raise ValueError("Invalid short-answer key.")

        validated.append({
            "question_text": text.strip(),
            "question_type": question_type,
            "options": options,
            "correct_answer": correct_answer,
            "explanation": explanation.strip(),
            "source_references": question.get(
                "source_references", []
            ),
            "marks": 1,
        })

    return validated


def generate_quiz_questions(
    subject,
    topic,
    difficulty="medium",
    number_of_questions=5,
    question_type="mcq",
):
    chunks = search_subject(
        subject=subject,
        query=topic,
        top_k=8,
    )

    if not chunks:
        raise ValueError(
            "No relevant study material found for this topic."
        )

    client = Groq(api_key=settings.GROQ_API_KEY)

    messages = [
        {
            "role": "system",
            "content": QUIZ_GENERATION_PROMPT,
        },
        {
            "role": "user",
            "content": (
                f"Topic: {topic}\n"
                f"Difficulty: {difficulty}\n"
                f"Question type: {question_type}\n"
                f"Number of questions: {number_of_questions}\n\n"
                f"Textbook passages:\n{build_context(chunks)}"
            ),
        },
    ]

    for attempt in range(2):
        try:
            response = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                messages=messages,
                temperature=0,
                max_completion_tokens=6000,
                response_format={"type": "json_object"},
            )

            choice = response.choices[0]

            if choice.finish_reason == "length":
                raise ValueError("AI response was truncated.")

            data = json.loads(choice.message.content)

            return validate_questions(
                data,
                number_of_questions,
                question_type,
            )

        except (BadRequestError, ValueError, json.JSONDecodeError) as exc:
            logger.warning(
                "Quiz generation attempt %d failed: %s",
                attempt + 1,
                exc,
            )

            if attempt == 1:
                raise ValueError(
                    "Could not generate a valid quiz. "
                    "Please try again."
                ) from exc

            messages.append({
                "role": "user",
                "content": (
                    "Retry with strictly valid JSON. "
                    "Use shorter explanations, preserve the "
                    "requested number of questions, and "
                    "escape all LaTeX backslashes."
                ),
            })
