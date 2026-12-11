'use client';

/**
 * V39 — Page d'authentification Syncrolum (portrait).
 *
 * Deux blocs verticaux centrés (max-w-md) :
 *  - Bloc supérieur ivoire (#FAF8F4) : formulaire inscription/connexion,
 *    boutons sociaux Google + Facebook, champs pro.
 *  - Bloc inférieur dark (#0B1410) : promo plan Essentiel, preuve sociale,
 *    notification sample.
 *
 * Zéro mention de version (badge "ALL-IN-ONE"), zéro icône IA, zéro
 * spinner rond (barre h-1 en chargement).
 *
 * Les champs supplémentaires (nom complet, entreprise, acceptation CGU)
 * ne sont pas requis par /api/auth/signup existant — on les envoie quand
 * même dans le payload JSON : le backend ignore les champs non déclarés
 * par son schéma Zod, donc c'est safe (frontend prêt pour quand le backend
 * ajoutera ces champs au schéma User).
 */
import React, { useMemo, useState } from 'react';
import {
  User,
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';

type AuthMode = 'signup' | 'login';
type LocaleCode = 'fr' | 'en' | 'es' | 'de' | 'ar';

const LOCALES: ReadonlyArray<{ code: LocaleCode; label: string; dir: 'ltr' | 'rtl' }> = [
  { code: 'fr', label: 'FR', dir: 'ltr' },
  { code: 'en', label: 'EN', dir: 'ltr' },
  { code: 'es', label: 'ES', dir: 'ltr' },
  { code: 'de', label: 'DE / ALL', dir: 'ltr' },
  { code: 'ar', label: 'AR', dir: 'rtl' },
];

interface Dict {
  signupTab: string;
  loginTab: string;
  signupTitle: string;
  loginTitle: string;
  signupSubtitle: (plan: string) => React.ReactNode;
  loginSubtitle: React.ReactNode;
  googleSignup: string;
  googleLogin: string;
  facebookSignup: string;
  facebookLogin: string;
  or: string;
  fullName: string;
  fullNamePh: string;
  company: string;
  companyPh: string;
  email: string;
  emailPh: string;
  password: string;
  passwordPh: string;
  showPw: string;
  hidePw: string;
  cguPrefix: string;
  cguLink: string;
  cguMiddle: string;
  confidentialityLink: string;
  signupCta: string;
  loginCta: string;
  reassure1: string;
  reassure2: string;
  reassure3: string;
  alreadyAccount: string;
  loginLink: string;
  noAccount: string;
  signupLink: string;
  promoBadge: string;
  promoBadgeRight: string;
  promoTitle: React.ReactNode;
  features: readonly string[];
  socialProof: React.ReactNode;
  notifTitle: string;
  notifMeta: string;
  notifWhen: string;
  mustAcceptCgu: string;
  genericError: string;
}

const DICTIONARIES: Record<LocaleCode, Dict> = {
  fr: {
    signupTab: 'Inscription',
    loginTab: 'Connexion',
    signupTitle: 'Créez votre compte.',
    loginTitle: 'Content de vous revoir.',
    signupSubtitle: (plan) => (
      <>
        14 jours d'essai gratuit sur le <strong>plan {plan}</strong>. Sans carte bancaire.
      </>
    ),
    loginSubtitle: <>Accédez à votre espace Syncrolum.</>,
    googleSignup: "S'inscrire avec Google",
    googleLogin: 'Se connecter avec Google',
    facebookSignup: "S'inscrire avec Facebook",
    facebookLogin: 'Se connecter avec Facebook',
    or: 'OU',
    fullName: 'Nom complet',
    fullNamePh: 'Léa Martin',
    company: 'Entreprise',
    companyPh: 'Maison Kaya',
    email: 'E-mail professionnel',
    emailPh: 'vous@entreprise.com',
    password: 'Mot de passe',
    passwordPh: '••••••••••••',
    showPw: 'Afficher le mot de passe',
    hidePw: 'Masquer le mot de passe',
    cguPrefix: "J'accepte les",
    cguLink: 'CGU',
    cguMiddle: 'et la',
    confidentialityLink: 'Politique de confidentialité',
    signupCta: 'Créer mon compte',
    loginCta: 'Se connecter',
    reassure1: '14 jours gratuits sur Essentiel',
    reassure2: 'Sans carte bancaire',
    reassure3: 'Résiliable en 1 clic',
    alreadyAccount: 'Déjà un compte ?',
    loginLink: 'Se connecter',
    noAccount: 'Pas encore de compte ?',
    signupLink: "S'inscrire",
    promoBadge: '14 JOURS OFFERTS • PLAN ESSENTIEL',
    promoBadgeRight: 'SANS ENGAGEMENT',
    promoTitle: (
      <>
        Pilotez vos ventes et opérations dès{' '}
        <span className="inline-block rounded-md bg-[#1FD67A] px-2 py-0.5 text-[#0E1512]">
          aujourd'hui
        </span>
        .
      </>
    ),
    features: [
      'Boîte de réception partagée, CRM & pipelines',
      'Sous-comptes multi-métiers indépendants',
      'Campagnes, automatisations & planification sociale',
      "Jusqu'à 5 000 contacts inclus sur Essentiel",
    ],
    socialProof: (
      <>
        Rejoignez <strong>10 000+ entreprises</strong> qui pilotent leur croissance sur Syncrolum.
      </>
    ),
    notifTitle: 'Nouvelle opportunité • Campagne ac...',
    notifMeta: 'via syncrolum.app/espace',
    notifWhen: 'À l’instant',
    mustAcceptCgu: 'Vous devez accepter les CGU et la Politique de confidentialité.',
    genericError: 'Une erreur est survenue. Réessayez dans un instant.',
  },
  en: {
    signupTab: 'Sign up',
    loginTab: 'Sign in',
    signupTitle: 'Create your account.',
    loginTitle: 'Welcome back.',
    signupSubtitle: (plan) => (
      <>
        14-day free trial on the <strong>{plan} plan</strong>. No credit card.
      </>
    ),
    loginSubtitle: <>Access your Syncrolum workspace.</>,
    googleSignup: 'Sign up with Google',
    googleLogin: 'Continue with Google',
    facebookSignup: 'Sign up with Facebook',
    facebookLogin: 'Continue with Facebook',
    or: 'OR',
    fullName: 'Full name',
    fullNamePh: 'Lea Martin',
    company: 'Company',
    companyPh: 'Maison Kaya',
    email: 'Work email',
    emailPh: 'you@company.com',
    password: 'Password',
    passwordPh: '••••••••••••',
    showPw: 'Show password',
    hidePw: 'Hide password',
    cguPrefix: 'I agree to the',
    cguLink: 'Terms of Service',
    cguMiddle: 'and the',
    confidentialityLink: 'Privacy Policy',
    signupCta: 'Create my account',
    loginCta: 'Sign in',
    reassure1: '14 free days on Essentiel',
    reassure2: 'No credit card',
    reassure3: 'Cancel in 1 click',
    alreadyAccount: 'Already have an account?',
    loginLink: 'Sign in',
    noAccount: 'No account yet?',
    signupLink: 'Sign up',
    promoBadge: '14 FREE DAYS • ESSENTIEL PLAN',
    promoBadgeRight: 'NO COMMITMENT',
    promoTitle: (
      <>
        Run sales and ops starting{' '}
        <span className="inline-block rounded-md bg-[#1FD67A] px-2 py-0.5 text-[#0E1512]">
          today
        </span>
        .
      </>
    ),
    features: [
      'Shared inbox, CRM & pipelines',
      'Independent multi-business sub-accounts',
      'Campaigns, automations & social scheduling',
      'Up to 5,000 contacts on Essentiel',
    ],
    socialProof: (
      <>
        Join <strong>10,000+ businesses</strong> running growth on Syncrolum.
      </>
    ),
    notifTitle: 'New opportunity • Campaign ac...',
    notifMeta: 'via syncrolum.app/workspace',
    notifWhen: 'Just now',
    mustAcceptCgu: 'You must accept the Terms and the Privacy Policy.',
    genericError: 'Something went wrong. Please try again.',
  },
  es: {
    signupTab: 'Registro',
    loginTab: 'Iniciar sesión',
    signupTitle: 'Crea tu cuenta.',
    loginTitle: 'Bienvenido de nuevo.',
    signupSubtitle: (plan) => (
      <>
        14 días de prueba gratuita en el <strong>plan {plan}</strong>. Sin tarjeta.
      </>
    ),
    loginSubtitle: <>Accede a tu espacio Syncrolum.</>,
    googleSignup: 'Registrarse con Google',
    googleLogin: 'Continuar con Google',
    facebookSignup: 'Registrarse con Facebook',
    facebookLogin: 'Continuar con Facebook',
    or: 'O',
    fullName: 'Nombre completo',
    fullNamePh: 'Lea Martin',
    company: 'Empresa',
    companyPh: 'Maison Kaya',
    email: 'Correo profesional',
    emailPh: 'tu@empresa.com',
    password: 'Contraseña',
    passwordPh: '••••••••••••',
    showPw: 'Mostrar contraseña',
    hidePw: 'Ocultar contraseña',
    cguPrefix: 'Acepto los',
    cguLink: 'Términos',
    cguMiddle: 'y la',
    confidentialityLink: 'Política de privacidad',
    signupCta: 'Crear mi cuenta',
    loginCta: 'Iniciar sesión',
    reassure1: '14 días gratis en Essentiel',
    reassure2: 'Sin tarjeta',
    reassure3: 'Cancelar en 1 clic',
    alreadyAccount: '¿Ya tienes cuenta?',
    loginLink: 'Iniciar sesión',
    noAccount: '¿Aún no tienes cuenta?',
    signupLink: 'Registrarse',
    promoBadge: '14 DÍAS GRATIS • PLAN ESSENTIEL',
    promoBadgeRight: 'SIN COMPROMISO',
    promoTitle: (
      <>
        Gestiona ventas y operaciones desde{' '}
        <span className="inline-block rounded-md bg-[#1FD67A] px-2 py-0.5 text-[#0E1512]">hoy</span>
        .
      </>
    ),
    features: [
      'Bandeja compartida, CRM y pipelines',
      'Subcuentas multi-negocio independientes',
      'Campañas, automatizaciones y planificación social',
      'Hasta 5 000 contactos en Essentiel',
    ],
    socialProof: (
      <>
        Únete a <strong>10 000+ empresas</strong> que crecen con Syncrolum.
      </>
    ),
    notifTitle: 'Nueva oportunidad • Campaña ac...',
    notifMeta: 'vía syncrolum.app/espacio',
    notifWhen: 'Ahora mismo',
    mustAcceptCgu: 'Debes aceptar los Términos y la Política de privacidad.',
    genericError: 'Ha ocurrido un error. Inténtalo de nuevo.',
  },
  de: {
    signupTab: 'Registrieren',
    loginTab: 'Anmelden',
    signupTitle: 'Erstellen Sie Ihr Konto.',
    loginTitle: 'Willkommen zurück.',
    signupSubtitle: (plan) => (
      <>
        14 Tage kostenlos im <strong>Plan {plan}</strong>. Ohne Kreditkarte.
      </>
    ),
    loginSubtitle: <>Zu Ihrem Syncrolum-Arbeitsbereich.</>,
    googleSignup: 'Mit Google registrieren',
    googleLogin: 'Mit Google anmelden',
    facebookSignup: 'Mit Facebook registrieren',
    facebookLogin: 'Mit Facebook anmelden',
    or: 'ODER',
    fullName: 'Vollständiger Name',
    fullNamePh: 'Lea Martin',
    company: 'Unternehmen',
    companyPh: 'Maison Kaya',
    email: 'Geschäftliche E-Mail',
    emailPh: 'sie@unternehmen.com',
    password: 'Passwort',
    passwordPh: '••••••••••••',
    showPw: 'Passwort anzeigen',
    hidePw: 'Passwort verbergen',
    cguPrefix: 'Ich akzeptiere die',
    cguLink: 'AGB',
    cguMiddle: 'und die',
    confidentialityLink: 'Datenschutzerklärung',
    signupCta: 'Konto erstellen',
    loginCta: 'Anmelden',
    reassure1: '14 Tage kostenlos auf Essentiel',
    reassure2: 'Ohne Kreditkarte',
    reassure3: 'In 1 Klick kündbar',
    alreadyAccount: 'Bereits ein Konto?',
    loginLink: 'Anmelden',
    noAccount: 'Noch kein Konto?',
    signupLink: 'Registrieren',
    promoBadge: '14 TAGE GRATIS • PLAN ESSENTIEL',
    promoBadgeRight: 'KEINE BINDUNG',
    promoTitle: (
      <>
        Steuern Sie Vertrieb und Betrieb ab{' '}
        <span className="inline-block rounded-md bg-[#1FD67A] px-2 py-0.5 text-[#0E1512]">
          heute
        </span>
        .
      </>
    ),
    features: [
      'Geteilter Posteingang, CRM & Pipelines',
      'Unabhängige Multi-Branch-Unterkonten',
      'Kampagnen, Automatisierungen & Social Planning',
      'Bis zu 5 000 Kontakte auf Essentiel',
    ],
    socialProof: (
      <>
        Werden Sie Teil von <strong>10.000+ Unternehmen</strong>, die auf Syncrolum wachsen.
      </>
    ),
    notifTitle: 'Neue Opportunität • Kampagne ac...',
    notifMeta: 'via syncrolum.app/bereich',
    notifWhen: 'Gerade eben',
    mustAcceptCgu: 'Sie müssen die AGB und die Datenschutzerklärung akzeptieren.',
    genericError: 'Es ist ein Fehler aufgetreten. Bitte erneut versuchen.',
  },
  ar: {
    signupTab: 'التسجيل',
    loginTab: 'تسجيل الدخول',
    signupTitle: 'أنشئ حسابك.',
    loginTitle: 'أهلًا بعودتك.',
    signupSubtitle: (plan) => (
      <>
        تجربة مجانية لمدة 14 يومًا على <strong>خطة {plan}</strong>. دون بطاقة.
      </>
    ),
    loginSubtitle: <>ادخل إلى مساحة Syncrolum.</>,
    googleSignup: 'التسجيل عبر Google',
    googleLogin: 'الدخول عبر Google',
    facebookSignup: 'التسجيل عبر Facebook',
    facebookLogin: 'الدخول عبر Facebook',
    or: 'أو',
    fullName: 'الاسم الكامل',
    fullNamePh: 'ليا مارتن',
    company: 'الشركة',
    companyPh: 'Maison Kaya',
    email: 'البريد المهني',
    emailPh: 'you@company.com',
    password: 'كلمة المرور',
    passwordPh: '••••••••••••',
    showPw: 'إظهار كلمة المرور',
    hidePw: 'إخفاء كلمة المرور',
    cguPrefix: 'أوافق على',
    cguLink: 'الشروط',
    cguMiddle: 'وعلى',
    confidentialityLink: 'سياسة الخصوصية',
    signupCta: 'أنشئ حسابي',
    loginCta: 'تسجيل الدخول',
    reassure1: '14 يومًا مجانيًا على Essentiel',
    reassure2: 'دون بطاقة',
    reassure3: 'إلغاء بنقرة واحدة',
    alreadyAccount: 'لديك حساب؟',
    loginLink: 'تسجيل الدخول',
    noAccount: 'لا يوجد حساب؟',
    signupLink: 'التسجيل',
    promoBadge: '14 يومًا مجانًا • خطة Essentiel',
    promoBadgeRight: 'بدون التزام',
    promoTitle: (
      <>
        أدر مبيعاتك وعملياتك منذ{' '}
        <span className="inline-block rounded-md bg-[#1FD67A] px-2 py-0.5 text-[#0E1512]">
          اليوم
        </span>
        .
      </>
    ),
    features: [
      'صندوق مشترك و CRM و قنوات بيع',
      'حسابات فرعية مستقلة متعددة المهن',
      'حملات وأتمتة وجدولة اجتماعية',
      'حتى 5 000 جهة اتصال على Essentiel',
    ],
    socialProof: (
      <>
        انضم إلى <strong>+10 000 شركة</strong> تدير نموها على Syncrolum.
      </>
    ),
    notifTitle: 'فرصة جديدة • حملة اك...',
    notifMeta: 'عبر syncrolum.app/espace',
    notifWhen: 'الآن',
    mustAcceptCgu: 'يجب قبول الشروط وسياسة الخصوصية.',
    genericError: 'حدث خطأ. أعد المحاولة.',
  },
};

interface SyncrolumSplitAuthPageProps {
  defaultLocale?: LocaleCode;
  defaultMode?: AuthMode;
  planName?: string;
}

export function SyncrolumSplitAuthPage({
  defaultLocale = 'fr',
  defaultMode = 'signup',
  planName = 'Essentiel',
}: SyncrolumSplitAuthPageProps): React.JSX.Element {
  const [mode, setMode] = useState<AuthMode>(defaultMode);
  const [locale, setLocale] = useState<LocaleCode>(defaultLocale);
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptCgu, setAcceptCgu] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const d = DICTIONARIES[locale];
  const localeMeta = useMemo(() => LOCALES.find((l) => l.code === locale) ?? LOCALES[0]!, [locale]);
  const isSignup = mode === 'signup';

  const handleOauth = (provider: 'google' | 'facebook'): void => {
    setError(null);
    setLoading(true);
    const params = new URLSearchParams({ next: '/app/dashboard', locale });
    window.location.assign(`/api/auth/oauth/${provider}/start?${params.toString()}`);
  };

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (isSignup && !acceptCgu) {
      setError(d.mustAcceptCgu);
      return;
    }

    setLoading(true);
    try {
      if (isSignup) {
        await api('/api/auth/signup', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
            name: fullName.trim() || undefined,
            company: company.trim() || undefined,
            locale,
          }),
        });
        window.location.assign(
          `/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`,
        );
      } else {
        await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        });
        window.location.assign('/app/dashboard');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || d.genericError);
      } else {
        setError(d.genericError);
      }
      setLoading(false);
    }
  };

  return (
    <div dir={localeMeta.dir} lang={locale} className="min-h-screen bg-[#F4F1EA] px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        {/* ─────────── Bloc supérieur clair ─────────── */}
        <div className="relative overflow-hidden rounded-[24px] border border-[#E3DDD2] bg-[#FAF8F4] shadow-[0_18px_40px_-24px_rgba(14,21,18,0.18)]">
          {loading && (
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 overflow-hidden">
              <div className="h-full w-1/3 animate-pulse bg-[#1FD67A]" />
            </div>
          )}

          <div className="p-6 sm:p-7">
            {/* Topbar : logo + switch + langue */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 rounded-[14px] border border-[#E3DDD2] bg-white px-2.5 py-1.5">
                <span className="grid h-6 w-6 place-items-center rounded-[6px] bg-[#0E1512] text-[13px] font-bold text-[#1FD67A]">
                  S
                </span>
                <span className="text-sm font-semibold text-[#0E1512]">Syncrolum</span>
              </div>

              <div className="flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-white p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`rounded-full px-3 py-1 transition ${
                    isSignup ? 'bg-[#0E1512] text-[#F4F1EA]' : 'text-[#4A5550] hover:text-[#0E1512]'
                  }`}
                >
                  {d.signupTab}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`rounded-full px-3 py-1 transition ${
                    !isSignup
                      ? 'bg-[#0E1512] text-[#F4F1EA]'
                      : 'text-[#4A5550] hover:text-[#0E1512]'
                  }`}
                >
                  {d.loginTab}
                </button>
              </div>

              <div className="relative">
                <select
                  aria-label="Langue"
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as LocaleCode)}
                  className="appearance-none rounded-full border border-[#E3DDD2] bg-white px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#4A5550] focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/40"
                >
                  {LOCALES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Titre + sous-titre */}
            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#0E1512] sm:text-[26px]">
              {isSignup ? d.signupTitle : d.loginTitle}
            </h1>
            <p className="mt-1.5 text-sm text-[#4A5550]">
              {isSignup ? d.signupSubtitle(planName) : d.loginSubtitle}
            </p>

            {/* Boutons sociaux */}
            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={() => handleOauth('google')}
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2.5 rounded-[12px] border border-[#E3DDD2] bg-white px-4 py-3 text-sm font-semibold text-[#0E1512] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <path
                    fill="#4285F4"
                    d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.1 6.2 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"
                  />
                  <path
                    fill="#34A853"
                    d="M6.3 14.6l6.6 4.8C14.7 15.9 19 13 24 13c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34.1 7 29.3 4.9 24 4.9c-7.7 0-14.3 4.4-17.7 10.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M24 44c5.2 0 9.9-2 13.5-5.3l-6.2-5.1c-2 1.5-4.6 2.4-7.3 2.4-5.3 0-9.7-3.1-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"
                  />
                  <path
                    fill="#EA4335"
                    d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.6l6.2 5.1C41.3 35.4 44 30.1 44 24c0-1.2-.1-2.4-.4-3.5z"
                  />
                </svg>
                {isSignup ? d.googleSignup : d.googleLogin}
              </button>

              <button
                type="button"
                onClick={() => handleOauth('facebook')}
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2.5 rounded-[12px] border border-[#E3DDD2] bg-white px-4 py-3 text-sm font-semibold text-[#0E1512] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] transition hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect width="24" height="24" rx="4" fill="#1877F2" />
                  <path
                    d="M15.3 12.75h-2.1V21h-3.3v-8.25H8.4v-2.85h1.5v-1.65c0-1.5.75-3.75 3.75-3.75l2.7.03v2.7h-1.95c-.3 0-.75.15-.75.9v1.77h2.7l-.3 2.85z"
                    fill="#FFFFFF"
                  />
                </svg>
                {isSignup ? d.facebookSignup : d.facebookLogin}
              </button>
            </div>

            {/* Séparateur OU */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E3DDD2]" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6E7A74]">
                {d.or}
              </span>
              <div className="h-px flex-1 bg-[#E3DDD2]" />
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignup && (
                <>
                  <FieldWrap label={d.fullName} icon={<User className="h-4 w-4" />}>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={d.fullNamePh}
                      className="w-full bg-transparent text-sm text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none"
                      autoComplete="name"
                    />
                  </FieldWrap>

                  <FieldWrap label={d.company} icon={<Building2 className="h-4 w-4" />}>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={d.companyPh}
                      className="w-full bg-transparent text-sm text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none"
                      autoComplete="organization"
                    />
                  </FieldWrap>
                </>
              )}

              <FieldWrap label={d.email} icon={<Mail className="h-4 w-4" />}>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={d.emailPh}
                  className="w-full bg-transparent text-sm text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none"
                  autoComplete="email"
                />
              </FieldWrap>

              <FieldWrap
                label={d.password}
                icon={<Lock className="h-4 w-4" />}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? d.hidePw : d.showPw}
                    className="rounded-md p-1 text-[#6E7A74] hover:text-[#0E1512]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              >
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={d.passwordPh}
                  className="w-full bg-transparent text-sm text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  minLength={isSignup ? 12 : undefined}
                />
              </FieldWrap>

              {isSignup && (
                <label className="flex items-start gap-2.5 text-xs text-[#4A5550]">
                  <input
                    type="checkbox"
                    checked={acceptCgu}
                    onChange={(e) => setAcceptCgu(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#9AA6A0] text-[#1FD67A] focus:ring-[#1FD67A]/40"
                  />
                  <span>
                    {d.cguPrefix}{' '}
                    <a href="/legal#cgv" className="font-semibold text-[#0E1512] underline">
                      {d.cguLink}
                    </a>{' '}
                    {d.cguMiddle}{' '}
                    <a
                      href="/legal#confidentialite"
                      className="font-semibold text-[#0E1512] underline"
                    >
                      {d.confidentialityLink}
                    </a>
                    .
                  </span>
                </label>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#1FD67A] px-4 py-3.5 text-sm font-bold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition hover:bg-[#19BE6B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSignup ? d.signupCta : d.loginCta}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </button>

              {isSignup && (
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[#4A5550]">
                  <span className="inline-flex items-center gap-1">
                    <Check className="h-3 w-3 text-[#1FD67A]" />
                    {d.reassure1}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Check className="h-3 w-3 text-[#1FD67A]" />
                    {d.reassure2}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Check className="h-3 w-3 text-[#1FD67A]" />
                    {d.reassure3}
                  </span>
                </div>
              )}
            </form>

            <div className="mt-6 border-t border-[#E3DDD2] pt-4 text-center text-xs text-[#4A5550]">
              {isSignup ? d.alreadyAccount : d.noAccount}{' '}
              <button
                type="button"
                onClick={() => setMode(isSignup ? 'login' : 'signup')}
                className="font-semibold text-[#0E1512] underline"
              >
                {isSignup ? d.loginLink : d.signupLink}
              </button>
            </div>
          </div>
        </div>

        {/* ─────────── Bloc inférieur sombre ─────────── */}
        <div className="relative overflow-hidden rounded-[24px] border border-[#1F2B26] bg-[#0B1410] p-6 text-[#F4F1EA] sm:p-7">
          <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_30%_20%,rgba(31,214,122,0.18),transparent_55%)]" />

          <div className="relative flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2B26] bg-[#151F1B] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#1FD67A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1FD67A]" />
              {d.promoBadge}
            </span>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9AA6A0]">
              {d.promoBadgeRight}
            </span>
          </div>

          <h2 className="relative mt-6 text-[26px] font-extrabold leading-tight tracking-tight text-[#F4F1EA]">
            {d.promoTitle}
          </h2>

          <ul className="relative mt-5 space-y-2.5 text-sm text-[#F4F1EA]">
            {d.features.map((f) => (
              <li key={f} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#1FD67A]/20 text-[#1FD67A]">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                <span>{f}</span>
              </li>
            ))}
          </ul>

          <div className="relative mt-6 flex items-start gap-3 border-t border-[#1F2B26] pt-4">
            <div className="flex -space-x-1.5">
              <AvatarInitials bg="#1877F2" text="LM" />
              <AvatarInitials bg="#1FD67A" text="MK" />
              <AvatarInitials bg="#F59E0B" text="AD" />
              <AvatarInitials bg="#151F1B" text="+" ring />
            </div>
            <p className="text-xs text-[#9AA6A0]">{d.socialProof}</p>
          </div>

          <div className="relative mt-5 flex items-center gap-3 rounded-[14px] border border-[#1F2B26] bg-white/95 p-3 text-[#0E1512]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F4F1EA] text-[#0E1512]">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{d.notifTitle}</p>
              <p className="truncate font-mono text-[10px] text-[#6E7A74]">{d.notifMeta}</p>
            </div>
            <span className="shrink-0 rounded-full border border-[#E3DDD2] bg-[#F4F1EA] px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-[#4A5550]">
              {d.notifWhen}
            </span>
          </div>

          <p className="relative mt-5 flex items-center justify-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9AA6A0]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1FD67A]" />
            DIGIPROS MEDIA LLP · OC440655 · ALL-IN-ONE
          </p>
        </div>
      </div>
    </div>
  );
}

interface FieldWrapProps {
  label: string;
  icon: React.ReactNode;
  trailing?: React.ReactNode;
  children: React.ReactNode;
}

function FieldWrap({ label, icon, trailing, children }: FieldWrapProps): React.JSX.Element {
  return (
    <div>
      <label className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
        {label}
      </label>
      <div className="mt-1.5 flex items-center gap-2.5 rounded-[12px] border border-[#E3DDD2] bg-white px-3 py-2.5 shadow-[0_4px_12px_-8px_rgba(14,21,18,0.08)] focus-within:border-[#0E1512]">
        <span className="shrink-0 text-[#6E7A74]">{icon}</span>
        <div className="min-w-0 flex-1">{children}</div>
        {trailing && <div className="shrink-0">{trailing}</div>}
      </div>
    </div>
  );
}

interface AvatarInitialsProps {
  bg: string;
  text: string;
  ring?: boolean;
}

function AvatarInitials({ bg, text, ring }: AvatarInitialsProps): React.JSX.Element {
  return (
    <span
      className={`grid h-6 w-6 place-items-center rounded-full font-mono text-[9px] font-bold uppercase text-white ${
        ring ? 'ring-2 ring-[#0B1410]' : ''
      }`}
      style={{ backgroundColor: bg }}
    >
      {text}
    </span>
  );
}
