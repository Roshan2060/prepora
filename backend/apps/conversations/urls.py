from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    ChatSessionViewSet,
    ChatMessageListAPIView,
    SendMessageAPIView,
    StreamMessageAPIView,
)

router = DefaultRouter()
router.register(
    "",
    ChatSessionViewSet,
    basename="conversations"
)

urlpatterns = [
    path(
        "<uuid:session_id>/messages/",
        ChatMessageListAPIView.as_view(),
        name="conversation-messages"
    ),
    path(
        "<uuid:session_id>/send/",
        SendMessageAPIView.as_view(),
        name="conversation-send"
    ),
    path(
        "<uuid:session_id>/stream/",
        StreamMessageAPIView.as_view(),
        name="conversation-stream"
    ),
]

urlpatterns += router.urls