
from django.conf import settings
from groq import Groq

from .prompts import STUDYAI_SYSTEM_PROMPT


MATH_FORMATTING_RULES = r"""
Mathematical formatting requirements:

1. Use $...$ for inline mathematical expressions.
2. Use $$...$$ for display mathematical equations.
3. Never use bare parentheses or square brackets as
   substitutes for mathematical delimiters.
4. Always generate valid LaTeX syntax.
5. Do not add unnecessary commas or punctuation
   inside mathematical expressions.
6. Use Markdown headings, lists, and tables
   when appropriate.

Example inline equation:
The learning rate is $\eta$.

Example display equation:

$$
\theta_{t+1} = \theta_t - \eta \nabla_\theta J(\theta_t)
$$

Do not use \( ... \) or \[ ... \] as math delimiters.

Cite only sources that directly support the claim.
Use the exact citation format [Source 1], [Source 2], etc.
"""


SYSTEM_PROMPT = (
    STUDYAI_SYSTEM_PROMPT
    + "\n\n"
    + MATH_FORMATTING_RULES
)


def build_context(retrieved_chunks):
    """
    Convert retrieved RAG chunks into numbered
    textbook references for the LLM.
    """

    context_parts = []

    for index, chunk in enumerate(
        retrieved_chunks, start=1
    ):
        context_parts.append(
            f"[Source {index}]\n"
            f"Document: {chunk['document_title']}\n"
            f"Page: {chunk['page_start']}\n"
            f"Content: {chunk['content']}"
        )

    return "\n\n".join(context_parts)


def build_messages(question, retrieved_chunks, history=None):
    """
    Build consistent messages for both normal
    and streaming LLM responses.
    """

    context = build_context(retrieved_chunks)

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT,
        }
    ]

    for item in history or []:
        if item.get("role") in ("user", "assistant"):
            messages.append(
                {
                    "role": item["role"],
                    "content": item["content"],
                }
            )

    messages.append(
        {
            "role": "user",
            "content": (
                f"Textbook context:\n"
                f"{context if context else 'No relevant textbook passages retrieved.'}"
                f"\n\nStudent question:\n{question}"
            ),
        }
    )

    return messages


def generate_answer(question, retrieved_chunks, history=None):
    """
    Generate a complete non-streaming answer.
    """

    if not settings.GROQ_API_KEY:
        raise RuntimeError(
            "GROQ_API_KEY is not configured"
        )

    client = Groq(api_key=settings.GROQ_API_KEY)

    messages = build_messages(
        question,
        retrieved_chunks,
        history,
    )

    response = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=messages,
        temperature=0.3,
        max_completion_tokens=1200,
    )

    usage = response.usage

    return {
        "answer": (
            response.choices[0].message.content or ""
        ),
        "model_name": response.model,
        "input_tokens": (
            usage.prompt_tokens if usage else 0
        ),
        "output_tokens": (
            usage.completion_tokens if usage else 0
        ),
    }


def stream_answer(question, retrieved_chunks, history=None):
    """
    Stream an answer token by token.

    Uses the same system prompt as generate_answer().
    """

    if not settings.GROQ_API_KEY:
        raise RuntimeError(
            "GROQ_API_KEY is not configured"
        )

    client = Groq(api_key=settings.GROQ_API_KEY)

    messages = build_messages(
        question,
        retrieved_chunks,
        history,
    )

    stream = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=messages,
        temperature=0.3,
        max_completion_tokens=1200,
        stream=True,
        
    )

    for chunk in stream:
        if chunk.choices:
            content = chunk.choices[0].delta.content

            if content:
                yield {
                    "type": "token",
                    "content": content,
                }

        usage = getattr(chunk, "usage", None)

        if usage:
            yield {
                "type": "usage",
                "input_tokens": usage.prompt_tokens,
                "output_tokens": usage.completion_tokens,
            }
