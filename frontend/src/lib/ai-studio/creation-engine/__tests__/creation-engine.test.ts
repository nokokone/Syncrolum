import { describe, it, expect } from 'vitest';
import { ProjectGenerator } from '../project-generator';
import { SandboxBundler } from '../sandbox-bundler';
import { ProjectGenerationResultSchema } from '../schema';

describe('AI Studio Creation Engine (Couche 2)', () => {
  const generator = new ProjectGenerator();

  describe('ProjectGenerator.generateProject', () => {
    it('génère un site web multi-pages complet avec charte Syncrolum', async () => {
      const result = await generator.generateProject({
        projectType: 'WEBSITE',
        name: 'Agence Digitale Abidjan',
        prompt: 'Créer un site web pour une agence digitale en Côte d’Ivoire',
        designDna: {
          primaryColor: '#0d9488',
          secondaryColor: '#10b981',
          fontFamily: 'Inter',
        },
      });

      // Validation par schéma Zod
      expect(() => ProjectGenerationResultSchema.parse(result)).not.toThrow();
      expect(result.pages).toHaveLength(3);

      const [home, services, contact] = result.pages;
      expect(home).toBeDefined();
      expect(services).toBeDefined();
      expect(contact).toBeDefined();
      if (!home || !services || !contact) return;

      expect(home.path).toBe('/');
      expect(home.isHomePage).toBe(true);
      expect(home.sections.some((s) => s.type === 'hero')).toBe(true);
      expect(home.sections.some((s) => s.type === 'features')).toBe(true);

      expect(services.path).toBe('/services');
      expect(services.sections.some((s) => s.type === 'services')).toBe(true);

      expect(contact.path).toBe('/contact');
      expect(contact.sections.some((s) => s.type === 'lead_form')).toBe(true);

      expect(result.files.some((f) => f.filePath === 'styles.css')).toBe(true);
      expect(result.files.some((f) => f.filePath === 'app.js')).toBe(true);
      expect(result.summary).toContain('Agence Digitale Abidjan');
    });

    it('génère une Landing Page haute conversion avec VSL et formulaire', async () => {
      const result = await generator.generateProject({
        projectType: 'LANDING_PAGE',
        name: 'Masterclass E-commerce 2026',
        prompt: 'Landing page pour vendre une formation e-commerce',
      });

      expect(result.pages).toHaveLength(2);
      const [lp, thankYou] = result.pages;
      expect(lp).toBeDefined();
      expect(thankYou).toBeDefined();
      if (!lp || !thankYou) return;

      expect(lp.path).toBe('/');
      expect(lp.sections.some((s) => s.type === 'hero')).toBe(true);
      expect(lp.sections.some((s) => s.type === 'vsl')).toBe(true);
      expect(lp.sections.some((s) => s.type === 'benefits')).toBe(true);
      expect(lp.sections.some((s) => s.type === 'lead_form')).toBe(true);

      expect(thankYou.path).toBe('/merci');
    });

    it('génère un Tunnel de vente en 3 étapes avec checkout', async () => {
      const result = await generator.generateProject({
        projectType: 'FUNNEL',
        name: 'Programme Détox Bio',
        prompt: 'Tunnel pour produit physique bien-être',
      });

      expect(result.pages).toHaveLength(3);
      const [step1, checkout, thankYou] = result.pages;
      expect(step1).toBeDefined();
      expect(checkout).toBeDefined();
      expect(thankYou).toBeDefined();
      if (!step1 || !checkout || !thankYou) return;

      expect(step1.path).toBe('/');
      expect(checkout.path).toBe('/checkout');
      expect(checkout.sections.some((s) => s.type === 'checkout')).toBe(true);
      expect(thankYou.path).toBe('/merci');
    });

    it('génère une Application Métier avec KPIs, Table interactive et Kanban', async () => {
      const result = await generator.generateProject({
        projectType: 'WEB_APP',
        name: 'SaaS Suivi Flotte Véhicules',
        prompt: 'Tableau de bord interne avec métriques et gestion des courses',
      });

      expect(result.pages).toHaveLength(1);
      const [dashboard] = result.pages;
      expect(dashboard).toBeDefined();
      if (!dashboard) return;

      expect(dashboard.sections.some((s) => s.type === 'kpi_grid')).toBe(true);
      expect(dashboard.sections.some((s) => s.type === 'data_table')).toBe(true);
      expect(dashboard.sections.some((s) => s.type === 'kanban')).toBe(true);
    });
  });

  describe('ProjectGenerator.applyIterativeEdit', () => {
    it('applique une retouche ciblée sans supprimer les pages existantes', async () => {
      const initial = await generator.generateProject({
        projectType: 'WEBSITE',
        name: 'Clinique Santé Plus',
      });

      const initialPagesCount = initial.pages.length;

      // Retouche : ajouter une page Tarifs
      const edited = await generator.applyIterativeEdit({
        currentPages: initial.pages,
        currentFiles: initial.files,
        prompt: 'Ajoute une page Tarifs avec nos forfaits de consultation',
      });

      // La nouvelle page doit être ajoutée
      expect(edited.pages.length).toBe(initialPagesCount + 1);
      expect(edited.pages.some((p) => p.path === '/tarifs')).toBe(true);

      // Les anciennes pages doivent toujours être intactes
      expect(edited.pages.some((p) => p.path === '/')).toBe(true);
      expect(edited.pages.some((p) => p.path === '/services')).toBe(true);
      expect(edited.pages.some((p) => p.path === '/contact')).toBe(true);
      expect(edited.summary).toContain('tarifs');
    });

    it('ajoute une section de témoignages sur la page d’accueil', async () => {
      const initial = await generator.generateProject({
        projectType: 'LANDING_PAGE',
        name: 'Formation Cryptos & Blockchain',
      });

      const edited = await generator.applyIterativeEdit({
        currentPages: initial.pages,
        currentFiles: initial.files,
        prompt: 'Ajoute des témoignages clients et avis vérifiés',
      });

      const home = edited.pages.find((p) => p.path === '/');
      expect(home).toBeDefined();
      expect(home?.sections.some((s) => s.type === 'testimonials')).toBe(true);
    });
  });

  describe('SandboxBundler.bundle', () => {
    it('assemble un document HTML complet, valide et sécurisé pour l’iframe', () => {
      const pages = [
        {
          title: 'Accueil',
          path: '/',
          isHomePage: true,
          sections: [
            {
              id: 'hero-1',
              type: 'hero',
              title: 'Titre Test',
              contentJson: { ctaPrimaryText: 'En savoir plus', ctaPrimaryUrl: '#/services' },
            },
          ],
        },
        {
          title: 'Services',
          path: '/services',
          isHomePage: false,
          sections: [
            { id: 'srv-1', type: 'services', title: 'Nos Prestations', contentJson: { items: [] } },
          ],
        },
      ];

      const html = SandboxBundler.bundle({
        pages,
        activePath: '/',
        designDna: {
          primaryColor: '#0d9488',
          secondaryColor: '#10b981',
          fontFamily: 'Poppins',
        },
      });

      // Vérification des exigences strictes
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('--primary: #0d9488');
      expect(html).toContain('--secondary: #10b981');
      expect(html).toContain('Poppins');
      expect(html).toContain('window.__SYNCROLUM_ROUTER__');
      expect(html).toContain('SYNCROLUM_RUNTIME_ERROR');
      expect(html).toContain('data-page-path="/"');
      expect(html).toContain('data-page-path="/services"');
      expect(html).toContain('studio-nav-header'); // Navigation multi-pages présente
    });
  });
});
