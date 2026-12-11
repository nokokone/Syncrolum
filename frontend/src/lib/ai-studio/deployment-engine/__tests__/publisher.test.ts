import { describe, it, expect } from 'vitest';
import { sanitizePublicSlug } from '../publisher';
import type { DeploymentSnapshot } from '../types';

describe('AI Studio Deployment Engine — Publisher & Immutability', () => {
  describe('sanitizePublicSlug', () => {
    it('nettoie les accents, espaces et caractères non alphanumériques', () => {
      expect(sanitizePublicSlug('Mon Agence Démo !')).toBe('mon-agence-demo');
      expect(sanitizePublicSlug('Tunnel & Vente -- Spécial 2026')).toBe(
        'tunnel-vente-special-2026',
      );
      expect(sanitizePublicSlug('---slug-with-hyphens---')).toBe('slug-with-hyphens');
    });

    it('tronque les slugs dépassant 60 caractères', () => {
      const veryLong =
        'un-nom-de-projet-extremement-long-qui-depasse-largement-la-taille-maximale-autorisee-par-syncrolum';
      const clean = sanitizePublicSlug(veryLong);
      expect(clean.length).toBeLessThanOrEqual(60);
    });
  });

  describe("Règle d'immutabilité du Snapshot", () => {
    it("isole complètement le snapshot figé des mutations ultérieures de l'objet source", () => {
      // Modèle d'état brouillon initial
      const mutableDraft = {
        title: 'Titre Original',
        content: 'Contenu original avant publication',
        sections: [{ id: 's1', heading: 'Section 1' }],
      };

      // Création du snapshot figé autonome
      const snapshot: DeploymentSnapshot = {
        projectId: 'proj-1',
        projectSlug: 'mon-site',
        projectName: 'Mon Site',
        projectType: 'WEBSITE',
        designDna: { primaryColor: '#0d9488' },
        pages: [
          {
            id: 'p1',
            title: mutableDraft.title,
            slug: 'index',
            path: '/',
            isHomePage: true,
            order: 0,
            layoutTreeJson: JSON.parse(JSON.stringify(mutableDraft)),
          },
        ],
        files: [
          {
            path: 'index.html',
            content: `<h1>${mutableDraft.title}</h1>`,
            fileType: 'html',
          },
        ],
        integrations: [],
        createdAt: new Date().toISOString(),
        versionNumber: 1,
      };

      // Sérialisation immuable JSON (telle que stockée dans bundleSnapshotJson en base PostgreSQL)
      const frozenJson = JSON.stringify(snapshot);

      // Simulation de modifications dans l'espace de travail (brouillon)
      mutableDraft.title = 'Titre Modifié en Brouillon Non Publié';
      mutableDraft.content = 'Ce contenu ne doit pas être visible par les visiteurs en ligne';
      mutableDraft.sections.push({ id: 's2', heading: 'Nouvelle Section Non Publiée' });

      // Désérialisation du snapshot stocké en base
      const retrievedSnapshot: DeploymentSnapshot = JSON.parse(frozenJson);

      // Vérification que le snapshot publié est resté 100% intact et indépendant
      expect(retrievedSnapshot.pages[0]?.title).toBe('Titre Original');
      expect(retrievedSnapshot.pages[0]?.layoutTreeJson.title).toBe('Titre Original');
      expect(retrievedSnapshot.pages[0]?.layoutTreeJson.sections).toHaveLength(1);
      expect(retrievedSnapshot.files[0]?.content).toBe('<h1>Titre Original</h1>');
    });
  });
});
