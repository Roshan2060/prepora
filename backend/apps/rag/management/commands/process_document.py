from django.core.management.base import BaseCommand

from apps.rag.services.pipeline import process_document


class Command(BaseCommand):
    help = "Process an uploaded PDF into RAG chunks and vectors"

    def add_arguments(self, parser):
        parser.add_argument("document_id", type=str)

    def handle(self, *args, **options):
        count = process_document(
            options["document_id"]
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully processed {count} chunks"
            )
        )