-- V20 — Migration 26 : ShareFunnelTemplate
-- Modèle global (non lié à une Organization) des "Tunnels de Recrutement
-- Prêts à Cloner" (Share Funnels). Chaque Leader MLM peut en cloner un
-- en 1 clic dans son propre espace via la route
-- POST /api/syncrolum/network-marketing/share-funnels/clone, qui crée un
-- Funnel + FunnelStep[] isolés dans son Organization.
--
-- La table est partagée par toutes les orgs : pas de organizationId.
-- Le seed insère 3 templates : SYN-MLM-48H, SYN-DETOX-BIO, SYN-WEBINAR-EVG.

CREATE TABLE "ShareFunnelTemplate" (
    "id"                TEXT NOT NULL,
    "code"              TEXT NOT NULL,
    "title"             TEXT NOT NULL,
    "description"       TEXT NOT NULL,
    "pack"              TEXT NOT NULL,
    "segment"           TEXT NOT NULL,
    "funnel_type"       TEXT NOT NULL DEFAULT 'SALES',
    "steps_json"        JSONB NOT NULL,
    "whatsapp_script"   TEXT NOT NULL,
    "clone_count"       INTEGER NOT NULL DEFAULT 0,
    "is_active"         BOOLEAN NOT NULL DEFAULT true,
    "created_at"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"        TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShareFunnelTemplate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ShareFunnelTemplate_code_key" ON "ShareFunnelTemplate"("code");
CREATE INDEX "ShareFunnelTemplate_code_is_active_idx"
    ON "ShareFunnelTemplate"("code", "is_active");

-- -----------------------------------------------------------------------
-- Seed des 3 templates officiels Syncrolum v1
-- Les stepType utilisés matchent FunnelStep.stepType :
--   OPTIN | PRESENTATION | SALES | CHECKOUT | UPSELL | DOWNSELL | WEBINAR
--   BOOKING | THANK_YOU
-- -----------------------------------------------------------------------

INSERT INTO "ShareFunnelTemplate" (
    "id", "code", "title", "description", "pack", "segment",
    "funnel_type", "steps_json", "whatsapp_script", "updated_at"
) VALUES
(
    'sft_syn_mlm_48h',
    'SYN-MLM-48H',
    'Plan 48h MLM — Recrutement Express',
    'Tunnel de recrutement MLM 3 étapes conçu pour closer en 48h. Page de capture courte, pitch vidéo 7 min avec script WhatsApp localisé, bon de commande Mobile Money (Wave / Orange Money / MTN) avec upsell Pack Pro automatique.',
    'Pack MLM Pro · 75 000 FCFA',
    'Business Opportunity',
    'SALES',
    '[
        {"stepType":"OPTIN","name":"Capture 48h Diamant","position":0},
        {"stepType":"PRESENTATION","name":"Pitch vidéo 7 min + script WhatsApp","position":1},
        {"stepType":"CHECKOUT","name":"Bon de commande Mobile Money + upsell","position":2}
    ]'::jsonb,
    E'🚀 Je te partage mon tunnel 48h Diamant Syncrolum pour recruter 5 filleuls en 48h avec Wave et Orange Money.\n\n👇 Code à cloner : *SYN-MLM-48H*\n\nTa page de capture + ton bon de commande Mobile Money prêts en 10 secondes. Va sur https://app.syncrolum.com/app/duplication et colle le code.',
    NOW()
),
(
    'sft_syn_detox_bio',
    'SYN-DETOX-BIO',
    'Détox Bio 7j — Tunnel Santé & Bien-être',
    'Tunnel santé/bien-être 4 étapes : capture avec cadeau PDF Détox, séquence de nurturing WhatsApp 3 jours, pitch vidéo 12 min, checkout Mobile Money + upsell complément bio. Scripts adaptés au marché ouest-africain (fr / wolof / dioula).',
    'Pack Bien-être · 25 000 FCFA',
    'Santé & Bien-être',
    'SALES',
    '[
        {"stepType":"OPTIN","name":"Opt-in cadeau PDF Détox","position":0},
        {"stepType":"PRESENTATION","name":"Nurturing 3 jours + Pitch vidéo 12 min","position":1},
        {"stepType":"SALES","name":"Offre Pack Détox Bio","position":2},
        {"stepType":"CHECKOUT","name":"Checkout Mobile Money + upsell complément","position":3}
    ]'::jsonb,
    E'🌿 Je partage mon tunnel Détox Bio 7j Syncrolum ! Capture + nurturing WhatsApp + checkout Wave/Orange Money prêts.\n\n👇 Code à cloner : *SYN-DETOX-BIO*\n\nVa sur https://app.syncrolum.com/app/duplication et colle le code.',
    NOW()
),
(
    'sft_syn_webinar_evg',
    'SYN-WEBINAR-EVG',
    'Webinaire Evergreen — Closing Flash Automatique',
    'Tunnel webinaire evergreen 4 étapes : capture inscription, reminders WhatsApp J-1 + H-1 localisés, salle de webinaire + closing flash, checkout post-webinaire Mobile Money. Studio Vocal IA génère les relances dans 13 pays d''Afrique de l''Ouest et centrale.',
    'Pack Webinaire · 50 000 FCFA',
    'Webinaire & Closing',
    'WEBINAR',
    '[
        {"stepType":"OPTIN","name":"Capture inscription webinaire","position":0},
        {"stepType":"PRESENTATION","name":"Reminders WhatsApp J-1 + H-1","position":1},
        {"stepType":"WEBINAR","name":"Salle de webinaire + Closing Flash","position":2},
        {"stepType":"CHECKOUT","name":"Checkout post-webinaire Mobile Money","position":3}
    ]'::jsonb,
    E'🎥 Je partage mon tunnel Webinaire Evergreen Syncrolum ! Inscription + reminders WhatsApp + closing flash + checkout prêts.\n\n👇 Code à cloner : *SYN-WEBINAR-EVG*\n\nVa sur https://app.syncrolum.com/app/duplication et colle le code.',
    NOW()
);
