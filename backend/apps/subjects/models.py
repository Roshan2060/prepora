import uuid
from django.db import models
from django.conf import settings


class Subject(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="subjects"
    )

    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class Chapter(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name="chapters"
    )

    source_document = models.ForeignKey(
        "documents.Document",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="detected_chapters"
    )

    title = models.CharField(max_length=255)
    chapter_number = models.PositiveIntegerField()

    start_page = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    end_page = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    origin = models.CharField(
        max_length=20,
        choices=[
            ("manual", "Manual"),
            ("detected", "AI Detected")
        ],
        default="manual"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Topic(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    chapter = models.ForeignKey(
        Chapter,
        on_delete=models.CASCADE,
        related_name="topics"
    )

    title = models.CharField(max_length=255)
    position = models.PositiveIntegerField(default=1)

    start_page = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    end_page = models.PositiveIntegerField(
        null=True,
        blank=True
    )

    origin = models.CharField(
        max_length=20,
        choices=[
            ("manual", "Manual"),
            ("detected", "AI Detected")
        ],
        default="manual"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title
