type ClarityFn = {
  (command: 'event', eventName: string): void;
  (command: 'set', key: string, value: string | string[]): void;
};

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

const tagValues = new Map<string, Set<string>>();

function getClarity(): ClarityFn | null {
  if (!import.meta.env.PROD || typeof window === 'undefined') return null;
  return typeof window.clarity === 'function' ? window.clarity : null;
}

export function setTag(key: string, value: string): void {
  const clarity = getClarity();
  if (!clarity) return;
  clarity('set', key, value);
}

export function addTagValue(key: string, value: string): void {
  const clarity = getClarity();
  if (!clarity) return;
  let values = tagValues.get(key);
  if (!values) {
    values = new Set<string>();
    tagValues.set(key, values);
  }
  values.add(value);
  clarity('set', key, Array.from(values));
}

export function trackEvent(eventName: string, tags?: Record<string, string>): void {
  const clarity = getClarity();
  if (!clarity) return;
  clarity('event', eventName);
  if (tags) {
    for (const [key, value] of Object.entries(tags)) {
      addTagValue(key, value);
    }
  }
}
