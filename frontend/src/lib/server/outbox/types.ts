/**
 * Outbox event types. Add new variants here, then handle them in
 * backend/src/lib/outbox/dispatcher.ts.
 *
 * `kind` is a dotted "domain.event" string. The dispatcher looks up the
 * handler by exact match — no inheritance, no fallback dispatching.
 *
 * Each variant carries its own `payload` shape; runtime validation
 * happens in the dispatcher (the JSON column is opaque to Prisma).
 */

export type OutboxEvent =
  | NotificationPaymentReceivedEvent
  | EmailPaymentConfirmationEvent
  | EmailVerificationCodeEvent
  | EmailPasswordResetEvent
  | EmailContactLeadEvent
  | EmailTeamInvitationEvent
  | KnowledgeIngestionRequestedEvent;

/**
 * Syncrolum AI - Asynchronous knowledge document ingestion event.
 * Dispatched by /api/cron/outbox-drain to run chunking and pgvector embeddings.
 */
export interface KnowledgeIngestionRequestedEvent {
  kind: 'KNOWLEDGE_INGESTION_REQUESTED' | 'knowledge.ingestion_requested';
  payload: {
    documentId: string;
    organizationId: string;
    title: string;
    rawText: string;
    sourceType?: string;
    sourceUrl?: string | null;
    folderId?: string | null;
  };
}

/**
 * Syncrolum - emitted when an organization owner invites a teammate.
 * Payload carries everything the template needs so the dispatcher doesn't
 * re-query the DB (keeps the handler fast + decoupled from Organization).
 */
export interface EmailTeamInvitationEvent {
  kind: 'email.team_invitation';
  payload: {
    to: string;
    organizationName: string;
    inviterName: string;
    acceptUrl: string;
    expiresAt: string;
  };
}

/**
 * Syncrolum — emitted by the public /api/contact lead form. Consumed by
 * the email-queue cron; sends a raw HTML notification to CONTACT_RECIPIENT.
 */
export interface EmailContactLeadEvent {
  kind: 'email.contact_lead';
  payload: {
    to: string;
    subject: string;
    html: string;
  };
}

export interface NotificationPaymentReceivedEvent {
  kind: 'notification.payment_received';
  payload: {
    userId: string;
    orderId: string;
    amount: number;
    currency: string;
  };
}

export interface EmailPaymentConfirmationEvent {
  kind: 'email.payment_confirmation';
  payload: {
    to: string;
    orderId: string;
    amount: number;
    currency: string;
  };
}

/**
 * Phase 1 — emitted by signup + resend-verification routes; consumed by the
 * email-queue cron in Phase 5 (which calls verificationEmail() to render).
 */
export interface EmailVerificationCodeEvent {
  kind: 'email.verification_code';
  payload: {
    to: string;
    code: string;
    expiresAt: string;
  };
}

/**
 * Phase 1 — emitted by forgot-password route; consumed by the email-queue cron
 * in Phase 5 (which calls resetPasswordEmail() to render).
 */
export interface EmailPasswordResetEvent {
  kind: 'email.password_reset';
  payload: {
    to: string;
    code: string;
    expiresAt: string;
  };
}

export type OutboxEventKind = OutboxEvent['kind'];
