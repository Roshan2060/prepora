
import logging
import math

from apps.documents.models import Document
from apps.rag.models import DocumentChunk

from .embeddings import generate_embeddings
from .vector_store import search_index


logger = logging.getLogger(__name__)


def search_subject(subject, query, top_k=5):
    """
    Retrieve the most relevant chunks from READY
    documents belonging to a subject.

    Assumes search_index() returns similarity scores
    where HIGHER means MORE relevant.

    IMPORTANT:
    Verify this assumption in vector_store.py.
    """

    # STEP 1: Validate query
    if not isinstance(query, str) or not query.strip():
        return []

    if top_k <= 0:
        return []

    query = query.strip()

    # STEP 2: Generate query embedding
    embeddings = generate_embeddings([query])

    if len(embeddings) == 0:
        logger.warning("No query embedding generated.")
        return []

    query_embedding = embeddings[0]

    # STEP 3: Find processed documents
    documents = list(
        Document.objects.filter(
            subject=subject,
            status=Document.ProcessingStatus.READY
        ).only("id", "title")
    )

    logger.info(
        "RAG search: subject=%s, ready_documents=%d",
        subject.id,
        len(documents)
    )

    if not documents:
        logger.warning(
            "No READY documents found for subject %s",
            subject.id
        )
        return []

    # STEP 4: Search individual FAISS indexes
    candidates = []

    for document in documents:
        try:
            results = search_index(
                document.id,
                query_embedding,
                top_k=top_k
            )
        except Exception:
            logger.exception(
                "FAISS search failed for document %s",
                document.id
            )
            raise

        for result in results:
            score = float(result["score"])

            if not math.isfinite(score):
                continue

            candidates.append({
                "chunk_id": str(result["chunk_id"]),
                "score": score,
                "document": document,
            })

    logger.info(
        "RAG search found %d candidates",
        len(candidates)
    )

    # STEP 5: Rank results
    #
    # IMPORTANT:
    # reverse=True is correct ONLY when
    # higher scores indicate better matches.
    candidates.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    # STEP 6: Select unique candidate chunks
    selected = []
    seen_chunks = set()

    for candidate in candidates:
        chunk_id = candidate["chunk_id"]

        if chunk_id in seen_chunks:
            continue

        seen_chunks.add(chunk_id)
        selected.append(candidate)

        if len(selected) >= top_k:
            break

    if not selected:
        return []

    # STEP 7: Fetch chunk content in one query
    chunk_ids = [
        item["chunk_id"]
        for item in selected
    ]

    chunks = DocumentChunk.objects.filter(
        id__in=chunk_ids,
        document__subject=subject
    )

    chunk_map = {
        str(chunk.id): chunk
        for chunk in chunks
    }

    # STEP 8: Build retrieval response
    response = []

    for item in selected:
        chunk = chunk_map.get(item["chunk_id"])

        if chunk is None:
            logger.warning(
                "FAISS chunk missing from database: %s",
                item["chunk_id"]
            )
            continue

        response.append({
            "chunk_id": str(chunk.id),
            "document_id": str(chunk.document_id),
            "document_title": item["document"].title,
            "content": chunk.content,
            "page_start": chunk.page_start,
            "page_end": chunk.page_end,
            "similarity_score": item["score"],
        })

    # STEP 9: Log retrieval metadata
    for rank, item in enumerate(response, start=1):
        logger.info(
            "RAG result %d: document=%s, page=%s, score=%.4f",
            rank,
            item["document_title"],
            item["page_start"],
            item["similarity_score"]
        )

    return response
