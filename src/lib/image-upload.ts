import { apiFetch } from '@/lib/api';

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;
export type MediaSlot =
  | 'cover'
  | 'groom'
  | 'bride'
  | 'story'
  | 'gallery'
  | 'qris'
  | 'general';

export interface UploadedMediaAsset {
  id: string;
  url: string;
  slot: string;
  mimeType: string;
  sizeBytes: number;
}

const ALLOWED_INPUT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Format gambar tidak dapat diproses.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Resizes and compresses a browser File into WebP (or JPEG fallback), keeping size <= 5 MB.
 */
async function compressImageForUpload(
  file: File,
  maxDimension = 1600
): Promise<{ mimeType: string; dataBase64: string }> {
  if (!ALLOWED_INPUT_TYPES.has(file.type)) {
    throw new Error('Gunakan file gambar berformat JPG, PNG, atau WebP.');
  }

  const img = await loadImageElement(file);
  const longest = Math.max(img.naturalWidth, img.naturalHeight, 1);
  const scale = longest > maxDimension ? maxDimension / longest : 1;
  const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const exportBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), type, quality)
    );

  let blob = await exportBlob('image/webp', 0.84);
  if (!blob) {
    blob = await exportBlob('image/jpeg', 0.86);
  }
  if (!blob) {
    throw new Error('Gagal mengonversi gambar.');
  }

  if (blob.size > MAX_IMAGE_UPLOAD_BYTES) {
    blob = await exportBlob('image/webp', 0.68);
  }
  if (!blob || blob.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Ukuran gambar melebihi batas maksimal 5 MB.');
  }

  const dataBase64 = await readBlobAsDataUrl(blob);
  return {
    mimeType: blob.type || 'image/webp',
    dataBase64,
  };
}

export async function uploadInvitationImage(params: {
  invitationId: string;
  slot: MediaSlot;
  file: File;
}): Promise<UploadedMediaAsset> {
  const { mimeType, dataBase64 } = await compressImageForUpload(params.file);

  const res = await apiFetch('/api/media/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      invitationId: params.invitationId,
      slot: params.slot,
      mimeType,
      dataBase64,
    }),
  });

  const payload = (await res.json().catch(() => null)) as {
    asset?: UploadedMediaAsset;
    error?: string;
  } | null;

  if (!res.ok || !payload?.asset) {
    throw new Error(payload?.error || 'Gagal mengunggah gambar.');
  }

  return payload.asset;
}

const MANAGED_MEDIA_PATH_RE =
  /^\/api\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

export async function deleteUploadedMediaIfManaged(
  url?: string | null
): Promise<void> {
  if (!url) return;
  const match = url.trim().match(MANAGED_MEDIA_PATH_RE);
  if (!match) return;

  try {
    await apiFetch(`/api/media/${encodeURIComponent(match[1])}`, {
      method: 'DELETE',
    });
  } catch {
    // Non-fatal cleanup failure
  }
}
