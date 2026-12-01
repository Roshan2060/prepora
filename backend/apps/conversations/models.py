import uuid
from django.db import models

# Create your models here.

class ChatSession(models.Model):
    id = models.UUIDField(
        primary_key=True,
        editable=False,
        default=uuid.uuid4
    )
    subject= models.ForeignKey(
        'subjects.Subject',
        on_delete=models.CASCADE,
        related_name='chat_sessions'
    )
    title = models.CharField(
        max_length=100,
        default='New Conversation'
    )
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title

class ChatMessage(models.Model):
    class Role(models.TextChoices):
        USER = "user", "User"
        ASSISTANT = "assistant", "Assistant"

    id =models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    session = models.ForeignKey(
        ChatSession,
        on_delete=models.CASCADE,
        related_name='messages'
    )
    role = models.CharField(
        max_length=20,
        choices=Role.choices
    )
    content = models.TextField()
    input_tokens=models.PositiveBigIntegerField(default=0)
    output_tokens=models.PositiveBigIntegerField(default=0)

    model_name=models.CharField(
        max_length=200,
        blank=True
    )

    created_at=models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.role}: {self.content[:50]}"


class RetrievalSource(models.Model):

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    message=models.ForeignKey(
        ChatMessage,
        on_delete=models.CASCADE,
        related_name='sources'
    )

    chunk=models.ForeignKey(
        "rag.DocumentChunk",
        on_delete=models.CASCADE,
        related_name='retrieval_source'

    )

    rank = models.PositiveIntegerField()
    similarity_score = models.FloatField()

    class Meta:
        ordering = ["rank"]
        constraints = [
            models.UniqueConstraint(
                fields=["message", "chunk"],
                name="unique_message_source_chunk"
            )
        ]


