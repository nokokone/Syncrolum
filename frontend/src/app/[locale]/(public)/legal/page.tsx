import type { Metadata } from 'next';
import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';

/* =======================================================================
   V29 — Page légale unifiée /legal (CGV + Confidentialité + Mentions
   légales), structure fournie par le user + contenu complet des deux
   markdown de référence. Volontairement hors du route group (marketing)
   pour que le header "Retour à Syncrolum" du design charte v2 remplace
   le Header legacy — une seule barre, pas de double header.
   ======================================================================= */

export const metadata: Metadata = {
  title: 'CGV, Confidentialité & Mentions Légales — Syncrolum OS V2',
  description:
    'Conditions Générales de Vente, Politique de Confidentialité et Mentions Légales de la plateforme Syncrolum OS V2, éditée par DIGIPROS MEDIA LLP.',
};

const SHELL = 'min-h-screen bg-[#F4F1EA] text-[#0E1512]';
const CARD =
  'rounded-[20px] border border-[#E3DDD2] bg-white shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]';
const PANEL =
  'rounded-[20px] border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]';
const TILE = 'rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-4';
const EYEBROW = 'font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]';
const EYEBROW_DARK = 'font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1FD67A]';

export default async function LegalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className={SHELL}>
      <header className="sticky top-0 z-30 border-b border-[#E3DDD2] bg-[#F4F1EA]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="text-sm font-bold text-[#0E1512] transition hover:text-[#0B5D35]"
          >
            ← Retour à Syncrolum OS V2
          </Link>
          <nav className="hidden items-center gap-5 font-mono text-xs font-semibold text-[#4A5550] sm:flex">
            <a href="#cgv" className="transition hover:text-[#0E1512]">
              CGV
            </a>
            <a href="#confidentialite" className="transition hover:text-[#0E1512]">
              CONFIDENTIALITÉ
            </a>
            <a href="#mentions-legales" className="transition hover:text-[#0E1512]">
              MENTIONS LÉGALES
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
        <section className={`${PANEL} p-6 sm:p-10`}>
          <span className={EYEBROW_DARK}>INFORMATIONS JURIDIQUES · DIGIPROS MEDIA LLP</span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            CGV, Politique de Confidentialité &amp; Mentions Légales
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#9AA6A0] sm:text-base">
            Plateforme Syncrolum OS V2 (nom de code produit : <em>RezoFlow</em>) — société
            enregistrée en Angleterre et au Pays de Galles sous le numéro OC440655. Les documents
            ci-dessous sont fournis à titre de structure opérationnelle et doivent être relus par un
            conseil juridique pour les juridictions cibles (Royaume-Uni, Côte d&apos;Ivoire / UEMOA,
            Union européenne).
          </p>
          <p className="mt-4 font-mono text-xs text-[#9AA6A0]">
            DERNIÈRE MISE À JOUR · 11 DÉCEMBRE 2026
          </p>
        </section>

        {/* ===== CGV ===== */}
        <section id="cgv" className={`${CARD} space-y-5 p-6 sm:p-10`}>
          <span className={EYEBROW}>ARTICLE 01 · CONDITIONS GÉNÉRALES DE VENTE</span>
          <h2 className="text-2xl font-extrabold text-[#0E1512] sm:text-3xl">
            Conditions Générales de Vente &amp; d&apos;Utilisation (CGV)
          </h2>

          <LegalArticle
            index="1"
            title="Objet et champ d'application"
            body={
              <>
                Les présentes Conditions Générales de Vente et d&apos;Utilisation (
                <strong>CGV</strong>) régissent l&apos;accès et l&apos;utilisation de la plateforme
                logicielle <strong>Syncrolum OS V2</strong> (<em>RezoFlow</em>), éditée par{' '}
                <strong>DIGIPROS MEDIA LLP</strong> (Partnership No. OC440655, siège social : 71-75
                Shelton Street, Covent Garden, London, WC2H 9JQ, United Kingdom). Toute création de
                compte, commande d&apos;offre ou utilisation des services emporte l&apos;acceptation
                pleine et entière des présentes CGV.
              </>
            }
          />

          <LegalArticle
            index="2"
            title="Accès au service et comptes multi-tenant"
            body={
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  L&apos;utilisateur crée un compte et rattache son accès à une ou plusieurs
                  organisations (espace principal ou sous-compte géré en mode agence).
                </li>
                <li>
                  L&apos;utilisateur est responsable de la confidentialité de ses identifiants, de
                  la validité des informations fournies et des actions effectuées sous son compte ou
                  par les membres de son organisation.
                </li>
                <li>
                  <strong>DIGIPROS MEDIA LLP</strong> se réserve le droit de suspendre ou résilier
                  un accès en cas d&apos;utilisation frauduleuse, illicite, abusive ou contraire aux
                  présentes CGV.
                </li>
              </ol>
            }
          />

          <LegalArticle
            index="3"
            title="Fonctionnalités, modules et marketing de réseau"
            body={
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  <strong>Syncrolum OS V2</strong> met à disposition des outils SaaS (CRM,
                  pipelines, tunnels, automatisations, portefeuille, gestion multi-comptes) ainsi
                  que des modules dédiés au marketing de réseau lorsque l&apos;option est activée
                  sur l&apos;organisation (
                  <code className="rounded bg-[#FAF8F4] px-1.5 py-0.5 font-mono text-xs text-[#0B5D35]">
                    mlmEnabled
                  </code>
                  ).
                </li>
                <li>
                  <strong>Absence de garantie de revenus :</strong> les simulateurs de projection,
                  outils de prospection, scripts et modèles de tunnels (<em>Share Funnels</em>) sont
                  fournis à titre d&apos;aide à l&apos;organisation et au pilotage. Ils ne
                  constituent en aucun cas une promesse ou une garantie de gain financier, de
                  chiffre d&apos;affaires, de recrutement ou de progression de rang.
                </li>
                <li>
                  Chaque utilisateur ou leader demeure seul responsable de la conformité de ses
                  pratiques commerciales, de ses communications et de ses obligations fiscales ou
                  sociales dans son pays d&apos;activité.
                </li>
              </ol>
            }
          />

          <LegalArticle
            index="4"
            title="Tarifs, paiements et retraits"
            body={
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Les tarifs des formules sont indiqués en euros (
                  <code className="font-mono">EUR</code>) ou dans la devise applicable au moment de
                  la commande, hors éventuelles taxes ou frais propres aux opérateurs de paiement ou
                  de télécommunications.
                </li>
                <li>
                  Les paiements peuvent être traités via les prestataires configurés (cartes
                  bancaires via Stripe, PayPal, ou solutions Mobile Money telles que Wave, Orange
                  Money, MTN MoMo via les passerelles intégrées).
                </li>
                <li>
                  Toute demande de retrait ou de versement sur le portefeuille est soumise aux
                  vérifications de sécurité, de solde disponible, de seuil/fréquence et aux règles
                  de traitement du prestataire concerné.
                </li>
              </ol>
            }
          />

          <LegalArticle
            index="5"
            title="Garantie de remboursement (14 jours) et rétractation"
            body={
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Sauf exclusion légale applicable aux contenus numériques immédiatement exécutés
                  avec consentement exprès lorsque la loi locale le prévoit,{' '}
                  <strong>DIGIPROS MEDIA LLP</strong> propose une garantie commerciale de{' '}
                  <strong>14 jours</strong> à compter de l&apos;achat initial selon les modalités
                  affichées lors de la commande.
                </li>
                <li>
                  Toute demande de remboursement dans le cadre de cette garantie doit être adressée
                  à{' '}
                  <a
                    href="mailto:konenoko83@gmail.com"
                    className="font-mono text-[#0B5D35] transition hover:underline"
                  >
                    konenoko83@gmail.com
                  </a>{' '}
                  en précisant l&apos;adresse email du compte et la référence de transaction.
                </li>
              </ol>
            }
          />

          <LegalArticle
            index="6"
            title="Disponibilité, maintenance et responsabilité"
            body={
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  <strong>DIGIPROS MEDIA LLP</strong> s&apos;efforce d&apos;assurer une haute
                  disponibilité de la plateforme, sans garantir une absence totale
                  d&apos;interruptions liées à la maintenance, aux mises à jour ou à des
                  défaillances de services tiers (hébergeur, base de données, opérateurs
                  télécoms/paiement, réseau).
                </li>
                <li>
                  Dans les limites permises par la loi applicable, la responsabilité de{' '}
                  <strong>DIGIPROS MEDIA LLP</strong> au titre des présentes CGV est limitée aux
                  dommages directs prouvés et plafonnée au montant effectivement payé par le client
                  au cours des douze (12) derniers mois précédant le fait générateur.{' '}
                  <strong>DIGIPROS MEDIA LLP</strong> ne saurait être tenue responsable des pertes
                  de profits, pertes de données imputables à l&apos;utilisateur ou dommages
                  indirects.
                </li>
              </ol>
            }
          />

          <LegalArticle
            index="7"
            title="Droit applicable et règlement des litiges"
            body={
              <>
                Les présentes CGV sont régies par le droit d&apos;
                <strong>Angleterre et du Pays de Galles</strong>, sous réserve des dispositions
                impératives de protection du consommateur applicables dans le pays de résidence du
                client. À défaut de résolution amiable via{' '}
                <a
                  href="mailto:konenoko83@gmail.com"
                  className="font-mono text-[#0B5D35] transition hover:underline"
                >
                  konenoko83@gmail.com
                </a>
                , tout litige sera soumis aux juridictions compétentes.
              </>
            }
          />
        </section>

        {/* ===== CONFIDENTIALITÉ ===== */}
        <section id="confidentialite" className={`${CARD} space-y-5 p-6 sm:p-10`}>
          <span className={EYEBROW}>ARTICLE 02 · DONNÉES PERSONNELLES</span>
          <h2 className="text-2xl font-extrabold text-[#0E1512] sm:text-3xl">
            Politique de Confidentialité
          </h2>

          <LegalArticle
            index="1"
            title="Données collectées"
            body={
              <ul className="space-y-2.5 text-sm leading-relaxed text-[#4A5550] sm:text-base">
                <li>
                  <strong>Données de compte et d&apos;authentification :</strong> adresse email,
                  identifiants de connexion, jetons de session / rafraîchissement, informations de
                  compte OAuth (ex. Google) lorsque l&apos;utilisateur connecte son compte.
                </li>
                <li>
                  <strong>Données d&apos;organisation et d&apos;équipe :</strong> nom
                  d&apos;organisation (espace principal ou sous-compte agence), appartenance et
                  rôles (<code className="font-mono text-xs">OWNER</code>,{' '}
                  <code className="font-mono text-xs">ADMIN</code>,{' '}
                  <code className="font-mono text-xs">MEMBER</code>), paramètres métier (dont
                  l&apos;activation des modules réseau).
                </li>
                <li>
                  <strong>Données d&apos;activité, CRM et réseau :</strong> contacts, leads,
                  pipelines, tunnels, éléments de généalogie/réseau, volumes et transactions
                  déclarés dans l&apos;espace.
                </li>
                <li>
                  <strong>Données techniques et de sécurité :</strong> journaux de requêtes (
                  <code className="font-mono text-xs">requestId</code>), horodatages,
                  adresses/métadonnées de sécurité, jetons CSRF, suivi des erreurs (Sentry) et
                  traces d&apos;audit administrateur.
                </li>
              </ul>
            }
          />

          <LegalArticle
            index="2"
            title="Finalités et bases du traitement"
            body={
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Fournir, authentifier et maintenir l&apos;accès aux espaces de travail et aux
                  fonctionnalités souscrites.
                </li>
                <li>
                  Assurer l&apos;isolation stricte des données entre organisations et sous-comptes.
                </li>
                <li>
                  Traiter les paiements, webhooks, demandes de retrait et opérations
                  d&apos;administration/audit.
                </li>
                <li>
                  Prévenir les abus, fraudes et incidents de sécurité (rate limiting, protection
                  CSRF, journaux techniques).
                </li>
                <li>
                  Respecter les obligations légales, comptables et réglementaires applicables.
                </li>
              </ol>
            }
          />

          <LegalArticle
            index="3"
            title="Sous-traitants et transferts de données"
            body={
              <>
                Les données peuvent être hébergées ou traitées par les prestataires techniques
                listés ci-dessous ainsi que par les prestataires de paiement sélectionnés (ex.
                Saspay / Mobile Money, Stripe, PayPal), dans le respect des garanties contractuelles
                et techniques appropriées. Les clés sensibles et secrets sont chiffrés ou masqués
                dans les journaux applicatifs.
              </>
            }
          />

          <LegalArticle
            index="4"
            title="Sécurité, conservation et droits des utilisateurs"
            body={
              <ul className="space-y-2.5 text-sm leading-relaxed text-[#4A5550] sm:text-base">
                <li>
                  <strong>Sécurité :</strong> cookies{' '}
                  <code className="font-mono text-xs">httpOnly</code> /{' '}
                  <code className="font-mono text-xs">SameSite=Lax</code> /{' '}
                  <code className="font-mono text-xs">Secure</code> en production, protection CSRF
                  double-submit, hachage sécurisé des mots de passe, transactions sérialisables et
                  verrous sur les opérations sensibles.
                </li>
                <li>
                  <strong>Conservation :</strong> les données sont conservées pendant la durée
                  d&apos;utilisation du service, puis archivées ou supprimées selon les obligations
                  légales et les politiques de rétention.
                </li>
                <li>
                  <strong>Vos droits :</strong> vous pouvez demander l&apos;accès, la rectification,
                  la portabilité ou la suppression de vos données personnelles, ainsi que la
                  limitation ou l&apos;opposition à certains traitements, en écrivant à{' '}
                  <a
                    href="mailto:konenoko83@gmail.com"
                    className="font-mono text-[#0B5D35] transition hover:underline"
                  >
                    konenoko83@gmail.com
                  </a>
                  .
                </li>
              </ul>
            }
          />
        </section>

        {/* ===== MENTIONS LÉGALES ===== */}
        <section id="mentions-legales" className={`${CARD} space-y-5 p-6 sm:p-10`}>
          <span className={EYEBROW}>ARTICLE 03 · IDENTITÉ DE L&apos;ÉDITEUR</span>
          <h2 className="text-2xl font-extrabold text-[#0E1512] sm:text-3xl">Mentions Légales</h2>

          <h3 className="text-base font-bold text-[#0E1512]">1. Éditeur de la plateforme</h3>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <InfoTile label="DÉNOMINATION SOCIALE" value="DIGIPROS MEDIA LLP" />
            <InfoTile
              label="FORME JURIDIQUE"
              value="Limited Liability Partnership (LLP Act 2000, Angleterre & Pays de Galles)"
            />
            <InfoTile label="NUMÉRO D'IMMATRICULATION" value="OC440655" mono />
            <InfoTile label="DATE D'INCORPORATION" value="14 janvier 2022" />
            <InfoTile
              label="SIÈGE SOCIAL ENREGISTRÉ"
              value="71-75 Shelton Street, Covent Garden, London, WC2H 9JQ, United Kingdom"
            />
            <InfoTile label="MEMBRES DÉSIGNÉS" value="Noko Kone & Tindio Kone" />
            <div className={`${TILE} sm:col-span-2`}>
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                CONTACT / SUPPORT
              </dt>
              <dd className="mt-1 space-y-1 text-sm">
                <p className="font-mono text-[#0B5D35]">
                  <a href="mailto:konenoko83@gmail.com" className="transition hover:underline">
                    konenoko83@gmail.com
                  </a>
                </p>
                <p className="font-mono text-xs text-[#6E7A74]">
                  Adresses dédiées <em>contact@syncrolum.com</em> et <em>support@syncrolum.com</em>{' '}
                  activées dès configuration DNS.
                </p>
              </dd>
            </div>
          </dl>

          <h3 className="pt-4 text-base font-bold text-[#0E1512]">
            2. Hébergement et infrastructure technique
          </h3>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <InfoTile
              label="APPLICATION WEB & FONCTIONS"
              value="Vercel Inc. (Next.js 16 App Router, Node.js runtime)"
            />
            <InfoTile label="BASE DE DONNÉES" value="Neon (PostgreSQL managé)" />
            <InfoTile label="CACHE & RATE LIMITING" value="Upstash Redis" />
            <InfoTile label="STOCKAGE MÉDIAS & CDN" value="Cloudinary" />
            <InfoTile label="MESSAGERIE TRANSACTIONNELLE" value="Resend" />
            <InfoTile label="OBSERVABILITÉ" value="Sentry" />
          </dl>

          <h3 className="pt-4 text-base font-bold text-[#0E1512]">3. Propriété intellectuelle</h3>
          <p className="text-sm leading-relaxed text-[#4A5550] sm:text-base">
            L&apos;ensemble des contenus, architectures applicatives, interfaces, marques,
            dénominations, bases de modèles (<em>Share Funnels</em>, scripts de prospection) et
            documentations associés à <strong>Syncrolum OS V2</strong> sont protégés par les droits
            de propriété intellectuelle applicables. Toute reproduction, extraction ou exploitation
            non autorisée en dehors des droits concédés par la licence ou l&apos;abonnement est
            interdite.
          </p>
        </section>

        {/* ===== FOOTER DU DOCUMENT ===== */}
        <section className={`${PANEL} p-6 text-center sm:p-10`}>
          <span className={EYEBROW_DARK}>DES QUESTIONS ?</span>
          <p className="mt-2 text-lg font-bold text-white sm:text-xl">
            Contactez l&apos;équipe Syncrolum
          </p>
          <p className="mt-3 text-sm text-[#9AA6A0]">
            Pour toute question juridique, demande d&apos;exercice de vos droits ou réclamation :
          </p>
          <a
            href="mailto:konenoko83@gmail.com"
            className="mt-5 inline-flex items-center gap-2 rounded-[12px] bg-[#1FD67A] px-6 py-3 text-sm font-bold text-[#0E1512] shadow-[0_10px_26px_-6px_rgba(31,214,122,0.35)] transition hover:-translate-y-0.5 hover:bg-[#19BE6B]"
          >
            konenoko83@gmail.com
          </a>
          <p className="mt-5 font-mono text-[11px] text-[#9AA6A0]">
            © 2026 DIGIPROS MEDIA LLP · OC440655 · LONDON, UK
          </p>
        </section>
      </main>
    </div>
  );
}

function LegalArticle({
  index,
  title,
  body,
}: {
  index: string;
  title: string;
  body: React.ReactNode;
}) {
  return (
    <article className="space-y-2.5 border-l-2 border-[#1FD67A]/40 pl-4">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#0B5D35]">
        {index}. {title}
      </p>
      <div className="text-sm leading-relaxed text-[#4A5550] sm:text-base">{body}</div>
    </article>
  );
}

function InfoTile({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className={TILE}>
      <dt className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
        {label}
      </dt>
      <dd className={`mt-1 ${mono ? 'font-mono font-bold' : 'font-bold'} text-[#0E1512]`}>
        {value}
      </dd>
    </div>
  );
}
