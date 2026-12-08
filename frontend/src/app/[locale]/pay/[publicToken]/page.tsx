import { prisma } from '@/lib/server/prisma';
import { PayClient } from './PayClient';
import { PublicPatientPayClient } from './PublicPatientPayClient';

export default async function PublicPayPage({
  params,
}: {
  params: Promise<{ locale: string; publicToken: string }>;
}) {
  const { publicToken } = await params;

  // 1. Try finding invoice
  const invoice = await prisma.invoice.findUnique({
    where: { publicToken },
    include: {
      organization: {
        select: { id: true, name: true },
      },
      contact: {
        select: { id: true, firstName: true, lastName: true, email: true, phone: true },
      },
    },
  });

  if (invoice) {
    const serializedData = {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      title: invoice.title || `Facture ${invoice.invoiceNumber}`,
      status: invoice.status,
      dueDate: invoice.dueDate ? invoice.dueDate.toISOString() : undefined,
      currency: invoice.currency,
      subtotal: invoice.subtotal,
      discountAmount: invoice.discountAmount,
      taxAmount: invoice.taxAmount,
      totalAmount: invoice.totalAmount,
      items:
        (invoice.itemsJson as Array<{
          id?: string;
          title: string;
          description?: string;
          quantity: number;
          unitPrice: number;
          taxRate?: number;
        }>) || [],
      termsHtml: invoice.termsHtml,
      paidAt: invoice.paidAt ? invoice.paidAt.toISOString() : null,
      organization: invoice.organization,
      contact: invoice.contact,
    };

    return <PayClient initialData={serializedData} publicToken={publicToken} />;
  }

  // 2. Try finding PaymentLink by slug
  const link = await prisma.paymentLink.findUnique({
    where: { slug: publicToken },
    include: {
      organization: { select: { id: true, name: true } },
      product: true,
      price: true,
    },
  });

  if (link && link.active) {
    const amount = link.price?.amount ?? link.amount ?? 0;
    const currency = link.price?.currency ?? link.currency;

    const serializedData = {
      id: link.id,
      title: link.title,
      status: 'OPEN',
      currency,
      subtotal: amount,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: amount,
      items: [
        {
          title: link.product?.title || link.title,
          description: link.product?.descriptionHtml || undefined,
          quantity: 1,
          unitPrice: amount,
        },
      ],
      organization: link.organization,
      contact: null,
    };

    return <PayClient initialData={serializedData} publicToken={publicToken} />;
  }

  // 3. Fallback to simulated clinical payment terminal (e.g. FAC-2024-00892)
  return <PublicPatientPayClient invoiceId={publicToken} />;
}
