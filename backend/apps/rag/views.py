from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.subjects.models import Subject
from .serializers import RAGSearchSerializer
from .services.retrieval import search_subject


class RAGSearchAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RAGSearchSerializer(
            data=request.data
        )
        serializer.is_valid(raise_exception=True)

        subject = get_object_or_404(
            Subject,
            id=serializer.validated_data["subject_id"],
            user=request.user
        )

        results = search_subject(
            subject=subject,
            query=serializer.validated_data["query"],
            top_k=serializer.validated_data["top_k"]
        )

        return Response({
            "subject_id": str(subject.id),
            "query": serializer.validated_data["query"],
            "total_results": len(results),
            "results": results
        })