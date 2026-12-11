import { describe, it, expect } from 'vitest';
import { runPreflightCheck } from '../preflight-checker';

describe('AI Studio Deployment Engine — Preflight Checker', () => {
  it('bloque la publication si le projet ne contient aucun contenu', () => {
    const res = runPreflightCheck({
      id: 'proj-empty',
      name: 'Projet Vide',
      slug: 'projet-vide',
      type: 'WEBSITE',
      pages: [],
      files: [],
      integrations: [],
    });

    expect(res.ok).toBe(false);
    expect(res.blockers.some((b) => b.id === 'no-content')).toBe(true);
    expect(res.score).toBeLessThan(100);
  });

  it("bloque la publication si aucune page d'accueil n'est configurée", () => {
    const res = runPreflightCheck({
      id: 'proj-no-home',
      name: 'Projet Sans Accueil',
      slug: 'sans-accueil',
      type: 'WEBSITE',
      pages: [
        {
          id: 'p1',
          title: 'Tarifs',
          slug: 'pricing',
          path: '/pricing',
          isHomePage: false,
        },
      ],
      files: [
        {
          path: 'pricing.html',
          content:
            '<html><head><meta name="viewport" content="width=device-width"></head><body><h1>Tarifs</h1></body></html>',
          fileType: 'html',
        },
      ],
      integrations: [],
    });

    expect(res.ok).toBe(false);
    expect(res.blockers.some((b) => b.id === 'missing-homepage')).toBe(true);
  });

  it("bloque la publication en cas d'erreur de syntaxe bloquante dans un fichier", () => {
    const res = runPreflightCheck({
      id: 'proj-bad-code',
      name: 'Projet Code Erroné',
      slug: 'bad-code',
      type: 'WEBSITE',
      pages: [
        {
          id: 'p1',
          title: 'Accueil',
          slug: 'index',
          path: '/',
          isHomePage: true,
          seoTitle: 'Accueil Pro',
          seoDescription:
            'Une description complète de plus de cinquante caractères pour tester le SEO.',
        },
      ],
      files: [
        {
          path: 'index.html',
          content:
            '<html><head><meta name="viewport" content="width=device-width"></head><body><div><span>Incomplet</div></body></html>',
          fileType: 'html',
        },
        {
          path: 'config.json',
          content: '{ invalid json here: ',
          fileType: 'json',
        },
      ],
      integrations: [],
    });

    expect(res.ok).toBe(false);
    expect(res.blockers.some((b) => b.category === 'code')).toBe(true);
  });

  it('génère un avertissement si un formulaire est présent sans intégration CRM ou Webhook', () => {
    const res = runPreflightCheck({
      id: 'proj-form-no-crm',
      name: 'Tunnel de Vente',
      slug: 'tunnel',
      type: 'LANDING_PAGE',
      pages: [
        {
          id: 'p1',
          title: 'Page de capture',
          slug: 'index',
          path: '/',
          isHomePage: true,
          seoTitle: 'Capture de prospects',
          seoDescription:
            "Téléchargez notre guide gratuit pour accélérer vos ventes dès aujourd'hui.",
        },
      ],
      files: [
        {
          path: 'index.html',
          content:
            '<html><head><meta name="viewport" content="width=device-width"></head><body><form data-syncrolum-form="true"><input name="email"/></form></body></html>',
          fileType: 'html',
        },
      ],
      integrations: [], // Aucune intégration active
    });

    expect(res.ok).toBe(true); // Ce n'est pas un bloqueur, juste un avertissement
    expect(res.warnings.some((w) => w.id === 'form-no-integration')).toBe(true);
  });

  it('valide avec 100% de succès un projet complet, propre et optimisé', () => {
    const res = runPreflightCheck({
      id: 'proj-perfect',
      name: 'Agence Digitale Syncrolum',
      slug: 'agence-digitale',
      type: 'WEBSITE',
      pages: [
        {
          id: 'p1',
          title: 'Accueil Agence Digitale',
          slug: 'index',
          path: '/',
          isHomePage: true,
          seoTitle: 'Agence Digitale & Marketing Haute Performance',
          seoDescription:
            'Propulsez votre présence en ligne avec notre expertise digitale sur mesure et nos tunnels optimisés.',
        },
      ],
      files: [
        {
          path: 'index.html',
          content: `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Agence Digitale</title>
</head>
<body>
  <header><h1>Agence Digitale</h1></header>
  <main>
    <form data-syncrolum-form="true">
      <input type="email" name="email" required />
      <button type="submit">S'inscrire</button>
    </form>
  </main>
</body>
</html>`,
          fileType: 'html',
        },
      ],
      integrations: [
        {
          provider: 'SYNCROLUM_CRM',
          isEnabled: true,
          status: 'CONNECTED',
        },
      ],
    });

    expect(res.ok).toBe(true);
    expect(res.blockers.length).toBe(0);
    expect(res.warnings.length).toBe(0);
    expect(res.score).toBe(100);
    expect(res.summary).toContain('Tous les contrôles pré-publication sont validés');
  });
});
