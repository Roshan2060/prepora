from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path('api/v1/',include("apps.subjects.urls")),
    path('api/v1/',include("apps.documents.urls")),
    path('api/v1/rag/',include("apps.rag.urls")),
    path("api/v1/conversations/",include("apps.conversations.urls")),
    # path("api/v1/", include("apps.notes.urls")),
    path("api/v1/notes/", include("apps.notes.urls")),
    path(
        "api/v1/quizzes/",
        include("apps.quizzes.urls"),
    ),
    
]