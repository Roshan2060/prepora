
import logging

from django.db import transaction
from groq import BadRequestError
from rest_framework import status
from rest_framework.viewsets import ModelViewSet
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.rag.models import DocumentChunk

from .models import Note, NoteSource
from .serializers import (
    NoteSerializer,
    GenerateNotesSerializer,
)
from .services.generator import generate_exam_notes


logger = logging.getLogger(__name__)


# =====================================================
# 1. NOTES CRUD
# Create, list, retrieve, update, and delete notes
# =====================================================

class NoteViewSet(ModelViewSet):

    serializer_class = NoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Note.objects.filter(
                subject__user=self.request.user
            )
            .select_related(
                "subject",
                "chapter",
                "topic",
            )
            .prefetch_related("sources")
            .order_by("-updated_at")
        )


# =====================================================
# 2. AI NOTES GENERATION
# POST /api/v1/notes/generate/
# =====================================================

class GenerateNotesView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        # STEP 1: Validate incoming request
        serializer = GenerateNotesSerializer(
            data=request.data,
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        subject = serializer.validated_data["subject"]
        topic = serializer.validated_data["topic"]
        note_format = serializer.validated_data["format"]

        # STEP 2: Generate notes using RAG + Groq
        try:
            if note_format == "exam":
                result = generate_exam_notes(
                    subject=subject,
                    topic=topic,
                )
            else:
                return Response(
                    {"error": "Unsupported notes format."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        except ValueError as exc:
            return Response(
                {"error": str(exc)},
                status=422,
            )

        except Exception:
            logger.exception(
                "AI notes generation failed for subject %s",
                subject.id,
            )

            return Response(
                {
                    "error": (
                        "Unable to generate notes right now. "
                        "Please try again later."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        # STEP 3: Validate generated content
        content = result.get("content")
        sources = result.get("sources", [])

        if not isinstance(content, list) or not content:
            return Response(
                {"error": "AI returned invalid note content."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        # STEP 4: Collect unique source chunk IDs
        source_ids = list(
            dict.fromkeys(
                item["chunk_id"]
                for item in sources
            )
        )

        # STEP 5: Verify chunks belong to the subject
        valid_source_ids = set(
            str(chunk_id)
            for chunk_id in (
                DocumentChunk.objects.filter(
                    id__in=source_ids,
                    document__subject=subject,
                ).values_list("id", flat=True)
            )
        )

        # STEP 6: Save note and sources atomically
        try:
            with transaction.atomic():

                note = Note.objects.create(
                    subject=subject,
                    title=topic,
                    content=content,
                    created_by_ai=True,
                )

                NoteSource.objects.bulk_create([
                    NoteSource(
                        note=note,
                        chunk_id=chunk_id,
                    )
                    for chunk_id in source_ids
                    if chunk_id in valid_source_ids
                ])

        except Exception:
            logger.exception(
                "Failed to save AI-generated notes."
            )

            return Response(
                {"error": "Unable to save generated notes."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # STEP 7: Return the saved note
        return Response(
            NoteSerializer(
                note,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )
