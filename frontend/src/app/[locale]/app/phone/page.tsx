import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { SetupPage } from '@/components/app/SetupPage';
import { Phone } from 'lucide-react';

export default async function PhonePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  return (
    <SetupPage
      icon={<Phone className="h-7 w-7" />}
      gradientFrom="from-emerald-400"
      gradientTo="to-emerald-700"
      title="Téléphone & SMS"
      tagline="Numéros locaux pour votre entreprise. Appels sortants, SMS, rappels automatiques pour vos clients. Activation via Twilio."
      providerName="Twilio"
      providerDocsHref="https://www.twilio.com/docs"
      envVars={[
        {
          key: 'TWILIO_ACCOUNT_SID',
          present: !!process.env.TWILIO_ACCOUNT_SID,
          purpose: 'Identifiant principal de votre compte Twilio.',
        },
        {
          key: 'TWILIO_AUTH_TOKEN',
          present: !!process.env.TWILIO_AUTH_TOKEN,
          purpose: "Token d'authentification pour signer les requêtes.",
        },
        {
          key: 'TWILIO_PHONE_NUMBER',
          present: !!process.env.TWILIO_PHONE_NUMBER,
          purpose: 'Numéro Twilio par défaut (format E.164, ex: +33123456789).',
        },
      ]}
      capabilities={[
        {
          title: 'Appels sortants depuis le CRM',
          description:
            "Appelez un contact d'un simple clic depuis sa fiche. L'appel est journalisé dans l'historique.",
        },
        {
          title: 'SMS transactionnels',
          description:
            'Confirmez une commande, rappelez un rendez-vous ou relancez un prospect par SMS depuis vos automatisations.',
        },
        {
          title: 'Numéros locaux',
          description:
            'Achetez des numéros dans votre pays depuis Twilio puis configurez-les ici. Un numéro par ligne métier.',
        },
        {
          title: 'Missed Call Text Back',
          description:
            "Un appel manqué déclenche un SMS automatique au prospect, qu'il peut utiliser pour continuer la conversation.",
        },
        {
          title: 'IVR / Standard virtuel',
          description:
            "Routage d'appels par menu vocal (bientôt). Nécessite également TwiML Bins ou Twilio Studio.",
        },
      ]}
    />
  );
}
