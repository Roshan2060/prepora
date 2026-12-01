
import uuid
from django.db import models


class Note(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    subject = models.ForeignKey(
        "subjects.Subject",
        on_delete=models.CASCADE,
        related_name="notes"
    )

    chapter = models.ForeignKey(
        "subjects.Chapter",
        on_delete=models.SET_NULL,
        related_name="notes",
        blank=True,
        null=True
    )

    topic = models.ForeignKey(
        "subjects.Topic",
        on_delete=models.SET_NULL,
        related_name="notes",
        blank=True,
        null=True
    )

    title = models.CharField(max_length=200)

    content = models.JSONField(default=list)

    created_by_ai = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title


class NoteSource(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    note = models.ForeignKey(
        Note,
        on_delete=models.CASCADE,
        related_name="sources"
    )

    chunk = models.ForeignKey(
        "rag.DocumentChunk",
        on_delete=models.CASCADE,
        related_name="note_sources"
    )


