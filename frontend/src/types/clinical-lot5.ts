/**
 * SYNCROLUM™ V1 — CONTRATS DE DONNÉES & DTOs LOT 5
 * SANTÉ, PARCOURS PATIENT, CRM, PAIEMENTS, TRÉSORERIE & AUDIT HL7 FHIR R4
 */

export const SupportedLocale = {
  FR: 'FR',
  EN: 'EN',
  ES: 'ES',
  DE: 'DE',
  AR: 'AR',
} as const;
export type SupportedLocale = (typeof SupportedLocale)[keyof typeof SupportedLocale];

export const TriageLevel = {
  LEVEL_1_VITAL: 'LEVEL_1_VITAL',
  LEVEL_2_ABSOLUTE: 'LEVEL_2_ABSOLUTE',
  LEVEL_3_RELATIVE: 'LEVEL_3_RELATIVE',
  LEVEL_4_STANDARD: 'LEVEL_4_STANDARD',
  LEVEL_5_NON_URGENT: 'LEVEL_5_NON_URGENT',
} as const;
export type TriageLevel = (typeof TriageLevel)[keyof typeof TriageLevel];

export const CarePipelineStage = {
  TRIAGE_ENTRY: 'TRIAGE_ENTRY',
  WAITING_ROOM: 'WAITING_ROOM',
  IN_CONSULTATION: 'IN_CONSULTATION',
  BILLING_DESK: 'BILLING_DESK',
  CLOSED_INVOICED: 'CLOSED_INVOICED',
} as const;
export type CarePipelineStage = (typeof CarePipelineStage)[keyof typeof CarePipelineStage];

export const CommercialStage = {
  NEW_LEAD: 'NEW_LEAD',
  QUALIFIED: 'QUALIFIED',
  PROPOSAL_SENT: 'PROPOSAL_SENT',
  NEGOTIATION_CLOSING: 'NEGOTIATION_CLOSING',
} as const;
export type CommercialStage = (typeof CommercialStage)[keyof typeof CommercialStage];

export const PrescriptionStatus = {
  DRAFT: 'DRAFT',
  SIGNED_EIDAS: 'SIGNED_EIDAS',
  TRANSMITTED: 'TRANSMITTED',
  ARCHIVED: 'ARCHIVED',
} as const;
export type PrescriptionStatus = (typeof PrescriptionStatus)[keyof typeof PrescriptionStatus];

export const InvoiceStatus = {
  DRAFT: 'DRAFT',
  ISSUED: 'ISSUED',
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  PARTIALLY_PAID: 'PARTIALLY_PAID',
  PAID: 'PAID',
  CANCELLED: 'CANCELLED',
} as const;
export type InvoiceStatus = (typeof InvoiceStatus)[keyof typeof InvoiceStatus];

export const PaymentChannel = {
  WAVE_MOBILE_MONEY: 'WAVE_MOBILE_MONEY',
  ORANGE_MONEY: 'ORANGE_MONEY',
  MTN_MOMO: 'MTN_MOMO',
  STRIPE_CARD: 'STRIPE_CARD',
  CASH: 'CASH',
  TPE_CARD: 'TPE_CARD',
  BANK_TRANSFER: 'BANK_TRANSFER',
} as const;
export type PaymentChannel = (typeof PaymentChannel)[keyof typeof PaymentChannel];

export const TransactionStatus = {
  PENDING: 'PENDING',
  SUCCEEDED: 'SUCCEEDED',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
} as const;
export type TransactionStatus = (typeof TransactionStatus)[keyof typeof TransactionStatus];

export const PayoutFrequency = {
  DAILY_AUTO: 'DAILY_AUTO',
  WEEKLY_MONDAY: 'WEEKLY_MONDAY',
  MONTHLY_END: 'MONTHLY_END',
  BALANCE_THRESHOLD: 'BALANCE_THRESHOLD',
} as const;
export type PayoutFrequency = (typeof PayoutFrequency)[keyof typeof PayoutFrequency];

export const PayoutStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  SETTLED_RTGS: 'SETTLED_RTGS',
  FAILED: 'FAILED',
} as const;
export type PayoutStatus = (typeof PayoutStatus)[keyof typeof PayoutStatus];

