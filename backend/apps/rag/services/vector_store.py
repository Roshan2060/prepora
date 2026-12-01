import json
import shutil
import uuid

from pathlib import Path

import faiss
import numpy as np

from django.conf import settings


INDEX_ROOT = Path(settings.BASE_DIR) / "faiss_indexes"


def index_directory(document_id):
    return INDEX_ROOT / str(document_id)


def save_index(document_id, embeddings, chunk_ids):
    embeddings = np.asarray(
        embeddings,
        dtype="float32"
    )

    if embeddings.ndim != 2:
        raise ValueError("Embeddings must be a 2D array")

    if len(embeddings) != len(chunk_ids):
        raise ValueError("Embedding count and chunk count differ")

    if len(embeddings) == 0:
        raise ValueError("Cannot create an empty index")

    index = faiss.IndexFlatIP(embeddings.shape[1])
    index.add(np.ascontiguousarray(embeddings))

    directory = index_directory(document_id)
    directory.mkdir(parents=True, exist_ok=True)

    # Publish a versioned index and mapping together.
    version = uuid.uuid4().hex

    faiss.write_index(
        index,
        str(directory / f"{version}.faiss")
    )

    (directory / f"{version}.json").write_text(
        json.dumps([str(chunk_id) for chunk_id in chunk_ids])
    )

    # The manifest is replaced last.
    manifest = directory / "current"
    temporary = directory / f"{version}.tmp"
    temporary.write_text(version)
    temporary.replace(manifest)


def search_index(document_id, query_embedding, top_k=5):
    directory = index_directory(document_id)
    manifest = directory / "current"

    if not manifest.exists():
        return []

    version = manifest.read_text().strip()

    index_path = directory / f"{version}.faiss"
    mapping_path = directory / f"{version}.json"

    if not index_path.exists() or not mapping_path.exists():
        return []

    # Only load indexes created by our trusted backend.
    index = faiss.read_index(str(index_path))
    chunk_ids = json.loads(mapping_path.read_text())

    if index.ntotal != len(chunk_ids):
        raise ValueError("Index and chunk mapping mismatch")

    query_embedding = np.asarray(
        query_embedding,
        dtype="float32"
    ).reshape(1, -1)

    if query_embedding.shape[1] != index.d:
        raise ValueError("Embedding dimension mismatch")

    scores, positions = index.search(
        query_embedding,
        min(top_k, index.ntotal)
    )

    return [
        {
            "chunk_id": chunk_ids[int(position)],
            "score": float(score),
        }
        for score, position in zip(scores[0], positions[0])
        if position >= 0
    ]


def delete_index(document_id):
    directory = index_directory(document_id)

    if directory.exists():
        shutil.rmtree(directory)