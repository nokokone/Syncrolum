'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Mail, LifeBuoy } from 'lucide-react';

export function ContactForm() {
  const t = useTranslations('contact');
  const [state, setState] = useState<'idle' | 'sending' | 'success' | 'error'>(
    'idle',
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState('sending');
    const formData = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          company: formData.get('company'),
          message: formData.get('message'),
        }),
      });
      if (!res.ok) throw new Error('Request failed');
      setState('success');
      (e.target as HTMLFormElement).reset();
    } catch {
      setState('error');
    }
  }

  return (
    <>
      <section className="hero-gradient py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl">
            {t('title')}
          </h1>
          <p className="mt-4 text-lg text-ink-600">{t('subtitle')}</p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 md:grid-cols-5 lg:px-8">
          <div className="md:col-span-2">
            <div className="space-y-6">
              <div className="rounded-lg border border-ink-200 bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-md bg-brand-50 p-2 text-brand-700">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                      {t('info.emailLabel')}
                    </p>
                    <p className="mt-1 text-sm font-medium text-ink-900">
                      {t('info.emailValue')}
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-ink-200 bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-md bg-brand-50 p-2 text-brand-700">
                    <LifeBuoy className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                      {t('info.supportLabel')}
                    </p>
                    <p className="mt-1 text-sm font-medium text-ink-900">
                      {t('info.supportValue')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-ink-200 bg-white p-6 md:col-span-3"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-800">
                  {t('form.name')}
                </label>
                <input required name="name" type="text" className="input" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-800">
                  {t('form.email')}
                </label>
                <input required name="email" type="email" className="input" />
              </div>
            </div>
            <div className="mt-4">
              <label className="mb-1 block text-sm font-medium text-ink-800">
                {t('form.company')}
              </label>
              <input name="company" type="text" className="input" />
            </div>
            <div className="mt-4">
              <label className="mb-1 block text-sm font-medium text-ink-800">
                {t('form.message')}
              </label>
              <textarea
                required
                name="message"
                rows={5}
                className="input resize-y"
              />
            </div>
            <button
              type="submit"
              disabled={state === 'sending'}
              className="btn btn-primary mt-5 w-full"
            >
              {state === 'sending' ? t('form.sending') : t('form.submit')}
            </button>
            {state === 'success' && (
              <p className="mt-3 text-sm text-success">{t('form.success')}</p>
            )}
            {state === 'error' && (
              <p className="mt-3 text-sm text-danger">{t('form.error')}</p>
            )}
          </form>
        </div>
      </section>
    </>
  );
}
