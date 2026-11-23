import { describe, it, expect } from 'vitest';
import {
  BLOCKS_CATALOG,
  createSectionFromTemplate,
  insertSection,
  moveSection,
  duplicateSection,
  deleteSection,
  updateSection,
} from '../blocks-library';
import type { SectionBlock } from '@/lib/ai-studio/creation-engine/schema';
import { HistoryStore } from '../history-store';

describe('AI Studio Visual Builder — Blocks Library', () => {
  it('contient toutes les sections et éléments requis dans le catalogue', () => {
    expect(BLOCKS_CATALOG.length).toBeGreaterThanOrEqual(10);
    const hero = BLOCKS_CATALOG.find((b) => b.type === 'hero');
    expect(hero).toBeDefined();
    expect(hero?.category).toBe('SECTIONS');
    expect(hero?.title).toBe('Section Hero');

    const pricing = BLOCKS_CATALOG.find((b) => b.type === 'pricing');
    expect(pricing).toBeDefined();
    expect(pricing?.category).toBe('SECTIONS');
  });

  it('génère une nouvelle section valide avec un ID unique via createSectionFromTemplate', () => {
    const heroTemplate = BLOCKS_CATALOG.find((b) => b.type === 'hero');
    expect(heroTemplate).toBeDefined();
    if (!heroTemplate) return;

    const s1 = createSectionFromTemplate(heroTemplate);
    const s2 = createSectionFromTemplate(heroTemplate);

    expect(s1.type).toBe('hero');
    expect(s1.id).toMatch(/^hero-/);
    expect(s2.id).toMatch(/^hero-/);
    expect(s1.id).not.toBe(s2.id);
    expect(s1.title).toBeDefined();
    expect(s1.contentJson).toHaveProperty('badge');
  });

  it('insère, déplace, duplique et supprime des sections de manière immuable', () => {
    const heroTpl = BLOCKS_CATALOG.find((b) => b.type === 'hero')!;
    const featTpl = BLOCKS_CATALOG.find((b) => b.type === 'features')!;
    const ctaTpl = BLOCKS_CATALOG.find((b) => b.type === 'cta')!;

    const s1 = createSectionFromTemplate(heroTpl);
    const s2 = createSectionFromTemplate(featTpl);
    const s3 = createSectionFromTemplate(ctaTpl);

    // 1. Insertion
    let list: SectionBlock[] = insertSection([], s1);
    list = insertSection(list, s2);
    list = insertSection(list, s3);
    expect(list.length).toBe(3);
    expect(list[0]?.id).toBe(s1.id);
    expect(list[1]?.id).toBe(s2.id);
    expect(list[2]?.id).toBe(s3.id);

    // 2. Déplacement
    list = moveSection(list, 1, 0); // Déplace s2 en position 0
    expect(list[0]?.id).toBe(s2.id);
    expect(list[1]?.id).toBe(s1.id);

    list = moveSection(list, 0, 1); // Remet s2 en position 1
    expect(list[1]?.id).toBe(s2.id);

    // 3. Duplication
    list = duplicateSection(list, s2.id);
    expect(list.length).toBe(4);
    expect(list[2]?.type).toBe('features');
    expect(list[2]?.id).not.toBe(s2.id);

    // 4. Mise à jour de section
    list = updateSection(list, s1.id, { title: 'Nouveau Titre' });
    expect(list.find((s) => s.id === s1.id)?.title).toBe('Nouveau Titre');

    // 5. Suppression
    list = deleteSection(list, s1.id);
    expect(list.length).toBe(3);
    expect(list.find((s) => s.id === s1.id)).toBeUndefined();
  });
});

describe('AI Studio Visual Builder — History Store (Undo / Redo)', () => {
  it('gère correctement le cycle de push, undo, redo et branching', () => {
    const s0: string[] = ['state-0'];
    const s1: string[] = ['state-1'];
    const s2: string[] = ['state-2'];

    // Initial state
    const store = new HistoryStore<string[]>(s0, 50);
    expect(store.currentState).toEqual(s0);
    expect(store.canUndo).toBe(false);
    expect(store.canRedo).toBe(false);

    // Push state 1
    store.pushState(s1);
    expect(store.currentState).toEqual(s1);
    expect(store.canUndo).toBe(true);
    expect(store.canRedo).toBe(false);

    // Push state 2
    store.pushState(s2);
    expect(store.currentState).toEqual(s2);

    // Undo 1: s2 -> s1
    const u1 = store.undo();
    expect(u1).toEqual(s1);
    expect(store.currentState).toEqual(s1);
    expect(store.canUndo).toBe(true);
    expect(store.canRedo).toBe(true);

    // Undo 2: s1 -> s0
    const u2 = store.undo();
    expect(u2).toEqual(s0);
    expect(store.currentState).toEqual(s0);
    expect(store.canUndo).toBe(false);
    expect(store.canRedo).toBe(true);

    // Redo 1: s0 -> s1
    const r1 = store.redo();
    expect(r1).toEqual(s1);
    expect(store.currentState).toEqual(s1);
    expect(store.canUndo).toBe(true);
    expect(store.canRedo).toBe(true);

    // Branching: pushing new state clears future
    const sBranch: string[] = ['state-branch'];
    store.pushState(sBranch);
    expect(store.currentState).toEqual(sBranch);
    expect(store.canUndo).toBe(true);
    expect(store.canRedo).toBe(false);
  });

  it('respecte la limite maximale de l’historique (maxHistory)', () => {
    const store = new HistoryStore<number>(0, 5);

    for (let i = 1; i <= 10; i++) {
      store.pushState(i);
    }

    expect(store.currentState).toBe(10);
    expect(store.historyLength).toBe(5);

    // On peut annuler exactement 5 fois
    for (let i = 9; i >= 5; i--) {
      expect(store.canUndo).toBe(true);
      expect(store.undo()).toBe(i);
    }
    expect(store.canUndo).toBe(false);
  });
});
