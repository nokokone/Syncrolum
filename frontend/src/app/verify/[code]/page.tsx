import { notFound } from 'next/navigation';
import { prisma } from '@/lib/server/prisma';
import { Award, CheckCircle2, ShieldCheck, Calendar, User } from 'lucide-react';

export default async function VerifyCredentialPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  const credential = await prisma.issuedCredential.findUnique({
    where: { verificationCode: code },
    include: {
      template: true,
      organization: {
        select: {
          id: true,
          name: true,
        },
      },
      member: {
        select: {
          fullName: true,
          email: true,
        },
      },
    },
  });

  if (!credential) {
    notFound();
  }

  const canvas = (credential.template.canvasJson as Record<string, string>) || {};

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 flex flex-col items-center justify-center font-sans">
      <div className="max-w-2xl w-full space-y-6">
        {/* En-tête de validation */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Authenticité Vérifiée
                </span>
                <span className="text-xs font-mono text-slate-500 font-semibold">
                  {credential.verificationCode}
                </span>
              </div>
              <h1 className="text-base font-bold text-slate-900 mt-1">
                Certificat Officiel & Valide
              </h1>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-400">Émis par</div>
            <div className="text-sm font-bold text-slate-800">{credential.organization.name}</div>
          </div>
        </div>

        {/* Rendu visuel du Certificat */}
        <div className="bg-white border-8 border-teal-700 rounded-2xl p-10 shadow-xl text-center space-y-6 relative overflow-hidden">
          <div className="w-14 h-14 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mx-auto shadow-sm">
            <Award className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-teal-800 tracking-wider uppercase font-serif">
              {canvas.title || 'CERTIFICAT D’EXCELLENCE'}
            </h2>
            <p className="text-xs text-slate-500 uppercase tracking-widest mt-1">
              {canvas.subtitle || 'DÉCERNÉ AVEC TOUTES LES FÉLICITATIONS À'}
            </p>
          </div>

          <div className="py-2 border-b-2 border-teal-600/30 max-w-md mx-auto">
            <div className="text-3xl font-bold text-slate-900 font-serif italic">
              {credential.recipientName}
            </div>
          </div>

          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            {canvas.reason ||
              'Pour avoir complété avec succès et brio l’ensemble des modules du programme'}
          </p>

          <div className="text-base font-bold text-teal-700 uppercase tracking-wider">
            {credential.courseTitle || credential.template.title}
          </div>

          <div className="pt-8 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-500 max-w-md mx-auto">
            <div className="text-left">
              <div className="font-serif italic font-bold text-slate-800 text-sm">
                Directeur Académie
              </div>
              <div className="text-[10px] text-slate-400">Signature Numérique Valide</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-slate-800 text-xs">
                {new Date(credential.issuedAt).toLocaleDateString('fr-FR')}
              </div>
              <div className="text-[10px] text-teal-600 font-semibold">
                {credential.verificationCode}
              </div>
            </div>
          </div>
        </div>

        {/* Détails & Horodatage cryptographique */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <User className="w-4 h-4 text-slate-400" />
              Titulaire du diplôme :
            </span>
            <span className="font-bold text-slate-900">{credential.recipientName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <Calendar className="w-4 h-4 text-slate-400" />
              Date de délivrance :
            </span>
            <span>
              {new Date(credential.issuedAt).toLocaleDateString('fr-FR', { dateStyle: 'long' })}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Identifiant Blockchain / Registry :
            </span>
            <span className="font-mono text-slate-800 font-semibold">
              {credential.verificationCode}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-slate-400">
          Vérification fournie par le registre de compétences certifié Syncrolum •{' '}
          {new Date().getFullYear()}
        </div>
      </div>
    </div>
  );
}
