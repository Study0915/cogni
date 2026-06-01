/**
 * useKeyboard - Keyboard shortcut hook
 */
import { useEffect, useRef } from "react";

export interface KeyCombo {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
  preventDefault?: boolean;
}

export interface KeyboardShortcut {
  combo: KeyCombo;
  handler: (e: KeyboardEvent) => void;
  enabled?: boolean;
}

/**
 * Register keyboard shortcuts
 */
export function useKeyboard(shortcuts: KeyboardShortcut[]): void {
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      for (const { combo, handler, enabled = true } of shortcutsRef.current) {
        if (!enabled) continue;

        const ctrlOrMeta = combo.ctrl || combo.meta;
        const actualModifier = e.ctrlKey || e.metaKey;

        const keyMatch = e.key.toLowerCase() === combo.key.toLowerCase();
        const ctrlMatch = combo.ctrl ? e.ctrlKey : true;
        const metaMatch = combo.meta ? e.metaKey : true;
        const shiftMatch = combo.shift ? e.shiftKey : !e.shiftKey;
        const altMatch = combo.alt ? e.altKey : !e.altKey;
        const modifierMatch = ctrlOrMeta ? actualModifier : true;

        if (
          keyMatch &&
          ctrlMatch &&
          metaMatch &&
          shiftMatch &&
          altMatch &&
          modifierMatch
        ) {
          if (combo.preventDefault !== false) {
            e.preventDefault();
          }
          handler(e);
          return;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}

/**
 * Register a single keyboard shortcut
 */
export function useKeyPress(
  combo: KeyCombo,
  handler: (e: KeyboardEvent) => void,
  enabled: boolean = true
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!enabledRef.current) return;

      const ctrlOrMeta = combo.ctrl || combo.meta;
      const actualModifier = e.ctrlKey || e.metaKey;

      if (
        e.key.toLowerCase() === combo.key.toLowerCase() &&
        (combo.ctrl ? e.ctrlKey : true) &&
        (combo.meta ? e.metaKey : true) &&
        (combo.shift ? e.shiftKey : !e.shiftKey) &&
        (combo.alt ? e.altKey : !e.altKey) &&
        (ctrlOrMeta ? actualModifier : true)
      ) {
        if (combo.preventDefault !== false) {
          e.preventDefault();
        }
        handlerRef.current(e);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [combo.key, combo.ctrl, combo.meta, combo.shift, combo.alt, combo.preventDefault]);
}
