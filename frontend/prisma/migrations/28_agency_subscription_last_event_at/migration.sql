-- Migration 28 : ordre des événements Stripe (audit du 11 déc. 2026, P2-1)
-- Stripe ne garantit pas l'ordre de livraison des webhooks et peut rejouer
-- un vieil événement. On mémorise la date (`event.created`) du dernier
-- événement d'abonnement appliqué : le webhook ignore ensuite tout
-- événement plus ancien pour le même abonnement.
--
-- Colonne nullable, sans valeur par défaut : aucune réécriture de la table,
-- sans effet sur les lignes existantes (NULL = pas encore d'événement daté).
-- À appliquer AVANT de déployer le code qui lit cette colonne.

ALTER TABLE "AgencySubscription" ADD COLUMN "lastStripeEventAt" TIMESTAMP(3);
