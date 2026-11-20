/**
 * Utilitaires pour le module Formations & Memberships
 */

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // suppression accents
      .replace(/[^a-z0-9]+/g, '-') // caractères non alphanumériques -> tirets
      .replace(/^-+|-+$/g, '') // nettoyage début/fin
      .slice(0, 60) || 'cours'
  );
}

export function parseVideoEmbedUrl(
  provider: string,
  url: string | null | undefined,
): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  if (provider === 'YOUTUBE') {
    // Ex: https://www.youtube.com/watch?v=dQw4w9WgXcQ ou https://youtu.be/dQw4w9WgXcQ
    const match = trimmed.match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/,
    );
    if (match && match[1]) {
      return `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0&modestbranding=1`;
    }
    return trimmed;
  }

  if (provider === 'VIMEO') {
    // Ex: https://vimeo.com/123456789
    const match = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (match && match[1]) {
      return `https://player.vimeo.com/video/${match[1]}?badge=0&autopause=0`;
    }
    return trimmed;
  }

  return trimmed;
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0 min';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m < 60) {
    return s > 0 ? `${m}m ${s}s` : `${m} min`;
  }
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
}
