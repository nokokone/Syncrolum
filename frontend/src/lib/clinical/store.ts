/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { PaymentChannel, TransactionStatus, FhirResourceKind } from '@/types/clinical-lot5';

const initialInvoices = [
  {
    id: 'inv-1',
    locationId: 'loc_abj_med_01',
    contactId: 'cnt_01',
    encounterId: 'enc-1',
    invoiceNumber: 'INV-2024-00892',
    receiptNumber: 'REC-2024-00892',
    paymentSlug: 'inv-2024-00892',
    status: 'PENDING_PAYMENT',
    currency: 'XOF',
    issuerName: 'Clinique Médicale Abidjan Nord',
    issuerTaxId: '1408921-X',
    debtorName: 'Moussa Touré',
    debtorContact: '+22507489211',
    subtotalXof: BigInt(30000),
    insurerCoveragePct: 80,
    insurerCoverageXof: BigInt(24000),
    patientCopayXof: BigInt(6000),
    paidAmountXof: BigInt(0),
    remainingBalanceXof: BigInt(6000),
    issuedAt: new Date().toISOString(),
    issuedAtIso: new Date().toISOString(),
    dueAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    dueAtIso: new Date(Date.now() + 7 * 86400000).toISOString(),
    paidAtIso: null,
    sha256Hash: '4b29f018e1823abce8921004128f9a2b89412',
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      phoneE164: '+22507489211',
      email: 'm.toure@omnidistrib.ci',
      insuranceProvider: 'Ascoma Santé (80%)',
    },
    lineItems: [
      {
        id: 'li-1',
        code: 'CS-SPE',
        description: 'Consultation Spécialiste Cardiologie',
        quantity: 1,
        unitPriceXof: BigInt(25000),
        totalXof: BigInt(25000),
        coveragePct: 80,
        insurerShareXof: BigInt(20000),
        patientShareXof: BigInt(5000),
      },
      {
        id: 'li-2',
        code: 'ACT-ECG',
        description: 'Électrocardiogramme de Repos 12 Dérivations',
        quantity: 1,
        unitPriceXof: BigInt(5000),
        totalXof: BigInt(5000),
        coveragePct: 80,
        insurerShareXof: BigInt(4000),
        patientShareXof: BigInt(1000),
      },
    ],
  },
];

const initialTransactions = [
  {
    id: 'tx-1',
    locationId: 'loc_abj_med_01',
    invoiceId: 'inv-1',
    contactId: 'cnt_01',
    transactionRef: 'TX-2024-89412',
    providerTxRef: 'WAVE-CI-904128472',
    channel: PaymentChannel.WAVE_MOBILE_MONEY,
    status: TransactionStatus.SUCCEEDED,
    amountXof: BigInt(6000),
    feeXof: BigInt(60),
    payerPhone: '+22507489211',
    payerEmail: 'm.toure@omnidistrib.ci',
    webhookStatusCode: 200,
    webhookLatencyMs: 142,
    occurredAt: new Date().toISOString(),
  },
];

const initialContacts = [
  {
    id: 'cnt_01',
    locationId: 'loc_abj_med_01',
    fullName: 'Moussa Touré',
    firstName: 'Moussa',
    lastName: 'Touré',
    phoneE164: '+22507489211',
    whatsappVerified: true,
    email: 'm.toure@omnidistrib.ci',
    residence: 'Abidjan, Cocody Riviera 3',
    leadScore: 92,
    tags: ['Diabète T2', 'HTA', 'Ascoma 80%'],
    isPatient: true,
    ippCode: 'IPP-CI-2024-4412',
    cnamOrCmuNumber: '1 82 05 92 481 023',
    bloodGroup: 'O+',
    criticalAllergies: ['Pénicillines', 'Bêta-Lactamines'],
    insuranceProvider: 'Ascoma Santé CI',
    insurancePolicyNo: '#ASC-8821-C',
    insuranceCoveragePct: 80,
    customAttributes: {},
    createdAtIso: new Date().toISOString(),
  },
  {
    id: 'cnt_02',
    locationId: 'loc_abj_med_01',
    fullName: 'Clarisse Gnahoré',
    firstName: 'Clarisse',
    lastName: 'Gnahoré',
    phoneE164: '+22505123488',
    whatsappVerified: true,
    email: 'c.gnahore@ivoiretech.ci',
    residence: 'Abidjan, Marcory Zone 4',
    leadScore: 85,
    tags: ['Consultation Spécialiste', 'AXA Assurances'],
    isPatient: true,
    ippCode: 'IPP-CI-2024-4413',
    cnamOrCmuNumber: '2 88 11 92 109 004',
    bloodGroup: 'A+',
    criticalAllergies: [],
    insuranceProvider: 'AXA Assurances CI',
    insurancePolicyNo: '#AXA-4491-S',
    insuranceCoveragePct: 80,
    customAttributes: {},
    createdAtIso: new Date().toISOString(),
  },
  {
    id: 'cnt_03',
    locationId: 'loc_abj_med_01',
    fullName: 'Jean-Marc Kouassi',
    firstName: 'Jean-Marc',
    lastName: 'Kouassi',
    phoneE164: '+22507894512',
    whatsappVerified: true,
    email: 'jm.kouassi@westlogistics.ci',
    companyName: 'West Logistics CI',
    jobTitle: 'Directeur des Opérations',
    residence: 'Abidjan, Treichville',
    leadScore: 88,
    tags: ['Flotte', 'Grand Compte', 'B2B'],
    isPatient: false,
    criticalAllergies: [],
    customAttributes: {},
    createdAtIso: new Date().toISOString(),
  },
];

