from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import NoteViewSet, GenerateNotesView

router = DefaultRouter()
router.register("", NoteViewSet, basename="notes")

urlpatterns = [
    path(
        "generate/",
        GenerateNotesView.as_view(),
        name="generate_notes",
    ),
    path("", include(router.urls)),
]