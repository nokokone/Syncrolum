/**
 * SYNCROLUM AI STUDIO — History Store (Undo / Redo & Debounced Autosave)
 * Gestionnaire d'historique immuable avec pile d'annulations et rétablissements multi-étapes.
 */

export class HistoryStore<T> {
  private past: T[] = [];
  private present: T;
  private future: T[] = [];
  private maxHistory: number;

  constructor(initialState: T, maxHistory: number = 50) {
    this.present = JSON.parse(JSON.stringify(initialState));
    this.maxHistory = maxHistory;
  }

  get currentState(): T {
    return this.present;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  get historyLength(): number {
    return this.past.length;
  }

  /**
   * Enregistre un nouvel état dans l'historique et invalide la branche future
   */
  pushState(newState: T): void {
    // Vérifier si l'état est identique pour éviter les doublons inutiles
    const serializedNew = JSON.stringify(newState);
    if (serializedNew === JSON.stringify(this.present)) {
      return;
    }

    this.past.push(this.present);
    if (this.past.length > this.maxHistory) {
      this.past.shift(); // Éviction FIFO de l'état le plus ancien
    }
    this.present = JSON.parse(serializedNew);
    this.future = []; // La branche de rétablissement est réinitialisée
  }

  /**
   * Annuler la dernière action (Undo)
   */
  undo(): T | null {
    if (!this.canUndo) return null;

    const previous = this.past.pop();
    if (previous === undefined) return null;

    this.future.unshift(this.present);
    this.present = previous;
    return this.present;
  }

  /**
   * Rétablir l'action annulée (Redo)
   */
  redo(): T | null {
    if (!this.canRedo) return null;

    const next = this.future.shift();
    if (next === undefined) return null;

    this.past.push(this.present);
    this.present = next;
    return this.present;
  }

  /**
   * Réinitialise l'historique avec un nouvel état de départ
   */
  clear(newInitialState: T): void {
    this.past = [];
    this.present = JSON.parse(JSON.stringify(newInitialState));
    this.future = [];
  }
}

/**
 * Gestionnaire d'interception des raccourcis clavier Undo/Redo (Ctrl+Z / Ctrl+Y / Cmd+Shift+Z)
 */
export function handleHistoryShortcuts(
  event: KeyboardEvent,
  actions: { onUndo: () => void; onRedo: () => void },
): boolean {
  const isCtrlOrCmd = event.ctrlKey || event.metaKey;

  if (!isCtrlOrCmd) return false;

  // Undo : Ctrl+Z ou Cmd+Z (sans Shift)
  if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
    event.preventDefault();
    actions.onUndo();
    return true;
  }

  // Redo : Ctrl+Y ou Ctrl+Shift+Z ou Cmd+Shift+Z
  if (
    (event.key.toLowerCase() === 'y' && !event.shiftKey) ||
    (event.key.toLowerCase() === 'z' && event.shiftKey)
  ) {
    event.preventDefault();
    actions.onRedo();
    return true;
  }

  return false;
}