export const FhirResourceKind = {
  BUNDLE: 'BUNDLE',
  PATIENT: 'PATIENT',
  OBSERVATION: 'OBSERVATION',
  QUESTIONNAIRE_RESPONSE: 'QUESTIONNAIRE_RESPONSE',
  MEDICATION_REQUEST: 'MEDICATION_REQUEST',
  COMMUNICATION_REQUEST: 'COMMUNICATION_REQUEST',
  PROVENANCE: 'PROVENANCE',
} as const;
export type FhirResourceKind = (typeof FhirResourceKind)[keyof typeof FhirResourceKind];

// ----------------------------------------------------------------------------
// CRM, CONTACTS & PIPELINE COMMERCIAL
// ----------------------------------------------------------------------------

export interface SmartListTabDTO {
  id: string;
  name: string;
  slug: string;
  count: number;
  isActive?: boolean;
}

export interface ContactRecordDTO {
  id: string;
  locationId: string;
  fullName: string;
  companyName?: string | null;
  jobTitle?: string | null;
  phoneE164?: string | null;
  whatsappVerified: boolean;
  email?: string | null;
  residence?: string | null;
  leadScore: number;
  pipelineLabel?: string;
  stageLabel?: string;
  tags: string[];
  createdAtIso: string;
  assignedTo?: string | null;
  isPatient: boolean;
  ippCode?: string | null;
  cnamOrCmuNumber?: string | null;
  bloodGroup?: string | null;
  criticalAllergies: string[];
  insuranceProvider?: string | null;
  insurancePolicyNo?: string | null;
  insuranceCoveragePct?: number | null;
}

export interface OpportunityCardDTO {
  id: string;
  pipelineId: string;
  title: string;
  contactOrOrgLabel: string;
  amountXof: number;
  stage: CommercialStage;
  status: 'OPEN' | 'WON' | 'LOST';
  tags: string[];
  ownerInitials: string;
  lastActivityLabel: string;
}

// ----------------------------------------------------------------------------
// PARCOURS CLINIQUE, TRIAGE, CONSULTATION & ORDONNANCE eIDAS
// ----------------------------------------------------------------------------

export interface TriageVitalsDTO {
  id: string;
  measuredBy?: string | null;
  measuredAtIso: string;
  bloodPressure?: string | null;
  heartRateBpm?: number | null;
  spo2Pct?: number | null;
  temperatureC?: number | null;
  glycemiaGL?: number | null;
  weightKg?: number | null;
  heightCm?: number | null;
  bmi?: number | null;
  ecgLead?: string;
  prMs?: number;
  qrsMs?: number;
  qtcMs?: number;
}

export interface ClinicalEncounterDTO {
  id: string;
  locationId: string;
  contactId: string;
  patientName: string;
  patientAge?: number | null;
  patientGender?: string | null;
  dossierRef: string;
  ticketNumber?: string | null;
  pipelineCode: string;
  stage: CarePipelineStage;
  triageLevel: TriageLevel;
  specialty: string;
  practitionerName: string;
  boxCode?: string | null;
  chiefComplaint?: string | null;
  feeTotalXof: number;
  insurerShareXof: number;
  patientCopayXof: number;
  elapsedSeconds: number;
  criticalAllergies: string[];
  insuranceLabel?: string | null;
  latestVitals?: TriageVitalsDTO | null;
}

export interface PrescriptionItemDTO {
  id: string;
  drugName: string;
  dci?: string | null;
  cipCode?: string | null;
  dosageSchedule: string;
  durationLabel?: string | null;
  isNonSubstitutable: boolean;
  safetyStatusLabel: string;
}

export interface PrescriptionDTO {
  id: string;
  prescriptionRef: string;
  encounterRef?: string | null;
  patientId: string;
  patientName: string;
  practitionerName: string;
  rppsOrOrderCode?: string | null;
  status: PrescriptionStatus;
  allergyCheckPassed: boolean;
  blockedClasses: string[];
  generalInstructions?: string | null;
  labFollowupNotes?: string | null;
  sickLeaveDays?: number | null;
  eidasStandard: string;
  sha256Hash?: string | null;
  signedAtIso?: string | null;
  items: PrescriptionItemDTO[];
}

