export type IntegrationProvider =
  | 'SYNCROLUM_CRM'
  | 'SYNCROLUM_PAYMENTS'
  | 'SYNCROLUM_AUTOMATIONS'
  | 'SYNCROLUM_SITES'
  | 'SYNCROLUM_MEMBERSHIPS'
  | 'SYNCROLUM_MLM'
  | 'WEBHOOK'
  | 'REST_API'
  | 'GOOGLE_ANALYTICS'
  | 'GTM'
  | 'META_PIXEL'
  | 'WHATSAPP';

export type IntegrationCategory = 'NATIVE' | 'EXTERNAL';

export type IntegrationStatus = 'CONNECTED' | 'DISCONNECTED' | 'ERROR';

export interface CRMIntegrationConfig {
  autoTag?: string | undefined;
  defaultStage?: ('LEAD' | 'PROSPECT' | 'CUSTOMER') | undefined;
  notifyEmail?: string | undefined;
  createDeal?: boolean | undefined;
  dealPipelineId?: string | undefined;
  dealStageId?: string | undefined;
  fieldMapping?: Record<string, string> | undefined;
}

export interface PaymentsIntegrationConfig {
  defaultCurrency?: ('XOF' | 'EUR' | 'USD') | undefined;
  allowedGateways?: Array<'BICTORYS' | 'SASPAY' | 'STRIPE' | 'PAYPAL'> | undefined;
  defaultProductId?: string | undefined;
  successRedirectUrl?: string | undefined;
  cancelRedirectUrl?: string | undefined;
  requireBillingAddress?: boolean | undefined;
}

export interface AutomationsIntegrationConfig {
  triggerWorkflowId?: string | undefined;
  eventName?: string | undefined;
  propagateTags?: boolean | undefined;
}

export interface MembershipsIntegrationConfig {
  communityId?: string | undefined;
  courseId?: string | undefined;
  autoEnroll?: boolean | undefined;
}

export interface MlmIntegrationConfig {
  defaultSponsorId?: string | undefined;
  sponsorQueryParam?: string | undefined;
  autoDistribute?: boolean | undefined;
}

export interface WebhookIntegrationConfig {
  url: string;
  method?: ('POST' | 'PUT') | undefined;
  customHeaders?: Record<string, string> | undefined;
  sendAuthToken?: boolean | undefined;
  retryOnFailure?: boolean | undefined;
  timeoutMs?: number | undefined;
}

export interface RestApiIntegrationConfig {
  baseUrl: string;
  authType?: ('BEARER' | 'API_KEY' | 'BASIC' | 'NONE') | undefined;
  headerName?: string | undefined;
  defaultHeaders?: Record<string, string> | undefined;
}

export interface GoogleAnalyticsConfig {
  measurementId: string; // e.g. G-XXXXXXXXXX
  anonymizeIp?: boolean | undefined;
}

export interface GtmConfig {
  containerId: string; // e.g. GTM-XXXXXXX
}

export interface MetaPixelConfig {
  pixelId: string; // e.g. 123456789012345
  trackPageView?: boolean | undefined;
}

export interface WhatsAppConfig {
  phoneNumber: string; // E.164, e.g. +2250700000000
  defaultMessage?: string | undefined;
  buttonLabel?: string | undefined;
  position?: ('bottom-right' | 'bottom-left') | undefined;
}

export type AnyIntegrationConfig =
  | CRMIntegrationConfig
  | PaymentsIntegrationConfig
  | AutomationsIntegrationConfig
  | MembershipsIntegrationConfig
  | MlmIntegrationConfig
  | WebhookIntegrationConfig
  | RestApiIntegrationConfig
  | GoogleAnalyticsConfig
  | GtmConfig
  | MetaPixelConfig
  | WhatsAppConfig
  | Record<string, unknown>;

export interface AIStudioIntegrationDTO {
  id: string;
  projectId: string;
  organizationId: string | null;
  provider: IntegrationProvider;
  category: IntegrationCategory;
  name: string;
  status: IntegrationStatus;
  enabled: boolean;
  configJson: AnyIntegrationConfig;
  hasSecrets: boolean;
  lastTestedAt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicFormSubmitPayload {
  email?: string | undefined;
  phone?: string | undefined;
  name?: string | undefined;
  firstName?: string | undefined;
  lastName?: string | undefined;
  company?: string | undefined;
  message?: string | undefined;
  fields?: Record<string, unknown> | undefined;
  sourceUrl?: string | undefined;
  referrer?: string | undefined;
  sponsorCode?: string | undefined;
}

export interface PublicCheckoutPayload {
  productId?: string | undefined;
  amount?: number | undefined;
  currency?: string | undefined;
  customerEmail: string;
  customerName?: string | undefined;
  customerPhone?: string | undefined;
  quantity?: number | undefined;
  successUrl?: string | undefined;
  cancelUrl?: string | undefined;
  metadata?: Record<string, unknown> | undefined;
}

export interface ActionExecutionResult {
  success: boolean;
  message?: string | undefined;
  data?: Record<string, unknown> | undefined;
  error?: string | undefined;
}
