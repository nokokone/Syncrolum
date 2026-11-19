export interface ParsedDocumentResult {
  text: string;
  title?: string | undefined;
  needsReview?: boolean | undefined;
  reviewReason?: string | undefined;
  metadata?: Record<string, unknown> | undefined;
}

export interface SourceParser {
  parse(input: {
    buffer?: Buffer | undefined;
    url?: string | undefined;
    filename?: string | undefined;
    options?: Record<string, unknown> | undefined;
  }): Promise<ParsedDocumentResult>;
}
