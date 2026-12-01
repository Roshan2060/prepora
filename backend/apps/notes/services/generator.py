
import json
import logging

from django.conf import settings
from groq import Groq, BadRequestError
from apps.rag.services.retrieval import search_subject

logger = logging.getLogger(__name__)


# ============================================================
# AI NOTES GENERATION PROMPT
# ============================================================

EXAM_NOTES_PROMPT = r"""
You are StudyAI, an engineering exam preparation assistant.

Generate detailed, accurate, exam-oriented study notes using
ONLY the supplied textbook passages.

Return exactly one valid JSON object with this structure:

{
  "sections": [
    {
      "heading": "Definition",
      "content": "Detailed explanation in Markdown"
    }
  ]
}

Include these sections only when supported by the sources:

1. Definition
2. Fundamental Principles
3. Important Equations
4. Step-by-Step Derivation
5. Assumptions and Limitations
6. Applications
7. Important Exam Questions
8. Quick Revision

STRICT JSON REQUIREMENTS:

1. Return JSON only, without Markdown code fences.
2. Use double quotes for JSON keys and string values.
3. Escape all backslashes in JSON string values.
4. LaTeX commands must use escaped backslashes in
   the serialized JSON output.
5. Use JSON-escaped newlines inside strings.
6. Do not include trailing commas.
7. Close every JSON object, array, and string.
8. Never output incomplete JSON.

Example of valid JSON containing LaTeX:

{
  "sections": [
    {
      "heading": "Important Equations",
      "content": "$\\mathbf{x} = \\mathbf{A}^{-1}\\mathbf{b}$"
    }
  ]
}

CONTENT REQUIREMENTS:

1. Use only the supplied textbook passages.
2. Do not invent equations, derivations, or examples.
3. Omit sections without sufficient evidence.
4. Explain concepts clearly for engineering exams.
5. Use $...$ for inline mathematical expressions.
6. Use $$...$$ for display mathematical expressions.
7. Cite supporting passages using [Source 1], etc.
8. Preserve mathematical notation accurately.
9. Prioritize correctness over unnecessary length.
10. Keep the response concise enough to fit the output limit.

Return only the JSON object.
"""


# ============================================================
# BUILD RAG CONTEXT
# ============================================================

def build_context(results):
    """
    Convert retrieved RAG chunks into numbered source passages.
    """

    parts = []

    for index, item in enumerate(results, start=1):
        document_title = item.get(
            "document_title", "Unknown Document"
        )

        page_start = item.get("page_start")
        page_end = item.get("page_end")

        page = (
            f"{page_start}-{page_end}"
            if page_start is not None
            and page_end is not None
            and page_start != page_end
            else str(page_start or "Unknown")
        )

        content = item.get("content", "")

        parts.append(
            f"[Source {index}]\n"
            f"Document: {document_title}\n"
            f"Page: {page}\n"
            f"Content:\n{content}"
        )

    return "\n\n".join(parts)


# ============================================================
# VALIDATE GENERATED JSON
# ============================================================

def validate_generated_content(raw_content):
    """
    Validate the JSON returned by Groq and normalize sections.
    """

    if not isinstance(raw_content, str) or not raw_content.strip():
        raise ValueError("AI returned an empty response.")

    try:
        data = json.loads(raw_content)

    except json.JSONDecodeError as exc:
        logger.warning(
            "Invalid JSON returned by Groq: %s",
            exc
        )

        raise ValueError(
            "The AI returned invalid JSON."
        ) from exc

    if not isinstance(data, dict):
        raise ValueError(
            "AI response must be a JSON object."
        )

    sections = data.get("sections")

    if not isinstance(sections, list) or not sections:
        raise ValueError(
            "AI returned no note sections."
        )

    normalized_sections = []

    for index, section in enumerate(sections):
        if not isinstance(section, dict):
            raise ValueError(
                f"Invalid note section at index {index}."
            )

        heading = section.get("heading")
        content = section.get("content")

        if (
            not isinstance(heading, str)
            or not heading.strip()
        ):
            raise ValueError(
                f"Invalid heading in section {index}."
            )

        if (
            not isinstance(content, str)
            or not content.strip()
        ):
            raise ValueError(
                f"Invalid content in section {index}."
            )

        normalized_sections.append({
            "heading": heading.strip(),
            "content": content.strip(),
        })

    return normalized_sections


