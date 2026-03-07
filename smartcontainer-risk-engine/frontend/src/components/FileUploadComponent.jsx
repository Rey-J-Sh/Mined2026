import React, { useCallback, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "react-toastify";

import { uploadDataset } from "../services/api.js";

const ACCEPT = {
  "text/csv": [".csv"],
  "application/vnd.ms-excel": [".xls"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"]
};

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "-";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let u = 0;
  while (size >= 1024 && u < units.length - 1) {
    size /= 1024;
    u += 1;
  }
  return `${size.toFixed(u === 0 ? 0 : 1)} ${units[u]}`;
}

export default function FileUploadComponent({ onUploaded }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const onDrop = useCallback((acceptedFiles) => {
    const f = acceptedFiles?.[0];
    if (!f) return;
    setSelectedFile(f);
    setUploadPct(0);
  }, []);

  const { getRootProps, getInputProps, isDragActive, fileRejections, open } =
    useDropzone({
      onDrop,
      multiple: false,
      accept: ACCEPT,
      maxSize: 25 * 1024 * 1024,
      noClick: true,
      noKeyboard: true
    });

  const rejectionMessage = useMemo(() => {
    if (!fileRejections?.length) return null;
    const r = fileRejections[0];
    const err = r?.errors?.[0];
    if (!err) return "File rejected.";
    if (err.code === "file-too-large") return "File too large (max 25MB).";
    if (err.code === "file-invalid-type")
      return "Invalid type. Upload CSV or Excel (.csv/.xls/.xlsx).";
    return err.message || "File rejected.";
  }, [fileRejections]);

  async function startUpload() {
    if (!selectedFile) {
      toast.error("Please select a CSV or Excel file first.");
      return;
    }
    setIsUploading(true);
    setUploadPct(0);
    toast.info("Processing with ML model… Large files may take a few minutes.", {
      autoClose: 8000
    });

    try {
      const resp = await uploadDataset(selectedFile, {
        onUploadProgress: (e) => {
          if (!e.total) return;
          const pct = Math.round((e.loaded / e.total) * 100);
          setUploadPct(Math.max(0, Math.min(100, pct)));
        }
      });
      toast.success("Upload complete. Predictions are ready.");
      onUploaded?.(resp.data);
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Upload failed. Please try again.";
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={[
          "card cursor-pointer border-dashed p-8 transition",
          isDragActive ? "border-blue-300 bg-blue-50" : "hover:bg-slate-50"
        ].join(" ")}
      >
        <input {...getInputProps()} />
        <div className="mx-auto max-w-xl text-center">
          <div className="text-lg font-semibold">Drag & drop your dataset</div>
          <div className="mt-1 text-sm text-slate-600">
            CSV or Excel files only. The backend will forward the dataset to the
            existing ML system and return prediction results.
          </div>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            <span>Max</span>
            <span className="rounded-full bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">
              25MB
            </span>
            <span>•</span>
            <span>.csv / .xls / .xlsx</span>
          </div>
          <div className="mt-4">
            <button
              type="button"
              className="btn-primary"
              onClick={() => open()}
              disabled={isUploading}
            >
              Browse file
            </button>
          </div>
        </div>
      </div>

      {rejectionMessage ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {rejectionMessage}
        </div>
      ) : null}

      <div className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold">Selected file</div>
            <div className="mt-0.5 text-sm text-slate-600">
              {selectedFile ? (
                <span className="font-medium text-slate-900">
                  {selectedFile.name}
                </span>
              ) : (
                "No file selected"
              )}{" "}
              {selectedFile ? (
                <span className="text-slate-500">
                  ({formatBytes(selectedFile.size)})
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="btn-ghost"
              type="button"
              onClick={() => {
                setSelectedFile(null);
                setUploadPct(0);
              }}
              disabled={isUploading}
            >
              Clear
            </button>
            <button
              className="btn-primary"
              type="button"
              onClick={startUpload}
              disabled={!selectedFile || isUploading}
            >
              {isUploading ? "Uploading…" : "Upload & Predict"}
            </button>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Upload progress</span>
            <span className="tabular-nums">{uploadPct}%</span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-blue-600 transition-all"
              style={{ width: `${uploadPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

