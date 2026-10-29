import { Rocket } from 'lucide-react';

type Props = {
  title: string;
  subtitle: string;
  featureName: string;
};

export function ComingSoon({ title, subtitle, featureName }: Props) {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
      <p className="mt-1 text-sm text-ink-600">{subtitle}</p>

      <div className="card mt-8 flex flex-col items-center justify-center p-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <Rocket className="h-6 w-6" />
        </div>
        <h2 className="mt-5 text-lg font-semibold text-ink-900">
          {featureName} — Bientôt disponible
        </h2>
        <p className="mt-2 max-w-md text-sm text-ink-600">
          Cette section est en cours de finalisation. Le modèle de données
          existe déjà dans la base ; l'écran de gestion arrive dans une
          prochaine itération. Vous pouvez cependant interagir avec les
          données via l'API REST documentée.
        </p>
      </div>
    </div>
  );
}
