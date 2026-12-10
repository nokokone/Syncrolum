-- V22 — Migration 27 : MlmProspectionTemplate
-- Pool de templates de prospection MLM pré-écrits (scripts WhatsApp, SMS
-- et emails) localisés par pays d'Afrique de l'Ouest et par pain point.
-- Chaque template porte des variables à substituer ({{prenom}}, {{secteur}},
-- {{pays}}, {{cta}}) pour générer un script personnalisé via la route
-- POST /api/syncrolum/network-marketing/prospection/generate.
--
-- Table globale (pas de organizationId) : les templates sont partagés par
-- toutes les orgs MLM mais le script généré reste privé à l'org appelante.

CREATE TABLE "MlmProspectionTemplate" (
    "id"           TEXT NOT NULL,
    "code"         TEXT NOT NULL,
    "title"        TEXT NOT NULL,
    "segment"      TEXT NOT NULL,  -- Ex: "Business Opportunity", "Santé & Bien-être"
    "painPoint"    TEXT NOT NULL,  -- Ex: "TIME", "MONEY", "CAREER", "HEALTH", "FOMO"
    "channel"      TEXT NOT NULL,  -- Ex: "WHATSAPP", "SMS", "EMAIL"
    "language"     TEXT NOT NULL,  -- Ex: "fr", "fr-CI", "fr-SN", "fr-BJ"
    "scoreHint"    INTEGER NOT NULL DEFAULT 50,  -- Score qualif suggéré 0-100
    "scriptBody"   TEXT NOT NULL,
    "placeholders" JSONB NOT NULL, -- Liste des variables requises
    "isActive"     BOOLEAN NOT NULL DEFAULT true,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MlmProspectionTemplate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MlmProspectionTemplate_code_key" ON "MlmProspectionTemplate"("code");
CREATE INDEX "MlmProspectionTemplate_segment_painPoint_language_idx"
    ON "MlmProspectionTemplate"("segment", "painPoint", "language");

-- Seed de 6 templates officiels Syncrolum v1 :
-- 3 pain points (TIME / MONEY / FOMO) × 2 canaux (WHATSAPP / EMAIL).

INSERT INTO "MlmProspectionTemplate" (
    "id", "code", "title", "segment", "painPoint", "channel", "language",
    "scoreHint", "scriptBody", "placeholders", "updatedAt"
) VALUES
(
    'mpt_biz_time_wa_fr',
    'BIZ-TIME-WA-FR',
    'Business · Manque de temps · WhatsApp · FR',
    'Business Opportunity',
    'TIME',
    'WHATSAPP',
    'fr',
    72,
    E'Salut {{prenom}} 👋\n\nJ''ai vu que tu es dans {{secteur}} à {{pays}} — je ne vais pas te prendre 30 min. En 2 minutes, je te montre comment nos partenaires ajoutent 150 000 à 500 000 FCFA / mois en travaillant *15 min par jour* sur WhatsApp (zéro bureau, zéro réunion présentielle).\n\n👉 Ça te dirait un {{cta}} rapide cette semaine ?\n\nSi oui, dis-moi juste *OK* et je t''envoie le lien de 7 min 🚀',
    '["prenom","secteur","pays","cta"]'::jsonb,
    NOW()
),
(
    'mpt_biz_money_wa_fr',
    'BIZ-MONEY-WA-FR',
    'Business · Besoin de revenu · WhatsApp · FR',
    'Business Opportunity',
    'MONEY',
    'WHATSAPP',
    'fr',
    78,
    E'Bonjour {{prenom}} 🙌\n\nTu m''as parlé l''autre jour de chercher un complément de revenu à {{pays}} — j''y ai réfléchi et je pense que notre système te correspond.\n\nConcrètement : *pack à 75 000 FCFA* payable en Wave / Orange Money, *commission 20 % sur les filleuls directs* et toute l''infrastructure de vente clonée en 10 secondes dans ton espace.\n\nJe te propose un {{cta}} de 15 min pour voir ensemble si c''est pour toi — pas d''engagement.\n\nTu es dispo quand ? 📅',
    '["prenom","pays","cta"]'::jsonb,
    NOW()
),
(
    'mpt_biz_fomo_wa_fr',
    'BIZ-FOMO-WA-FR',
    'Business · FOMO opportunité · WhatsApp · FR',
    'Business Opportunity',
    'FOMO',
    'WHATSAPP',
    'fr',
    81,
    E'{{prenom}} — vite ⚡\n\nOn ouvre *48 places* ce weekend pour la cohorte Diamant Syncrolum (recrutement fermé dès lundi). 12 déjà réservées hier soir à {{pays}}.\n\nSi tu veux tester le système (tunnels + IA WhatsApp + checkout Mobile Money prêts), je te garde une place — tu valides le {{cta}} ensuite sans engagement.\n\n👉 Tape *RESERVER* pour bloquer ta place',
    '["prenom","pays","cta"]'::jsonb,
    NOW()
),
(
    'mpt_health_time_wa_fr',
    'HEALTH-TIME-WA-FR',
    'Santé · Manque de temps · WhatsApp · FR',
    'Santé & Bien-être',
    'TIME',
    'WHATSAPP',
    'fr',
    68,
    E'Salut {{prenom}} 🌿\n\nJe sais que tu es overbooké à {{pays}} — c''est justement pour ça que notre protocole Détox 7 jours te correspond : *10 min par jour*, 1 shot bio le matin, c''est tout.\n\nRésultat sur mes partenaires : -2 à -4 kg, énergie x2, sommeil réparé.\n\n{{cta}} de 10 min pour voir si c''est pour toi ? Je peux t''envoyer un replay si tu préfères regarder en différé 📱',
    '["prenom","pays","cta"]'::jsonb,
    NOW()
),
(
    'mpt_biz_money_email_fr',
    'BIZ-MONEY-EMAIL-FR',
    'Business · Besoin de revenu · Email · FR',
    'Business Opportunity',
    'MONEY',
    'EMAIL',
    'fr',
    65,
    E'Objet : {{prenom}}, 15 min pour un complément de 200 000 FCFA / mois ?\n\nBonjour {{prenom}},\n\nSuite à notre échange sur {{secteur}}, je voulais te partager concrètement comment nos partenaires à {{pays}} génèrent en moyenne 200 000 à 500 000 FCFA de revenus complémentaires sur 90 jours avec Syncrolum.\n\nLe principe est simple :\n  — Pack d''activation à 75 000 FCFA (Wave / Orange Money / MTN)\n  — Système de tunnels de vente + Closer IA WhatsApp clonable en 10 secondes\n  — Commissions versées sur 5 niveaux (20 % directs, 5-10 % profondeur)\n  — Zéro stock, zéro livraison, 100 % digital\n\nJe te propose un {{cta}} de 15 min cette semaine pour te montrer le back-office et voir si c''est pour toi.\n\nMes créneaux : https://app.syncrolum.com/book/leader\n\nÀ très vite,',
    '["prenom","secteur","pays","cta"]'::jsonb,
    NOW()
),
(
    'mpt_biz_career_wa_fr_ci',
    'BIZ-CAREER-WA-FR-CI',
    'Business · Évolution carrière · WhatsApp · FR-CI',
    'Business Opportunity',
    'CAREER',
    'WHATSAPP',
    'fr-CI',
    75,
    E'Bonjour {{prenom}} 🤝\n\nJ''ai vu ton parcours dans {{secteur}} à {{pays}} — c''est impressionnant. J''ai une opportunité qui pourrait vraiment matcher ton profil : on recherche 3 leaders régionaux pour piloter le déploiement Syncrolum en Côte d''Ivoire.\n\nLe mandat : construire une équipe de 50 partenaires sur 6 mois, revenus cibles 500k-1,5M FCFA / mois, formation + coaching inclus.\n\n{{cta}} de 20 min pour en parler ? Je te présente la structure et le plan de rémunération.',
    '["prenom","secteur","pays","cta"]'::jsonb,
    NOW()
);
