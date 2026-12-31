import { useEffect, type RefObject } from 'react';

export function useClickOutside(
  active: boolean,
  refs: RefObject<HTMLElement | null>[],
  onOutside: () => void,
) {
  useEffect(() => {
    if (!active) return undefined;
    const handle = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      const inside = refs.some((ref) => ref.current?.contains(target));
      const inPortal = target.closest('[data-nav-portal]');
      if (!inside && !inPortal) onOutside();
    };
    document.addEventListener('pointerdown', handle);
    return () => document.removeEventListener('pointerdown', handle);
  }, [active, refs, onOutside]);
}
