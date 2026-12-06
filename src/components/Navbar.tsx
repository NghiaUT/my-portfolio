import { useEffect, useRef, useState } from 'react';
import ThemeToggle from './ThemeToggle';
import { trackEvent } from '../utils/analytics';

const NAV_LINKS = [
  { id: 'about', label: 'About', href: '#about' },
  { id: 'skills', label: 'Skills', href: '#skills' },
  { id: 'stack-map', label: 'Stack map', href: '#stack-map' },
  { id: 'projects', label: 'Projects', href: '#projects' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>('');
  const [menuOpen, setMenuOpen] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);

  // Scroll-driven reading progress bar via direct DOM transform (zero React re-renders per frame)
  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      setScrolled((prev) => {
        const next = scrollY > 24;
        return prev === next ? prev : next;
      });

      const bar = progressRef.current;
      if (!bar) return;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Track active section in viewport for orientation
  useEffect(() => {
    const sections = NAV_LINKS.map((link) => document.getElementById(link.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-28% 0px -55% 0px', threshold: [0, 0.25, 0.5] },
    );

    sections.forEach((section) => observer.observe(section));

    const clearOnTop = () => {
      if (window.scrollY < 160) setActiveId('');
    };
    window.addEventListener('scroll', clearOnTop, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', clearOnTop);
    };
  }, []);

  // Esc closes the mobile navigation drawer (Jakob's law)
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
        <a href="#hero" className="navbar__brand" onClick={() => setMenuOpen(false)}>
          nghia<span className="navbar__brand-dot">.</span>dev
        </a>

        <div className="navbar__right">
          <nav className="navbar__links" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const isActive = activeId === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={`navbar__link ${isActive ? 'navbar__link--active' : ''}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => trackEvent('nav_click', { nav_target: link.id })}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <ThemeToggle />

          <button
            type="button"
            className="navbar__menu-btn hit-target"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
          >
            <span className="icon-swap" aria-hidden="true">
              <span className={`icon-swap__layer ${!menuOpen ? 'icon-swap__layer--active' : ''}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </span>
              <span className={`icon-swap__layer ${menuOpen ? 'icon-swap__layer--active' : ''}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 6l12 12M18 6l-12 12" />
                </svg>
              </span>
            </span>
          </button>
        </div>

        <div className="navbar__progress" aria-hidden="true">
          <div ref={progressRef} className="navbar__progress-fill" />
        </div>
      </header>

      <div
        className="mobile-drawer__backdrop"
        data-open={menuOpen ? '' : undefined}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />

      <nav
        id="mobile-nav-drawer"
        className="mobile-drawer"
        data-open={menuOpen ? '' : undefined}
        aria-label="Mobile navigation"
        inert={!menuOpen}
      >
        <ul className="mobile-drawer__list">
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={`mobile-drawer__link ${isActive ? 'mobile-drawer__link--active' : ''}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={() => {
                    trackEvent('nav_click', { nav_target: link.id });
                    setMenuOpen(false);
                  }}
                >
                  <span>{link.label}</span>
                  <span className="link-arrow" aria-hidden="true">→</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
