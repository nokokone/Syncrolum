import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { Image as ImageIcon, Upload } from 'lucide-react';

export default async function MediaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const uploads = await prisma.fileUpload.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const cloudinaryConfigured = !!process.env.CLOUDINARY_CLOUD_NAME;

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Média</h1>
          <p className="mt-1 text-sm text-ink-600">Vos images, documents et fichiers partagés.</p>
        </div>
        <button type="button" disabled={!cloudinaryConfigured} className="btn btn-primary">
          <Upload className="h-4 w-4" />
          Importer un fichier
        </button>
      </div>

      {!cloudinaryConfigured && (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Config requise :</strong> ajoutez vos clés Cloudinary dans Vercel pour activer les
          uploads. Variables :<code> CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>,
          <code> CLOUDINARY_API_SECRET</code>. Voir <code>docs/SERVICES-EXTERNES.md</code>.
        </div>
      )}

      {uploads.length === 0 ? (
        <div className="card mt-6 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <ImageIcon className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Médiathèque vide</h2>
          <p className="mt-2 max-w-md text-sm text-ink-600">
            Importez vos images, logos, documents et PDF pour les réutiliser dans vos emails,
            formulaires et landing pages.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {uploads.map((u) => (
            <div key={u.id} className="card overflow-hidden">
              <div className="aspect-square bg-ink-100">
                {u.mimeType.startsWith('image/') ? (
                  <img
                    src={`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/${u.key}`}
                    alt={u.filename}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-400">
                    <ImageIcon className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="p-2">
                <p className="truncate text-xs font-medium text-ink-800">{u.filename}</p>
                <p className="text-[10px] text-ink-500">{(u.sizeBytes / 1024).toFixed(0)} KB</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
