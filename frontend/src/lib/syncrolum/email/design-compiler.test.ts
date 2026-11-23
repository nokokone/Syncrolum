import { describe, it, expect } from 'vitest';
import { compileEmailDesign, type EmailDesignState } from './design-compiler';

describe('Design Compiler (No-Code Email Studio)', () => {
  it('compiles standard visual blocks into responsive HTML', () => {
    const design: EmailDesignState = {
      theme: {
        backgroundColor: '#f8fafc',
        contentWidth: 600,
        fontFamily: 'Arial, sans-serif',
      },
      blocks: [
        {
          id: 'b-1',
          type: 'HEADER',
          data: { title: 'Offre Spéciale MLM Syncrolum' },
        },
        {
          id: 'b-2',
          type: 'TEXT',
          data: {
            content: '<p>Bonjour {{contact.first_name}}, découvrez vos accès au réseau.</p>',
          },
        },
        {
          id: 'b-3',
          type: 'BUTTON',
          data: { text: 'Rejoindre le Webinaire', url: 'https://syncrolum.com/webinar' },
        },
        {
          id: 'b-4',
          type: 'FOOTER',
          data: { showUnsubscribe: true },
        },
      ],
    };

    const compiled = compileEmailDesign(design, {
      customValues: {
        'contact.first_name': 'Amadou',
      },
    });

    expect(compiled).toContain('Offre Spéciale MLM Syncrolum');
    expect(compiled).toContain('Bonjour Amadou, découvrez vos accès au réseau.');
    expect(compiled).toContain('https://syncrolum.com/webinar');
    expect(compiled).toContain('Rejoindre le Webinaire');
    expect(compiled).toContain('Se désabonner');
    expect(compiled).toContain('max-width: 600px');
  });

  it('evaluates conditional block visibility correctly', () => {
    const design: EmailDesignState = {
      blocks: [
        {
          id: 'b-vip',
          type: 'TEXT',
          data: { content: '<p>Bonus VIP 1 000 000 XOF activé !</p>' },
          condition: {
            field: 'contact.tier',
            operator: 'equals',
            value: 'VIP',
          },
        },
        {
          id: 'b-normal',
          type: 'TEXT',
          data: { content: '<p>Offre Découverte Standard</p>' },
          condition: {
            field: 'contact.tier',
            operator: 'equals',
            value: 'STANDARD',
          },
        },
      ],
    };

    const compiledVip = compileEmailDesign(design, {
      contactContext: { contact: { tier: 'VIP' } },
    });
    expect(compiledVip).toContain('Bonus VIP 1 000 000 XOF activé !');
    expect(compiledVip).not.toContain('Offre Découverte Standard');

    const compiledNormal = compileEmailDesign(design, {
      contactContext: { contact: { tier: 'STANDARD' } },
    });
    expect(compiledNormal).toContain('Offre Découverte Standard');
    expect(compiledNormal).not.toContain('Bonus VIP 1 000 000 XOF activé !');
  });
});
