import { setRequestLocale, getTranslations } from 'next-intl/server';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { Users, Plus } from 'lucide-react';

export default async function ContactsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.contacts');

  const user = await getCurrentUser();
  const org = user ? await getCurrentOrg(user.id) : null;

  const contacts = org
    ? await prisma.contact.findMany({
        where: { organizationId: org.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      })
    : [];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-ink-600">{t('subtitle')}</p>
        </div>
        <button type="button" className="btn btn-primary">
          <Plus className="h-4 w-4" />
          {t('add')}
        </button>
      </div>

      {contacts.length === 0 ? (
        <div className="card mt-10 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">
            {t('empty.title')}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-ink-600">
            {t('empty.description')}
          </p>
          <button type="button" className="btn btn-primary mt-6">
            <Plus className="h-4 w-4" />
            {t('empty.action')}
          </button>
        </div>
      ) : (
        <div className="card mt-6 overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-ink-200 bg-ink-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
              <tr>
                <th className="px-5 py-3 text-left">{t('columns.name')}</th>
                <th className="px-5 py-3 text-left">{t('columns.email')}</th>
                <th className="px-5 py-3 text-left">{t('columns.phone')}</th>
                <th className="px-5 py-3 text-left">{t('columns.stage')}</th>
                <th className="px-5 py-3 text-left">{t('columns.created')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100 text-sm">
              {contacts.map((c) => (
                <tr key={c.id} className="hover:bg-ink-50/60">
                  <td className="px-5 py-3 font-medium text-ink-900">
                    {[c.firstName, c.lastName].filter(Boolean).join(' ') || '—'}
                  </td>
                  <td className="px-5 py-3 text-ink-700">{c.email || '—'}</td>
                  <td className="px-5 py-3 text-ink-700">{c.phone || '—'}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                      {c.stage}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-ink-500">
                    {c.createdAt.toISOString().slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
