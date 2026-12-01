from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from .serializers import DocumentSerializer
from .models import Document
from apps.rag.services.pipeline import process_document
import logging
from django.db import transaction
from apps.rag.services.vector_store import delete_index

logger = logging.getLogger(__name__)

class DocumentViewSet(ModelViewSet):
    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    http_method_names = [
        "get",
        "post",
        "head",
        "delete",
        "options",
    ]

    def get_queryset(self):
        return Document.objects.filter(
            subject__user=self.request.user
        ).select_related("subject")

    # ADD THIS METHOD HERE
    def perform_create(self, serializer):
        document = serializer.save()

        process_document(document.id)

    
def perform_destroy(self, instance):
    document_id = instance.id

    # Keep the storage name before deleting the database record.
    file_name = instance.file.name
    file_storage = instance.file.storage

    # Delete the database record and its cascading relations.
    with transaction.atomic():
        instance.delete()

        # Run filesystem cleanup only after the DB commit.
        def cleanup_files():
            try:
                delete_index(document_id)
            except Exception:
                logger.exception(
                    "Failed to delete FAISS index for document %s",
                    document_id,
                )

            if file_name:
                try:
                    file_storage.delete(file_name)
                except Exception:
                    logger.exception(
                        "Failed to delete uploaded file for document %s",
                        document_id,
                    )

        transaction.on_commit(cleanup_files)


    @action(detail=True, methods=["get"])
    def status(self, request, pk=None):
        document = self.get_object()

        return Response({
            "id": str(document.id),
            "status": document.status,
            "error_message": document.error_message,
            "processed_at": document.processed_at,
        })