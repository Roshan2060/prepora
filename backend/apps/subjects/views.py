from django.shortcuts import render
from rest_framework.viewsets import ModelViewSet
from rest_framework.permissions import IsAuthenticated
from .models import Subject,Chapter,Topic
from .serializers import SubjectSearilizer,ChapterSerializer,TopicSerializer


# NOW here we will create the views 

class SubjectViewSet(ModelViewSet):
    serializer_class=SubjectSearilizer
    permission_classes=[IsAuthenticated]

    def get_queryset(self):
        return Subject.objects.filter(
            user=self.request.user
        )
    def perform_create(self, serializer):
        serializer.save(
            user=self.request.user
        )

class ChapterViewSet(ModelViewSet):
    serializer_class=ChapterSerializer
    permission_classes=[IsAuthenticated]

    def get_queryset(self):
        return Chapter.objects.filter(
            subject_user=self.request.user
        ).select_related('subject','source_document')

class TopicViewSet(ModelViewSet):
    serializer_class=TopicSerializer
    permission_classes=[IsAuthenticated]

    def get_queryset(self):
        return Topic.objects.filter(
            chapter_subject_user=self.request.user
        ).select_related(
            'chapter',
            'chapter_subject'
        )