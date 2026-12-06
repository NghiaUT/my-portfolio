import { useEffect } from 'react';
import { trackEvent } from '../utils/analytics';

export function useSectionTracking(sectionIds: readonly string[]): void {
  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const seen = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id;
          if (!id || seen.has(id)) continue;

          seen.add(id);
          trackEvent(`section_view_${id.replace(/-/g, '_')}`, {
            sections_viewed: id,
          });
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.25 },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => {
      observer.disconnect();
    };
  }, [sectionIds]);
}
