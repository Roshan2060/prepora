from pathlib import Path
from rest_framework import serializers
from .models import Document


MAX_FILE_SIZE= 25*1024*1024 # 25 MB

class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields=[
            "id",
            "subject",
            "title",
            "file",
            "original_filename",
            "file_type",
            "file_size",
            "checksum",
            "page_count",
            "status",
            "error_message",
            "uploaded_at",
            "processed_at",
        ]
        read_only_fields=[
            "id",
            "original_filename",
            "file_type",
            "file_size",
            "checksum",
            "page_count",
            "status",
            "error_message",
            "uploaded_at",
            "processed_at",
        ]

    def validate_subject(self,subject):
        request = self.context['request']
        if subject.user_id != request.user.pk:
            raise serializers.ValidationError('You Cannot upload the document to this Subject')
        return subject
    
    def validate_file(self,file):
        if Path(file.name).suffix.lower()!='.pdf':
            raise serializers.ValidationError('Only Pdf are Supported Currently')

        if file.size >MAX_FILE_SIZE:
            raise serializers.ValidationError("File Size Cannot Exceed 25 MB")

        # here we will validate wether the file is valid pdf or not 

        position = file.tell()
        file.seek(0)
        header=file.read(5)
        file.seek(position)
        if header != b"%PDF-":
            raise serializers.ValidationError(
                "The uploaded file is not a valid PDF."
            )
        return file

    def create(self,validated_data):
        uploaded_file = validated_data['file']
        validated_data["original_filename"] = uploaded_file.name
        validated_data["file_type"] = "pdf"
        validated_data["file_size"] = uploaded_file.size
        validated_data["status"] = Document.ProcessingStatus.PENDING

        return super().create(validated_data)

    
       

