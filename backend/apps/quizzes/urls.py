
from django.urls import path

from .views import (
    QuizListView,
    QuizDetailView,
    StartQuizAttemptView,
    SubmitQuizAttemptView,
    QuizAttemptDetailView,
    GenerateQuizView,
    QuizAttemptHistoryView
)

urlpatterns = [
    path(
        "",
        QuizListView.as_view(),
        name="quiz-list",
    ),

    path(
        "attempts/<uuid:attempt_id>/submit/",
        SubmitQuizAttemptView.as_view(),
        name="quiz-attempt-submit",
    ),

    path(
        "attempts/<uuid:attempt_id>/",
        QuizAttemptDetailView.as_view(),
        name="quiz-attempt-detail",
    ),

    path(
        "<uuid:quiz_id>/attempts/",
        StartQuizAttemptView.as_view(),
        name="quiz-attempt-start",
    ),

    path(
        "<uuid:id>/",
        QuizDetailView.as_view(),
        name="quiz-detail",
    ),
    path(
    "generate/",
    GenerateQuizView.as_view(),
    name="quiz-generate",
),
path(
    "attempts/",
    QuizAttemptHistoryView.as_view(),
    name="quiz-attempt-history",
),
]
