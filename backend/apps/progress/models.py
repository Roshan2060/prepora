import uuid
from django.db import models
from django.conf import settings


class StudyProgress(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="study_progress"
    )

    topic = models.ForeignKey(
        "subjects.Topic",
        on_delete=models.CASCADE,
        related_name="study_progress"
    )

    mastery_score = models.FloatField(default=0.0)

    last_studied_at = models.DateTimeField(
        null=True,
        blank=True
    )

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "topic"],
                name="unique_user_topic_progress"
            ),
            models.CheckConstraint(
                condition=models.Q(
                    mastery_score__gte=0,
                    mastery_score__lte=100
                ),
                name="valid_mastery_score"
            )
        ]

    def __str__(self):
        return f"{self.user.email} - {self.topic.title}"