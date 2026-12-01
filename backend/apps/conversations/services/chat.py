
import logging

from django.db import transaction
from django.utils import timezone

from apps.rag.models import DocumentChunk
from apps.rag.services.retrieval import search_subject

from apps.conversations.models import (
    ChatMessage,
    RetrievalSource,
)

from .llm import generate_answer
from .query_rewriter import rewrite_query
from .citation_validator import validate_citations


logger = logging.getLogger(__name__)


def answer_question(session, question):
    """
    Generate a document-grounded AI answer.

    Pipeline:
    1. Retrieve conversation history
    2. Rewrite the question for retrieval
    3. Retrieve relevant textbook chunks
    4. Generate an AI answer
    5. Validate source citations
    6. Save messages and retrieval sources
    7. Return the saved messages
    """

    # -----------------------------------------
    # STEP 1: Retrieve conversation history
    # -----------------------------------------

    previous_messages = list(
        session.messages
        .order_by("-created_at")
        .values("role", "content")[:10]
    )

    previous_messages.reverse()

    # -----------------------------------------
    # STEP 2: Rewrite the search query
    # -----------------------------------------

    search_query = rewrite_query(
        question=question,
        history=previous_messages
    )

    logger.info(
        "RAG query: subject=%s, query=%r",
        session.subject_id,
        search_query
    )

    # -----------------------------------------
    # STEP 3: Retrieve textbook chunks
    # -----------------------------------------

    results = search_subject(
        subject=session.subject,
        query=search_query,
        top_k=5
    )

    logger.info(
        "RAG retrieved %d chunks for subject %s",
        len(results),
        session.subject_id
    )

    for rank, result in enumerate(results, start=1):
        logger.debug(
            "Source %d: document=%s, page=%s, "
            "score=%s, preview=%r",
            rank,
            result.get("document_title"),
            result.get("page_start"),
            result.get("similarity_score"),
            result.get("content", "")[:250]
        )

    if not results:
        logger.warning(
            "No textbook chunks retrieved for subject %s",
            session.subject_id
        )

    # -----------------------------------------
    # STEP 4: Generate the AI answer
    # -----------------------------------------

    generated = generate_answer(
        question=question,
        retrieved_chunks=results,
        history=previous_messages
    )

    answer = generated["answer"]

    if not answer or not answer.strip():
        raise RuntimeError(
            "The language model returned an empty answer."
        )

    # -----------------------------------------
    # STEP 5: Validate citations
    # -----------------------------------------

    citation_check = validate_citations(
        answer=answer,
        retrieved_chunks=results
    )

    if not citation_check["valid"]:
        logger.warning(
            "Citation validation failed: "
            "invalid=%s, missing=%s",
            citation_check["invalid_citations"],
            citation_check.get("missing_citations", False)
        )

    # -----------------------------------------
    # STEP 6: Save conversation
    # -----------------------------------------

    with transaction.atomic():

        user_message = ChatMessage.objects.create(
            session=session,
            role=ChatMessage.Role.USER,
            content=question
        )

        assistant_message = ChatMessage.objects.create(
            session=session,
            role=ChatMessage.Role.ASSISTANT,
            content=answer,
            input_tokens=generated.get(
                "input_tokens", 0
            ),
            output_tokens=generated.get(
                "output_tokens", 0
            ),
            model_name=generated.get(
                "model_name", ""
            )
        )

        # Retrieve matching database chunks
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

        # Save retrieval sources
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
                similarity_score=result["similarity_score"]
            )

        # Update conversation timestamp
        session.updated_at = timezone.now()
        session.save(
            update_fields=["updated_at"]
        )

    # -----------------------------------------
    # STEP 7: Return response
    # -----------------------------------------

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
        "sources": results,
        "citation_validation": citation_check
    }
