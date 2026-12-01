
import { useEffect, useState } from "react";
import {
  FileText,
  Upload,
  Trash2,
  LoaderCircle,
} from "lucide-react";

import {
  getDocuments,
  uploadDocument,
  deleteDocument,
} from "../../api/documents";

export default function DocumentManager({ subjectId }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function loadDocuments() {
    try {
      setLoading(true);
      setError("");

      const data = await getDocuments(subjectId);

      const items = Array.isArray(data)
        ? data
        : data.results ?? [];

      setDocuments(
        items.filter(
          (doc) => String(doc.subject) === String(subjectId)
        )
      );
    } catch (err) {
      console.error(err);
      setError("Failed to load documents.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDocuments();
  }, [subjectId]);

  async function handleUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF document.");
      event.target.value = "";
      return;
    }

    try {
      setUploading(true);
      setError("");

      await uploadDocument(subjectId, file);
      await loadDocuments();
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        "Document upload failed."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleDelete(documentId) {
    if (!window.confirm("Delete this document?")) return;

    try {
      await deleteDocument(documentId);
      await loadDocuments();
    } catch (err) {
      console.error(err);
      setError("Failed to delete document.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">
            Study documents
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Upload PDFs to build your knowledge base.
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">
          {uploading ? (
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
          ) : (
            <Upload size={17} />
          )}

          {uploading ? "Uploading..." : "Upload PDF"}

          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-zinc-500">
          <LoaderCircle
            size={18}
            className="animate-spin"
          />
          Loading documents...
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 p-12 text-center">
          <FileText
            size={28}
            className="mx-auto text-zinc-400"
          />

          <p className="mt-4 text-sm text-zinc-500">
            No documents uploaded yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between rounded-xl border border-zinc-200 p-4"
            >
              <div className="flex items-center gap-3">
                <FileText
                  size={20}
                  className="text-indigo-600"
                />

                <div>
                  <p className="font-medium text-zinc-900">
                    {doc.title}
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    Status: {doc.processing_status ?? doc.status ?? "Unknown"}
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleDelete(doc.id)}
                className="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                title="Delete document"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
