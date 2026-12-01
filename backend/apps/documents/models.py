import uuid
from django.db import models


class Document(models.Model):

    class ProcessingStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        READY = "ready", "Ready"
        FAILED = "failed", "Failed"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    subject = models.ForeignKey(
        "subjects.Subject",
        on_delete=models.CASCADE,
        related_name="documents"
    )

    title = models.CharField(max_length=200)

    file = models.FileField(
    upload_to="study_materials/%Y/%m/",
    blank=True,
    default=""
)

    original_filename = models.CharField(
        max_length=255,
        blank=True
    )

    file_type = models.CharField(
        max_length=20,
        default="pdf"
    )

    file_size = models.PositiveBigIntegerField(
        default=0
    )

    checksum = models.CharField(
        max_length=64,
        blank=True
    )

    page_count = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=20,
        choices=ProcessingStatus.choices,
        default=ProcessingStatus.PENDING
    )

    error_message = models.TextField(
        blank=True
    )

    uploaded_at = models.DateTimeField(
        auto_now_add=True
    )

    processed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    def __str__(self):
        return self.title