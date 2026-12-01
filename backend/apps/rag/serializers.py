from rest_framework import serializers


class RAGSearchSerializer(serializers.Serializer):
    subject_id = serializers.UUIDField()
    query = serializers.CharField(
        max_length=2000,
        allow_blank=False
    )
    top_k = serializers.IntegerField(
        default=5,
        min_value=1,
        max_value=20
    )