import { prisma } from '../src/lib/server/prisma';

async function seedCalendars() {
  console.log('[Seed Calendars] Début de l’injection des données de démonstration...');

  const orgs = await prisma.organization.findMany();
  if (orgs.length === 0) {
    console.log('[Seed Calendars] Aucune organisation trouvée.');
    return;
  }

  for (const org of orgs) {
    console.log(`[Seed Calendars] Configuration pour l'organisation: ${org.name} (${org.id})`);

    // 1. Groupes de calendriers
    const groupVentes = await prisma.calendarGroup.upsert({
      where: { organizationId_slug: { organizationId: org.id, slug: 'entretiens-ventes' } },
      update: {},
      create: {
        organizationId: org.id,
        name: 'Entretiens & Ventes',
        slug: 'entretiens-ventes',
        description: 'Calendriers pour les rendez-vous individuels et sessions de closing.',
        layoutTemplate: 'NEO',
      },
    });

    const groupWebinaires = await prisma.calendarGroup.upsert({
      where: { organizationId_slug: { organizationId: org.id, slug: 'webinaires-formations' } },
      update: {},
      create: {
        organizationId: org.id,
        name: 'Webinaires & Formations',
        slug: 'webinaires-formations',
        description: 'Présentations d’opportunité d’affaires et formations d’équipe.',
        layoutTemplate: 'CLASSIC',
      },
    });

    // 2. Planning de disponibilité centralisé (Work Hours)
    let schedule = await prisma.calendarSchedule.findFirst({
      where: { organizationId: org.id, isDefault: true },
    });

    if (!schedule) {
      schedule = await prisma.calendarSchedule.create({
        data: {
          organizationId: org.id,
          name: 'Heures de travail (Défaut)',
          timezone: 'Africa/Abidjan',
          isDefault: true,
        },
      });

      // Jours ouvrés du lundi au vendredi
      for (let day = 1; day <= 5; day++) {
        await prisma.calendarScheduleDay.create({
          data: {
            scheduleId: schedule.id,
            dayOfWeek: day,
            isEnabled: true,
            intervals: [
              { start: '08:30', end: '12:30' },
              { start: '14:00', end: '18:00' },
            ],
          },
        });
      }
    }

    // 3. Préférences de compte
    await prisma.calendarAccountPreferences.upsert({
      where: { organizationId: org.id },
      update: {
        weekStartsOn: 'MONDAY',
        serviceMenuEnabled: true,
        roomsEnabled: true,
        equipmentEnabled: true,
        widgetLanguage: 'fr',
        timeFormat: '24H',
      },
      create: {
        organizationId: org.id,
        weekStartsOn: 'MONDAY',
        serviceMenuEnabled: true,
        roomsEnabled: true,
        equipmentEnabled: true,
        widgetLanguage: 'fr',
        timeFormat: '24H',
      },
    });

    // 4. Calendriers
    const cal1 = await prisma.calendar.upsert({
      where: { organizationId_slug: { organizationId: org.id, slug: 'entretien-decouverte' } },
      update: {},
      create: {
        organizationId: org.id,
        groupId: groupVentes.id,
        scheduleId: schedule.id,
        name: 'Entretien Découverte 1-to-1',
        slug: 'entretien-decouverte',
        description:
          'Session de cadrage de 30 minutes pour découvrir vos objectifs et analyser vos besoins.',
        color: '#2563EB',
        type: 'PERSONAL_BOOKING',
        isActive: true,
        meetingIntervalMinutes: 30,
        durationsMinutesJson: [30],
        minNoticeHours: 2,
        dateRangeDays: 14,
        preBufferMinutes: 5,
        postBufferMinutes: 10,
        buttonText: 'Réserver mon créneau',
        themeStyle: 'NEO',
      },
    });

    const cal2 = await prisma.calendar.upsert({
      where: { organizationId_slug: { organizationId: org.id, slug: 'closing-strategie-mlm' } },
      update: {},
      create: {
        organizationId: org.id,
        groupId: groupVentes.id,
        scheduleId: schedule.id,
        name: 'Closing & Stratégie Réseau',
        slug: 'closing-strategie-mlm',
        description:
          'Session intensive de closing avec un leader de l’équipe pour valider votre plan de parrainage.',
        color: '#10B981',
        type: 'ROUND_ROBIN',
        isActive: true,
        meetingIntervalMinutes: 45,
        durationsMinutesJson: [45],
        minNoticeHours: 4,
        dateRangeDays: 21,
        preBufferMinutes: 10,
        postBufferMinutes: 15,
        buttonText: 'Prendre rendez-vous avec un closer',
        themeStyle: 'NEO',
      },
    });

    await prisma.calendar.upsert({
      where: { organizationId_slug: { organizationId: org.id, slug: 'webinaire-po-mlm' } },
      update: {},
      create: {
        organizationId: org.id,
        groupId: groupWebinaires.id,
        scheduleId: schedule.id,
        name: 'Webinaire Présentation d’Opportunité (PO)',
        slug: 'webinaire-po-mlm',
        description:
          'Grande présentation interactive en ligne : découvrez le modèle économique, les commissions et le plan de carrière.',
        color: '#8B5CF6',
        type: 'CLASS_BOOKING',
        isActive: true,
        meetingIntervalMinutes: 60,
        durationsMinutesJson: [60],
        maxBookingsPerSlot: 100,
        paymentRequired: true,
        totalPriceCents: 500000, // 5 000 FCFA
        currency: 'XOF',
        buttonText: 'S’inscrire au webinaire (5 000 FCFA)',
        themeStyle: 'NEO',
      },
    });

    // 5. Salles (Rooms)
    const existingRooms = await prisma.calendarRoom.findMany({ where: { organizationId: org.id } });
    if (existingRooms.length === 0) {
      await prisma.calendarRoom.create({
        data: {
          organizationId: org.id,
          name: 'Studio Vidéo & Enregistrement',
          description: 'Équipé pour les lives Facebook, YouTube et tournages de formations.',
          totalCapacity: 4,
          isActive: true,
        },
      });
      await prisma.calendarRoom.create({
        data: {
          organizationId: org.id,
          name: 'Grande Salle de Formation Plateau',
          description: 'Capacité 30 places assises avec écran interactif et sonorisation.',
          totalCapacity: 30,
          isActive: true,
        },
      });
    }

    // 6. Équipements (Equipment)
    const existingEquipment = await prisma.calendarEquipment.findMany({
      where: { organizationId: org.id },
    });
    if (existingEquipment.length === 0) {
      await prisma.calendarEquipment.create({
        data: {
          organizationId: org.id,
          name: 'Kit Micros Cravates Sans Fil Rode',
          description: 'Double émetteur et récepteur pour interviews et webinaires professionnels.',
          totalQuantity: 4,
          outOfServiceQuantity: 0,
          isActive: true,
        },
      });
      await prisma.calendarEquipment.create({
        data: {
          organizationId: org.id,
          name: 'Caméra Sony Alpha 7 IV 4K',
          description: 'Caméra broadcast pour retransmission des séminaires.',
          totalQuantity: 2,
          outOfServiceQuantity: 1, // 1 en révision
          isActive: true,
        },
      });
      await prisma.calendarEquipment.create({
        data: {
          organizationId: org.id,
          name: 'Vidéoprojecteur Laser Epson Full HD',
          description: 'Projecteur haute luminosité pour salle de séminaire.',
          totalQuantity: 3,
          outOfServiceQuantity: 0,
          isActive: true,
        },
      });
    }

    // 7. Rendez-vous de démonstration (Upcoming & Past)
    const existingAppointments = await prisma.appointment.findMany({
      where: { organizationId: org.id },
    });
    if (existingAppointments.length === 0) {
      const now = new Date();

      // RDV 1 : Demain à 10:00 (Upcoming)
      const tomorrow10 = new Date(now);
      tomorrow10.setDate(tomorrow10.getDate() + 1);
      tomorrow10.setHours(10, 0, 0, 0);
      const tomorrow10End = new Date(tomorrow10);
      tomorrow10End.setMinutes(tomorrow10End.getMinutes() + 30);

      // RDV 2 : Dans 2 jours à 15:00 (Upcoming)
      const in2Days = new Date(now);
      in2Days.setDate(in2Days.getDate() + 2);
      in2Days.setHours(15, 0, 0, 0);
      const in2DaysEnd = new Date(in2Days);
      in2DaysEnd.setMinutes(in2DaysEnd.getMinutes() + 45);

      // RDV 3 : Hier à 14:00 (Past)
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(14, 0, 0, 0);
      const yesterdayEnd = new Date(yesterday);
      yesterdayEnd.setMinutes(yesterdayEnd.getMinutes() + 30);

      await prisma.appointment.create({
        data: {
          organizationId: org.id,
          calendarId: cal1.id,
          title: 'Présentation Partenariat Wave & Syncrolum',
          description: 'Échange avec le directeur commercial pour l’intégration passerelle.',
          startAt: tomorrow10,
          endAt: tomorrow10End,
          status: 'SCHEDULED',
          location: 'Google Meet',
          meetingUrl: 'https://meet.google.com/syn-cro-lum',
        },
      });

      await prisma.appointment.create({
        data: {
          organizationId: org.id,
          calendarId: cal2.id,
          title: 'Session Stratégie Parrainage Leaders',
          description: 'Revue des objectifs de qualification Gold du mois.',
          startAt: in2Days,
          endAt: in2DaysEnd,
          status: 'CONFIRMED',
          location: 'Zoom',
          meetingUrl: 'https://zoom.us/j/9876543210',
        },
      });

      await prisma.appointment.create({
        data: {
          organizationId: org.id,
          calendarId: cal1.id,
          title: 'Bilan Diagnostic CRM',
          description: 'Analyse des taux de conversion des formulaires de capture.',
          startAt: yesterday,
          endAt: yesterdayEnd,
          status: 'SHOWED',
          location: 'Google Meet',
        },
      });
    }

    console.log(`[Seed Calendars] Configuration terminée pour ${org.name}.`);
  }

  console.log(
    '[Seed Calendars] Toutes les données de démonstration ont été générées avec succès !',
  );
}

seedCalendars()
  .catch((e) => {
    console.error('[Seed Calendars ERROR]', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
