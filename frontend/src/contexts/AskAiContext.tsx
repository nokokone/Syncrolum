'use client';

import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

interface AskAiContextValue {
  isDrawerOpen: boolean;
  openDrawer: (prompt?: string) => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  initialPrompt: string | null;
  clearInitialPrompt: () => void;
}

const AskAiContext = createContext<AskAiContextValue | null>(null);

export function AskAiProvider({ children }: { children: ReactNode }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [initialPrompt, setInitialPrompt] = useState<string | null>(null);

  const openDrawer = useCallback((prompt?: string) => {
    if (prompt) {
      setInitialPrompt(prompt);
    }
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const toggleDrawer = useCallback(() => {
    setIsDrawerOpen((prev) => !prev);
  }, []);

  const clearInitialPrompt = useCallback(() => {
    setInitialPrompt(null);
  }, []);

  return (
    <AskAiContext.Provider
      value={{
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        toggleDrawer,
        initialPrompt,
        clearInitialPrompt,
      }}
    >
      {children}
    </AskAiContext.Provider>
  );
}

export function useAskAi(): AskAiContextValue {
  const ctx = useContext(AskAiContext);
  if (!ctx) {
    throw new Error('useAskAi must be used within an AskAiProvider');
  }
  return ctx;
}
