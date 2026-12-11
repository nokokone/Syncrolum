import { describe, it, expect } from 'vitest';
import { generateFunnelAiStructure, resolveCustomValues } from '@/lib/syncrolum/sites/templates';

describe('Sites Module — Moteur & Données', () => {
  it('generateFunnelAiStructure génère un tunnel de 3 étapes complet', () => {
    const steps = generateFunnelAiStructure({
      businessName: 'Recrutement Leaders MLM 2026',
      industry: 'Compléments Alimentaires',
      goal: 'dupliquer les équipes rapidement',
    });

    expect(steps).toHaveLength(3);
    const [step1, step2, step3] = steps;
    expect(step1).toBeDefined();
    expect(step2).toBeDefined();
    expect(step3).toBeDefined();
    if (!step1 || !step2 || !step3) return;

    expect(step1.name).toContain('Offre');
    expect(step1.path).toBe('/offre');
    expect(step1.contentJson.sections.length).toBeGreaterThan(0);

    expect(step2.name).toContain('Commande');
    expect(step2.path).toBe('/commande');

    expect(step3.name).toContain('Remerciements');
    expect(step3.path).toBe('/merci');
  });

  it('resolveCustomValues remplace correctement les tokens dynamiques contact et custom_values', () => {
    const template =
      'Bonjour {{ contact.name }}, bienvenue chez {{ custom_values.company_name }} ! Contactez le {{ custom_values.phone }}.';
    const variables = {
      'contact.name': 'Amadou Koné',
      'contact.email': 'amadou@example.com',
      'custom_values.company_name': 'Syncrolum Pro',
      'custom_values.phone': '+225 07 00 00 00',
    };

    const resolved = resolveCustomValues(template, variables);
    expect(resolved).toBe(
      'Bonjour Amadou Koné, bienvenue chez Syncrolum Pro ! Contactez le +225 07 00 00 00.',
    );
  });

  it('compte correctement les mots en direct pour les articles de blog', () => {
    const html = '<h1>Titre</h1><p>Ceci est un test de <strong>sept mots</strong> précis.</p>';
    const clean = html.replace(/<[^>]*>/g, ' ').trim();
    const count = clean.split(/\s+/).filter(Boolean).length;
    expect(count).toBe(9);
  });
});