const initialFhirEvents = [
  {
    id: 'fe-1',
    locationId: 'loc_abj_med_01',
    contactId: 'cnt_01',
    eventId: 'evt_9941a8',
    resourceType: 'BUNDLE',
    targetServer: 'https://fhir.hds-ci.gouv.ci/r4',
    httpStatus: 201,
    latencyMs: 142,
    summaryLabel: 'Export Bundle R4 Consultation Complète (DMP Moussa Touré)',
    mappedAttributeKey: 'contact.groupe_sanguin',
    mappedAttributeVal: 'O+',
    sha256Hash: '4b29f018e1823abce8921004128f9a2b89412',
    rfc3161Sealed: true,
    occurredAt: new Date(Date.now() - 3600000).toISOString(),
    payloadJson: {
      resourceType: 'Bundle',
      type: 'transaction',
      total: 3,
      entry: [
        {
          resource: {
            resourceType: 'Patient',
            id: 'PAT-2024-00892',
            name: [{ family: 'Touré', given: ['Moussa'] }],
          },
        },
        {
          resource: {
            resourceType: 'Observation',
            code: { text: 'ECG D2' },
            valueString: 'Sinusal Régulier',
          },
        },
        {
          resource: {
            resourceType: 'MedicationRequest',
            medicationCodeableConcept: { text: 'Amlodipine Besilate 5 mg' },
          },
        },
      ],
    },
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      cnamOrCmuNumber: '1 82 05 92 481 023',
    },
  },
  {
    id: 'fe-2',
    locationId: 'loc_abj_med_01',
    contactId: 'cnt_01',
    eventId: 'evt_8812c3',
    resourceType: 'OBSERVATION',
    targetServer: 'https://fhir.hds-ci.gouv.ci/r4',
    httpStatus: 200,
    latencyMs: 98,
    summaryLabel: 'Télémétrie ECG D2 & Rythme Sinusal (Box 02)',
    mappedAttributeKey: 'observation.rythme',
    mappedAttributeVal: '74 bpm',
    sha256Hash: '870c78c14b17aab0e8921004128f9a2b89412',
    rfc3161Sealed: true,
    occurredAt: new Date(Date.now() - 1800000).toISOString(),
    payloadJson: {
      resourceType: 'Observation',
      status: 'final',
      code: {
        coding: [{ system: 'http://loinc.org', code: '8601-7', display: 'ECG 12 lead impression' }],
      },
      valueQuantity: { value: 74, unit: 'bpm' },
    },
    contact: {
      id: 'cnt_01',
      fullName: 'Moussa Touré',
      cnamOrCmuNumber: '1 82 05 92 481 023',
    },
  },
];

declare global {
  var __clinicalInvoices: any[] | undefined;
  var __clinicalTransactions: any[] | undefined;
  var __clinicalContacts: any[] | undefined;
  var __clinicalFhirEvents: any[] | undefined;
}

export function getClinicalInvoices(): any[] {
  if (!globalThis.__clinicalInvoices) {
    globalThis.__clinicalInvoices = [...initialInvoices];
  }
  return globalThis.__clinicalInvoices;
}

export function getClinicalTransactions(): any[] {
  if (!globalThis.__clinicalTransactions) {
    globalThis.__clinicalTransactions = [...initialTransactions];
  }
  return globalThis.__clinicalTransactions;
}

export function getClinicalContacts(): any[] {
  if (!globalThis.__clinicalContacts) {
    globalThis.__clinicalContacts = [...initialContacts];
  }
  return globalThis.__clinicalContacts;
}

export function getClinicalFhirEvents(): any[] {
  if (!globalThis.__clinicalFhirEvents) {
    globalThis.__clinicalFhirEvents = [...initialFhirEvents];
  }
  return globalThis.__clinicalFhirEvents;
}
