
import json
import logging

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.conversations.models import ChatMessage, RetrievalSource
from apps.rag.models import DocumentChunk
from apps.rag.services.retrieval import search_subject

from .llm import stream_answer
from .query_rewriter import rewrite_query
from .citation_validator import validate_citations

logger = logging.getLogger(__name__)


def sse_event(event_type, data):
    """
    Format data as a Server-Sent Event (SSE).
    """
    return (
        f"event: {event_type}\n"
        f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
    )


def stream_chat_response(session, question):
    """
    Stream a Groq-generated answer and save the completed
    conversation and retrieval sources to the database.
    """

    full_answer = []

    usage = {
        "input_tokens": 0,
        "output_tokens": 0,
    }

    try:
        # STEP 1: Retrieve previous conversation history
        history = list(
            session.messages
            .order_by("-created_at")
            .values("role", "content")[:10]
        )

        history.reverse()

        # STEP 2: Retrieve relevant textbook chunks
        results = search_subject(
            subject=session.subject,
            query=question,
            top_k=5
        )

        # STEP 3: Generate and stream the AI answer
        for event in stream_answer(
            question=question,
            retrieved_chunks=results,
            history=history
        ):

            if event["type"] == "token":
                content = event["content"]

                full_answer.append(content)

                yield sse_event(
                    "token",
                    {"content": content}
                )

            elif event["type"] == "usage":
                usage = {
                    "input_tokens": event.get("input_tokens", 0),
                    "output_tokens": event.get("output_tokens", 0),
                }

        # STEP 4: Combine streamed tokens
        answer = "".join(full_answer)

        if not answer.strip():
            raise RuntimeError(
                "The model returned an empty answer."
            )

        # STEP 5: Validate textbook citations
        citation_check = validate_citations(
            answer=answer,
            retrieved_chunks=results
        )

        if not citation_check["valid"]:
            logger.warning(
                "Invalid citations in streamed answer: %s",
                citation_check["invalid_citations"]
            )

        # STEP 6: Save messages and sources atomically
        with transaction.atomic():

            user_message = ChatMessage.objects.create(
                session=session,
                role=ChatMessage.Role.USER,
                content=question,
            )

            assistant_message = ChatMessage.objects.create(
                session=session,
                role=ChatMessage.Role.ASSISTANT,
                content=answer,
                model_name=settings.GROQ_MODEL,
                input_tokens=usage["input_tokens"],
                output_tokens=usage["output_tokens"],
            )

            # Fetch retrieved chunks from database
            chunk_ids = [
                item["chunk_id"]
                for item in results
            ]

            chunks = {
                str(chunk.id): chunk
                for chunk in DocumentChunk.objects.filter(
                    id__in=chunk_ids,
                    document__subject=session.subject
                )
            }

            # Save textbook references
            for rank, result in enumerate(results, start=1):

                chunk = chunks.get(
                    str(result["chunk_id"])
                )

                if chunk is None:
                    continue

                RetrievalSource.objects.create(
                    message=assistant_message,
                    chunk=chunk,
                    rank=rank,
                    similarity_score=result["similarity_score"],
                )

            # Update conversation activity timestamp
            session.updated_at = timezone.now()
            session.save(update_fields=["updated_at"])

        # STEP 7: Return lightweight source metadata
        sources = [
            {
                "chunk_id": str(item["chunk_id"]),
                "document_id": str(item["document_id"]),
                "document_title": item["document_title"],
                "page_start": item["page_start"],
                "page_end": item["page_end"],
                "similarity_score": item["similarity_score"],
            }
            for item in results
        ]

        # STEP 8: Notify client that streaming completed
        yield sse_event(
            "done",
            {
                "user_message_id": str(user_message.id),
                "assistant_message_id": str(assistant_message.id),
                "sources": sources,
                "citation_validation": citation_check,
                "usage": usage,
            }
        )

    except GeneratorExit:
        logger.info("StudyAI streaming client disconnected")
        raise

    except Exception:
        logger.exception("StudyAI streaming failed")

        yield sse_event(
            "error",
            {
                "message": "Unable to complete the response."
            }
        )
