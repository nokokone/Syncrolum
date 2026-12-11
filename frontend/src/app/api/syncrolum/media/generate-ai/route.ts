export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { requireUserAndOrg, jsonError } from '@/app/api/syncrolum/_helpers';
import { storeMediaBuffer } from '@/lib/server/media/storage';

const generateAiSchema = z.object({
  prompt: z.string().trim().min(3, 'Le prompt doit contenir au moins 3 caractères').max(1000),
  style: z
    .enum(['realistic', '3d', 'minimalist', 'watercolor', 'corporate', 'digital-art'])
    .default('realistic'),
  aspect: z.enum(['1:1', '16:9', '9:16']).default('1:1'),
  folderId: z.string().nullable().optional(),
});

function getDimensions(aspect: '1:1' | '16:9' | '9:16'): { width: number; height: number } {
  switch (aspect) {
    case '16:9':
      return { width: 1280, height: 720 };
    case '9:16':
      return { width: 720, height: 1280 };
    case '1:1':
    default:
      return { width: 1024, height: 1024 };
  }
}

function buildEnhancedPrompt(prompt: string, style: string): string {
  const styleKeywords: Record<string, string> = {
    realistic:
      'ultra-realistic, high resolution photography, clean studio lighting, 8k, photorealistic',
    '3d': '3D render, octane render, smooth textures, vibrant modern lighting, cinema4d style',
    minimalist: 'clean minimalist composition, subtle elegant colors, modern design aesthetic',
    watercolor: 'artistic watercolor painting, gentle brush strokes, pastel color palette',
    corporate:
      'professional business atmosphere, modern office, executive leadership, crisp lighting',
    'digital-art': 'digital concept art, high detail, sharp focus, vibrant cinematic illustration',
  };

  const enhancement = styleKeywords[style] || 'professional quality, high resolution';
  return `${prompt}, ${enhancement}`;
}

function generateSvgFallback(prompt: string, width: number, height: number): Buffer {
  const safeText = prompt.replace(/[<>&"']/g, ' ').slice(0, 80);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0f766e" />
        <stop offset="50%" stop-color="#0d9488" />
        <stop offset="100%" stop-color="#059669" />
      </linearGradient>
      <filter id="shadow">
        <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000" flood-opacity="0.3" />
      </filter>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#grad)" />
    <circle cx="${width * 0.85}" cy="${height * 0.15}" r="${Math.min(width, height) * 0.3}" fill="#ffffff" fill-opacity="0.08" />
    <circle cx="${width * 0.15}" cy="${height * 0.85}" r="${Math.min(width, height) * 0.4}" fill="#ffffff" fill-opacity="0.05" />
    <g filter="url(#shadow)">
      <rect x="${width * 0.08}" y="${height * 0.35}" width="${width * 0.84}" height="${height * 0.3}" rx="16" fill="#ffffff" fill-opacity="0.12" stroke="#ffffff" stroke-opacity="0.25" stroke-width="2" />
      <text x="${width / 2}" y="${height * 0.48}" font-family="system-ui, sans-serif" font-size="${Math.max(20, Math.floor(width / 32))}" font-weight="700" fill="#ffffff" text-anchor="middle">
        SYNCROLUM AI
      </text>
      <text x="${width / 2}" y="${height * 0.54}" font-family="system-ui, sans-serif" font-size="${Math.max(14, Math.floor(width / 50))}" font-weight="400" fill="#ccfbf1" text-anchor="middle">
        "${safeText}"
      </text>
    </g>
  </svg>`;
  return Buffer.from(svg, 'utf-8');
}

export async function POST(req: NextRequest) {
  const auth = await requireUserAndOrg(req);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('INVALID_JSON', 400, 'Corps JSON invalide');
  }

  const parsed = generateAiSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'VALIDATION_ERROR',
      400,
      parsed.error.issues[0]?.message || 'Données invalides',
    );
  }

  const { prompt, style, aspect, folderId } = parsed.data;

  // Validate folderId
  if (folderId) {
    const targetFolder = await prisma.mediaFolder.findFirst({
      where: { id: folderId, organizationId: auth.organizationId, deletedAt: null },
    });
    if (!targetFolder) {
      return jsonError('FOLDER_NOT_FOUND', 404, 'Dossier introuvable');
    }
  }

  const { width, height } = getDimensions(aspect);
  const enhancedPrompt = buildEnhancedPrompt(prompt, style);

  let imageBuffer: Buffer;
  let mimeType = 'image/jpeg';
  let filename = `ia_${Date.now()}.jpg`;

  try {
    const encodedPrompt = encodeURIComponent(enhancedPrompt);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true&seed=${Math.floor(Math.random() * 100000)}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    const res = await fetch(pollinationsUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SyncrolumMediaStudio/2.0',
      },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      imageBuffer = Buffer.from(await res.arrayBuffer());
      mimeType = res.headers.get('content-type') || 'image/jpeg';
    } else {
      throw new Error(`External generator returned ${res.status}`);
    }
  } catch {
    // Elegant high-res vector banner fallback if external AI provider is unreachable
    imageBuffer = generateSvgFallback(prompt, width, height);
    mimeType = 'image/svg+xml';
    filename = `ia_${Date.now()}.svg`;
  }

  try {
    const stored = await storeMediaBuffer({
      buffer: imageBuffer,
      filename,
      mimeType,
      organizationId: auth.organizationId,
    });

    const asset = await prisma.mediaAsset.create({
      data: {
        organizationId: auth.organizationId,
        folderId: folderId || null,
        name: `IA - ${prompt.slice(0, 40)}`,
        originalName: filename,
        url: stored.url,
        storageKey: stored.storageKey,
        mimeType: stored.mimeType,
        kind: stored.kind,
        sizeBytes: stored.sizeBytes,
        width,
        height,
        source: 'AI_GENERATED',
        altText: prompt,
        tagsJson: ['ia', style, aspect],
        createdByUserId: auth.userId,
      },
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err: any) {
    return jsonError(
      'STORAGE_ERROR',
      500,
      err?.message || 'Erreur lors de la sauvegarde du média généré',
    );
  }
}
