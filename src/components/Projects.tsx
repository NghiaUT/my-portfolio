import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { projects } from '../data/portfolio';
import type { Project } from '../types/index.type';
import ProjectCard from './Projectcard';
import { trackEvent } from '../utils/analytics';

type FilterId = 'all' | 'backend' | 'fullstack';

const FILTERS: { id: FilterId; label: string; match: (p: Project) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  {
    id: 'backend',
    label: 'Backend',
    match: (p) => ['ticket-booking-api', 'fotobook', 'coursecamp'].includes(p.id),
  },
  {
    id: 'fullstack',
    label: 'Full-stack',
    match: (p) => ['fotobook', 'eventpass', 'coursecamp'].includes(p.id),
  },
];

export default function Projects() {
  const [activeFilter, setActiveFilter] = useState<FilterId>('all');
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [instantThumb, setInstantThumb] = useState(false);

  const tablistRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<Record<FilterId, HTMLButtonElement | null>>({
    all: null,
    backend: null,
    fullstack: null,
  });

  const activeConfig = FILTERS.find((f) => f.id === activeFilter) ?? FILTERS[0];
  const visibleProjects = projects.filter(activeConfig.match);

  // Position sliding pill thumb using clip-path inset (no border-radius or shadow distortion)
  const syncThumb = useCallback((filterId: FilterId) => {
    const container = tablistRef.current;
    const thumb = thumbRef.current;
    const btn = tabRefs.current[filterId];
    if (!container || !thumb || !btn) return;

    const left = btn.offsetLeft;
    const right = Math.max(0, container.clientWidth - (btn.offsetLeft + btn.offsetWidth));
    const top = btn.offsetTop;
    const bottom = Math.max(0, container.clientHeight - (btn.offsetTop + btn.offsetHeight));
    thumb.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round 5px)`;
  }, []);

  useLayoutEffect(() => {
    syncThumb(activeFilter);
  }, [activeFilter, syncThumb]);

  useEffect(() => {
    const onResize = () => syncThumb(activeFilter);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [activeFilter, syncThumb]);

  // Listen for project jump events dispatched from the Skills section
  useEffect(() => {
    let clearTimer = 0;

    const onFocusProject = (event: Event) => {
      const detail = (event as CustomEvent<{ projectId: string }>).detail;
      if (!detail?.projectId) return;

      flushSync(() => {
        setActiveFilter('all');
      });

      const el = document.getElementById(`project-${detail.projectId}`);
      if (el) {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'center',
        });
      }

      setSpotlightId(detail.projectId);
      window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        setSpotlightId(null);
      }, 1500);
    };

    window.addEventListener('portfolio:focus-project', onFocusProject);
    return () => {
      window.clearTimeout(clearTimer);
      window.removeEventListener('portfolio:focus-project', onFocusProject);
    };
  }, []);

  const handleSelectFilter = (id: FilterId, viaKeyboard = false) => {
    if (id !== activeFilter) {
      trackEvent('project_filter_change', { project_filter: id });
    }
    setInstantThumb(viaKeyboard);
    setActiveFilter(id);
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = FILTERS.findIndex((f) => f.id === activeFilter);
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const next = FILTERS[(idx + delta + FILTERS.length) % FILTERS.length];
      handleSelectFilter(next.id, true);
      tabRefs.current[next.id]?.focus();
    }
  };

  return (
    <section id="projects" className="section projects">
      <div className="projects__top">
        <h2 className="section__title">Selected work</h2>

        <div
          ref={tablistRef}
          className="filter-tabs"
          role="tablist"
          aria-label="Filter projects by discipline"
          onKeyDown={handleTabKeyDown}
        >
          <span
            ref={thumbRef}
            className={`filter-tabs__thumb ${instantThumb ? 'filter-tabs__thumb--instant' : ''}`}
            aria-hidden="true"
          />
          {FILTERS.map((filter) => {
            const isSelected = activeFilter === filter.id;
            const count = projects.filter(filter.match).length;
            return (
              <button
                key={filter.id}
                ref={(el) => {
                  tabRefs.current[filter.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                className={`filter-tabs__btn ${isSelected ? 'filter-tabs__btn--active' : ''}`}
                onClick={() => handleSelectFilter(filter.id, false)}
              >
                <span>{filter.label}</span>
                <span className="filter-tabs__count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="projects__grid" role="tabpanel" aria-label={activeConfig.label}>
        {visibleProjects.map((project, index) => (
          <ProjectCard
            key={project.id}
            project={project}
            featured={activeFilter === 'all' && index === 0}
            spotlight={spotlightId === project.id}
          />
        ))}
      </div>
    </section>
  );
}
