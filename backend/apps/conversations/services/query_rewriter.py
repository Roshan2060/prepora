from django.conf import settings
from groq import Groq


def rewrite_query(question, history=None):
    if not history:
        return question

    client = Groq(api_key=settings.GROQ_API_KEY)

    messages = [
        {
            "role": "system",
            "content": """
You rewrite student questions for textbook retrieval.

Given the conversation history and latest question,
produce one standalone search query.

Rules:
- Resolve references like "it", "that example",
  and "the previous concept".
- Preserve the student's original meaning.
- Do not answer the question.
- Do not introduce unsupported facts.
- Return only the rewritten query.
"""
        }
    ]

    messages.extend(history[-6:])

    messages.append({
        "role": "user",
        "content": question
    })

    response = client.chat.completions.create(
        model=settings.GROQ_MODEL,
        messages=messages,
        temperature=0,
        max_completion_tokens=150,
    )

    rewritten = (
        response.choices[0].message.content or ""
    ).strip()

    return rewritten or question