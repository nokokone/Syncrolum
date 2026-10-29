import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { Inbox as InboxIcon, Mail, FileText } from 'lucide-react';

export default async function InboxPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  // Recent form submissions and recent email jobs (as a proxy for inbound/outbound comms)
  const [submissions, emails] = await Promise.all([
    prisma.formSubmission.findMany({
      where: { form: { organizationId: org.id } },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        form: { select: { name: true, slug: true } },
        contact: { select: { firstName: true, lastName: true, email: true } },
      },
    }),
    prisma.emailJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, to: true, subject: true, status: true, sentAt: true, createdAt: true },
    }),
  ]);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink-900">Boîte de réception</h1>
      <p className="mt-1 text-sm text-ink-600">Formulaires reçus et emails sortants récents.</p>

      <div className="mt-7 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">
            Soumissions de formulaire
          </h2>
          {submissions.length === 0 ? (
            <div className="card mt-3 flex flex-col items-center p-10 text-center">
              <FileText className="h-6 w-6 text-ink-400" />
              <p className="mt-3 text-sm text-ink-500">Aucune soumission pour le moment.</p>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {submissions.map((s) => {
                const payload = s.payload as Record<string, string> | null;
                const preview = payload
                  ? Object.values(payload).filter(Boolean).slice(0, 2).join(' · ')
                  : '';
                return (
                  <li key={s.id} className="card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink-900">{s.form.name}</p>
                        {s.contact?.email && (
                          <p className="text-xs text-ink-500">
                            De {s.contact.firstName} {s.contact.lastName} ({s.contact.email})
                          </p>
                        )}
                        {preview && <p className="mt-1 text-xs text-ink-600">{preview}</p>}
                      </div>
                      <span className="shrink-0 text-xs text-ink-500">
                        {new Date(s.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">
            Emails sortants récents
          </h2>
          {emails.length === 0 ? (
            <div className="card mt-3 flex flex-col items-center p-10 text-center">
              <Mail className="h-6 w-6 text-ink-400" />
              <p className="mt-3 text-sm text-ink-500">Aucun email envoyé pour le moment.</p>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {emails.map((m) => (
                <li key={m.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">{m.subject}</p>
                      <p className="truncate text-xs text-ink-500">À {m.to}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        m.status === 'SENT'
                          ? 'bg-success/10 text-success'
                          : m.status === 'FAILED' || m.status === 'DEAD'
                            ? 'bg-danger/10 text-danger'
                            : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-ink-500">
                    {new Date(m.createdAt).toLocaleString('fr-FR')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {submissions.length === 0 && emails.length === 0 && (
        <div className="card mt-10 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <InboxIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">
            Rien dans votre boîte pour le moment
          </h2>
          <p className="mt-2 max-w-md text-sm text-ink-600">
            Les soumissions de vos formulaires et vos emails envoyés apparaîtront ici
            automatiquement.
          </p>
        </div>
      )}
    </div>
  );
}
