declare module 'mammoth' {
  export interface MammothResult {
    value: string;
    messages: Array<{ type: string; message: string }>;
  }

  export function extractRawText(input: { buffer: Buffer }): Promise<MammothResult>;
}

declare module 'youtube-transcript' {
  export interface TranscriptResponse {
    text: string;
    duration: number;
    offset: number;
  }

  export class YoutubeTranscript {
    static fetchTranscript(
      videoId: string,
      config?: { lang?: string },
    ): Promise<TranscriptResponse[]>;
  }
}
