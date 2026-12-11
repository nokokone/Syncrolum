import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { BookOpen, Users } from 'lucide-react';

export default async function PublicPortalPage({
  params,
}: {
  params: Promise<{ portalSlug: string }>;
}) {
  const { portalSlug } = await params;

  const config = await prisma.clientPortalConfig.findUnique({
    where: { portalSlug },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!config) {
    notFound();
  }

  const [courses, communities, _offers] = await Promise.all([
    prisma.courseProduct.findMany({
      where: { organizationId: config.organizationId, published: true },
      include: {
        _count: { select: { lessons: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.communityGroup.findMany({
      where: { organizationId: config.organizationId, isPublic: true },
      include: {
        _count: { select: { members: true, posts: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.courseOffer.findMany({
      where: { organizationId: config.organizationId, published: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Header Portail Public */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-sm">
              {config.portalName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{config.portalName}</div>
              <div className="text-[11px] text-slate-500">{config.organization.name}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={`/portal/${config.portalSlug}/login`}
              className="px-4 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition shadow-sm"
            >
              Se Connecter
            </a>
          </div>
        </div>
      </header>

      {/* Hero Portail */}
      <section className="bg-gradient-to-b from-teal-900 via-teal-800 to-teal-950 text-white py-14 px-4 text-center">
        <div className="max-w-3xl mx-auto space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-teal-300 bg-teal-800/60 px-3 py-1 rounded-full border border-teal-700">
            Académie Officielle
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {config.portalName}
          </h1>
          <p className="text-sm text-teal-100/90 max-w-xl mx-auto leading-relaxed">
            {config.description ||
              'Découvrez nos formations exclusives, rejoignez notre communauté et développez vos compétences.'}
          </p>
        </div>
      </section>

      {/* Contenu : Formations & Communautés */}
      <main className="max-w-6xl mx-auto px-4 py-10 space-y-12">
        {/* Formations Disponibles */}
        <section className="space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-teal-600" />
                Formations & Programmes Disponibles ({courses.length})
              </h2>
              <p className="text-xs text-slate-500">
                Parcourez nos cursus d’apprentissage structurés.
              </p>
            </div>
          </div>

          {courses.length === 0 ? (
            <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-xs text-slate-400 italic">
              Aucune formation n’est encore publiée dans cet espace.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:border-teal-500 transition flex flex-col justify-between"
                >
                  <div className="h-40 bg-slate-100 flex items-center justify-center relative overflow-hidden">
                    {course.thumbnailUrl ? (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <BookOpen className="w-10 h-10 text-teal-600/40" />
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{course.title}</h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {course.description || 'Programme complet avec suivi pédagogique.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>{course._count.lessons} leçons</span>
                      <a
                        href={`/portal/${config.portalSlug}/login`}
                        className="text-teal-600 font-semibold hover:underline flex items-center gap-1"
                      >
                        Commencer →
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Communautés Disponibles */}
        {communities.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-teal-600" />
                  Communautés & Groupes d’Échange ({communities.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Rejoignez d'autres apprenants et échangez au quotidien.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {communities.map((grp) => (
                <div
                  key={grp.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-teal-500 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-sm mb-3">
                      <Users className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{grp.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{grp.description}</p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>{grp._count.members} membres</span>
                    <a
                      href={`/portal/${config.portalSlug}/login`}
                      className="text-teal-600 font-semibold hover:underline"
                    >
                      Rejoindre →
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 px-4 text-center text-xs text-slate-400">
        Portail propulsé par Syncrolum LMS & Académie • {new Date().getFullYear()}
      </footer>
    </div>
  );
}
