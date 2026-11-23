import { randomUUID } from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { sanitizeFilename } from '@/lib/server/upload/sanitize-filename';
import { verifyMagicBytes } from '@/lib/server/upload/sniff';
import { uploadBuffer } from '@/lib/server/upload/cloudinary-client';

export type MediaAssetKind = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'OTHER';

const DANGEROUS_EXTENSIONS = new Set([
  '.exe',
  '.bat',
  '.cmd',
  '.sh',
  '.php',
  '.phtml',
  '.pl',
  '.cgi',
  '.py',
  '.jsp',
  '.asp',
  '.aspx',
  '.dll',
  '.scr',
  '.vbs',
  '.js',
  '.mjs',
  '.jar',
  '.msi',
  '.com',
  '.ps1',
]);

export function categorizeMimeType(mime: string): MediaAssetKind {
  const lower = mime.toLowerCase();
  if (lower.startsWith('image/')) return 'IMAGE';
  if (lower.startsWith('video/')) return 'VIDEO';
  if (lower.startsWith('audio/')) return 'AUDIO';
  if (
    lower.startsWith('text/') ||
    lower.includes('pdf') ||
    lower.includes('document') ||
    lower.includes('sheet') ||
    lower.includes('presentation') ||
    lower.includes('msword') ||
    lower.includes('excel') ||
    lower.includes('powerpoint')
  ) {
    return 'DOCUMENT';
  }
  return 'OTHER';
}

export function assertSafeFile(filename: string, mime: string, buffer: Buffer): void {
  const ext = path.extname(filename).toLowerCase();
  if (DANGEROUS_EXTENSIONS.has(ext)) {
    throw new Error(`Extension de fichier non autorisée : ${ext}`);
  }

  // Sniff magic bytes if it's one of the supported sniffed formats
  const verified = verifyMagicBytes(buffer, mime);
  if (!verified) {
    throw new Error('Le contenu du fichier ne correspond pas au type MIME déclaré.');
  }

  // Prevent SVG scripts / malicious SVG
  if (mime === 'image/svg+xml') {
    const text = buffer.toString('utf8').toLowerCase();
    if (
      text.includes('<script') ||
      text.includes('javascript:') ||
      text.includes('onload=') ||
      text.includes('onerror=') ||
      text.includes('onclick=')
    ) {
      throw new Error('Fichier SVG rejeté pour des raisons de sécurité (script détecté).');
    }
  }
}

export interface StoredMediaResult {
  url: string;
  storageKey: string;
  sizeBytes: number;
  mimeType: string;
  name: string;
  originalName: string;
  kind: MediaAssetKind;
}

export async function storeMediaBuffer({
  buffer,
  filename,
  mimeType,
  organizationId,
}: {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  organizationId: string;
}): Promise<StoredMediaResult> {
  const cleanOriginalName = sanitizeFilename(filename);
  assertSafeFile(cleanOriginalName, mimeType, buffer);

  const kind = categorizeMimeType(mimeType);
  const ext = path.extname(cleanOriginalName);
  const baseName = path.basename(cleanOriginalName, ext);
  const fileUuid = randomUUID();
  const storageKey = `${organizationId}/${fileUuid}_${cleanOriginalName}`;

  // Check if Cloudinary is configured
  const hasCloudinary = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );

  if (hasCloudinary) {
    try {
      const uploadRes = await uploadBuffer(
        `${organizationId}/${fileUuid}`,
        buffer,
        mimeType,
      );
      return {
        url: uploadRes.secureUrl,
        storageKey: uploadRes.publicId,
        sizeBytes: uploadRes.bytes,
        mimeType,
        name: baseName,
        originalName: cleanOriginalName,
        kind,
      };
    } catch {
      // Fallback to local storage if Cloudinary fails
    }
  }

  // Local filesystem storage fallback (always available and persistent in dev / self-host)
  const localDir = path.join(process.cwd(), 'public', 'uploads', 'media', organizationId);
  await fs.mkdir(localDir, { recursive: true });

  const safeStorageFilename = `${fileUuid}${ext}`;
  const localFilePath = path.join(localDir, safeStorageFilename);
  await fs.writeFile(localFilePath, buffer);

  const url = `/uploads/media/${organizationId}/${safeStorageFilename}`;

  return {
    url,
    storageKey,
    sizeBytes: buffer.length,
    mimeType,
    name: baseName,
    originalName: cleanOriginalName,
    kind,
  };
}
