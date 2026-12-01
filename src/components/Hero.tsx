import { useEffect, useRef } from 'react';
import { useTheme } from '../hooks/useTheme';
import heroDarkPlate from '../assets/hero-dark-monolith.webp';
import heroLightPlate from '../assets/hero-light-prism.webp';

export default function Hero() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const mediaRef = useRef<HTMLDivElement>(null);

  // Subtle GPU-accelerated mouse parallax on fine pointers (respects reduced motion)
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;

    const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || prefersReducedMotion) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frameId = 0;

    const handlePointerMove = (event: PointerEvent) => {
      const nx = event.clientX / window.innerWidth - 0.5;
      const ny = event.clientY / window.innerHeight - 0.5;
      targetX = -nx * 18;
      targetY = -ny * 12;
    };

    const handleMouseLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      media.style.setProperty('--hero-px', `${currentX.toFixed(2)}px`);
      media.style.setProperty('--hero-py', `${currentY.toFixed(2)}px`);
      frameId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    frameId = requestAnimationFrame(tick);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <section
      id="hero"
      className={`hero ${isDark ? 'hero--dark' : 'hero--light'}`}
      aria-label="Introduction"
    >
      <div ref={mediaRef} className="hero__media" aria-hidden="true">
        <img
          src={heroDarkPlate}
          alt=""
          width={1264}
          height={756}
          decoding="async"
          fetchPriority={isDark ? 'high' : 'low'}
          className={`hero__plate hero__plate--dark ${isDark ? 'hero__plate--active' : ''}`}
        />
        <img
          src={heroLightPlate}
          alt=""
          width={1264}
          height={848}
          decoding="async"
          fetchPriority={!isDark ? 'high' : 'low'}
          className={`hero__plate hero__plate--light ${!isDark ? 'hero__plate--active' : ''}`}
        />
      </div>

      <div className="hero__scrim" aria-hidden="true" />

      {isDark ? (
        <div className="hero__inner hero__inner--dark">
          <div className="hero__stage hero__stage--dark">
            <h1 className="hero__headline hero__headline--dark">
              Reliable backend
              <br />
              <span className="hero__headline-accent">systems.</span>
            </h1>

            <a href="#projects" className="hero__link-cta">
              Read case studies <span className="hero__arrow" aria-hidden="true">→</span>
            </a>
          </div>

          <div className="hero__meta hero__meta--dark" aria-label="Profile details">
            <span>TRỌNG NGHĨA · BACKEND &amp; FULL-STACK</span>
            <span>HCMUT CS &apos;26 · HO CHI MINH CITY</span>
            <span>NODE.JS · SPRING BOOT · POSTGRESQL · REDIS</span>
          </div>
        </div>
      ) : (
        <div className="hero__inner hero__inner--light">
          <div className="hero__stage hero__stage--light">
            <h1 className="hero__headline hero__headline--light">
              CRAFTED TO <span className="hero__headline-accent">SCALE</span>
            </h1>
          </div>

          <div className="hero__footer hero__footer--light">
            <div className="hero__meta hero__meta--light" aria-label="Profile details">
              <span>TRỌNG NGHĨA · BACKEND ENGINEER</span>
              <span>HCMUT CS &apos;26 · HCMC</span>
              <span>NODE.JS · SPRING BOOT · POSTGRESQL · DOCKER</span>
            </div>

            <a href="#projects" className="hero__badge-cta">
              View work <span className="hero__arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
