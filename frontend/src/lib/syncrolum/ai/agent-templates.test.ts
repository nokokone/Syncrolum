import { describe, it, expect } from 'vitest';
import {
  MLM_AGENT_TEMPLATES,
  findTemplateByKey,
  type AgentRole,
} from './agent-templates';

describe('MLM_AGENT_TEMPLATES Registry', () => {
  const EXPECTED_ROLES: AgentRole[] = [
    'CLOSER',
    'COMMERCIAL',
    'SUPPORT',
    'RECRUITMENT',
    'TRAINING',
    'MARKETING',
    'EXPERT',
    'ASSISTANT',
  ];

  it('contains exactly 8 specialized MLM agent templates', () => {
    expect(MLM_AGENT_TEMPLATES).toHaveLength(8);
  });

  it('has unique keys and unique roles for each template', () => {
    const keys = MLM_AGENT_TEMPLATES.map((t) => t.key);
    const roles = MLM_AGENT_TEMPLATES.map((t) => t.role);

    expect(new Set(keys).size).toBe(8);
    expect(new Set(roles).size).toBe(8);
  });

  it('covers all 8 required AgentRoles', () => {
    const roles = MLM_AGENT_TEMPLATES.map((t) => t.role);
    for (const expectedRole of EXPECTED_ROLES) {
      expect(roles).toContain(expectedRole);
    }
  });

  it('validates configuration rules for each template', () => {
    const allowedTones = ['CHALEUREUX', 'PRO', 'DIRECT', 'PEDAGOGUE', 'CREATIF'];

    for (const t of MLM_AGENT_TEMPLATES) {
      expect(t.name.trim().length).toBeGreaterThan(0);
      expect(t.description.trim().length).toBeGreaterThan(10);
      expect(['openrouter', 'google']).toContain(t.modelProvider);
      expect(t.modelId.trim().length).toBeGreaterThan(0);
      expect(allowedTones).toContain(t.tone);
      expect(t.ragThreshold).toBeGreaterThan(0);
      expect(t.ragThreshold).toBeLessThan(1);
      expect(Array.isArray(t.allowedTools)).toBe(true);
      expect(t.systemPrompt.trim().length).toBeGreaterThan(50);
    }
  });

  it('correctly maps the exact requirements from the architecture specification', () => {
    // 1. Closer Élite
    const closer = findTemplateByKey('mlm_closer');
    expect(closer).toBeDefined();
    expect(closer?.role).toBe('CLOSER');
    expect(closer?.ragThreshold).toBe(0.35);
    expect(closer?.allowedTools).toEqual(['book_appointment', 'apply_tag', 'handover_to_human']);

    // 2. Conseiller Commercial
    const commercial = findTemplateByKey('COMMERCIAL');
    expect(commercial).toBeDefined();
    expect(commercial?.tone).toBe('CHALEUREUX');
    expect(commercial?.ragThreshold).toBe(0.30);
    expect(commercial?.allowedTools).toEqual(['apply_tag', 'handover_to_human']);

    // 3. Support Client 24/7
    const support = findTemplateByKey('mlm_support');
    expect(support).toBeDefined();
    expect(support?.role).toBe('SUPPORT');
    expect(support?.ragThreshold).toBe(0.25);
    expect(support?.allowedTools).toEqual(['apply_tag', 'handover_to_human']);

    // 4. Recruteur Réseau
    const recruteur = findTemplateByKey('RECRUITMENT');
    expect(recruteur).toBeDefined();
    expect(recruteur?.ragThreshold).toBe(0.35);
    expect(recruteur?.allowedTools).toEqual(['book_appointment', 'apply_tag', 'handover_to_human']);

    // 5. Coach Duplication (Plan 48h)
    const coach = findTemplateByKey('TRAINING');
    expect(coach).toBeDefined();
    expect(coach?.tone).toBe('PEDAGOGUE');
    expect(coach?.ragThreshold).toBe(0.30);
    expect(coach?.allowedTools).toEqual(['apply_tag']);

    // 6. Studio Copywriter MLM
    const copywriter = findTemplateByKey('MARKETING');
    expect(copywriter).toBeDefined();
    expect(copywriter?.tone).toBe('CREATIF');
    expect(copywriter?.ragThreshold).toBe(0.45);
    expect(copywriter?.allowedTools).toEqual([]);

    // 7. Expert Produits & Plan
    const expert = findTemplateByKey('EXPERT');
    expect(expert).toBeDefined();
    expect(expert?.ragThreshold).toBe(0.22);
    expect(expert?.allowedTools).toEqual(['handover_to_human']);

    // 8. Assistant Personnel CRM
    const assistant = findTemplateByKey('ASSISTANT');
    expect(assistant).toBeDefined();
    expect(assistant?.ragThreshold).toBe(0.40);
    expect(assistant?.allowedTools).toEqual(['book_appointment', 'apply_tag']);
  });

  describe('findTemplateByKey resolution', () => {
    it('resolves case-insensitively by key', () => {
      expect(findTemplateByKey('MLM_CLOSER')?.key).toBe('mlm_closer');
      expect(findTemplateByKey('mlm_marketing')?.key).toBe('mlm_marketing');
    });

    it('resolves case-insensitively by role', () => {
      expect(findTemplateByKey('closer')?.key).toBe('mlm_closer');
      expect(findTemplateByKey('marketing')?.key).toBe('mlm_marketing');
      expect(findTemplateByKey('expert')?.key).toBe('mlm_expert');
    });

    it('returns undefined for non-existent key or empty input', () => {
      expect(findTemplateByKey('')).toBeUndefined();
      expect(findTemplateByKey('unknown_key')).toBeUndefined();
    });
  });
});
