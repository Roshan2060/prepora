from django.utils import timezone

from apps.documents.models import Document
from apps.rag.models import DocumentChunk

from .pdf_processor import extract_pdf_pages, split_into_chunks
from .embeddings import generate_embeddings, MODEL_NAME
from .vector_store import save_index


def process_document(document_id):
    document = Document.objects.get(pk=document_id)

    if document.status == Document.ProcessingStatus.PROCESSING:
        raise ValueError("Document is already processing")

    if not document.file:
        raise ValueError("Document has no uploaded PDF")

    document.status = Document.ProcessingStatus.PROCESSING
    document.error_message = ""
    document.save(
        update_fields=["status", "error_message"]
    )

    try:
        pages, total_pages = extract_pdf_pages(
            document.file.path
        )

        chunks = split_into_chunks(pages)

        if not chunks:
            raise ValueError(
                "No extractable text found in this PDF"
            )

        embeddings = generate_embeddings([
            chunk["content"] for chunk in chunks
        ])

        # This MVP supports first-time indexing.
        # Reprocessing will need a separate safe rebuild workflow.
        if DocumentChunk.objects.filter(
            document=document
        ).exists():
            raise ValueError(
                "Document already has chunks. "
                "Safe reprocessing is not implemented yet."
            )

        chunk_objects = []

        for index, chunk in enumerate(chunks):
            chunk_objects.append(
                DocumentChunk(
                    document=document,
                    chunk_index=index,
                    content=chunk["content"],
                    page_start=chunk["page_start"],
                    page_end=chunk["page_end"],
                    token_count=0,
                    embedding_model=MODEL_NAME,
                )
            )

        DocumentChunk.objects.bulk_create(chunk_objects)

        save_index(
            document.id,
            embeddings,
            [chunk.id for chunk in chunk_objects],
        )

        document.page_count = total_pages
        document.status = Document.ProcessingStatus.READY
        document.processed_at = timezone.now()
        document.error_message = ""

        document.save(
            update_fields=[
                "page_count",
                "status",
                "processed_at",
                "error_message",
            ]
        )

        return len(chunk_objects)

    except Exception as exc:
        document.status = Document.ProcessingStatus.FAILED
        document.error_message = str(exc)[:1000]

        document.save(
            update_fields=["status", "error_message"]
        )

        raise