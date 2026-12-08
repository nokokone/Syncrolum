/* eslint-disable no-useless-escape */
import { YoutubeTranscript } from 'youtube-transcript';
import type { SourceParser, ParsedDocumentResult } from './types';

export class YoutubeParser implements SourceParser {
  /**
   * Extrait l'identifiant unique à 11 caractères d'une URL YouTube standard ou raccourcie
   */
  public static extractVideoId(urlOrId: string): string | null {
    if (!urlOrId || typeof urlOrId !== 'string') return null;
    const str = urlOrId.trim();

    // Si déjà un ID de 11 caractères
    if (/^[a-zA-Z0-9_-]{11}$/.test(str)) {
      return str;
    }

    const regex =
      /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
    const match = str.match(regex);
    return match ? (match[1] ?? null) : null;
  }

  async parse(input: { url?: string | undefined }): Promise<ParsedDocumentResult> {
    if (!input.url) {
      throw new Error('URL YouTube requise');
    }

    const videoId = YoutubeParser.extractVideoId(input.url);
    if (!videoId) {
      throw new Error("Impossible d'extraire l'identifiant vidéo depuis l'URL fournie");
    }

    let transcripts: Array<{ text: string; duration: number; offset: number }> = [];

    try {
      // Tentative en français
      transcripts = await YoutubeTranscript.fetchTranscript(videoId, { lang: 'fr' });
    } catch {
      try {
        // Repli sur la langue par défaut de la vidéo
        transcripts = await YoutubeTranscript.fetchTranscript(videoId);
      } catch (err) {
        return {
          text: '',
          title: `YouTube Video ${videoId}`,
          needsReview: true,
          reviewReason: `Transcription YouTube indisponible ou désactivée pour cette vidéo (${err instanceof Error ? err.message : String(err)})`,
          metadata: { videoId, sourceUrl: input.url },
        };
      }
    }

    if (!transcripts || transcripts.length === 0) {
      return {
        text: '',
        title: `YouTube Video ${videoId}`,
        needsReview: true,
        reviewReason: 'Transcription YouTube vide',
        metadata: { videoId, sourceUrl: input.url },
      };
    }

    // Formatage avec horodatage structuré pour citation précise RAG
    const formattedBlocks = transcripts.map((item) => {
      const totalSec = Math.floor(item.offset / 1000);
      const minutes = Math.floor(totalSec / 60);
      const seconds = totalSec % 60;
      const timeStr = `[${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}]`;
      return `${timeStr} ${item.text.trim()}`;
    });

    const fullText = formattedBlocks.join('\n');

    return {
      text: fullText,
      title: `Transcription Vidéo YouTube (${videoId})`,
      metadata: {
        videoId,
        sourceUrl: input.url,
        segmentCount: transcripts.length,
      },
    };
  }
}
