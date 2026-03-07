import React from "react";
import { useNavigate } from "react-router-dom";

import FileUploadComponent from "../components/FileUploadComponent.jsx";

export default function UploadPage() {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="card p-6">
        <div className="text-xl font-semibold">Dataset upload</div>
        <div className="mt-1 text-sm text-slate-600">
          Upload a container shipment dataset. After processing, you'll be taken
          to the dashboard to explore results.
        </div>
      </div>

      <FileUploadComponent
        onUploaded={(data) => {
          try {
            localStorage.setItem("sc_last_upload", JSON.stringify(data?.summary || {}));
            localStorage.setItem("sc_last_filename", data?.filename || "");
          } catch {
            // ignore storage failures
          }
          navigate("/dashboard");
        }}
      />
    </div>
  );
}

