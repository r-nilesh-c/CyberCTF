import { useState } from "react";
import { supabase } from "../lib/supabase";

export const useFileDownload = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const downloadFile = async (filePath, fileName) => {
    try {
      setLoading(true);
      setError(null);

      // Check if this is already a full URL (for external files)
      if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
        // External URL - open in new tab
        window.open(filePath, "_blank");
        return;
      }

      // For demo purposes, map the database file paths to actual public files
      const fileMapping = {
        "ctf-challenges/reverse/reverse_me.png": "/challenge_binary.txt",
        "ctf-challenges/reverse/reverse_readme.txt": "/readme.txt",
        "ctf-challenges/forensics/network_traffic.png": "/network_capture.txt",
      };

      // Check if we have a mapped file
      const mappedPath = fileMapping[filePath];
      if (mappedPath) {
        // Create a download link for the public file
        const link = document.createElement("a");
        link.href = mappedPath;
        link.download = fileName || mappedPath.split("/").pop();
        link.target = "_blank";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      // For Supabase Storage files, generate a signed URL
      const { data, error: downloadError } = await supabase.storage
        .from("ctf-challenges")
        .createSignedUrl(filePath, 3600); // 1 hour expiry

      if (downloadError) {
        throw downloadError;
      }

      if (!data?.signedUrl) {
        throw new Error("Failed to generate download URL");
      }

      // Create a temporary link to trigger download
      const link = document.createElement("a");
      link.href = data.signedUrl;
      link.download = fileName || filePath.split("/").pop();
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("File download error:", err);
      setError(err.message || "Failed to download file");

      // Fallback: try to open the original URL as-is
      try {
        const link = document.createElement("a");
        link.href = filePath;
        link.download = fileName || filePath.split("/").pop();
        link.target = "_blank";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (fallbackError) {
        console.error("Fallback download failed:", fallbackError);
      }
    } finally {
      setLoading(false);
    }
  };

  return {
    downloadFile,
    loading,
    error,
  };
};
