'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Building2,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Users,
  Target,
  Layers,
  Sparkles,
  Loader2,
  Search,
  ExternalLink,
  ShieldCheck,
  Check,
  AlertCircle,
  X,
  Palette,
  Car,
  Heart,
  TrendingUp,
  Scale,
  Wrench,
  GraduationCap,
  Sparkle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

// Sectors Data (9 Main Categories with Subcategories)
interface SectorCategory {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  subcategories: string[];
}

const SECTOR_CATEGORIES: SectorCategory[] = [
  {
    id: 'coaching',
    name: 'Coaching & Conseil',
    icon: GraduationCap,
    subcategories: ['Business Coach', 'Life Coach', 'Consultant Stratégie', 'Formateur Pro', 'Coach Sportif'],
  },
  {
    id: 'realestate',
    name: 'Immobilier',
    icon: Building2,
    subcategories: ['Agence Immobilière', 'Courtier en Prêt', 'Promoteur', 'Gestionnaire Locatif'],
  },
  {
    id: 'health',
    name: 'Santé & Bien-être',
    icon: Heart,
    subcategories: ['Clinique / Cabinet Médical', 'Dentiste', 'Spa & Massage', 'Nutritionniste', 'Psychologue'],
  },
  {
    id: 'beauty',
    name: 'Beauté & Mode',
    icon: Sparkles,
    subcategories: ['Salon de Coiffure', 'Institut de Beauté', 'Barbier', 'Marque Cosmétique'],
  },
  {
    id: 'services',
    name: 'Services à domicile',
    icon: Wrench,
    subcategories: ['Plomberie & Chauffage', 'Électricien', 'Rénovation / BTP', 'Nettoyage Pro', 'Déménagement'],
  },
  {
    id: 'auto',
    name: 'Automobile',
    icon: Car,
    subcategories: ['Concessionnaire', 'Garage & Réparation', 'Location de Véhicules', 'Lavage Auto Pro'],
  },
  {
    id: 'finance',
    name: 'Finance & Comptabilité',
    icon: TrendingUp,
    subcategories: ['Cabinet Comptable', 'Conseiller Patrimonial', 'Assurance', 'Fiscaliste'],
  },
  {
    id: 'legal',
    name: 'Juridique & Droit',
    icon: Scale,
    subcategories: ['Avocat d’Affaires', 'Notaire', 'Huissier', 'Conseil Juridique'],
  },
  {
    id: 'creative',
    name: 'Créatif & Digital',
    icon: Palette,
    subcategories: ['Agence Web / SEO', 'Photographe / Vidéaste', 'Designer Graphique', 'Régie Média'],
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
  { id: 'calendly', name: 'Calendly', category: 'Prise de rendez-vous', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'wordpress', name: 'WordPress', category: 'Site Web & Blog', color: 'bg-sky-50 text-sky-800 border-sky-200' },
  { id: 'clickfunnels', name: 'ClickFunnels', category: 'Tunnels de Vente', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'mailchimp', name: 'Mailchimp', category: 'Email Marketing', color: 'bg-yellow-50 text-yellow-800 border-yellow-200' },
  { id: 'activecampaign', name: 'ActiveCampaign', category: 'Marketing Automation', color: 'bg-teal-50 text-teal-800 border-teal-200' },
  { id: 'wix', name: 'Wix', category: 'Création de Sites', color: 'bg-slate-100 text-slate-800 border-slate-200' },
  { id: 'hubspot', name: 'HubSpot', category: 'CRM & Marketing', color: 'bg-orange-50 text-orange-800 border-orange-200' },
  { id: 'squarespace', name: 'Squarespace', category: 'Plateforme Web', color: 'bg-slate-100 text-slate-800 border-slate-300' },
  { id: 'jotform', name: 'Jotform', category: 'Formulaires en ligne', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
];

export function OnboardingWizardClient() {
  const router = useRouter();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [user, setUser] = useState<{ id: string; email: string; name: string | null } | null>(null);
  const [profile, setProfile] = useState<any>(null);

  // Step 1 : Password
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 2 : OTP Verification
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [editEmailValue, setEditEmailValue] = useState('');
  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Step 3 : Phone
  const [phoneCountry, setPhoneCountry] = useState('+225');
  const [phoneNumber, setPhoneNumber] = useState('');

  // Step 4 : Billing Address
  const [billingAddress, setBillingAddress] = useState('');
  const [billingCountry, setBillingCountry] = useState('Côte d’Ivoire');
  const [billingState, setBillingState] = useState('');
  const [billingCity, setBillingCity] = useState('');
  const [billingZip, setBillingZip] = useState('');

  // Step 5 : Usage Type
  const [usageType, setUsageType] = useState<string>('SAAS_ENTREPRENEUR');

  // Step 6 : Plans to resell
  const [plansToResell, setPlansToResell] = useState<boolean>(true);

  // Step 7 : Industry Category & Subcategory
  const [selectedCategory, setSelectedCategory] = useState<string>('coaching');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('');
  const [searchSector, setSearchSector] = useState<string>('');
  const [isSectorDropdownOpen, setIsSectorDropdownOpen] = useState(false);

  // Step 8 : Customer Count
  const [customerCountRange, setCustomerCountRange] = useState<string>('1-3');

  // Step 9 : Focus Areas
  const [primaryFocus, setPrimaryFocus] = useState<string[]>([
    'Configurer mon calendrier et mes rendez-vous',
    'Créer un tunnel pour capturer et convertir des leads',
  ]);

  // Step 10 : Existing Platforms
  const [existingPlatforms, setExistingPlatforms] = useState<string[]>([]);
  const [searchPlatform, setSearchPlatform] = useState<string>('');

  // 1. Initial State Load
  useEffect(() => {
    async function loadState() {
      try {
        const res = await api<any>('/api/syncrolum/onboarding/state');
        if (res?.onboardingCompleted) {
          router.push('/fr/app/dashboard');
          return;
        }

        setUser(res.user);
        setProfile(res.profile);
        if (res.step) setStep(res.step);
        if (res.user?.email) setEditEmailValue(res.user.email);
        if (res.profile?.phone) {
          setPhoneNumber(res.profile.phone);
        }
        if (res.profile?.billingAddress) setBillingAddress(res.profile.billingAddress);
        if (res.profile?.billingCity) setBillingCity(res.profile.billingCity);
        if (res.profile?.billingState) setBillingState(res.profile.billingState);
        if (res.profile?.billingZip) setBillingZip(res.profile.billingZip);
        if (res.profile?.billingCountry) setBillingCountry(res.profile.billingCountry);
        if (res.profile?.usageType) setUsageType(res.profile.usageType);
        if (res.profile?.customerCountRange) setCustomerCountRange(res.profile.customerCountRange);
      } catch (err: any) {
        if (err?.status === 401 || err?.message?.includes('token') || err?.message?.includes('Session')) {
          toast('Veuillez vous inscrire ou vous connecter pour démarrer', 'error');
          router.push('/fr/signup');
        } else {
          toast(err?.message || 'Erreur lors du chargement de l’état d’onboarding', 'error');
        }
      } finally {
        setLoading(false);
      }
    }

    loadState();
  }, []);

  // Password criteria check
  const hasMinLength = password.length >= 8;
  const hasLowercase = /[a-z]/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9]/.test(password);
  const isPasswordValid = hasMinLength && hasLowercase && hasUppercase && hasNumber && hasSpecial;

  // Handle OTP digit entry
  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      // Paste handling
      const digits = value.replace(/\D/g, '').slice(0, 6).split('');
      const newOtp = [...otp];
      digits.forEach((d, i) => {
        newOtp[i] = d;
      });
      setOtp(newOtp);
      const nextIndex = Math.min(digits.length, 5);
      otpInputsRef.current[nextIndex]?.focus();
      return;
    }

    const cleanChar = value.replace(/\D/g, '');
    const newOtp = [...otp];
    newOtp[index] = cleanChar;
    setOtp(newOtp);

    if (cleanChar && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  // Step Transitions
  const handleNext = async () => {
    setSubmitting(true);
    try {
      if (step === 1) {
        if (!isPasswordValid) return;
        await api('/api/syncrolum/onboarding/password', {
          method: 'POST',
          body: { password },
        });
        toast('Code de vérification envoyé à votre adresse email !', 'success');
        setStep(2);
      } else if (step === 2) {
        const fullOtp = otp.join('');
        if (fullOtp.length !== 6) {
          toast('Veuillez renseigner les 6 chiffres du code OTP', 'error');
          return;
        }
        await api('/api/syncrolum/onboarding/verify-email', {
          method: 'POST',
          body: { code: fullOtp },
        });
        toast('Email vérifié avec succès !', 'success');
        setStep(3);
      } else if (step === 3) {
        const formattedPhone = `${phoneCountry} ${phoneNumber}`.trim();
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 3, data: { phone: formattedPhone } },
        });
        setStep(4);
      } else if (step === 4) {
        if (!billingAddress || !billingCity) {
          toast('Veuillez renseigner l’adresse et la ville', 'error');
          return;
        }
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: {
            step: 4,
            data: {
              billingAddress,
              billingCountry,
              billingState,
              billingCity,
              billingZip,
            },
          },
        });
        setStep(5);
      } else if (step === 5) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 5, data: { usageType } },
        });
        setStep(6);
      } else if (step === 6) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 6, data: { plansToResell } },
        });
        setStep(7);
      } else if (step === 7) {
        const cat = SECTOR_CATEGORIES.find((c) => c.id === selectedCategory);
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: {
            step: 7,
            data: {
              industryCategory: cat?.name || selectedCategory,
              industrySubcategory: selectedSubcategory || cat?.subcategories[0] || 'Général',
            },
          },
        });
        setStep(8);
      } else if (step === 8) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 8, data: { customerCountRange } },
        });
        setStep(9);
      } else if (step === 9) {
        await api('/api/syncrolum/onboarding/step', {
          method: 'PATCH',
          body: { step: 9, data: { primaryFocus } },
        });
        setStep(10);
      } else if (step === 10) {
        await handleComplete(false);
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la validation', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleResendOtp = async () => {
    setResendingOtp(true);
    try {
      await api('/api/syncrolum/onboarding/resend-otp', { method: 'POST' });
      toast('Un nouveau code a été envoyé !', 'success');
    } catch (err: any) {
      toast(err?.message || 'Impossible de renvoyer le code pour le moment', 'error');
    } finally {
      setResendingOtp(false);
    }
  };

  const handleSaveEmail = async () => {
    if (!editEmailValue.includes('@')) {
      toast('Adresse email invalide', 'error');
      return;
    }
    try {
      const res = await api<{ email: string }>('/api/syncrolum/onboarding/update-email', {
        method: 'POST',
        body: { email: editEmailValue },
      });
      setUser((prev) => (prev ? { ...prev, email: res.email } : prev));
      setIsEditingEmail(false);
      toast('Email mis à jour et nouveau code envoyé !', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la modification de l’email', 'error');
    }
  };

  const handleComplete = async (skipPlatforms: boolean = false) => {
    setSubmitting(true);
    try {
      const res = await api<{ success: boolean; redirectUrl: string }>(
        '/api/syncrolum/onboarding/complete',
        {
          method: 'POST',
          body: {
            existingPlatforms: skipPlatforms ? [] : existingPlatforms,
            skip: skipPlatforms,
          },
        },
      );
      toast('🎉 Bienvenue dans Syncrolum ! Votre espace est prêt.', 'success');
      window.location.assign(res.redirectUrl || '/fr/app/dashboard');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la configuration finale', 'error');
      setSubmitting(false);
    }
  };

  const toggleFocusItem = (item: string) => {
    setPrimaryFocus((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item],
    );
  };

  const togglePlatform = (platName: string) => {
    setExistingPlatforms((prev) =>
      prev.includes(platName) ? prev.filter((p) => p !== platName) : [...prev, platName],
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900/40 backdrop-blur-md">
        <Loader2 className="h-10 w-10 animate-spin text-teal-600" />
      </div>
    );
  }

  const firstName = user?.name?.split(' ')[0] || 'Entrepreneur';

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      {/* Background Simulated Dashboard with Heavy Blur */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-40 blur-md scale-105">
        <div className="h-full w-full bg-linear-to-br from-slate-200 to-slate-300 flex">
          <div className="w-64 border-r border-slate-300 bg-white p-4 space-y-4">
            <div className="h-8 w-32 bg-slate-200 rounded" />
            <div className="space-y-2 pt-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-6 w-full bg-slate-100 rounded" />
              ))}
            </div>
          </div>
          <div className="flex-1 p-8 space-y-6">
            <div className="h-10 w-48 bg-slate-300 rounded" />
            <div className="grid grid-cols-3 gap-6">
              <div className="h-32 bg-white rounded-xl shadow-xs" />
              <div className="h-32 bg-white rounded-xl shadow-xs" />
              <div className="h-32 bg-white rounded-xl shadow-xs" />
            </div>
          </div>
        </div>
      </div>

      {/* Centered Floating Onboarding Card */}
      <div className="relative z-10 w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col min-h-[600px]">
        {/* Card Header: Brand + Progress Bar */}
        <div className="border-b border-slate-100 bg-white px-6 pt-5 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold text-sm shadow-xs">
                S
              </div>
              <span className="font-bold text-slate-900 text-lg tracking-tight">Syncrolum</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-500">
                Étape <strong className="text-teal-700">{step}</strong> sur 10
              </span>
              <div className="w-28 sm:w-36 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-teal-600 transition-all duration-300 rounded-full"
                  style={{ width: `${(step / 10) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Card Body: Dynamic Steps */}
        <div className="flex-1 p-6 sm:p-8 flex flex-col justify-center">
          {/* ========================================================================= */}
          {/* STEP 1 : Password Security                                               */}
          {/* ========================================================================= */}
          {step === 1 && (
            <div className="space-y-6 max-w-lg mx-auto w-full">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  👋 Bienvenue, {firstName} ! Sécurisons votre compte
                </h2>
                <p className="text-xs text-slate-500">
                  Choisissez un mot de passe robuste pour accéder à votre espace d’administration.
                </p>
              </div>

              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mot de passe *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      autoFocus
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* 5 Checklist Criteria */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 block mb-1">
                    Critères de sécurité requis :
                  </span>
                  {[
                    { valid: hasMinLength, text: 'Au moins 8 caractères' },
                    { valid: hasLowercase, text: 'Au moins une lettre minuscule' },
                    { valid: hasUppercase, text: 'Au moins une lettre majuscule' },
                    { valid: hasNumber, text: 'Au moins un chiffre' },
                    { valid: hasSpecial, text: 'Au moins un caractère spécial (!@#$%...)' },
                  ].map((crit, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      {crit.valid ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-slate-300 shrink-0" />
                      )}
                      <span className={crit.valid ? 'text-slate-800 font-medium' : 'text-slate-500'}>
                        {crit.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 2 : OTP Verification                                                */}
          {/* ========================================================================= */}
          {step === 2 && (
            <div className="space-y-6 max-w-md mx-auto w-full text-center">
              <div className="space-y-2">
                <div className="h-12 w-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mx-auto">
                  <Mail className="h-6 w-6" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Vérifiez votre boîte de réception
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Nous venons d’envoyer un code à 6 chiffres à{' '}
                  <strong className="text-slate-800">{user?.email}</strong>.
                </p>
              </div>

              {/* 6 OTP Inputs Grouped 0 0 0 - 0 0 0 */}
              <div className="pt-2 flex items-center justify-center gap-2 sm:gap-3">
                {otp.map((digit, idx) => (
                  <React.Fragment key={idx}>
                    <input
                      ref={(el) => {
                        otpInputsRef.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className="h-12 w-10 sm:w-12 rounded-xl border border-slate-300 bg-white text-center text-lg font-bold text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                    />
                    {idx === 2 && <span className="text-slate-300 font-bold text-lg select-none">-</span>}
                  </React.Fragment>
                ))}
              </div>

              {/* Edit Email or Resend */}
              <div className="space-y-3 pt-3">
                {isEditingEmail ? (
                  <div className="flex items-center gap-2 max-w-sm mx-auto">
                    <input
                      type="email"
                      value={editEmailValue}
                      onChange={(e) => setEditEmailValue(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveEmail}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingEmail(false)}
                      className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-4 text-xs font-medium text-slate-500">
                    <button
                      type="button"
                      onClick={() => setIsEditingEmail(true)}
                      className="text-teal-600 hover:underline"
                    >
                      Modifier l’email
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendingOtp}
                      className="text-teal-600 hover:underline disabled:opacity-50"
                    >
                      {resendingOtp ? 'Envoi en cours...' : 'Renvoyer le code'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 3 : Phone / Supplementary Info                                      */}
          {/* ========================================================================= */}
          {step === 3 && (
            <div className="space-y-6 max-w-lg mx-auto w-full">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Numéro de contact professionnel
                </h2>
                <p className="text-xs text-slate-500">
                  Ce numéro servira à sécuriser vos accès et configurer les canaux WhatsApp/SMS de votre compte.
                </p>
              </div>

              <div className="space-y-4 pt-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Numéro de téléphone portable *
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={phoneCountry}
                      onChange={(e) => setPhoneCountry(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    >
                      <option value="+225">🇨🇮 Côte d’Ivoire (+225)</option>
                      <option value="+33">🇫🇷 France (+33)</option>
                      <option value="+221">🇸🇳 Sénégal (+221)</option>
                      <option value="+237">🇨🇲 Cameroun (+237)</option>
                      <option value="+1">🇺🇸 USA / Canada (+1)</option>
                      <option value="+212">🇲🇦 Maroc (+212)</option>
                      <option value="+32">🇧🇪 Belgique (+32)</option>
                    </select>

                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="07 00 00 00 00"
                      className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 4 : Billing Address                                                 */}
          {/* ========================================================================= */}
          {step === 4 && (
            <div className="space-y-6 max-w-xl mx-auto w-full">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Adresse de facturation de l’entreprise
                </h2>
                <p className="text-xs text-slate-500">
                  Ces informations figureront sur vos reçus et factures d’abonnement.
                </p>
              </div>

              <div className="space-y-3.5 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Adresse physique *
                  </label>
                  <input
                    type="text"
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    placeholder="Ex: Boulevard de Marseille, Immeuble Syncrolum"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pays *
                    </label>
                    <input
                      type="text"
                      value={billingCountry}
                      onChange={(e) => setBillingCountry(e.target.value)}
                      placeholder="Côte d’Ivoire"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ville *
                    </label>
                    <input
                      type="text"
                      value={billingCity}
                      onChange={(e) => setBillingCity(e.target.value)}
                      placeholder="Abidjan"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      État / Région / Province *
                    </label>
                    <input
                      type="text"
                      value={billingState}
                      onChange={(e) => setBillingState(e.target.value)}
                      placeholder="Lagunes"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Code postal *
                    </label>
                    <input
                      type="text"
                      value={billingZip}
                      onChange={(e) => setBillingZip(e.target.value)}
                      placeholder="01 BP 1234"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 5 : Usage Type                                                      */}
          {/* ========================================================================= */}
          {step === 5 && (
            <div className="space-y-6 max-w-xl mx-auto w-full">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Comment prévoyez-vous d’utiliser Syncrolum ?
                </h2>
                <p className="text-xs text-slate-500">
                  Nous adapterons l’interface et les modules de démarrage selon vos objectifs.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  {
                    id: 'SAAS_ENTREPRENEUR',
                    title: 'Entrepreneur SaaS (Marque Blanche & Revente)',
                    desc: 'Lancez votre propre logiciel tout-en-un sous votre marque et fixez vos prix d’abonnement.',
                  },
                  {
                    id: 'MARKETING_AGENCY',
                    title: 'Agence Marketing pour gérer des clients',
                    desc: 'Gérez plusieurs sous-comptes clients avec des snapshots, pipelines et automatisations mutualisées.',
                  },
                  {
                    id: 'BUSINESS_OWNER',
                    title: 'Chef d’entreprise pour gérer mon activité',
                    desc: 'Centralisez votre CRM, WhatsApp, agenda, facturation et tunnels pour développer vos ventes.',
                  },
                  {
                    id: 'OTHER',
                    title: 'Autre (Créateur, Consultant indépendant, Équipe interne)',
                    desc: 'Utilisation sur-mesure pour vos projets digitaux ou votre réseau.',
                  },
                ].map((opt) => {
                  const selected = usageType === opt.id;
                  return (
                    <div
                      key={opt.id}
                      onClick={() => setUsageType(opt.id)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${selected
                          ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900">{opt.title}</h4>
                          <p className="text-xs text-slate-500 mt-1">{opt.desc}</p>
                        </div>
                        <div
                          className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${selected
                              ? 'border-teal-600 bg-teal-600 text-white'
                              : 'border-slate-300 bg-white'
                            }`}
                        >
                          {selected && <Check className="h-3 w-3 stroke-[3]" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 6 : Plans to resell                                                 */}
          {/* ========================================================================= */}
          {step === 6 && (
            <div className="space-y-6 max-w-lg mx-auto w-full">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Prévoyez-vous de revendre Syncrolum ?
                </h2>
                <p className="text-xs text-slate-500">
                  Activez le mode Configurateur SaaS et le catalogue de forfaits personnalisés.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                <div
                  onClick={() => setPlansToResell(true)}
                  className={`cursor-pointer rounded-2xl border p-6 text-center transition-all ${plansToResell
                      ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-800 font-bold mb-3">
                    🚀
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">Oui, je prévois de revendre</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Je souhaite proposer des abonnements SaaS à mes clients et générer des revenus récurrents.
                  </p>
                </div>

                <div
                  onClick={() => setPlansToResell(false)}
                  className={`cursor-pointer rounded-2xl border p-6 text-center transition-all ${!plansToResell
                      ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 font-bold mb-3">
                    🏢
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">Non, je gère mon activité</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Je souhaite utiliser Syncrolum en direct pour automatiser mon entreprise.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 7 : Industry Category & Subcategories                                */}
          {/* ========================================================================= */}
          {step === 7 && (
            <div className="space-y-5 max-w-2xl mx-auto w-full">
              <div className="text-center space-y-1.5">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Quel est votre secteur d’activité ?
                </h2>
                <p className="text-xs text-slate-500">
                  Sélectionnez votre branche pour pré-charger les modèles et tunnels adaptés à votre marché.
                </p>
              </div>

              {/* 9 Visual Sector Cards */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                {SECTOR_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <div
                      key={cat.id}
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        setSelectedSubcategory(cat.subcategories[0] || '');
                      }}
                      className={`cursor-pointer rounded-xl border p-3.5 text-center transition-all flex flex-col items-center justify-center gap-2 ${isSelected
                          ? 'border-teal-600 bg-teal-50/60 ring-1 ring-teal-600 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                      <div
                        className={`rounded-lg p-2 ${isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-semibold text-slate-800 leading-tight">
                        {cat.name}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Subcategories Pills for active category */}
              {selectedCategory && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                  <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">
                    Sous-spécialité :
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {SECTOR_CATEGORIES.find((c) => c.id === selectedCategory)?.subcategories.map(
                      (sub) => {
                        const active = selectedSubcategory === sub;
                        return (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => setSelectedSubcategory(sub)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${active
                                ? 'bg-teal-600 text-white shadow-xs'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                              }`}
                          >
                            {sub}
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 8 : Customer Count                                                  */}
          {/* ========================================================================= */}
          {step === 8 && (
            <div className="space-y-6 max-w-lg mx-auto w-full">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Combien de clients gérez-vous actuellement ?
                </h2>
                <p className="text-xs text-slate-500">
                  Cette indication nous permet d’ajuster les quotas et la capacité de vos bases CRM.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  { id: '1-3', label: '1 - 3 clients' },
                  { id: '4-9', label: '4 - 9 clients' },
                  { id: '10-49', label: '10 - 49 clients' },
                  { id: '50+', label: '50+ clients' },
                  { id: 'NONE', label: 'Je n’ai pas encore de clients (Démarrage)' },
                ].map((item) => {
                  const selected = customerCountRange === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setCustomerCountRange(item.id)}
                      className={`cursor-pointer rounded-xl border p-3.5 text-xs font-bold transition-all flex items-center justify-between ${selected
                          ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600 text-teal-900'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                      <span>{item.label}</span>
                      <div
                        className={`h-4 w-4 rounded-full border flex items-center justify-center ${selected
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

          {/* ========================================================================= */}
          {/* STEP 9 : Focus Areas                                                     */}
          {/* ========================================================================= */}
          {step === 9 && (
            <div className="space-y-5 max-w-xl mx-auto w-full">
              <div className="text-center space-y-1.5">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Sur quoi souhaitez-vous vous concentrer en premier ?
                </h2>
                <p className="text-xs text-slate-500">
                  Sélectionnez un ou plusieurs objectifs prioritaires pour personnaliser votre Launchpad.
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                {[
                  'Configurer mon calendrier et mes rendez-vous',
                  'Créer un tunnel pour capturer et convertir des leads',
                  'Lancer mon site web',
                  'Engager mes leads via WhatsApp, Facebook ou Instagram',
                  'Construire et gérer mon pipeline commercial',
                  'Automatiser mes relances et workflows',
                  'Autres',
                ].map((focus) => {
                  const selected = primaryFocus.includes(focus);
                  return (
                    <div
                      key={focus}
                      onClick={() => toggleFocusItem(focus)}
                      className={`cursor-pointer rounded-xl border p-3 text-xs font-medium transition-all flex items-center justify-between ${selected
                          ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600 text-teal-950 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                      <span>{focus}</span>
                      <div
                        className={`h-4 w-4 rounded-sm border flex items-center justify-center ${selected
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-300 bg-white'
                          }`}
                      >
                        {selected && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 10 : Existing Platforms                                             */}
          {/* ========================================================================= */}
          {step === 10 && (
            <div className="space-y-5 max-w-2xl mx-auto w-full">
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Enfin, quelles plateformes utilisez-vous actuellement ?
                </h2>
                <p className="text-xs text-slate-500">
                  Syncrolum intègre des outils d’import et de migration pour faciliter votre transition.
                </p>
              </div>

              {/* Counter & Clear & Search */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">
                    ({existingPlatforms.length} sélectionnés)
                  </span>
                  {existingPlatforms.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExistingPlatforms([])}
                      className="text-xs text-rose-600 hover:underline"
                    >
                      Effacer
                    </button>
                  )}
                </div>

                <div className="relative w-48 sm:w-60">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchPlatform}
                    onChange={(e) => setSearchPlatform(e.target.value)}
                    placeholder="Rechercher un outil..."
                    className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* 3x3 Grid of Platforms */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {POPULAR_PLATFORMS.filter((p) =>
                  p.name.toLowerCase().includes(searchPlatform.toLowerCase()),
                ).map((plat) => {
                  const selected = existingPlatforms.includes(plat.name);
                  return (
                    <div
                      key={plat.id}
                      onClick={() => togglePlatform(plat.name)}
                      className={`cursor-pointer rounded-xl border p-3 text-center transition-all flex flex-col items-center justify-center gap-1.5 ${selected
                          ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                        }`}
                    >
                      <div className={`rounded-lg px-2 py-0.5 text-[10px] font-bold border ${plat.color}`}>
                        {plat.name}
                      </div>
                      <span className="text-[11px] text-slate-500">{plat.category}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Card Footer: Navigation Buttons */}
        <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-4 flex items-center justify-between">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Retour
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {step === 10 && (
              <button
                type="button"
                onClick={() => handleComplete(true)}
                disabled={submitting}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Ignorer
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              disabled={submitting || (step === 1 && !isPasswordValid)}
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{step === 10 ? 'Configuration de votre espace...' : 'Enregistrement...'}</span>
                </>
              ) : (
                <>
                  <span>{step === 10 ? 'Configurer mon compte' : 'Continuer'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
