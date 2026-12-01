from rest_framework import serializers
from .models import Subject,Chapter,Topic

class SubjectSearilizer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields =[
            'id',
            'name',
            'description',
            'created_at',
            'updated_at'
        ]
        read_only_fields =[
            'id',
            'created_at',
            'updated_at'
        ]

class ChapterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Chapter
        fields=[
            'id',
            'subject',
            'source_document',
            'title',
            'chapter_number',
            'start_page',
            'end_page',
            'origin',
            'created_at'
        ]

        read_only_fields=[
            'id',
            'created_at'
        ]

    def validate_subject(self,subject):
        if subject.user_id != self.context["request"].user.pk:
            raise serializers.ValidationError("You cannot add chapter to this subject")
        return subject

    def validate_source_document(self,document):
        if document.user_id!=self.context['request'].user.pk:
            raise serializers.ValidationError("Invalid Source Document")
        return document

    def validate(self, attrs):
        subject =attrs.get(
            'subjects',
            getattr(self.instance,'subjects',None)
        )
        document = attrs.get(
            'source_document',
            getattr(self.instance,'source_document',None)
        )
        if document is not None and document.subject_id != subject.id:
            raise serializers.ValidationError({
                "source_document": "Document must belong to the selected subject."
            })

        start_page= attrs.get(
            'start_page',
            getattr(self.instance,'start_page',None)
        )

        end_page=attrs.get(
            'end_page',
            getattr(self.instance,'end_page',None)
        )
        if start_page is not None and end_page is not None:
            if end_page < start_page:
                raise serializers.ValidationError({
                    "end_page": "End page cannot be before start page."
                })

        return attrs
    

        

class TopicSerializer(serializers.ModelSerializer):
    class Meta:
        model=Topic
        fields=[
            "id",
            "chapter",
            "title",
            "position",
            "start_page",
            "end_page",
            "origin",
            "created_at",
        ]
        read_only_fields=[
            'id',
            'created_at'
        ]
    def validate_chapter(self, chapter):
        request = self.context["request"]

        if chapter.subject.user_id != request.user.pk:
            raise serializers.ValidationError(
            "You cannot create a topic in this chapter."
        )

        return chapter
    def validate(self, attrs):

        start_page=attrs.get(
            'start_page',
            getattr(self.instance,'start_page',None)
        )

        end_page=attrs.get(
            'end_page',
            getattr(self.instance,'end_page',None)
        )

        if start_page is not None and end_page is not None:
                    if end_page < start_page:
                        raise serializers.ValidationError({
                            "end_page": "End page cannot be before start page."
                        })

        return attrs
    
