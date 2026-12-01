# Prepora

**Learn smarter. Prepare better. Achieve more.**

Prepora is an AI-powered learning and examination preparation platform that transforms traditional educational materials into interactive, personalized learning experiences using Retrieval-Augmented Generation (RAG).

## Overview

Prepora enables students to upload study materials, interact with an AI tutor, generate structured notes, practice quizzes and monitor their learning progress.

The long-term vision is to build a comprehensive educational platform for academic learning and competitive entrance examination preparation.

## Features

- User registration and JWT authentication
- Email verification
- Subject, chapter and topic management
- PDF document upload and processing
- Optical Character Recognition (OCR)
- Semantic search and document retrieval
- AI tutor with streaming responses
- Source-based citations
- AI-generated study notes
- Manual notes management
- AI-generated quizzes
- Multiple-choice, true/false and short-answer questions
- Quiz history and performance review

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Django, Django REST Framework |
| Authentication | SimpleJWT |
| Database | SQLite |
| Large Language Model | Groq |
| Embedding Model | Sentence Transformers |
| Vector Search | FAISS |
| Document Processing | PyMuPDF |
| OCR | Tesseract, PyTesseract |
| Email Service | Resend |

## System Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[Django REST API]
    B --> C[Authentication]
    B --> D[SQLite Database]
    B --> E[RAG Pipeline]
    B --> F[Notes and Quizzes]
    E --> G[Document Processing]
    G --> H[Text Chunking]
    H --> I[Sentence Transformers]
    I --> J[FAISS Vector Store]
    E --> K[Context Retrieval]
    J --> K
    K --> L[Groq LLM]
    L --> M[AI Response with Citations]
    M --> A
```

## RAG Pipeline

Prepora uses Retrieval-Augmented Generation to generate responses grounded in uploaded educational documents.

1. Upload educational documents.
2. Extract text using PDF processing and OCR.
3. Divide extracted text into smaller chunks.
4. Generate semantic vector embeddings.
5. Store embeddings in FAISS indexes.
6. Retrieve relevant chunks based on user queries.
7. Generate context-aware responses using the LLM.
8. Return responses with source citations.

## Project Structure

```text
prepora/
├── backend/
│   ├── apps/
│   │   ├── accounts/
│   │   ├── subjects/
│   │   ├── documents/
│   │   ├── rag/
│   │   ├── conversations/
│   │   ├── notes/
│   │   ├── quizzes/
│   │   └── progress/
│   ├── config/
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── pages/
│   ├── package.json
│   └── package-lock.json
├── .gitignore
└── README.md
```

## Local Development

### Prerequisites

- Python 3.13
- Node.js and npm
- Git
- Tesseract OCR
- Groq API key
- Resend API key for email verification

### Backend Setup

```bash
cd backend

python3 -m venv .venv
source .venv/bin/activate

python -m pip install -r requirements.txt

cp .env.example .env
```

Configure the environment variables in `.env`, including a newly generated Django secret key and the required API credentials.

```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The backend runs at:

`http://127.0.0.1:8000`

### Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

The frontend runs at:

`http://localhost:5173`

### OCR Installation

macOS:

```bash
brew install tesseract
```

Ubuntu:

```bash
sudo apt install tesseract-ocr
```

## Security

Sensitive credentials are managed through environment variables.

The following are excluded from version control:

- Environment variables and API credentials
- Local databases
- Uploaded user documents
- Generated FAISS indexes
- Python virtual environments
- JavaScript dependencies
- Generated build files

## Development Roadmap

### Phase 1 — AI Learning Platform

- [x] Authentication and email verification
- [x] Document management
- [x] RAG pipeline
- [x] AI tutor
- [x] AI-generated notes
- [x] AI-generated quizzes

### Phase 2 — Platform Improvements

- [ ] Public landing page
- [ ] About page
- [ ] Complete Prepora branding
- [ ] Responsive UI improvements
- [ ] Enhanced student performance analytics
- [ ] Production deployment

### Phase 3 — Entrance Preparation

- [ ] Engineering entrance preparation
- [ ] Medical entrance preparation
- [ ] CSIT entrance preparation
- [ ] Structured learning modules
- [ ] Centralized question bank
- [ ] Full-length mock examinations
- [ ] Examination performance analytics

### Phase 4 — Commercialization

- [ ] Premium subscription plans
- [ ] Digital study materials
- [ ] Printed educational resources
- [ ] Payment verification
- [ ] Automated payment integration
- [ ] Personalized learning recommendations

## Project Status

**Version:** 0.1.0

**Status:** Under active development.

The current version focuses on the core AI-powered learning experience. Entrance preparation and commercial features are planned for future releases.

## Vision

To make quality education, intelligent learning and competitive examination preparation more accessible through technology.

## License

Proprietary software. All rights reserved.