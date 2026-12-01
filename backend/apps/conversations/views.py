from django.shortcuts import get_object_or_404

from rest_framework import viewsets, status, serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import ChatSession
from .serializers import ChatSessionSerializer, ChatMessageSerializer
from .services.chat import answer_question
from django.http import StreamingHttpResponse
from .services.streaming import stream_chat_response



class ChatSessionViewSet(viewsets.ModelViewSet):
    serializer_class = ChatSessionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            ChatSession.objects
            .filter(subject__user=self.request.user)
            .select_related("subject")
            .order_by("-updated_at")
        )


class ChatMessageListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, session_id):
        session = get_object_or_404(
            ChatSession,
            id=session_id,
            subject__user=request.user
        )

        messages = (
            session.messages
            .prefetch_related("sources__chunk__document")
            .order_by("created_at")
        )

        serializer = ChatMessageSerializer(
            messages,
            many=True
        )

        return Response(serializer.data)


class SendMessageAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, session_id):
        session = get_object_or_404(
            ChatSession,
            id=session_id,
            subject__user=request.user
        )

        question = request.data.get("content")

        if not isinstance(question, str) or not question.strip():
            raise serializers.ValidationError({
                "content": "A non-empty question is required."
            })

        question = question.strip()

        if len(question) > 2000:
            raise serializers.ValidationError({
                "content": "Question must be at most 2000 characters."
            })

        result = answer_question(
            session=session,
            question=question
        )

        return Response(
            {
                "user_message": ChatMessageSerializer(
                    result["user_message"]
                ).data,
                "assistant_message": ChatMessageSerializer(
                    result["assistant_message"]
                ).data,
                "sources": result["sources"],
            },
            status=status.HTTP_201_CREATED
        )




class StreamMessageAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, session_id):
        session = get_object_or_404(
            ChatSession,
            id=session_id,
            subject__user=request.user
        )

        question = request.data.get("content")

        if not isinstance(question, str) or not question.strip():
            raise serializers.ValidationError({
                "content": "A non-empty question is required."
            })

        question = question.strip()

        if len(question) > 2000:
            raise serializers.ValidationError({
                "content": "Question must be at most 2000 characters."
            })

        response = StreamingHttpResponse(
            stream_chat_response(session, question),
            content_type="text/event-stream"
        )

        response["Cache-Control"] = "no-cache"
        response["X-Accel-Buffering"] = "no"

        return response