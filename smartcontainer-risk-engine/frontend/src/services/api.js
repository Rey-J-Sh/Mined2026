import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000
});

// ML prediction for large files can take several minutes on the server
const UPLOAD_TIMEOUT_MS = 600000; // 10 minutes

export function uploadDataset(file, { onUploadProgress } = {}) {
  const formData = new FormData();
  formData.append("file", file);

  return api.post("/upload_dataset", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: UPLOAD_TIMEOUT_MS,
    onUploadProgress
  });
}

export function fetchSummary() {
  return api.get("/summary");
}

export function fetchContainers({ limit = 10000, offset = 0 } = {}) {
  return api.get("/containers", { params: { limit, offset } });
}

export function fetchPredictions({ limit = 10000, offset = 0 } = {}) {
  return api.get("/predictions", { params: { limit, offset } });
}

