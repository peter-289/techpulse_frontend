import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useThemeStore } from './theme-store';

// Each test gets a fresh localStorage mock so state does not leak.
function makeMockLocalStorage() {
  const store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? undefined,
    setItem: (key: string, value: string) => { store[key] = String(value); },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
    removeItem: (key: string) => { delete store[key]; },
    key: (i: number) => Object.keys(store)[i] ?? null,
    length: Object.keys(store).length,
  };
}

let mockLocalStorage: ReturnType<typeof makeMockLocalStorage>;

beforeEach(() => {
  mockLocalStorage = makeMockLocalStorage();
  // @ts-expect-error — jsdom may not have localStorage
  window.localStorage = mockLocalStorage;
  document.documentElement.removeAttribute('data-theme');
});

afterEach(() => {
  // @ts-expect-error — jsdom may not have localStorage
  window.localStorage = mockLocalStorage;
  window.localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('useThemeStore', () => {
  it('applies a theme to the document and persists it', () => {
    useThemeStore.getState().setTheme('dark');
    expect(useThemeStore.getState().theme).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem('tp-theme')).toBe('dark');
  });

  it('toggles between light and dark', () => {
    useThemeStore.getState().setTheme('light');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('dark');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('light');
  });
});
