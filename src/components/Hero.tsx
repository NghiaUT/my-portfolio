import type { CSSProperties } from 'react';
import { useTheme } from '../hooks/useTheme';
import { trackEvent } from '../utils/analytics';
import heroDarkPlate from '../assets/hero-dark-monolith.webp';
import heroDarkPlate2x from '../assets/hero-dark-monolith-2x.webp';
import heroLightPlate from '../assets/hero-light-prism.webp';
import heroLightPlate2x from '../assets/hero-light-prism-2x.webp';

const stepStyle = (index: number) => ({ '--i': index }) as CSSProperties;

export default function Hero() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <section
      id="hero"
      className={`hero ${isDark ? 'hero--dark' : 'hero--light'}`}
      aria-label="Introduction"
    >
      <div className="hero__media" aria-hidden="true">
        <img
          src={heroDarkPlate2x}
          srcSet={`${heroDarkPlate} 1264w, ${heroDarkPlate2x} 2528w`}
          sizes="100vw"
          alt=""
          width={2528}
          height={1512}
          decoding="async"
          fetchPriority={isDark ? 'high' : 'low'}
          className={`hero__plate hero__plate--dark ${isDark ? 'hero__plate--active' : ''}`}
        />
        <img
          src={heroLightPlate2x}
          srcSet={`${heroLightPlate} 1264w, ${heroLightPlate2x} 2528w`}
          sizes="100vw"
          alt=""
          width={2528}
          height={1696}
          decoding="async"
          fetchPriority={!isDark ? 'high' : 'low'}
          className={`hero__plate hero__plate--light ${!isDark ? 'hero__plate--active' : ''}`}
        />
      </div>

      <div className="hero__scrim" aria-hidden="true" />

      <div className="hero__inner">
        <div className="hero__stage hero__entrance">
          <h1 className="hero__headline" style={stepStyle(0)}>
            Reliable backend
            <br />
            systems.
          </h1>
          <p className="hero__subhead" style={stepStyle(1)}>
            Trọng Nghĩa — Computer Science senior at HCMUT building concurrent APIs,
            consistent data models, and full-stack web apps.
          </p>

          <div className="hero__actions" style={stepStyle(2)}>
            <a
              href="#projects"
              className="hero__cta"
              onClick={() => trackEvent('hero_cta_projects')}
            >
              <span>Read case studies</span>
              <span className="link-arrow" aria-hidden="true">→</span>
            </a>
            <a
              href="#contact"
              className="hero__secondary"
              onClick={() => trackEvent('hero_cta_contact')}
            >
              Get in touch
            </a>
          </div>
        </div>

        <dl className="hero__meta hero__entrance-meta" style={stepStyle(3)} aria-label="Profile summary">
          <div className="hero__meta-item">
            <dt>Focus</dt>
            <dd>Backend &amp; full-stack engineering</dd>
          </div>
          <div className="hero__meta-item">
            <dt>Location</dt>
            <dd>HCMUT CS &apos;26, Ho Chi Minh City</dd>
          </div>
          <div className="hero__meta-item">
            <dt>Core stack</dt>
            <dd>Node.js, Spring Boot, PostgreSQL, Redis</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
