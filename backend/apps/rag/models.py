import uuid
from django.db import models

# Create your models here.

class DocumentChunk(models.Model):
    id = models.UUIDField(
        primary_key=True,
        editable=False,
        default=uuid.uuid4
    )
    document = models.ForeignKey(
        'documents.Document',
        on_delete=models.CASCADE,
        related_name='chunk',
    )
    topic= models.ForeignKey(
        'subjects.Topic',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='chunks'
    )
    chunk_index=models.PositiveIntegerField()
    content= models.TextField()
    page_start=models.PositiveIntegerField(
        null=True,
        blank=True
    )
    page_end = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    token_count=models.PositiveIntegerField(default=0)

    embedding_model= models.CharField(
        max_length=200,
        default="sentence-transformers/all-MiniLM-L6-v2"
    )
    created_at=models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering=["chunk_index"]
        constraints = [
            models.UniqueConstraint(
                fields=["document", "chunk_index"],
                name="unique_document_chunk_index"
            )
        ]

    def __str__(self):
        title = self.document.title if self.document_id else "Unknown Document"
        return f"{title} - Chunk {self.chunk_index}"