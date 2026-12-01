
from rest_framework import serializers

from .models import Note
from apps.subjects.models import Subject, Chapter, Topic


# =====================================================
# 1. NOTE SERIALIZER
# Used for creating, updating, and retrieving notes
# =====================================================

class NoteSerializer(serializers.ModelSerializer):

    subject = serializers.PrimaryKeyRelatedField(
        queryset=Subject.objects.none()
    )

    chapter = serializers.PrimaryKeyRelatedField(
        queryset=Chapter.objects.none(),
        required=False,
        allow_null=True
    )

    topic = serializers.PrimaryKeyRelatedField(
        queryset=Topic.objects.none(),
        required=False,
        allow_null=True
    )

    class Meta:
        model = Note

        fields = [
            "id",
            "subject",
            "chapter",
            "topic",
            "title",
            "content",
            "created_by_ai",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_by_ai",
            "created_at",
            "updated_at",
        ]

    def get_fields(self):
        fields = super().get_fields()

        request = self.context.get("request")

        if request is None or not request.user.is_authenticated:
            return fields

        user = request.user

        fields["subject"].queryset = Subject.objects.filter(
            user=user
        )

        fields["chapter"].queryset = Chapter.objects.filter(
            subject__user=user
        )

        fields["topic"].queryset = Topic.objects.filter(
            chapter__subject__user=user
        )

        return fields

    def validate_content(self, value):

        if not isinstance(value, list):
            raise serializers.ValidationError(
                "Content must be a list."
            )

        for index, section in enumerate(value):

            if not isinstance(section, dict):
                raise serializers.ValidationError(
                    f"Section {index + 1} must be an object."
                )

            heading = section.get("heading")
            content = section.get("content")

            if (
                not isinstance(heading, str)
                or not heading.strip()
            ):
                raise serializers.ValidationError(
                    f"Section {index + 1} must have a valid heading."
                )

            if (
                not isinstance(content, str)
                or not content.strip()
            ):
                raise serializers.ValidationError(
                    f"Section {index + 1} must have valid content."
                )

        return value

    def validate(self, attrs):

        subject = attrs.get(
            "subject",
            getattr(self.instance, "subject", None)
        )

        chapter = attrs.get(
            "chapter",
            getattr(self.instance, "chapter", None)
        )

        topic = attrs.get(
            "topic",
            getattr(self.instance, "topic", None)
        )

        if subject is None:
            raise serializers.ValidationError({
                "subject": "A subject is required."
            })

        if chapter and chapter.subject_id != subject.id:
            raise serializers.ValidationError({
                "chapter": (
                    "Chapter must belong to the selected subject."
                )
            })

        if topic:

            if topic.chapter.subject_id != subject.id:
                raise serializers.ValidationError({
                    "topic": (
                        "Topic must belong to the selected subject."
                    )
                })

            if chapter and topic.chapter_id != chapter.id:
                raise serializers.ValidationError({
                    "topic": (
                        "Topic must belong to the selected chapter."
                    )
                })

        return attrs


# =====================================================
# 2. AI NOTES GENERATION SERIALIZER
# Used for validating AI generation requests
# =====================================================

class GenerateNotesSerializer(serializers.Serializer):

    subject_id = serializers.PrimaryKeyRelatedField(
        queryset=Subject.objects.none(),
        source="subject"
    )

    topic = serializers.CharField(
        max_length=200,
        allow_blank=False,
        trim_whitespace=True
    )

    format = serializers.ChoiceField(
        choices=["exam"],
        default="exam"
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")

        if request is not None and request.user.is_authenticated:
            self.fields["subject_id"].queryset = (
                Subject.objects.filter(user=request.user)
            )

    def validate_topic(self, value):

        if not value.strip():
            raise serializers.ValidationError(
                "Topic cannot be empty."
            )

        return value.strip()
