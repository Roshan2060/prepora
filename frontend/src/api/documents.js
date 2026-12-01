
import api from "./client";

// Get documents belonging to a subject
export async function getDocuments(subjectId) {
  const response = await api.get("/documents/", {
    params: { subject: subjectId },
  });

  return response.data;
}

// Upload a document
export async function uploadDocument(subjectId, file) {
  const formData = new FormData();

  formData.append("subject", subjectId);
  formData.append("file", file);
  formData.append("title", file.name);

  const response = await api.post(
    "/documents/",
    formData,
    {
      headers: {
        "Content-Type": undefined,
      },
      timeout: 120000,
    }
  );

  return response.data;
}

// Delete document
export async function deleteDocument(documentId) {
  const response = await api.delete(
    `/documents/${documentId}/`
  );

  return response.data;
}
