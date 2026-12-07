'use client';

import { useId, useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, Trash2, UploadCloud } from 'lucide-react';
import {
  deleteUploadedMediaIfManaged,
  uploadInvitationImage,
  type MediaSlot,
} from '@/lib/image-upload';

interface ImageUploadFieldProps {
  label: string;
  invitationId: string;
  slot: MediaSlot;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
}

export default function ImageUploadField({
  label,
  invitationId,
  slot,
  value,
  onChange,
  placeholder = 'https://...',
}: ImageUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file || uploading) return;
    setUploading(true);
    setErrorMsg(null);
    const previousUrl = value;

    try {
      const asset = await uploadInvitationImage({
        invitationId,
        slot,
        file,
      });
      onChange(asset.url);
      if (previousUrl && previousUrl !== asset.url) {
        void deleteUploadedMediaIfManaged(previousUrl);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar.'
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = () => {
    const previousUrl = value;
    onChange('');
    setErrorMsg(null);
    void deleteUploadedMediaIfManaged(previousUrl);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-xs font-medium text-stone-700">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setShowUrlInput((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 hover:text-stone-900"
        >
          <Link2 className="h-3 w-3" aria-hidden="true" />
          <span>{showUrlInput ? 'Tutup Input URL' : 'Atau tempel URL'}</span>
        </button>
      </div>

      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {value ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={label}
            className="h-16 w-16 shrink-0 rounded-lg border border-stone-200 bg-stone-100 object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-stone-800">
              {value.startsWith('/api/media/') ? 'Gambar Terunggah' : value}
            </p>
            <p className="text-[11px] text-stone-500">
              JPG, PNG, WebP (maks 5 MB)
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="h-3 w-3" aria-hidden="true" />
              )}
              Ganti
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={handleRemove}
              aria-label={`Hapus ${label}`}
              className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex w-full items-center justify-center gap-2.5 rounded-xl border border-dashed px-4 py-3.5 text-xs transition ${
            dragging
              ? 'border-stone-900 bg-stone-100 text-stone-900'
              : 'border-stone-300 bg-white text-stone-600 hover:border-stone-500 hover:bg-stone-50'
          } disabled:opacity-50`}
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-stone-700" aria-hidden="true" />
              <span>Mengompres &amp; mengunggah...</span>
            </>
          ) : (
            <>
              <ImagePlus className="h-4 w-4 text-stone-500" aria-hidden="true" />
              <span>Pilih atau seret gambar (JPG/PNG/WebP, maks 5 MB)</span>
            </>
          )}
        </button>
      )}

      {showUrlInput && (
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
        />
      )}

      {errorMsg && (
        <p className="text-[11px] text-red-600" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
