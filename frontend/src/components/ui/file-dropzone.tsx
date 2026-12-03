'use client';

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Hash,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface IngestedEvidenceFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  sha256: string;
  ingestedAt: string;
  file?: File;
}

const ACCEPTED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ACCEPTED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.csv', '.docx'];
const MAX_BYTES = 10 * 1024 * 1024; // 10MB

async function computeSha256Hex(file: File): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return 'webcrypto-unavailable';
}

function isAllowedFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const extMatch = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const mimeMatch = file.type ? ACCEPTED_MIME_TYPES.has(file.type) : extMatch;

  if (!extMatch && !mimeMatch) {
    return `Unsupported file format (${file.name}). Allowed: PDF, PNG, JPG, CSV, DOCX.`;
  }
  if (file.size > MAX_BYTES) {
    return `${file.name} exceeds 10MB institutional evidence limit.`;
  }
  if (file.size === 0) {
    return `${file.name} is empty (0 bytes).`;
  }
  return null;
}

export interface FileDropzoneProps {
  files: IngestedEvidenceFile[];
  onFilesAdded: (added: IngestedEvidenceFile[]) => void;
  onRemoveFile?: (id: string) => void;
  maxFiles?: number;
  label?: string;
  className?: string;
}

export function FileDropzone({
  files,
  onFilesAdded,
  onRemoveFile,
  maxFiles = 5,
  label = 'Upload KYC / Customs / Evidence Document',
  className,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHashing, setIsHashing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFileList = async (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    setError(null);

    if (files.length + incoming.length > maxFiles) {
      setError(`Maximum ${maxFiles} evidence attachments allowed per docket.`);
      return;
    }

    const candidates = Array.from(incoming);
    for (const file of candidates) {
      const validationErr = isAllowedFile(file);
      if (validationErr) {
        setError(validationErr);
        return;
      }
    }

    setIsHashing(true);
    try {
      const processed = await Promise.all(
        candidates.map(async (file): Promise<IngestedEvidenceFile> => {
          const sha256 = await computeSha256Hex(file);
          return {
            id: `EV-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            size: file.size,
            mimeType: file.type || 'application/octet-stream',
            sha256,
            ingestedAt: new Date().toISOString(),
            file,
          };
        })
      );
      onFilesAdded(processed);
    } catch {
      setError('Failed to compute WebCrypto SHA-256 digest for selected file.');
    } finally {
      setIsHashing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className={cn('space-y-3', className)}>
      <input
        ref={inputRef}
        type="file"
        multiple
        tabIndex={-1}
        aria-label={label}
        accept={ACCEPTED_EXTENSIONS.join(',')}
        className="sr-only"
        onChange={(e) => void processFileList(e.target.files)}
      />
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void processFileList(e.dataTransfer.files);
        }}
        className={cn(
          'rounded-xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer select-none',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          isDragging
            ? 'border-accent bg-accent/10'
            : 'border-line bg-surface/60 hover:border-accent/60 hover:bg-surface'
        )}
      >
        <div className="mx-auto mb-2.5 w-10 h-10 rounded-lg bg-panel border border-line flex items-center justify-center">
          <UploadCloud className="w-5 h-5 text-accent" strokeWidth={1.5} />
        </div>
        <p className="text-xs font-semibold text-fg">{label}</p>
        <p className="text-xs text-muted mt-1">
          {isHashing
            ? 'Computing live WebCrypto SHA-256 integrity hash...'
            : 'Drag & drop or press Enter/Space to browse (PDF, PNG, JPG, CSV, DOCX — max 10MB)'}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-tier1-crimson-border bg-tier1-crimson-bg px-3 py-2 text-xs text-tier-1"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </div>
      )}

      {files.length > 0 && (
        <ul className="space-y-2" aria-label="Hashed evidence attachments">
          {files.map((item) => (
            <li
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-line bg-panel px-3 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-fg truncate">{item.name}</span>
                    <span className="text-xs font-mono text-muted tabular-aml shrink-0">
                      {(item.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <CheckCircle2 className="w-3 h-3 text-tier-3 shrink-0" strokeWidth={1.5} />
                    <Hash className="w-3 h-3 text-muted shrink-0" strokeWidth={1.5} />
                    <code className="text-xs font-mono text-accent tabular-aml truncate max-w-[260px]">
                      SHA-256: {item.sha256.slice(0, 16)}...{item.sha256.slice(-8)}
                    </code>
                  </div>
                </div>
              </div>

              {onRemoveFile && (
                <button
                  type="button"
                  onClick={() => onRemoveFile(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-md text-muted hover:text-tier-1 hover:bg-tier1-crimson-bg transition-colors cursor-pointer self-end sm:self-auto"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
