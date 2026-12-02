import { useScrollReveal } from '../hooks/useScrollReveal';

const DIVIDER_OBSERVER_OPTIONS: IntersectionObserverInit = {
  threshold: 0.4,
  rootMargin: '0px 0px -60px 0px',
};

export default function SectionDivider() {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>(DIVIDER_OBSERVER_OPTIONS);

  return (
    <div
      ref={ref}
      className="section-divider"
      data-revealed={isVisible ? '' : undefined}
      aria-hidden="true"
    >
      <span className="section-divider__track">
        <span className="section-divider__pulse" />
      </span>
    </div>
  );
}
