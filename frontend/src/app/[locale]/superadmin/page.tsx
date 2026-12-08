import { setRequestLocale } from 'next-intl/server';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { SuperAdminConsole } from '@/components/admin';
import { BrandButton } from '@/components/brand/BrandButton';

export default async function SuperAdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512] p-6 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link href={`/${locale}/app/dashboard`}>
            <BrandButton
              variant="ghost"
              size="sm"
              className="flex items-center gap-1.5 text-xs text-[#4A5550] hover:text-[#0E1512]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour vers l&apos;espace de travail</span>
            </BrandButton>
          </Link>
        </div>
        <SuperAdminConsole />
      </div>
    </div>
  );
}
