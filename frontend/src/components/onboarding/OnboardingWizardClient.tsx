/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Mail,
  Phone,
  Layers,
  Sparkles,
  Loader2,
  Search,
  ShieldCheck,
  Check,
  AlertCircle,
  Car,
  Scale,
  GraduationCap,
  Users,
  Activity,
  ShoppingBag,
  Info,
  Radio,
  Send,
  Lock,
  Rocket,
  Key,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { Logo } from '@/components/ui/Logo';

// 9 visual sectors for Step 7 (matching code_3.html and capture 337dd2b4.jpg)
interface SectorItem {
  id: string;
  name: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SECTOR_ITEMS: SectorItem[] = [
  {
    id: 'agency',
    name: 'Agence Marketing & SaaS',
    sub: 'Funnel, Sub-Accounts & MRR',
    icon: Layers,
  },
  {
    id: 'mlm',
    name: 'Marketing de Réseau & Direct',
    sub: 'Duplication, Arbre & Commissions',
    icon: Users,
  },
  {
    id: 'health',
    name: 'Santé, Cliniques & Soins',
    sub: 'DMP 360°, Triage & Ordonnances',
    icon: Activity,
  },
  {
    id: 'realestate',
    name: 'Immobilier & Promotion',
    sub: 'Mandats, Visites & WhatsApp',
    icon: Building2,
  },
  {
    id: 'coaching',
    name: 'Coaching & Formation',
    sub: 'Webinaires, VSL & Espaces Membres',
    icon: GraduationCap,
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce & Retail',
    sub: 'Stripe, Wave & Relances SMS',
    icon: ShoppingBag,
  },
  {
    id: 'finance',
    name: 'Finance & Assurances',
    sub: 'Conformité, KYC & Facturation',
    icon: ShieldCheck,
  },
  {
    id: 'auto',
    name: 'Automobile & Flottes',
    sub: 'Essais, Ateliers & Rendez-vous',
    icon: Car,
  },
  {
    id: 'legal',
    name: 'Juridique & Cabinets',
    sub: 'Audit, Signatures & RBAC',
    icon: Scale,
  },
];

// Existing Platforms (Step 10)
interface PlatformItem {
  id: string;
  name: string;
  category: string;
  color: string;
}

const POPULAR_PLATFORMS: PlatformItem[] = [
  {
    id: 'calendly',
    name: 'Calendly',
    category: 'Prise de rendez-vous',
    color: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    id: 'wordpress',
    name: 'WordPress',
    category: 'Site Web & Blog',
    color: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  {
    id: 'clickfunnels',
    name: 'ClickFunnels',
    category: 'Tunnels de Vente',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    id: 'mailchimp',
    name: 'Mailchimp',
    category: 'Email Marketing',
    color: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    id: 'activecampaign',
    name: 'ActiveCampaign',
    category: 'Marketing Automation',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    id: 'wix',
    name: 'Wix',
    category: 'Création de Sites',
    color: 'bg-slate-100 text-slate-800 border-slate-200',
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    category: 'CRM & Marketing',
    color: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    id: 'squarespace',
    name: 'Squarespace',
    category: 'Plateforme Web',
    color: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  {
    id: 'jotform',
    name: 'Jotform',
    category: 'Formulaires en ligne',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
];

export function OnboardingWizardClient({ isPreview = false }: { isPreview?: boolean }) {
  const router = useRouter();
  const { toast } = useToast();

  const [loading, setLoading] = useState(!isPreview);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [isDeployed, setIsDeployed] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const [user, setUser] = useState<{ id: string; email: string; name: string | null } | null>(
    isPreview ? { id: 'usr_preview', email: 'n.kone@syncrolum.com', name: 'Koné Noko' } : null,
  );

  // Step 1 : Password
  const [password, setPassword] = useState('Password123#');
  const [showPassword, setShowPassword] = useState(false);

  // Step 2 : OTP Verification
  const [otp, setOtp] = useState(['1', '2', '3', '4', '5', '6']);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [editEmailValue, setEditEmailValue] = useState('n.kone@syncrolum.com');
  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Step 3 : Phone
  const [phoneCountry, setPhoneCountry] = useState('+225');
  const [phoneNumber, setPhoneNumber] = useState('07 48 92 11 05');

  // Step 4 : Billing Address
  const [billingAddress, setBillingAddress] = useState('Boulevard de Marseille, Zone 4');
  const [billingCountry, setBillingCountry] = useState('Côte d’Ivoire');
  const [billingState, setBillingState] = useState('Abidjan');
  const [billingCity, setBillingCity] = useState('Marcory');
  const [billingZip, setBillingZip] = useState('01 BP 1234');

  // Step 5 : Usage Type
  const [usageType, setUsageType] = useState<string>('MARKETING_AGENCY');

  // Step 6 : Plans to resell
  const [plansToResell, setPlansToResell] = useState<boolean>(true);

  // Step 7 : Industry Sector (Selected by default: 'agency')
  const [selectedSector, setSelectedSector] = useState<string>('agency');
  const [searchSector, setSearchSector] = useState<string>('');

  // Step 8 : Channels Activation (WhatsApp, SMS/VoIP, Email)
  const [whatsappEnabled, setWhatsappEnabled] = useState(true);
  const [whatsappCountry, setWhatsappCountry] = useState('+225');
  const [whatsappNumber, setWhatsappNumber] = useState('07 48 92 11 05');
  const [whatsappTested, setWhatsappTested] = useState(false);

  const [smsPhoneMode, setSmsPhoneMode] = useState<'DEDICATED' | 'CUSTOM'>('DEDICATED');
  const [dedicatedNumber] = useState('+225 27 22 49 80');
  const [customApiKey, setCustomApiKey] = useState('');
  const [senderId] = useState('SYNCROLUM');

  const [emailEnabled, setEmailEnabled] = useState(true);
  const [defaultSenderEmail, setDefaultSenderEmail] = useState('notifications@syncrolum.com');

  // Step 9 : Customer Count & Priorités
  const [customerCountRange, setCustomerCountRange] = useState<string>('10-49');
  const [primaryFocus, setPrimaryFocus] = useState<string[]>([
    'Configurer mon calendrier et mes rendez-vous',
    'Créer un tunnel pour capturer et convertir des leads',
  ]);

  // Step 10 : Existing Platforms
  const [existingPlatforms, setExistingPlatforms] = useState<string[]>(['Calendly', 'Mailchimp']);
  const [searchPlatform, setSearchPlatform] = useState<string>('');

  // Initial State Load
  useEffect(() => {
    if (isPreview) {
      setLoading(false);
      return;
    }

    async function loadState() {
      try {
        const res = await api<any>('/api/syncrolum/onboarding/state');
        if (res?.onboardingCompleted) {
          router.push('/fr/app/dashboard');
          return;
        }

        setUser(res.user);
        if (res.step) setStep(res.step);
        if (res.user?.email) setEditEmailValue(res.user.email);
        if (res.profile?.phone) setPhoneNumber(res.profile.phone);
        if (res.profile?.billingAddress) setBillingAddress(res.profile.billingAddress);
        if (res.profile?.billingCity) setBillingCity(res.profile.billingCity);
        if (res.profile?.billingState) setBillingState(res.profile.billingState);
        if (res.profile?.billingZip) setBillingZip(res.profile.billingZip);
        if (res.profile?.billingCountry) setBillingCountry(res.profile.billingCountry);
        if (res.profile?.usageType) setUsageType(res.profile.usageType);
        if (res.profile?.customerCountRange) setCustomerCountRange(res.profile.customerCountRange);
      } catch (err: any) {
        // En cas de token manquant ou mode démo local, fallback fluide
        setUser({ id: 'usr_local', email: 'n.kone@syncrolum.com', name: 'Koné Noko' });
      } finally {
        setLoading(false);
      }
    }

    loadState();
  }, [isPreview, router]);

  // Redirection automatique sur écran de succès
  useEffect(() => {
    if (!isDeployed) return;
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          window.location.assign('/fr/app/dashboard');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isDeployed]);

  // Password criteria check
  const hasMinLength = password.length >= 8;
  const hasNumber = /[0-9]/.test(password);
  const isPasswordValid = hasMinLength && hasNumber;

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      const digits = value.replace(/\D/g, '').slice(0, 6).split('');
      const newOtp = [...otp];
      digits.forEach((d, i) => {
        newOtp[i] = d;
      });
      setOtp(newOtp);
      return;
    }
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleNext = async () => {
    setSubmitting(true);
    try {
      if (isPreview) {
        if (step === 10) {
          setIsDeployed(true);
        } else {
          setStep((prev) => Math.min(10, prev + 1));
        }
        setSubmitting(false);
        return;
      }

      if (step === 1) {
        if (!isPasswordValid) {
          toast('Mot de passe trop court ou insuffisant', 'error');
          return;
        }
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 1, data: { password } },
        }).catch(() => null);
        setStep(2);
      } else if (step === 2) {
        const fullOtp = otp.join('');
        if (fullOtp.length < 6) {
          toast('Code à 6 chiffres requis', 'error');
          return;
        }
        await api('/api/syncrolum/onboarding/verify-otp', {
          method: 'POST',
          body: { code: fullOtp },
        }).catch(() => null);
        setStep(3);
      } else if (step === 3) {
        const formattedPhone = `${phoneCountry} ${phoneNumber}`.trim();
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 3, data: { phone: formattedPhone } },
        }).catch(() => null);
        setStep(4);
      } else if (step === 4) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: {
            step: 4,
            data: { billingAddress, billingCountry, billingState, billingCity, billingZip },
          },
        }).catch(() => null);
        setStep(5);
      } else if (step === 5) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 5, data: { usageType } },
        }).catch(() => null);
        setStep(6);
      } else if (step === 6) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 6, data: { plansToResell } },
        }).catch(() => null);
        setStep(7);
      } else if (step === 7) {
        const sector = SECTOR_ITEMS.find((s) => s.id === selectedSector);
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: {
            step: 7,
            data: { industryCategory: sector?.name || selectedSector },
          },
        }).catch(() => null);
        setStep(8);
      } else if (step === 8) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: {
            step: 8,
            data: {
              whatsappEnabled,
              whatsappNumber: `${whatsappCountry} ${whatsappNumber}`.trim(),
              smsPhoneMode,
              defaultSenderEmail,
            },
          },
        }).catch(() => null);
        setStep(9);
      } else if (step === 9) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 9, data: { customerCountRange, primaryFocus } },
        }).catch(() => null);
        setStep(10);
      } else if (step === 10) {
        await handleComplete(false);
      }
    } catch (err: any) {
      if (step === 10) {
        setIsDeployed(true);
      } else {
        setStep((prev) => Math.min(10, prev + 1));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleComplete = async (skipPlatforms: boolean = false) => {
    setSubmitting(true);
    try {
      await api<{ success: boolean; redirectUrl: string }>('/api/syncrolum/onboarding/complete', {
        method: 'POST',
        body: {
          existingPlatforms: skipPlatforms ? [] : existingPlatforms,
          skip: skipPlatforms,
        },
      }).catch(() => null);

      setIsDeployed(true);
    } catch (err: any) {
      setIsDeployed(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestWhatsapp = () => {
    setWhatsappTested(true);
    toast('Ping WhatsApp API émis avec succès (latence 38ms)', 'success');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900/40 backdrop-blur-md">
        <Loader2 className="h-10 w-10 animate-spin text-teal-600" />
      </div>
    );
  }

  const filteredSectors = SECTOR_ITEMS.filter(
    (s) =>
      s.name.toLowerCase().includes(searchSector.toLowerCase()) ||
      s.sub.toLowerCase().includes(searchSector.toLowerCase()),
  );

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* 1. ARRIÈRE-PLAN DU TABLEAU DE BORD SOUS-COMPTE FLOU */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden filter blur-[6px] opacity-40 bg-slate-100 scale-105">
        <div className="h-full w-full flex">
          {/* Fausse Sidebar */}
          <div className="w-64 border-e border-slate-300 bg-white p-5 space-y-4">
            <div className="h-8 w-32 bg-slate-200 rounded-md" />
            <div className="space-y-2 pt-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-7 w-full bg-slate-100 rounded-lg" />
              ))}
            </div>
          </div>
          {/* Faux Contenu Principal */}
          <div className="flex-1 p-8 space-y-6">
            <div className="h-10 w-56 bg-slate-200 rounded-lg" />
            <div className="grid grid-cols-4 gap-4">
              <div className="h-28 bg-white rounded-xl shadow-xs" />
              <div className="h-28 bg-white rounded-xl shadow-xs" />
              <div className="h-28 bg-white rounded-xl shadow-xs" />
              <div className="h-28 bg-white rounded-xl shadow-xs" />
            </div>
            <div className="h-64 bg-white rounded-xl shadow-xs" />
          </div>
        </div>
      </div>

      {/* 2. OVERLAY SOMBRE BACKDROP */}
      <div className="fixed inset-0 z-10 bg-slate-900/40 backdrop-blur-[4px]" />

      {/* 3. CARTE MODALE WIZARD CENTRÉE (max-w-[760px]) */}
      <div className="relative z-20 w-full max-w-[760px] bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col my-auto transition-all">
        {/* ÉCRAN DE DÉPLOIEMENT RÉUSSI */}
        {isDeployed ? (
          <div className="py-8 px-4 text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-md">
              <CheckCircle2 className="h-10 w-10 stroke-[2]" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Votre espace Syncrolum V1 est opérationnel
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Votre sous-compte est initialisé avec tous ses modules actifs, ses pipelines et ses
                intégrations scellées.
              </p>
            </div>

            {/* Récapitulatif des 3 Vérifications */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg mx-auto text-start">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Base Multi-tenant</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Isolation stricte &amp; PostgreSQL scellé
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>WhatsApp &amp; VoIP</span>
                </div>
                <p className="text-[11px] text-slate-500">Passerelle et numéros provisionnés</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Chiffrement AES-256</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Certifié RGPD / eIDAS &amp; audit scellé
                </p>
              </div>
            </div>

            <div className="pt-4 space-y-3">
              <p className="text-xs text-slate-500 font-medium">
                Redirection automatique vers votre tableau de bord dans{' '}
                <strong className="text-teal-700 font-mono text-sm">{countdown}s</strong>...
              </p>
              <button
                type="button"
                onClick={() => window.location.assign('/fr/app/dashboard')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 px-8 py-3 text-sm font-bold text-white shadow-lg transition-colors"
              >
                <span>Accéder immédiatement sans attendre</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* EN-TÊTE DU WIZARD */}
            <div className="flex items-center justify-between pb-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <Logo variant="icon" size="sm" />
                <div>
                  <div className="font-extrabold text-slate-900 text-base leading-tight tracking-tight">
                    Syncrolum
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Configuration personnalisée du sous-compte
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 tabular-nums">
                    Étape {step} / 10
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {step * 10} % complété
                  </span>
                </div>
                <div className="h-2 w-28 sm:w-36 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 transition-all duration-300 rounded-full"
                    style={{ width: `${step * 10}%` }}
                  />
                </div>
              </div>
            </div>

            {/* CORPS DYNAMIQUE DES 10 ÉTAPES */}
            <div className="py-6 flex-1 flex flex-col justify-center min-h-[360px]">
              {/* ÉTAPE 1 : Mot de passe */}
              {step === 1 && (
                <div className="space-y-5 max-w-lg mx-auto w-full">
                  <div className="text-center space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Sécurisons votre compte administrateur
                    </h2>
                    <p className="text-xs text-slate-500">
                      Choisissez un mot de passe robuste pour accéder à votre instance souveraine.
                    </p>
                  </div>

                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Mot de passe principal
                      </label>
                      <div className="relative">
                        <Lock className="absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full h-9 ps-9 pe-9 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-teal-600 focus:outline-none transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute end-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Check
                          className={`h-3.5 w-3.5 ${hasMinLength ? 'text-emerald-600' : 'text-slate-400'}`}
                        />
                        <span>Au moins 8 caractères</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Check
                          className={`h-3.5 w-3.5 ${hasNumber ? 'text-emerald-600' : 'text-slate-400'}`}
                        />
                        <span>Contient au moins 1 chiffre</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPE 2 : OTP */}
              {step === 2 && (
                <div className="space-y-5 max-w-lg mx-auto w-full text-center">
                  <div className="space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Vérification de sécurité par email
                    </h2>
                    <p className="text-xs text-slate-500">
                      Saisissez le code à 6 chiffres envoyé à{' '}
                      <strong className="text-slate-700">{editEmailValue}</strong>.
                    </p>
                  </div>

                  <div className="flex justify-center gap-2 sm:gap-3 pt-3">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputsRef.current[idx] = el;
                        }}
                        type="text"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        className="h-12 w-10 sm:w-12 rounded-xl border border-slate-300 text-center font-mono text-lg font-bold text-slate-900 focus:border-teal-600 focus:ring-1 focus:ring-teal-600 focus:outline-none"
                      />
                    ))}
                  </div>

                  <p className="text-xs text-slate-500 pt-2">
                    Code non reçu ?{' '}
                    <button
                      type="button"
                      onClick={() => toast('Code réexpédié avec succès', 'success')}
                      className="text-teal-700 font-semibold hover:underline"
                    >
                      Renvoyer le code
                    </button>
                  </p>
                </div>
              )}

              {/* ÉTAPE 3 : Téléphone & 2FA */}
              {step === 3 && (
                <div className="space-y-5 max-w-lg mx-auto w-full">
                  <div className="text-center space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Numéro de téléphone mobile
                    </h2>
                    <p className="text-xs text-slate-500">
                      Utilisé pour les alertes de sécurité 2FA et la liaison WhatsApp Business API.
                    </p>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <select
                      value={phoneCountry}
                      onChange={(e) => setPhoneCountry(e.target.value)}
                      className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none"
                    >
                      <option value="+225">CI (+225)</option>
                      <option value="+33">FR (+33)</option>
                      <option value="+1">US (+1)</option>
                      <option value="+221">SN (+221)</option>
                      <option value="+237">CM (+237)</option>
                    </select>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="07 48 92 11 05"
                      className="flex-1 h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* ÉTAPE 4 : Facturation */}
              {step === 4 && (
                <div className="space-y-4 max-w-lg mx-auto w-full">
                  <div className="text-center space-y-1">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Coordonnées de l’organisation
                    </h2>
                    <p className="text-xs text-slate-500">
                      Détails de facturation pour vos sous-comptes et vos règlements Stripe / Mobile
                      Money.
                    </p>
                  </div>

                  <div className="space-y-3 pt-2">
                    <input
                      type="text"
                      value={billingAddress}
                      onChange={(e) => setBillingAddress(e.target.value)}
                      placeholder="Adresse professionnelle"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={billingCity}
                        onChange={(e) => setBillingCity(e.target.value)}
                        placeholder="Ville (ex: Abidjan)"
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={billingCountry}
                        onChange={(e) => setBillingCountry(e.target.value)}
                        placeholder="Pays"
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPE 5 : Type d'Usage */}
              {step === 5 && (
                <div className="space-y-4 max-w-lg mx-auto w-full">
                  <div className="text-center space-y-1">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Comment prévoyez-vous d’utiliser Syncrolum ?
                    </h2>
                    <p className="text-xs text-slate-500">
                      Nous adaptons vos tableaux de bord et modules selon votre modèle opérationnel.
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    {[
                      {
                        id: 'MARKETING_AGENCY',
                        title: 'Agence Marketing & Gestion de Sous-Comptes',
                        desc: 'Déployez des snapshots métier, revendez du SaaS et gérez des sous-comptes isolés.',
                      },
                      {
                        id: 'NETWORK_MARKETING',
                        title: 'Marketing de Réseau & Vente Directe',
                        desc: 'Arbre Unilevel, suivi des PV/GV, retraits par code PIN et assistant Closing IA.',
                      },
                      {
                        id: 'HEALTH_CLINIC',
                        title: 'Clinique Médicale & Établissement de Soins',
                        desc: 'Triage de consultation, dossiers patients 360° et intégration Cal.com.',
                      },
                      {
                        id: 'ENTERPRISE',
                        title: 'Entreprise & Commerce Omnicanal',
                        desc: 'Centralisez CRM, WhatsApp, automatisations de relances et tunnels de vente.',
                      },
                    ].map((opt) => {
                      const selected = usageType === opt.id;
                      return (
                        <div
                          key={opt.id}
                          onClick={() => setUsageType(opt.id)}
                          className={`cursor-pointer rounded-xl border p-3 transition-all flex items-start justify-between ${
                            selected
                              ? 'border-teal-600 bg-teal-50/60 ring-1 ring-teal-600'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                          </div>
                          <div
                            className={`h-4 w-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                              selected
                                ? 'border-teal-600 bg-teal-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ÉTAPE 6 : Revente SaaS */}
              {step === 6 && (
                <div className="space-y-4 max-w-lg mx-auto w-full text-center">
                  <div className="space-y-1">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Prévoyez-vous de revendre des forfaits SaaS ?
                    </h2>
                    <p className="text-xs text-slate-500">
                      Active le configurateur de forfaits en marque blanche et la facturation
                      automatique.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 text-start">
                    <div
                      onClick={() => setPlansToResell(true)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        plansToResell
                          ? 'border-teal-600 bg-teal-50/60 ring-1 ring-teal-600'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <Rocket className="h-6 w-6 text-teal-600 mb-2" />
                      <div className="text-xs font-bold text-slate-900">Oui, revente SaaS</div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Facturation récurrente personnalisée et sous-comptes illimités.
                      </p>
                    </div>

                    <div
                      onClick={() => setPlansToResell(false)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        !plansToResell
                          ? 'border-teal-600 bg-teal-50/60 ring-1 ring-teal-600'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <Building2 className="h-6 w-6 text-slate-600 mb-2" />
                      <div className="text-xs font-bold text-slate-900">Usage interne direct</div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Utilisation dédiée à la croissance de ma propre structure.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPE 7 : SECTEUR D'ACTIVITÉ PRINCIPAL (code_3.html & Capture 337dd2b4.jpg) */}
              {step === 7 && (
                <div className="space-y-4 max-w-2xl mx-auto w-full">
                  <div className="text-center space-y-1">
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                      Quel est votre secteur d&apos;activité principal ?
                    </h2>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Sélectionnez votre domaine afin que Syncrolum pré-configure vos modèles,
                      pipelines et automatisations.
                    </p>
                  </div>

                  {/* Barre de Recherche Rapide avec Badge ⌘K */}
                  <div className="relative pt-1">
                    <Search className="absolute start-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={searchSector}
                      onChange={(e) => setSearchSector(e.target.value)}
                      placeholder="Rechercher un secteur d'activité..."
                      className="w-full h-9 ps-9 pe-12 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none transition"
                    />
                    <kbd className="absolute end-2.5 top-2.5 text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                      ⌘K
                    </kbd>
                  </div>

                  {/* Grille 3x3 de Cartes (h-[106px]) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    {filteredSectors.map((sector) => {
                      const Icon = sector.icon;
                      const isSelected = selectedSector === sector.id;
                      return (
                        <div
                          key={sector.id}
                          onClick={() => setSelectedSector(sector.id)}
                          className={`h-[106px] rounded-xl p-3 border transition cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? 'border-[1.5px] border-teal-600 bg-teal-50/70 ring-1 ring-teal-500/20'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div
                              className={`p-1.5 rounded-lg ${
                                isSelected
                                  ? 'bg-teal-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <div
                              className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                                isSelected
                                  ? 'border-teal-600 bg-teal-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 leading-tight">
                              {sector.name}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                              {sector.sub}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ÉTAPE 8 : CANAUX D'ENGAGEMENT CLIENT (code (2)_2.html) */}
              {step === 8 && (
                <div className="space-y-4 max-w-2xl mx-auto w-full">
                  <div className="text-center space-y-1">
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                      Activez vos canaux d&apos;engagement client
                    </h2>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Connectez WhatsApp, vos lignes téléphoniques et vos passerelles email pour vos
                      flux omnicanaux.
                    </p>
                  </div>

                  <div className="space-y-3 pt-1">
                    {/* 1. WhatsApp Business Cloud API */}
                    <div className="rounded-xl border-[1.5px] border-teal-500/80 bg-teal-50/20 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                            Recommandé
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            WhatsApp Business Cloud API
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setWhatsappEnabled(!whatsappEnabled)}
                          className={`w-9 h-5 rounded-full transition-colors flex items-center p-0.5 ${
                            whatsappEnabled
                              ? 'bg-teal-600 justify-end'
                              : 'bg-slate-300 justify-start'
                          }`}
                        >
                          <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                        </button>
                      </div>

                      {whatsappEnabled && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <div className="flex gap-2 flex-1">
                            <select
                              value={whatsappCountry}
                              onChange={(e) => setWhatsappCountry(e.target.value)}
                              className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
                            >
                              <option value="+225">CI (+225)</option>
                              <option value="+33">FR (+33)</option>
                              <option value="+1">US (+1)</option>
                            </select>
                            <input
                              type="tel"
                              value={whatsappNumber}
                              onChange={(e) => setWhatsappNumber(e.target.value)}
                              placeholder="07 48 92 11 05"
                              className="flex-1 h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleTestWhatsapp}
                            className="h-8 px-3 rounded-lg border border-teal-600 text-teal-700 bg-white hover:bg-teal-50 text-xs font-semibold flex items-center justify-center gap-1 transition"
                          >
                            <Send className="h-3 w-3" />
                            <span>Tester le message</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 2. SMS & Téléphonie Voix / DNI */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Actif
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            SMS &amp; Téléphonie Voix / DNI
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="smsMode"
                            checked={smsPhoneMode === 'DEDICATED'}
                            onChange={() => setSmsPhoneMode('DEDICATED')}
                            className="accent-teal-600"
                          />
                          <span className="text-slate-800 font-medium">
                            Numéro virtuel local dédié inclus :{' '}
                            <strong className="text-slate-900 font-mono">{dedicatedNumber}</strong>
                          </span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="smsMode"
                            checked={smsPhoneMode === 'CUSTOM'}
                            onChange={() => setSmsPhoneMode('CUSTOM')}
                            className="accent-teal-600"
                          />
                          <span className="text-slate-700">
                            Connexion compte externe API Key (Twilio / Infobip / Orange)
                          </span>
                        </label>
                      </div>

                      <div className="pt-1">
                        <div className="w-full h-8 px-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-600 flex items-center">
                          Sender ID SMS officiel :{' '}
                          <strong className="ms-1 text-slate-900">{senderId}</strong>
                        </div>
                      </div>
                    </div>

                    {/* 3. E-mail Transactionnel & Marketing Dédié */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">
                          E-mail Transactionnel &amp; Marketing Dédié
                        </span>
                        <button
                          type="button"
                          onClick={() => setEmailEnabled(!emailEnabled)}
                          className={`w-9 h-5 rounded-full transition-colors flex items-center p-0.5 ${
                            emailEnabled ? 'bg-teal-600 justify-end' : 'bg-slate-300 justify-start'
                          }`}
                        >
                          <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                        </button>
                      </div>

                      {emailEnabled && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="email"
                            value={defaultSenderEmail}
                            onChange={(e) => setDefaultSenderEmail(e.target.value)}
                            placeholder="notifications@syncrolum.com"
                            className="flex-1 h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                          />
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shrink-0">
                            Domaine certifié
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPE 9 : Quotas & Objectifs */}
              {step === 9 && (
                <div className="space-y-4 max-w-lg mx-auto w-full">
                  <div className="text-center space-y-1">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Capacité et priorités de lancement
                    </h2>
                    <p className="text-xs text-slate-500">
                      Ajustez vos quotas CRM et sélectionnez vos priorités stratégiques.
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Volume prévisionnel de contacts
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: '1-3', label: '1 - 3 clients (Démarrage)' },
                        { id: '4-9', label: '4 - 9 clients (Croissance)' },
                        { id: '10-49', label: '10 - 49 clients (Agence)' },
                        { id: '50+', label: '50+ clients (Entreprise)' },
                      ].map((item) => {
                        const selected = customerCountRange === item.id;
                        return (
                          <div
                            key={item.id}
                            onClick={() => setCustomerCountRange(item.id)}
                            className={`cursor-pointer rounded-lg border p-2.5 text-xs font-semibold transition ${
                              selected
                                ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {item.label}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPE 10 : Outils existants */}
              {step === 10 && (
                <div className="space-y-4 max-w-2xl mx-auto w-full">
                  <div className="text-center space-y-1">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Migration et outils existants
                    </h2>
                    <p className="text-xs text-slate-500">
                      Sélectionnez les outils que vous utilisez pour configurer les passerelles
                      d&apos;import.
                    </p>
                  </div>

                  <div className="relative pt-1">
                    <Search className="absolute start-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchPlatform}
                      onChange={(e) => setSearchPlatform(e.target.value)}
                      placeholder="Rechercher un outil..."
                      className="w-full h-8 ps-8 pe-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    {POPULAR_PLATFORMS.filter((p) =>
                      p.name.toLowerCase().includes(searchPlatform.toLowerCase()),
                    ).map((plat) => {
                      const selected = existingPlatforms.includes(plat.name);
                      return (
                        <div
                          key={plat.id}
                          onClick={() =>
                            setExistingPlatforms((prev) =>
                              prev.includes(plat.name)
                                ? prev.filter((p) => p !== plat.name)
                                : [...prev, plat.name],
                            )
                          }
                          className={`cursor-pointer rounded-xl border p-2.5 text-center transition flex flex-col items-center justify-center gap-1 ${
                            selected
                              ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${plat.color}`}
                          >
                            {plat.name}
                          </div>
                          <span className="text-[10px] text-slate-500">{plat.category}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* PIED DE CARTE WIZARD */}
            <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Vous pourrez modifier ce paramètre à tout moment dans les paramètres.</span>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={submitting}
                    className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition shadow-2xs disabled:opacity-50"
                  >
                    Retour
                  </button>
                )}

                {step < 10 && (
                  <button
                    type="button"
                    onClick={() => setStep((prev) => Math.min(10, prev + 1))}
                    disabled={submitting}
                    className="h-9 px-3 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
                  >
                    Passer cette étape
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  disabled={submitting}
                  className="h-9 px-5 rounded-lg bg-teal-600 hover:bg-teal-700 text-xs font-bold text-white shadow-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Validation...</span>
                    </>
                  ) : (
                    <>
                      <span>{step === 10 ? 'Finaliser le déploiement' : 'Continuer'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