// ----------------------------------------------------------------------------
// FACTURATION, CAISSE, CLÔTURE JOURNALIÈRE, VIREMENTS RTGS & TERMINAL PAY
// ----------------------------------------------------------------------------

export interface InvoiceLineItemDTO {
  id: string;
  code?: string | null;
  description: string;
  quantity: number;
  unitPriceXof: number;
  totalXof: number;
  coveragePct: number;
  insurerShareXof: number;
  patientShareXof: number;
}

export interface InvoiceDTO {
  id: string;
  invoiceNumber: string;
  receiptNumber?: string | null;
  paymentSlug?: string | null;
  paymentUrl?: string | null;
  status: InvoiceStatus;
  currency: 'XOF';
  issuerName: string;
  issuerTaxId?: string | null;
  debtorName: string;
  debtorContact?: string | null;
  subtotalXof: number;
  insurerCoveragePct: number;
  insurerCoverageXof: number;
  patientCopayXof: number;
  paidAmountXof: number;
  remainingBalanceXof: number;
  issuedAtIso: string;
  dueAtIso?: string | null;
  paidAtIso?: string | null;
  sha256Hash?: string | null;
  lineItems: InvoiceLineItemDTO[];
}

export interface PaymentTransactionDTO {
  id: string;
  transactionRef: string;
  providerTxRef?: string | null;
  invoiceNumber?: string | null;
  counterpartyName: string;
  counterpartyContact?: string | null;
  channel: PaymentChannel;
  channelLabel: string;
  status: TransactionStatus;
  amountXof: number;
  feeXof: number;
  webhookStatusCode?: number | null;
  webhookLatencyMs?: number | null;
  occurredAtIso: string;
}

export interface CashDenominationLine {
  denominationLabel: string;
  countLabel: string;
  amountXof: number;
}

export interface DailyCashClosureDTO {
  id: string;
  closureRef: string;
  sessionCode: string;
  cashierName: string;
  supervisorName?: string | null;
  periodLabel: string;
  totalGrossXof: number;
  thirdPartyTotalXof: number;
  directCashTotalXof: number;
  openingFloatXof: number;
  countedCashXof: number;
  cashDiscrepancyXof: number;
  denominations: CashDenominationLine[];
  sealedBagRef?: string | null;
  sha256Hash?: string | null;
  isLocked: boolean;
  closedAtIso: string;
}

export interface PayoutScheduleDTO {
  locationId: string;
  bankName: string;
  accountHolder: string;
  ibanOrRib: string;
  bicSwift: string;
  frequency: PayoutFrequency;
  executionTimeUtc: string;
  safetyReserveXof: number;
  minTriggerXof: number;
  sweepSurplusOnly: boolean;
  includeMobileMoneyDaily: boolean;
  notifyWhatsappEmail: boolean;
}

export interface PayoutTransferDTO {
  id: string;
  payoutRef: string;
  bordereauRef: string;
  bceaoAckRef?: string | null;
  destinationBank: string;
  destinationRib: string;
  underlyingCountLabel: string;
  grossAmountXof: number;
  feeXof: number;
  netAmountXof: number;
  status: PayoutStatus;
  memo?: string | null;
  sha256Hash?: string | null;
  rfc3161Token?: string | null;
  executedAtIso: string;
}

// ----------------------------------------------------------------------------
// AUDIT HL7 FHIR R4 & RÉPONSES API STANDARDISÉES
// ----------------------------------------------------------------------------

export interface FhirAuditEventDTO {
  id: string;
  eventId: string;
  resourceType: FhirResourceKind;
  resourceBadge: string;
  patientName: string;
  cnamOrCmuNumber?: string | null;
  dossierRef?: string | null;
  targetServer: string;
  httpStatus: number;
  latencyMs: number;
  summaryLabel?: string | null;
  mappedAttributeKey?: string | null;
  mappedAttributeVal?: string | null;
  sha256Hash?: string | null;
  rfc3161Sealed: boolean;
  payloadJson: Record<string, unknown>;
  occurredAtIso: string;
}

export interface Lot5ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
