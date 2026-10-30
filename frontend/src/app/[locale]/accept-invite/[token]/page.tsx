// Public accept-invite landing. Server component that resolves the invite
// (unauth-safe lookup — token entropy is 256 bits), reads the current user
// (if any), and shows one of 3 states handled below. The actual accept call
// is a client POST so we keep the token out of a GET side-effect.
export const runtime = 'nodejs';

import { setRequestLocale } from 'next-intl/server';
import { prisma } from '@/lib/server/prisma';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { Link } from '@/i18n/navigation';
import { AcceptInviteButton } from './AcceptInviteButton';
import { ShieldAlert, Clock, Mail, Users } from 'lucide-react';

type Params = { locale: string; token: string };

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<Params>;
}): Promise<React.ReactElement> {
  const { locale, token } = await params;
  setRequestLocale(locale);

  const invite = await prisma.organizationInvitation.findUnique({
    where: { token },
    select: {
      id: true,
      email: true,
      role: true,
      expiresAt: true,
      acceptedAt: true,
      organization: { select: { name: true } },
    },
  });

  const user = await getCurrentUser();

  const expired = invite && invite.expiresAt.getTime() < Date.now();
  const alreadyAccepted = invite?.acceptedAt != null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-ink-50 to-white px-6 py-16">
      <div className="mx-auto max-w-md">
        {!invite ? (
          <Shell icon={<ShieldAlert className="h-6 w-6" />}>
            <h1 className="text-2xl font-bold text-ink-900">Invitation introuvable</h1>
            <p className="mt-3 text-sm text-ink-600">
              Ce lien d'invitation n'existe pas ou a déjà été supprimé par l'organisateur.
            </p>
          </Shell>
        ) : expired ? (
          <Shell icon={<Clock className="h-6 w-6" />}>
            <h1 className="text-2xl font-bold text-ink-900">Invitation expirée</h1>
            <p className="mt-3 text-sm text-ink-600">
              Ce lien a expiré. Demandez à <strong>{invite.organization.name}</strong> de vous
              renvoyer une invitation.
            </p>
          </Shell>
        ) : alreadyAccepted ? (
          <Shell icon={<Users className="h-6 w-6" />}>
            <h1 className="text-2xl font-bold text-ink-900">Invitation déjà acceptée</h1>
            <p className="mt-3 text-sm text-ink-600">
              Vous faites déjà partie de <strong>{invite.organization.name}</strong>.
            </p>
            <Link href="/app/dashboard" className="btn btn-primary mt-6 w-full">
              Ouvrir le tableau de bord
            </Link>
          </Shell>
        ) : !user ? (
          <Shell icon={<Mail className="h-6 w-6" />}>
            <h1 className="text-2xl font-bold text-ink-900">
              Vous êtes invité(e) à rejoindre {invite.organization.name}
            </h1>
            <p className="mt-3 text-sm text-ink-600">
              Pour accepter, connectez-vous avec <strong>{invite.email}</strong>. Si vous n'avez pas
              encore de compte, créez-en un avec cette adresse email.
            </p>
            <div className="mt-6 flex gap-2">
              <Link
                href={`/login?next=${encodeURIComponent(`/accept-invite/${token}`)}`}
                className="btn btn-primary flex-1"
              >
                Se connecter
              </Link>
              <Link href="/signup" className="btn btn-secondary flex-1">
                Créer un compte
              </Link>
            </div>
          </Shell>
        ) : user.email.toLowerCase() !== invite.email.toLowerCase() ? (
          <Shell icon={<ShieldAlert className="h-6 w-6" />}>
            <h1 className="text-2xl font-bold text-ink-900">Mauvais compte</h1>
            <p className="mt-3 text-sm text-ink-600">
              Cette invitation est pour <strong>{invite.email}</strong>, mais vous êtes connecté(e)
              avec <strong>{user.email}</strong>. Déconnectez-vous et reconnectez-vous avec la bonne
              adresse.
            </p>
            <form action="/api/auth/logout" method="POST" className="mt-6">
              <button type="submit" className="btn btn-secondary w-full">
                Se déconnecter
              </button>
            </form>
          </Shell>
        ) : (
          <Shell icon={<Users className="h-6 w-6" />}>
            <h1 className="text-2xl font-bold text-ink-900">
              Rejoindre {invite.organization.name}
            </h1>
            <p className="mt-3 text-sm text-ink-600">
              Vous êtes sur le point de rejoindre l'organisation en tant que{' '}
              <strong>{invite.role === 'ADMIN' ? 'Administrateur' : 'Membre'}</strong>.
            </p>
            <AcceptInviteButton token={token} />
          </Shell>
        )}
        <p className="mt-8 text-center text-xs text-ink-500">
          Propulsé par{' '}
          <a
            href="https://www.syncrolum.com"
            className="font-medium text-brand-700 hover:underline"
          >
            Syncrolum
          </a>
        </p>
      </div>
    </main>
  );
}

function Shell({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="card p-7 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
        {icon}
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}
