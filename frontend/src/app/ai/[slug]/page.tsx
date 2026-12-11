import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';

export const dynamic = 'force-dynamic';

export default async function PublicAIStudioRenderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const project = await prisma.aIStudioProject.findFirst({
    where: {
      slug,
      status: 'PUBLISHED',
    },
    include: {
      files: true,
      pages: {
        orderBy: { order: 'asc' },
      },
    },
  });

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="max-w-md space-y-4">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 font-bold text-lg">
            404
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Page Non Trouvée ou Projet Non Publié
          </h1>
          <p className="text-xs text-slate-500">
            Le site ou tunnel demandé (<code className="text-teal-700 font-mono">/ai/{slug}</code>)
            n&apos;est pas encore en ligne ou a été dépublié par son créateur.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition"
          >
            Retour à l&apos;accueil
          </a>
        </div>
      </div>
    );
  }

  const indexFile = project.files.find((f) => f.path === 'index.html');
  const cssFile = project.files.find((f) => f.path === 'styles.css');
  const jsFile = project.files.find((f) => f.path === 'app.js');

  const rawHtml = indexFile?.content || '<h1>Bienvenue sur votre site Syncrolum</h1>';

  return (
    <div className="syncrolum-ai-public-root">
      {cssFile && <style dangerouslySetInnerHTML={{ __html: cssFile.content }} />}
      <div dangerouslySetInnerHTML={{ __html: rawHtml }} />
      {jsFile && <script dangerouslySetInnerHTML={{ __html: jsFile.content }} />}
    </div>
  );
}
