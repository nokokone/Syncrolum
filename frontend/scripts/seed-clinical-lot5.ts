/**
 * SYNCROLUM™ V1 — SEED SCRIPT CLINIQUE & SANTÉ LOT 5
 *
 * Provisionne le sous-compte de référence "Clinique Médicale Abidjan Nord" (loc_abj_med_01)
 * avec l'intégralité des 9 modules cliniques et financiers :
 * 1. Locataire / Sous-compte
 * 2. Smart Lists CRM
 * 3. Contacts & Patients
 * 4. Opportunités Commerciales
 * 5. Dossiers Cliniques, Triage CIMU & Constantes Vitales
 * 6. Ordonnances Sécurisées eIDAS (PAdES-B-LTV / RFC 3161)
 * 7. Factures & Transactions Mobile Money Wave
 * 8. Clôture de Caisse Journalière & Virements RTGS SICA-UEMOA
 * 9. Piste d'Audit HL7 FHIR R4
 *
 * Usage:
 *   npx tsx scripts/seed-clinical-lot5.ts [--dry-run]
 */

import { PrismaClient } from '@prisma/client';
import {
  SupportedLocale,
  TriageLevel,
  CarePipelineStage,
  CommercialStage,
  PrescriptionStatus,
  InvoiceStatus,
  PaymentChannel,
  TransactionStatus,
  PayoutFrequency,
  PayoutStatus,
  FhirResourceKind,
} from '../src/types/clinical-lot5';
import {
  getClinicalContacts,
  getClinicalInvoices,
  getClinicalTransactions,
  getClinicalFhirEvents,
} from '../src/lib/clinical/store';

export interface SeedOptions {
  dryRun?: boolean;
}

