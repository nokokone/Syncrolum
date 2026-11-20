import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { Link } from '@/i18n/navigation';
import { Megaphone, Mail, LayoutGrid, Zap, Globe2, ArrowRight } from 'lucide-react';

export default async function MarketingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const [campaignCount, formCount, submissionsLast30d, automationCount, siteCount] =
    await Promise.all([
      prisma.campaign.count({ where: { organizationId: org.id } }),
      prisma.form.count({ where: { organizationId: org.id } }),
      prisma.formSubmission.count({
        where: {
          form: { organizationId: org.id },
          createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
      }),
      prisma.automation.count({ where: { organizationId: org.id } }).catch(() => 0),
      prisma.site.count({ where: { organizationId: org.id } }).catch(() => 0),
    ]);

  const tiles = [
    {
      title: 'Campagnes Email / SMS / WhatsApp',
      description: 'Créez et planifiez vos envois multi-canaux.',
      icon: Megaphone,
      href: '/app/campaigns',
      stat: `${campaignCount} campagne${campaignCount > 1 ? 's' : ''}`,
      gradient: 'from-brand-500 to-brand-700',
    },
    {
      title: 'Formulaires & capture',
      description: 'Créez des formulaires qui alimentent votre CRM.',
      icon: LayoutGrid,
      href: '/app/forms',
      stat: `${formCount} formulaire${formCount > 1 ? 's' : ''} · ${submissionsLast30d} soumissions (30j)`,
      gradient: 'from-pink-500 to-rose-600',
    },
    {
      title: 'Automatisations',
      description: 'Déclenchez des séquences selon le comportement.',
      icon: Zap,
      href: '/app/automations',
      stat: `${automationCount} automatisation${automationCount > 1 ? 's' : ''}`,
      gradient: 'from-amber-500 to-orange-600',
    },
    {
      title: 'Sites & Landings',
      description: 'Pages de vente, mini-sites, essais.',
      icon: Globe2,
      href: '/app/sites',
      stat: `${siteCount} site${siteCount > 1 ? 's' : ''}`,
      gradient: 'from-indigo-500 to-blue-600',
    },
    {
      title: 'Emails transactionnels',
      description: 'Confirmations, reçus, notifications via Resend.',
      icon: Mail,
      href: '/app/settings',
      stat: 'Configuré via Resend',
      gradient: 'from-cyan-500 to-sky-600',
    },
  ];

  return (
    <div className="p-8">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Marketing</h1>
        <p className="mt-1 text-sm text-ink-600">
          Un hub central pour toutes vos actions marketing.
        </p>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <Link
              key={t.title}
              href={t.href}
              className="card group relative overflow-hidden p-5 transition-all hover:border-brand-300 hover:shadow-lg"
            >
              <div
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${t.gradient} text-white shadow`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-semibold text-ink-900">{t.title}</h2>
              <p className="mt-1 text-sm text-ink-600">{t.description}</p>
              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="font-medium text-ink-500">{t.stat}</span>
                <ArrowRight className="h-4 w-4 text-ink-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-700" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
