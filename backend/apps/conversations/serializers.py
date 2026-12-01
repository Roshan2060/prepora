
from rest_framework import serializers

from .models import (
    ChatSession,
    ChatMessage,
    RetrievalSource,
)


class ChatSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatSession
        fields = [
            "id",
            "subject",
            "title",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_subject(self, subject):
        request = self.context["request"]

        if subject.user_id != request.user.pk:
            raise serializers.ValidationError(
                "You cannot create a conversation for this subject."
            )

        return subject



class RetrievalSourceSerializer(serializers.ModelSerializer):
    document_id = serializers.UUIDField(
        source="chunk.document.id",
        read_only=True
    )

    document_title = serializers.CharField(
        source="chunk.document.title",
        read_only=True
    )

    page_start = serializers.IntegerField(
        source="chunk.page_start",
        read_only=True
    )

    page_end = serializers.IntegerField(
        source="chunk.page_end",
        read_only=True
    )

    content = serializers.CharField(
        source="chunk.content",
        read_only=True
    )

    class Meta:
        model = RetrievalSource
        fields = [
            "id",
            "chunk",
            "rank",
            "similarity_score",
            "document_id",
            "document_title",
            "page_start",
            "page_end",
            "content",
        ]
        read_only_fields = fields


class ChatMessageSerializer(serializers.ModelSerializer):
    sources = RetrievalSourceSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = ChatMessage
        fields = [
            "id",
            "session",
            "role",
            "content",
            "input_tokens",
            "output_tokens",
            "model_name",
            "created_at",
            "sources",
        ]
        read_only_fields = fields
