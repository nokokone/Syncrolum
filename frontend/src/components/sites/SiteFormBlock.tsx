// Server component: resolves a FormBlock's formId -> published Form row
// and renders it statically. If the form doesn't exist, isn't published,
// or no formId was configured, we silently render nothing — the public
// landing page should never leak "form not found" errors.
//
// The form itself is a client island below that POSTs to the public
// submission endpoint when one exists; the project may not yet have one
// wired, so we fall back to mailto when it's missing (Phase 7 polish).

import { prisma } from '@/lib/server/prisma';
import { PublicFormClient } from './PublicFormClient';

type FormField = {
  id: string;
  type: 'text' | 'email' | 'phone' | 'textarea';
  label: string;
  required?: boolean;
  placeholder?: string;
};

export async function SiteFormBlock({
  formId,
}: {
  formId: string;
}): Promise<React.ReactElement | null> {
  if (!formId) return null;
  const form = await prisma.form.findFirst({
    where: { id: formId, isPublished: true },
    select: {
      id: true,
      slug: true,
      name: true,
      fields: true,
      thankYouText: true,
    },
  });
  if (!form) return null;
  const fields = (form.fields as unknown as FormField[]) ?? [];
  return (
    <PublicFormClient
      formId={form.id}
      slug={form.slug}
      fields={fields}
      thankYouText={form.thankYouText ?? null}
    />
  );
}