# ============================================================
# GROQ COMPLETION
# ============================================================

def request_groq_completion(client, messages):
    """
    Request a JSON response from Groq.

    Retry once with a shorter output request if the model
    fails JSON validation or reaches its output limit.
    """

    max_tokens = 5000

    for attempt in range(2):
        try:
            response = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                messages=messages,
                temperature=0,
                max_completion_tokens=max_tokens,
                response_format={
                    "type": "json_object"
                },
            )

            choice = response.choices[0]

            if choice.finish_reason == "length":
                raise ValueError(
                    "AI response exceeded the output limit."
                )

            raw_content = choice.message.content

            if not raw_content:
                raise ValueError(
                    "AI returned an empty response."
                )

            return validate_generated_content(raw_content)

        except BadRequestError as exc:
            error_body = getattr(exc, "body", None)

            error_code = None

            if isinstance(error_body, dict):
                error_data = error_body.get("error", {})
                if isinstance(error_data, dict):
                    error_code = error_data.get("code")

            if error_code != "json_validate_failed":
                logger.exception(
                    "Groq rejected the completion request."
                )
                raise

            logger.warning(
                "Groq JSON generation failed on attempt %d.",
                attempt + 1
            )

        except ValueError as exc:
            logger.warning(
                "AI notes validation failed on attempt %d: %s",
                attempt + 1,
                exc
            )

        if attempt == 0:
            messages = [
                *messages,
                {
                    "role": "user",
                    "content": (
                        "Generate a shorter response with at most "
                        "four well-supported sections. "
                        "Return strictly valid JSON. "
                        "Escape every LaTeX backslash correctly. "
                        "Close all JSON strings, arrays, and objects."
                    ),
                },
            ]

    raise ValueError(
        "AI notes generation failed after two attempts "
        "to produce valid JSON."
    )


# ============================================================
# GENERATE EXAM NOTES
# ============================================================

def generate_exam_notes(subject, topic):
    """
    Generate exam-oriented notes using subject-scoped RAG
    and Groq.

    Returns:
        {
            "content": [
                {
                    "heading": "...",
                    "content": "..."
                }
            ],
            "sources": [...]
        }
    """

    if not getattr(settings, "GROQ_API_KEY", None):
        raise RuntimeError(
            "GROQ_API_KEY is not configured."
        )

    if not getattr(settings, "GROQ_MODEL", None):
        raise RuntimeError(
            "GROQ_MODEL is not configured."
        )

    if not isinstance(topic, str) or not topic.strip():
        raise ValueError(
            "A valid topic is required."
        )

    topic = topic.strip()

    logger.info(
        "Generating AI notes: subject=%s, topic=%s",
        subject.id,
        topic
    )

    # STEP 1: Retrieve relevant textbook passages
    retrieved_chunks = search_subject(
        subject=subject,
        query=topic,
        top_k=8,
    )

    if not retrieved_chunks:
        raise ValueError(
            "No relevant study material was found "
            "for this topic."
        )

    logger.info(
        "Retrieved %d chunks for AI notes generation.",
        len(retrieved_chunks)
    )

    # STEP 2: Prepare source context
    context = build_context(retrieved_chunks)

    # STEP 3: Initialize Groq client
    client = Groq(
        api_key=settings.GROQ_API_KEY,
        timeout=90.0,
    )

    # STEP 4: Prepare messages
    messages = [
        {
            "role": "system",
            "content": EXAM_NOTES_PROMPT,
        },
        {
            "role": "user",
            "content": (
                f"Generate exam-oriented notes about:\n"
                f"{topic}\n\n"
                f"Use only these textbook passages:\n\n"
                f"{context}"
            ),
        },
    ]

    # STEP 5: Generate and validate JSON
    sections = request_groq_completion(
        client=client,
        messages=messages,
    )

    logger.info(
        "Generated %d note sections for subject %s.",
        len(sections),
        subject.id
    )

    # STEP 6: Return normalized content and sources
    return {
        "content": sections,
        "sources": retrieved_chunks,
    }
