"use client";

import { useState, useRef, useCallback, DragEvent, ChangeEvent } from "react";
import type { FileEntry, AcceptedMimeType, FileTypeInfo } from "@/types";
import styles from "./FileUpload.module.css";

// ── Constants ─────────────────────────────────────────────────────────────────
const ACCEPTED_TYPES: Record<AcceptedMimeType, FileTypeInfo> = {
  "application/pdf": { label: "PDF", ext: ".pdf" },
  "application/vnd.ms-powerpoint": { label: "PPT", ext: ".ppt" },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
    label: "PPTX",
    ext: ".pptx",
  },
  "image/jpeg": { label: "JPG", ext: ".jpg" },
  "image/png": { label: "PNG", ext: ".png" },
  "image/webp": { label: "WEBP", ext: ".webp" },
};

const ACCEPT_STRING = Object.keys(ACCEPTED_TYPES).join(",");
const MAX_FILE_SIZE_MB = 20;

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateFile(file: File): string | null {
  if (!Object.keys(ACCEPTED_TYPES).includes(file.type)) {
    return `"${file.name}" is not a supported file type.`;
  }
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    return `"${file.name}" exceeds the ${MAX_FILE_SIZE_MB} MB limit.`;
  }
  return null;
}

// ── Sub-components ────────────────────────────────────────────────────────────
function PdfIcon() {
  return (
    <svg className={styles.fileIcon} viewBox="0 0 24 24" fill="none">
      <path
        d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M9 13h1.5a1 1 0 010 2H9v-4h1.5a1 1 0 010 2"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M15 11v4m0-4h-1.5a1 1 0 000 2H15"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SlideIcon() {
  return (
    <svg className={styles.fileIcon} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="4" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 22h4M12 18v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 9l4 2.5L10 14V9z" fill="currentColor" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg className={styles.fileIcon} viewBox="0 0 24 24" fill="none">
      <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
      <path
        d="M3 15l5-5 4 4 3-3 6 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FileTypeIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith("image/")) return <ImageIcon />;
  if (mimeType.includes("pdf")) return <PdfIcon />;
  return <SlideIcon />;
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface FileUploadProps {
  onFilesReady?: (files: File[]) => void;
  onGenerate?: (files: File[]) => void;
  isLoading?: boolean;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function FileUpload({ onFilesReady, onGenerate, isLoading }: FileUploadProps) {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback(
    (incoming: File[]) => {
      setError("");
      const valid: FileEntry[] = [];

      for (const f of incoming) {
        const err = validateFile(f);
        if (err) {
          setError(err);
          continue;
        }
        valid.push({
          id: crypto.randomUUID(),
          file: f,
          preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : null,
        });
      }

      setFiles((prev) => {
        const updated = [...prev, ...valid];
        onFilesReady?.(updated.map((e) => e.file));
        return updated;
      });
    },
    [onFilesReady]
  );

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(Array.from(e.target.files));
  };

  const removeFile = (id: string) => {
    setFiles((prev) => {
      const updated = prev.filter((f) => f.id !== id);
      onFilesReady?.(updated.map((e) => e.file));
      return updated;
    });
  };

  const handleGenerate = () => {
    onGenerate?.(files.map((e) => e.file));
  };

  return (
    <div className={styles.wrapper}>
      <span className={styles.sectionLabel}>Upload Study Material</span>

      {/* ── Drop Zone ── */}
      <div
        className={`${styles.dropZone} ${dragging ? styles.dragging : ""} ${isLoading ? styles.disabled : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isLoading) setDragging(true);
        }}
        onDragLeave={() => !isLoading && setDragging(false)}
        onDrop={isLoading ? undefined : handleDrop}
        onClick={() => !isLoading && inputRef.current?.click()}
        role="button"
        tabIndex={isLoading ? -1 : 0}
        aria-label={isLoading ? "Uploading" : "Upload files"}
        onKeyDown={(e) => !isLoading && e.key === "Enter" && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_STRING}
          multiple
          style={{ display: "none" }}
          onChange={handleInputChange}
          disabled={isLoading}
        />

        <div className={styles.uploadIconWrap}>
          <svg className={styles.uploadIcon} viewBox="0 0 24 24" fill="none">
            <path
              d="M12 16V8M12 8l-3.5 3.5M12 8l3.5 3.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4 17a4 4 0 01-.5-7.96A6 6 0 1117 13.5h1a3 3 0 010 6H6"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <p className={styles.dropTitle}>Drop your files here</p>
        <p className={styles.dropSub}>Supports PDF, PowerPoint, and images up to {MAX_FILE_SIZE_MB} MB</p>

        <button
          className={styles.browseBtn}
          onClick={(e) => {
            e.stopPropagation();
            if (!isLoading) inputRef.current?.click();
          }}
          type="button"
          disabled={isLoading}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
          </svg>
          Browse Files
        </button>

        <div className={styles.typeTags}>
          {["PDF", "PPT", "PPTX", "JPG", "PNG", "WEBP"].map((t) => (
            <span key={t} className={styles.typeTag}>
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className={styles.errorMsg} role="alert">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          {error}
        </div>
      )}

      {/* ── File List ── */}
      {files.length > 0 && (
        <>
          <div className={styles.fileList}>
            {files.map(({ file, id, preview }) => (
              <div key={id} className={styles.fileItem}>
                {preview ? (
                  <img src={preview} alt={file.name} className={styles.fileThumbnail} />
                ) : (
                  <div className={styles.fileIconWrap}>
                    <FileTypeIcon mimeType={file.type} />
                  </div>
                )}

                <div className={styles.fileInfo}>
                  <p className={styles.fileName}>{file.name}</p>
                  <p className={styles.fileMeta}>
                    {ACCEPTED_TYPES[file.type as AcceptedMimeType]?.label ?? "File"} ·{" "}
                    {formatBytes(file.size)}
                  </p>
                </div>

                <button
                  className={styles.removeBtn}
                  onClick={() => removeFile(id)}
                  type="button"
                  aria-label={`Remove ${file.name}`}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          <div className={styles.uploadCta}>
            <p className={styles.fileCount}>
              <span>{files.length}</span> file{files.length !== 1 ? "s" : ""} ready
            </p>
            <button
              className={styles.generateBtn}
              onClick={handleGenerate}
              type="button"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    className={styles.spinner}
                  >
                    <path d="M21 12a9 9 0 11-6.219-8.56" />
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                  </svg>
                  Generate Quiz
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}