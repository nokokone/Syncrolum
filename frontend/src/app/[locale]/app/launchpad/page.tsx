import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { Link } from '@/i18n/navigation';
import { Rocket, CheckCircle2, Circle, ArrowRight, Sparkles } from 'lucide-react';

export default async function LaunchpadPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  // New-feature counts live in a try/catch so a missing migration (e.g.
  // Testimonial not yet applied on this env) doesn't crash the whole
  // launchpad — it just reports 0 for that step.
  const [
    contactsCount,
    dealsCount,
    tasksCount,
    appointmentsCount,
    formsCount,
    campaignsCount,
    sitesCount,
    automationsCount,
    testimonialsCount,
  ] = await Promise.all([
    prisma.contact.count({ where: { organizationId: org.id } }),
    prisma.deal.count({ where: { organizationId: org.id } }),
    prisma.task.count({ where: { organizationId: org.id } }),
    prisma.appointment.count({ where: { organizationId: org.id } }),
    prisma.form.count({ where: { organizationId: org.id } }),
    prisma.campaign.count({ where: { organizationId: org.id } }),
    prisma.site.count({ where: { organizationId: org.id } }).catch(() => 0),
    prisma.automation.count({ where: { organizationId: org.id } }).catch(() => 0),
    prisma.testimonial.count({ where: { organizationId: org.id } }).catch(() => 0),
  ]);

  const steps = [
    {
      key: 'org',
      title: 'Créer votre organisation',
      description: 'Vous avez créé ' + org.name + '.',
      done: true,
      href: '/app/settings',
    },
    {
      key: 'contact',
      title: 'Ajouter votre premier contact',
      description: 'Importez votre liste ou créez-en un manuellement.',
      done: contactsCount > 0,
      href: '/app/contacts',
    },
    {
      key: 'deal',
      title: 'Créer une opportunité',
      description: 'Suivez vos ventes dans le pipeline Kanban.',
      done: dealsCount > 0,
      href: '/app/pipeline',
    },
    {
      key: 'task',
      title: 'Planifier une tâche',
      description: 'Ne manquez plus une relance.',
      done: tasksCount > 0,
      href: '/app/tasks',
    },
    {
      key: 'appointment',
      title: 'Planifier un rendez-vous',
      description: 'Gardez votre agenda à jour.',
      done: appointmentsCount > 0,
      href: '/app/calendar',
    },
    {
      key: 'form',
      title: 'Créer un formulaire de capture',
      description: 'Collectez des leads depuis votre site.',
      done: formsCount > 0,
      href: '/app/forms',
    },
    {
      key: 'campaign',
      title: 'Préparer votre première campagne',
      description: 'Email, SMS ou WhatsApp.',
      done: campaignsCount > 0,
      href: '/app/campaigns',
    },
    {
      key: 'site',
      title: 'Publier votre premier site',
      description: "Partez d'un modèle (consultant, agence, resto…) et publiez en 2 clics.",
      done: sitesCount > 0,
      href: '/app/sites',
    },
    {
      key: 'automation',
      title: 'Créer une automatisation',
      description: "Ex. envoyer un email dès qu'un contact est créé.",
      done: automationsCount > 0,
      href: '/app/automations',
    },
    {
      key: 'reputation',
      title: 'Collecter un premier témoignage',
      description: 'Partagez votre lien public, modérez, affichez-les sur vos sites.',
      done: testimonialsCount > 0,
      href: '/app/reputation',
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const pct = Math.round((doneCount / steps.length) * 100);

  return (
    <div className="p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-lg">
          <Rocket className="h-7 w-7" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-ink-900">
            Bienvenue dans Syncrolum, {user.name?.split(' ')[0] || 'ami'} 👋
          </h1>
          <p className="mt-1 text-sm text-ink-600">
            Suivez cette liste pour configurer votre espace et exploiter la plateforme à 100%.
          </p>
        </div>
      </div>

      <div className="mt-7 flex items-center gap-4 rounded-xl border border-brand-200 bg-brand-50 p-5">
        <div className="flex-1">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-brand-900">
              Progression : {doneCount} / {steps.length} étapes
            </span>
            <span className="font-bold text-brand-900">{pct}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
            <div
              className="h-full bg-gradient-to-r from-brand-400 to-brand-700 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        {pct === 100 && (
          <div className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <Sparkles className="h-3 w-3" />
            Prêt à décoller !
          </div>
        )}
      </div>

      <ul className="mt-7 space-y-2">
        {steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className={`flex items-center gap-4 rounded-xl border p-4 transition-all hover:shadow-sm ${
                step.done
                  ? 'border-success/40 bg-success/5 hover:border-success'
                  : 'border-ink-200 bg-white hover:border-brand-300'
              }`}
            >
              {step.done ? (
                <CheckCircle2 className="h-6 w-6 shrink-0 text-success" />
              ) : (
                <Circle className="h-6 w-6 shrink-0 text-ink-300" />
              )}
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold ${
                    step.done ? 'text-ink-500 line-through' : 'text-ink-900'
                  }`}
                >
                  {step.title}
                </p>
                <p className="mt-0.5 text-xs text-ink-500">{step.description}</p>
              </div>
              {!step.done && <ArrowRight className="h-4 w-4 shrink-0 text-ink-400" />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
