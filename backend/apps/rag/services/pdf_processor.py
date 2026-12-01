
import pymupdf
import pytesseract

from PIL import Image
from langchain_text_splitters import RecursiveCharacterTextSplitter


def extract_text_with_ocr(page):
    """
    Convert a PDF page to an image and extract text using OCR.
    """

    pix = page.get_pixmap(
        matrix=pymupdf.Matrix(2, 2),
        alpha=False
    )

    image = Image.frombytes(
        "RGB",
        (pix.width, pix.height),
        pix.samples
    )

    text = pytesseract.image_to_string(
        image,
        lang="eng"
    )

    return text.strip()


def extract_pdf_pages(file_path):
    """
    Extract text from PDF pages.

    1. Try normal text extraction.
    2. If no text is found, use OCR.
    3. Preserve original PDF page numbers.
    """

    pages = []

    with pymupdf.open(file_path) as pdf:
        total_pages = len(pdf)

        for page_number, page in enumerate(pdf, start=1):

            text = page.get_text("text").strip()

            if not text:
                print(
                    f"[OCR] Processing page "
                    f"{page_number}/{total_pages}"
                )

                text = extract_text_with_ocr(page)

            if text:
                pages.append({
                    "page": page_number,
                    "text": text,
                })

    return pages, total_pages


def split_into_chunks(pages):
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        separators=["\n\n", "\n", ". ", " ", ""],
    )

    chunks = []

    for page in pages:
        page_chunks = splitter.split_text(page["text"])

        for content in page_chunks:
            chunks.append({
                "content": content,
                "page_start": page["page"],
                "page_end": page["page"],
            })

    return chunks