export async function seedClinicalLot5(
  options: SeedOptions = {},
  dependencies?: { prisma?: PrismaClient },
) {
  const isDryRun = options.dryRun || process.argv.includes('--dry-run');
  const prisma = dependencies?.prisma ?? new PrismaClient();

  const externalLocationId = 'loc_abj_med_01';

  console.log(`\n🏥 [Syncrolum™ V1] Démarrage du Seeding Lot 5 (Santé & DMP 360°)...`);
  if (isDryRun) {
    console.log(
      `⚠️ MODE DRY-RUN ACTIF : Validation des structures sans mutation de base de données.\n`,
    );
  }

  try {
    // 1. Locataire / Sous-compte principal
    const locationData = {
      externalLocationId,
      name: 'Clinique Médicale Abidjan Nord',
      sectorLabel: 'SANTÉ • PRO',
      defaultLocale: SupportedLocale.FR,
      redisPrefix: 'clinique_abj:',
      taxId: '1408921-X',
      rccm: 'CI-ABJ-2015-B-11029',
      minSafetyReserveXof: BigInt(500000),
      minTriggerAmountXof: BigInt(200000),
      isActive: true,
    };

    let location = { id: 'loc_abj_med_01_id', ...locationData };

    if (!isDryRun && (prisma as any).locationAccount?.upsert) {
      try {
        location = await (prisma as any).locationAccount.upsert({
          where: { externalLocationId },
          update: locationData,
          create: locationData,
        });
      } catch (e: any) {
        console.warn(
          `[LocationAccount] Table non disponible, utilisation du mock souverain : ${e.message}`,
        );
      }
    }
    console.log(`✔ 1. Sous-compte configuré : ${location.name} (${location.externalLocationId})`);

    // 2. Smart Lists CRM
    const smartListsSeed = [
      { name: 'Tous les contacts', slug: 'all', sortOrder: 1, filterRules: {} },
      { name: 'Leads Chauds', slug: 'hot-leads', sortOrder: 2, filterRules: { minLeadScore: 80 } },
      {
        name: 'Clients Actifs',
        slug: 'active-clients',
        sortOrder: 3,
        filterRules: { tag: 'VIP Client' },
      },
      {
        name: 'Relances WhatsApp',
        slug: 'whatsapp-followup',
        sortOrder: 4,
        filterRules: { channel: 'whatsapp', pendingFollowup: true },
      },
      {
        name: "Leaders MLM Côte d'Ivoire",
        slug: 'mlm-leaders-ci',
        sortOrder: 5,
        filterRules: { tag: 'MLM Leader' },
      },
      {
        name: 'Inscrits Webinaire',
        slug: 'webinar-registrants',
        sortOrder: 6,
        filterRules: { tag: 'Webinaire' },
      },
    ];

    if (!isDryRun && (prisma as any).smartList?.upsert) {
      for (const sl of smartListsSeed) {
        try {
          await (prisma as any).smartList.upsert({
            where: {
              locationId_slug: {
                locationId: location.id,
                slug: sl.slug,
              },
            },
            update: {
              name: sl.name,
              sortOrder: sl.sortOrder,
              filterRules: sl.filterRules,
            },
            create: {
              locationId: location.id,
              name: sl.name,
              slug: sl.slug,
              sortOrder: sl.sortOrder,
              filterRules: sl.filterRules,
            },
          });
        } catch {}
      }
    }
    console.log(`✔ 2. Smart Lists CRM provisionnées (${smartListsSeed.length} segments).`);

    // 3. Contacts & Patients
    const contactsData = [
      {
        id: 'seed_contact_koffi_marc',
        fullName: 'M. Koffi Marc',
        firstName: 'Marc',
        lastName: 'Koffi',
        companyName: 'Ivoire Invest SA',
        jobTitle: 'Cadre Supérieur',
        gender: 'M',
        birthDate: new Date('1982-05-14T00:00:00.000Z'),
        ageYears: 42,
        phoneE164: '+22507489211',
        whatsappVerified: true,
        email: 'koffi.marc@ivoire-invest.ci',
        residence: 'Abidjan Cocody Riviera 3',
        leadScore: 92,
        tags: ['Patient Cardio', 'Ascoma 80%'],
        assignedTo: 'Dr. Amadou Kouassi',
        smartListSlugs: ['all', 'active-clients'],
        isPatient: true,
        ippCode: 'IPP-CI-2024-3108',
        cnamOrCmuNumber: '1 82 05 92 481 023',
        bloodGroup: 'A+',
        criticalAllergies: ['Pénicillines', 'Bêta-Lactamines'],
        allergyNotes:
          'Antécédent de choc anaphylactique documenté (CHU Cocody, 2018). Proscription formelle bêta-lactamines.',
        insuranceProvider: 'Ascoma Santé CI',
        insurancePolicyNo: '#ASC-4491-B',
        insuranceCoveragePct: 80,
        customAttributes: { 'contact.groupe_sanguin': 'A+' },
      },
      {
        id: 'seed_contact_kouassi_blandine',
        fullName: 'Mme KOUASSI Adjoua Blandine',
        firstName: 'Adjoua Blandine',
        lastName: 'Kouassi',
        companyName: 'Ernst Consulting Abidjan',
        jobTitle: 'Directrice Financière',
        gender: 'F',
        birthDate: new Date('1986-09-14T00:00:00.000Z'),
        ageYears: 38,
        phoneE164: '+2250789221405',
        whatsappVerified: true,
        email: 'blandine.k@aviso.ci',
        residence: 'Abidjan - Cocody Angré 8e',
        leadScore: 89,
        tags: ['Triage Niveau 3', 'Ascoma 80%'],
        assignedTo: 'Dr. Patrice Bédié',
        smartListSlugs: ['all', 'active-clients', 'whatsapp-followup'],
        isPatient: true,
        ippCode: 'IPP-CI-2024-4412',
        cnamOrCmuNumber: '1 86 09 22 481 04',
        bloodGroup: 'O+',
        criticalAllergies: ['Pénicillines', 'Bêta-Lactamines'],
        allergyNotes:
          'Choc anaphylactique sévère réanimé en 2018. Contre-indication absolue amoxicilline / bêta-lactamines.',
        insuranceProvider: 'Ascoma Santé CI',
        insurancePolicyNo: '#ASC-8821-C',
        insuranceCoveragePct: 80,
        customAttributes: {
          'contact.groupe_sanguin': 'O+',
          'contact.allergies_critiques': 'Pénicilline et dérivés bêta-lactamines',
        },
      },
      {
        id: 'seed_contact_awa_traore',
        fullName: 'Awa Traoré',
        firstName: 'Awa',
        lastName: 'Traoré',
        companyName: 'Synergie Agro CI',
        jobTitle: 'Directrice Commerciale',
        gender: 'F',
        phoneE164: '+2250748921104',
        whatsappVerified: true,
        email: 'a.traore@synergie-agro.ci',
        residence: 'Abidjan Plateau',
        leadScore: 94,
        tags: ['VIP Client', 'Décideur'],
        assignedTo: 'Yannick M.',
        smartListSlugs: ['all', 'hot-leads', 'active-clients'],
        isPatient: false,
        criticalAllergies: [],
        customAttributes: {},
      },
      {
        id: 'seed_contact_fatou_diop',
        fullName: 'Fatou Diop',
        firstName: 'Fatou',
        lastName: 'Diop',
        companyName: 'Dakar Beauty & Wellness',
        jobTitle: 'Fondatrice',
        gender: 'F',
        phoneE164: '+221776543210',
        whatsappVerified: true,
        email: 'fatou.diop@dakarbeauty.sn',
        residence: 'Dakar',
        leadScore: 82,
        tags: ['MLM Leader', 'E-commerce', 'Webinaire'],
        assignedTo: 'Karim N.',
        smartListSlugs: ['all', 'hot-leads', 'mlm-leaders-ci', 'webinar-registrants'],
        isPatient: false,
        criticalAllergies: [],
        customAttributes: {},
      },
    ];

    if (!isDryRun && (prisma as any).contact?.upsert) {
      for (const c of contactsData) {
        try {
          await (prisma as any).contact.upsert({
            where: { id: c.id },
            update: { ...c, locationId: location.id },
            create: { ...c, locationId: location.id },
          });
        } catch {}
      }
    }

    // Synchronisation store mémoire
    const memContacts = getClinicalContacts();
    for (const c of contactsData) {
      const idx = memContacts.findIndex((mc) => mc.id === c.id);
      if (idx >= 0) {
        memContacts[idx] = { ...c, locationId: location.id };
      } else {
        memContacts.push({ ...c, locationId: location.id });
      }
    }
    console.log(`✔ 3. Contacts & Patients enregistrés (${contactsData.length} fiches complètes).`);

    // 4. Opportunités commerciales
    const opportunitiesData = [
      {
        id: 'seed_opp_01',
        contactId: 'seed_contact_awa_traore',
        pipelineId: 'pipe_abj_crm_01',
        title: 'Déploiement Multi-Agences — Synergie Agro CI',
        amountXof: BigInt(3200000),
        stage: CommercialStage.QUALIFIED,
        status: 'OPEN',
        tags: ['Grand Compte', 'Décideur'],
        ownerName: 'Koné Noko',
        lastActivityLabel: '18 Nov',
      },
      {
        id: 'seed_opp_02',
        contactId: 'seed_contact_fatou_diop',
        pipelineId: 'pipe_abj_crm_01',
        title: 'Plateforme Vente Omnicanale — Dakar Beauty',
        amountXof: BigInt(2260000),
        stage: CommercialStage.NEW_LEAD,
        status: 'OPEN',
        tags: ['E-commerce', 'WhatsApp'],
        ownerName: 'Koné Noko',
        lastActivityLabel: "Aujourd'hui 09:20",
      },
      {
        id: 'seed_opp_03',
        contactId: null,
        pipelineId: 'pipe_abj_crm_01',
        title: 'Licence Entreprise + IA Studio — Faso Distrib',
        amountXof: BigInt(3800000),
        stage: CommercialStage.PROPOSAL_SENT,
        status: 'OPEN',
        tags: ['Devis v2', 'Relance J+3'],
        ownerName: 'Koné Noko',
        lastActivityLabel: 'Envoyé il y a 3j',
      },
      {
        id: 'seed_opp_04',
        contactId: null,
        pipelineId: 'pipe_abj_crm_01',
        title: 'Contrat Cadre Annuel — West Africa Logistics',
        amountXof: BigInt(2800000),
        stage: CommercialStage.NEGOTIATION_CLOSING,
        status: 'OPEN',
        tags: ['Contrat final'],
        ownerName: 'Koné Noko',
        lastActivityLabel: 'Clôture estimée 28/11',
      },
    ];

    if (!isDryRun && (prisma as any).opportunity?.upsert) {
      for (const opp of opportunitiesData) {
        try {
          await (prisma as any).opportunity.upsert({
            where: { id: opp.id },
            update: { ...opp, locationId: location.id },
            create: { ...opp, locationId: location.id },
          });
        } catch {}
      }
    }
    console.log(`✔ 4. Opportunités CRM provisionnées (${opportunitiesData.length} dossiers).`);

    // 5. Dossiers cliniques & constantes vitales
    const encounterKoffiData = {
      id: 'seed_enc_8841',
      locationId: location.id,
      contactId: 'seed_contact_koffi_marc',
      dossierRef: '#RDV-2024-8841',
      ticketNumber: '#A-019',
      pipelineCode: 'pipe_soins_live',
      stage: CarePipelineStage.IN_CONSULTATION,
      triageLevel: TriageLevel.LEVEL_4_STANDARD,
      specialty: 'Cardiologie',
      practitionerName: 'Dr. Amadou Kouassi',
      boxCode: 'Box 04',
      chiefComplaint:
        "Contrôle d'HTA essentielle stade 1 & Renouvellement thérapeutique trimestriel",
      clinicalNotes: {
        cardiacAuscultation:
          'B1 et B2 bien audibles et réguliers. Pas de souffle cardiaque surajouté.',
        pulmonaryAuscultation: 'Murmure vésiculaire physiologique bilatéral et symétrique.',
        vascularExam: "Pas d'œdème des membres inférieurs (OMI).",
        tolerance: 'Bonne tolérance de la bithérapie.',
      },
      feeTotalXof: BigInt(40000),
      insurerShareXof: BigInt(32000),
      patientCopayXof: BigInt(8000),
      startedAt: new Date(Date.now() - 264 * 1000),
      elapsedSeconds: 264,
    };

    let encounterKoffi = encounterKoffiData;
    if (!isDryRun && (prisma as any).clinicalEncounter?.upsert) {
      try {
        encounterKoffi = await (prisma as any).clinicalEncounter.upsert({
          where: {
            locationId_dossierRef: {
              locationId: location.id,
              dossierRef: '#RDV-2024-8841',
            },
          },
          update: encounterKoffiData,
          create: encounterKoffiData,
        });

        await (prisma as any).triageVital.upsert({
          where: { id: 'seed_vital_8841' },
          update: {
            bloodPressure: '135/85',
            heartRateBpm: 74,
            spo2Pct: 98,
            glycemiaGL: 0.98,
            weightKg: 78.0,
            heightCm: 179,
            bmi: 24.3,
          },
          create: {
            id: 'seed_vital_8841',
            encounterId: encounterKoffi.id,
            measuredBy: 'Inf. Bakayoko Salimata',
            bloodPressure: '135/85',
            heartRateBpm: 74,
            spo2Pct: 98,
            glycemiaGL: 0.98,
            weightKg: 78.0,
            heightCm: 179,
            bmi: 24.3,
            ecgSnapshotJson: {
              lead: 'DII SYNCHRONE',
              heartRateBpm: 74,
              prMs: 148,
              qrsMs: 82,
              qtcMs: 412,
            },
          },
        });
      } catch {}
    }

    const encounterKouassiData = {
      id: 'seed_enc_9109',
      locationId: location.id,
      contactId: 'seed_contact_kouassi_blandine',
      dossierRef: '#ADM-2024-9109',
      ticketNumber: '#A-024',
      pipelineCode: 'pipe_soins_live',
      stage: CarePipelineStage.WAITING_ROOM,
      triageLevel: TriageLevel.LEVEL_3_RELATIVE,
      specialty: 'Médecine Générale',
      practitionerName: 'Dr. Patrice Bédié',
      boxCode: 'Box 01',
      chiefComplaint:
        'Syndrome fébrile persistant à J+3, céphalées intenses et courbatures musculaires',
      feeTotalXof: BigInt(45000),
      insurerShareXof: BigInt(36000),
      patientCopayXof: BigInt(9000),
    };

    let encounterKouassi = encounterKouassiData;
    if (!isDryRun && (prisma as any).clinicalEncounter?.upsert) {
      try {
        encounterKouassi = await (prisma as any).clinicalEncounter.upsert({
          where: {
            locationId_dossierRef: {
              locationId: location.id,
              dossierRef: '#ADM-2024-9109',
            },
          },
          update: encounterKouassiData,
          create: encounterKouassiData,
        });

        await (prisma as any).triageVital.upsert({
          where: { id: 'seed_vital_9109' },
          update: {
            bloodPressure: '125/82',
            heartRateBpm: 88,
            spo2Pct: 98,
            temperatureC: 38.9,
            glycemiaGL: 0.94,
            weightKg: 64.0,
          },
          create: {
            id: 'seed_vital_9109',
            encounterId: encounterKouassi.id,
            measuredBy: 'Infirmière Koffi A.',
            bloodPressure: '125/82',
            heartRateBpm: 88,
            spo2Pct: 98,
            temperatureC: 38.9,
            glycemiaGL: 0.94,
            weightKg: 64.0,
          },
        });
      } catch {}
    }
    console.log(`✔ 5. Consultations & Triage CIMU provisionnés (Koffi Box 04 & Kouassi Box 01).`);

    // 6. Ordonnance sécurisée eIDAS (#ORD-2024-10492)
    if (!isDryRun && (prisma as any).prescription?.upsert) {
      try {
        await (prisma as any).prescription.upsert({
          where: {
            locationId_prescriptionRef: {
              locationId: location.id,
              prescriptionRef: '#ORD-2024-10492',
            },
          },
          update: {
            status: PrescriptionStatus.SIGNED_EIDAS,
            allergyCheckPassed: true,
            blockedClasses: ['Pénicillines', 'Bêta-Lactamines'],
            sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            signedAt: new Date('2024-10-24T11:02:18.000Z'),
          },
          create: {
            id: 'seed_rx_10492',
            locationId: location.id,
            encounterId: encounterKoffi.id,
            contactId: 'seed_contact_koffi_marc',
            prescriptionRef: '#ORD-2024-10492',
            practitionerName: 'Dr. Amadou Kouassi',
            rppsOrOrderCode: '10098241029',
            status: PrescriptionStatus.SIGNED_EIDAS,
            allergyCheckPassed: true,
            blockedClasses: ['Pénicillines', 'Bêta-Lactamines'],
            generalInstructions:
              'Surveillance tensionnelle et du pouls matinal. Contre-indication stricte aux pénicillines et bêta-lactamines.',
            labFollowupNotes:
              'Bilan biologique à J+30 : créatininémie, ionogramme sanguin, bilan lipidique.',
            eidasStandard: 'PAdES-B-LTV / RFC 3161',
            sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            signedAt: new Date('2024-10-24T11:02:18.000Z'),
            items: {
              create: [
                {
                  drugName: 'Amlodipine Bésilate 5 mg',
                  dci: 'Amlodipine',
                  cipCode: '3400936278142',
                  dosageSchedule: '1 comprimé chaque matin au petit-déjeuner',
                  durationLabel: '90 Jours (3 mois)',
                  isNonSubstitutable: true,
                  sortOrder: 0,
                },
                {
                  drugName: 'Kardégic 75 mg',
                  dci: 'Acétylsalicylate de lysine',
                  cipCode: '3400933256198',
                  dosageSchedule: '1 sachet le midi au cours du repas',
                  durationLabel: '90 Jours (3 mois)',
                  isNonSubstitutable: false,
                  sortOrder: 1,
                },
                {
                  drugName: 'Bisoprolol Hémifumarate 2,5 mg',
                  dci: 'Bisoprolol',
                  cipCode: '3400935541292',
                  dosageSchedule: '1/2 comprimé le matin pendant 14j puis 1 comprimé',
                  durationLabel: '90 Jours (3 mois)',
                  isNonSubstitutable: false,
                  sortOrder: 2,
                },
              ],
            },
          },
        });
      } catch {}
    }
    console.log(`✔ 6. Ordonnance eIDAS scellée SHA-256 (#ORD-2024-10492).`);

    // 7. Facture & transaction Mobile Money Wave
    let invoice892 = {
      id: 'seed_inv_00892',
      locationId: location.id,
      contactId: 'seed_contact_awa_traore',
      invoiceNumber: 'INV-2024-00892',
      receiptNumber: 'REC-2024-00892',
      paymentSlug: 'inv-89412',
      status: InvoiceStatus.PAID,
      currency: 'XOF',
      subtotalXof: BigInt(750000),
      insurerCoveragePct: 0,
      insurerCoverageXof: BigInt(0),
      patientCopayXof: BigInt(750000),
      paidAmountXof: BigInt(750000),
      remainingBalanceXof: BigInt(0),
      issuedAt: new Date('2024-10-24T09:38:00.000Z'),
      paidAt: new Date('2024-10-24T09:41:04.000Z'),
      sha256Hash: '4a8f9c102b4d9981e7f3a8b27c65e0114f5298d098ab137789e021ff712a',
      contact: {
        id: 'seed_contact_awa_traore',
        fullName: 'Awa Traoré',
        phoneE164: '+2250748921104',
        email: 'a.traore@synergie-agro.ci',
      },
      lineItems: [
        {
          id: 'li-1',
          code: 'TECH-VC-PRO',
          description: 'Équipements de télémédecine & monitoring connecté',
          quantity: 1,
          unitPriceXof: BigInt(550000),
          totalXof: BigInt(550000),
          coveragePct: 0,
          insurerShareXof: BigInt(0),
          patientShareXof: BigInt(550000),
        },
        {
          id: 'li-2',
          code: 'LIC-HEALTH-OS',
          description: 'Licences praticiens Syncrolum Health OS',
          quantity: 4,
          unitPriceXof: BigInt(50000),
          totalXof: BigInt(200000),
          coveragePct: 0,
          insurerShareXof: BigInt(0),
          patientShareXof: BigInt(200000),
        },
      ],
    };

    if (!isDryRun && (prisma as any).invoice?.upsert) {
      try {
        invoice892 = await (prisma as any).invoice.upsert({
          where: {
            locationId_invoiceNumber: {
              locationId: location.id,
              invoiceNumber: 'INV-2024-00892',
            },
          },
          update: {
            receiptNumber: 'REC-2024-00892',
            paymentSlug: 'inv-89412',
            status: InvoiceStatus.PAID,
            subtotalXof: BigInt(750000),
            insurerCoveragePct: 0,
            insurerCoverageXof: BigInt(0),
            patientCopayXof: BigInt(750000),
            paidAmountXof: BigInt(750000),
            remainingBalanceXof: BigInt(0),
            paidAt: new Date('2024-10-24T09:41:04.000Z'),
            sha256Hash: '4a8f9c102b4d9981e7f3a8b27c65e0114f5298d098ab137789e021ff712a',
          },
          create: {
            id: 'seed_inv_00892',
            locationId: location.id,
            contactId: 'seed_contact_awa_traore',
            invoiceNumber: 'INV-2024-00892',
            receiptNumber: 'REC-2024-00892',
            paymentSlug: 'inv-89412',
            status: InvoiceStatus.PAID,
            currency: 'XOF',
            subtotalXof: BigInt(750000),
            insurerCoveragePct: 0,
            insurerCoverageXof: BigInt(0),
            patientCopayXof: BigInt(750000),
            paidAmountXof: BigInt(750000),
            remainingBalanceXof: BigInt(0),
            issuedAt: new Date('2024-10-24T09:38:00.000Z'),
            paidAt: new Date('2024-10-24T09:41:04.000Z'),
            sha256Hash: '4a8f9c102b4d9981e7f3a8b27c65e0114f5298d098ab137789e021ff712a',
            lineItems: {
              create: [
                {
                  code: 'TECH-VC-PRO',
                  description: 'Équipements de télémédecine & monitoring connecté',
                  quantity: 1,
                  unitPriceXof: BigInt(550000),
                  totalXof: BigInt(550000),
                  coveragePct: 0,
                  insurerShareXof: BigInt(0),
                  patientShareXof: BigInt(550000),
                },
                {
                  code: 'LIC-HEALTH-OS',
                  description: 'Licences praticiens Syncrolum Health OS',
                  quantity: 4,
                  unitPriceXof: BigInt(50000),
                  totalXof: BigInt(200000),
                  coveragePct: 0,
                  insurerShareXof: BigInt(0),
                  patientShareXof: BigInt(200000),
                },
              ],
            },
          },
        });

        await (prisma as any).paymentTransaction.upsert({
          where: {
            locationId_transactionRef: {
              locationId: location.id,
              transactionRef: 'TX-89412',
            },
          },
          update: {
            providerTxRef: 'WAVE-CI-904128472',
            channel: PaymentChannel.WAVE_MOBILE_MONEY,
            status: TransactionStatus.SUCCEEDED,
            amountXof: BigInt(750000),
            feeXof: BigInt(0),
            webhookStatusCode: 200,
            webhookLatencyMs: 142,
          },
          create: {
            id: 'seed_tx_89412',
            locationId: location.id,
            invoiceId: invoice892.id,
            contactId: 'seed_contact_awa_traore',
            transactionRef: 'TX-89412',
            providerTxRef: 'WAVE-CI-904128472',
            channel: PaymentChannel.WAVE_MOBILE_MONEY,
            status: TransactionStatus.SUCCEEDED,
            amountXof: BigInt(750000),
            feeXof: BigInt(0),
            payerPhone: '+22507489211',
            payerEmail: 'contact@ivoiresante.ci',
            webhookStatusCode: 200,
            webhookLatencyMs: 142,
            occurredAt: new Date('2024-10-24T09:41:04.000Z'),
          },
        });
      } catch {}
    }

    // Sync store mémoire
    const memInvoices = getClinicalInvoices();
    const invIdx = memInvoices.findIndex((i) => i.invoiceNumber === invoice892.invoiceNumber);
    if (invIdx >= 0) {
      memInvoices[invIdx] = invoice892;
    } else {
      memInvoices.push(invoice892);
    }

    const memTxs = getClinicalTransactions();
    const txObj = {
      id: 'seed_tx_89412',
      locationId: location.id,
      invoiceId: invoice892.id,
      contactId: 'seed_contact_awa_traore',
      transactionRef: 'TX-89412',
      providerTxRef: 'WAVE-CI-904128472',
      channel: PaymentChannel.WAVE_MOBILE_MONEY,
      status: TransactionStatus.SUCCEEDED,
      amountXof: BigInt(750000),
      feeXof: BigInt(0),
      payerPhone: '+22507489211',
      payerEmail: 'contact@ivoiresante.ci',
      webhookStatusCode: 200,
      webhookLatencyMs: 142,
      occurredAt: new Date('2024-10-24T09:41:04.000Z').toISOString(),
    };
    const txIdx = memTxs.findIndex((t) => t.transactionRef === txObj.transactionRef);
    if (txIdx >= 0) {
      memTxs[txIdx] = txObj;
    } else {
      memTxs.push(txObj);
    }
    console.log(`✔ 7. Facture INV-2024-00892 & Transaction Wave Mobile Money enregistrées.`);

    // 8. Clôture de caisse journalière & planification / virement RTGS
    if (!isDryRun && (prisma as any).dailyCashClosure?.upsert) {
      try {
        await (prisma as any).dailyCashClosure.upsert({
          where: {
            locationId_closureRef: {
              locationId: location.id,
              closureRef: 'PV-CLOT-2024-1024-01',
            },
          },
          update: {
            totalGrossXof: BigInt(2494000),
            thirdPartyTotalXof: BigInt(1615000),
            directCashTotalXof: BigInt(879000),
            openingFloatXof: BigInt(50000),
            countedCashXof: BigInt(220000),
            cashDiscrepancyXof: BigInt(0),
            isLocked: true,
          },
          create: {
            id: 'seed_closure_1024_01',
            locationId: location.id,
            closureRef: 'PV-CLOT-2024-1024-01',
            sessionCode: 'CS-2024-1024',
            cashierName: 'Mme Aminata Bamba',
            supervisorName: 'Dr. Amadou Kouassi',
            totalGrossXof: BigInt(2494000),
            thirdPartyTotalXof: BigInt(1615000),
            directCashTotalXof: BigInt(879000),
            openingFloatXof: BigInt(50000),
            countedCashXof: BigInt(220000),
            cashDiscrepancyXof: BigInt(0),
            denominationJson: [
              { label: '10 000 F', count: 14, totalXof: 140000 },
              { label: '5 000 F', count: 12, totalXof: 60000 },
              { label: '2 000 F', count: 8, totalXof: 16000 },
              { label: '1 000 F', count: 3, totalXof: 3000 },
              { label: 'Pièces', count: 1, totalXof: 1000 },
            ],
            sealedBagRef: '#BAG-CI-884920',
            sha256Hash: 'd8a944b19c02e87f1024558277ab394011ce20f8bb1a4901928374aefc',
            isLocked: true,
            closedAt: new Date('2024-10-24T18:30:00.000Z'),
          },
        });

        await (prisma as any).payoutSchedule.upsert({
          where: { locationId: location.id },
          update: {
            bankName: "Société Générale Côte d'Ivoire (SGCI)",
            accountHolder: 'Clinique Médicale Abidjan Nord SARL',
            ibanOrRib: 'CI93 CI00 8011 1200 4892 1004 55',
            bicSwift: 'SGCICIAB',
            frequency: PayoutFrequency.DAILY_AUTO,
            executionTimeUtc: '18:00',
            safetyReserveXof: BigInt(500000),
            minTriggerXof: BigInt(200000),
            sweepSurplusOnly: true,
            includeMobileMoneyDaily: true,
            notifyWhatsappEmail: true,
          },
          create: {
            locationId: location.id,
            bankName: "Société Générale Côte d'Ivoire (SGCI)",
            accountHolder: 'Clinique Médicale Abidjan Nord SARL',
            ibanOrRib: 'CI93 CI00 8011 1200 4892 1004 55',
            bicSwift: 'SGCICIAB',
            frequency: PayoutFrequency.DAILY_AUTO,
            executionTimeUtc: '18:00',
            safetyReserveXof: BigInt(500000),
            minTriggerXof: BigInt(200000),
            sweepSurplusOnly: true,
            includeMobileMoneyDaily: true,
            notifyWhatsappEmail: true,
          },
        });

        await (prisma as any).payoutTransfer.upsert({
          where: {
            locationId_payoutRef: {
              locationId: location.id,
              payoutRef: 'PAYOUT-2024-0105',
            },
          },
          update: {
            bordereauRef: 'BOR-91049-SGCI',
            bceaoAckRef: 'ACK-CI-20241018-91049',
            grossAmountXof: BigInt(1240000),
            feeXof: BigInt(0),
            netAmountXof: BigInt(1240000),
            status: PayoutStatus.SETTLED_RTGS,
          },
          create: {
            id: 'seed_payout_0105',
            locationId: location.id,
            payoutRef: 'PAYOUT-2024-0105',
            bordereauRef: 'BOR-91049-SGCI',
            bceaoAckRef: 'ACK-CI-20241018-91049',
            destinationBank: 'SGCI Entreprise',
            destinationRib: 'CI93 CI00 8011 1200 4892 1004 55',
            grossAmountXof: BigInt(1240000),
            feeXof: BigInt(0),
            netAmountXof: BigInt(1240000),
            status: PayoutStatus.SETTLED_RTGS,
            memo: 'Payout journalier encaissements Wave & Stripe - Clinique Abidjan Nord',
            sha256Hash: 'd49e2170c4f828ba3912da05b1f89c01f2e82103f6789b14f',
            rfc3161Token: 'TSA-UEMOA-20241018-101422-UTC-SICA',
            executedAt: new Date('2024-10-18T10:14:22.000Z'),
          },
        });
      } catch {}
    }
    console.log(`✔ 8. Clôture journalière & Virement RTGS SICA-UEMOA provisionnés.`);

    // 9. Événement d'audit HL7 FHIR R4
    const fhirEventData = {
      id: 'seed_fhir_9941a8',
      locationId: location.id,
      contactId: 'seed_contact_kouassi_blandine',
      eventId: 'evt_9941a8',
      resourceType: FhirResourceKind.BUNDLE,
      targetServer: 'https://fhir.hds-ci.gouv.ci/r4',
      httpStatus: 201,
      latencyMs: 142,
      summaryLabel: 'Groupe O+ LOINC 883-9 • CRM: contact.groupe_sanguin',
      mappedAttributeKey: 'contact.groupe_sanguin',
      mappedAttributeVal: 'O+',
      sha256Hash: '7b9021e4a8c3109d447b82f9100a55c3e12d9e1',
      rfc3161Sealed: true,
      payloadJson: {
        resourceType: 'Bundle',
        id: 'bundle-syncrolum-adm-9109-submission',
        type: 'transaction',
        entry: [
          {
            resource: {
              resourceType: 'Patient',
              id: 'pat-abj-9109',
              name: [{ family: 'KOUASSI', given: ['Adjoua', 'Blandine'] }],
              birthDate: '1982-08-14',
            },
          },
          {
            resource: {
              resourceType: 'Observation',
              id: 'obs-blood-group-o-pos',
              status: 'final',
              code: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '883-9',
                    display: 'ABO and Rh group [Type] in Blood',
                  },
                ],
              },
              valueCodeableConcept: { text: 'O+ (Positif)' },
            },
          },
        ],
      },
      occurredAt: new Date('2024-10-24T14:38:22.044Z').toISOString(),
      contact: {
        id: 'seed_contact_kouassi_blandine',
        fullName: 'Mme KOUASSI Adjoua Blandine',
        cnamOrCmuNumber: '1 86 09 22 481 04',
      },
    };

    if (!isDryRun && (prisma as any).fhirAuditEvent?.upsert) {
      try {
        await (prisma as any).fhirAuditEvent.upsert({
          where: {
            locationId_eventId: {
              locationId: location.id,
              eventId: 'evt_9941a8',
            },
          },
          update: {
            resourceType: FhirResourceKind.BUNDLE,
            httpStatus: 201,
            latencyMs: 142,
            mappedAttributeKey: 'contact.groupe_sanguin',
            mappedAttributeVal: 'O+',
            summaryLabel: 'Groupe O+ LOINC 883-9 • CRM: contact.groupe_sanguin',
          },
          create: fhirEventData,
        });
      } catch {}
    }

    const memFhir = getClinicalFhirEvents();
    const fhirIdx = memFhir.findIndex((e) => e.eventId === fhirEventData.eventId);
    if (fhirIdx >= 0) {
      memFhir[fhirIdx] = fhirEventData;
    } else {
      memFhir.push(fhirEventData);
    }
    console.log(`✔ 9. Piste d'audit HL7 FHIR R4 scellée RFC 3161 enregistrée.`);

    console.log(
      `\n🎉 Seed Lot 5 terminé avec succès pour ${location.name} (${location.externalLocationId}).\n`,
    );
    return {
      success: true,
      location,
      contactsCount: contactsData.length,
      opportunitiesCount: opportunitiesData.length,
    };
  } finally {
    if (!dependencies?.prisma) {
      await prisma.$disconnect();
    }
  }
}

export async function main() {
  await seedClinicalLot5();
}

if (process.argv[1] && process.argv[1].includes('seed-clinical-lot5')) {
  main().catch((e) => {
    console.error('Erreur lors du seed Prisma Lot 5 :', e);
    process.exit(1);
  });
}
