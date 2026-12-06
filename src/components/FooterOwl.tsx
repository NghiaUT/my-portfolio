import { useEffect, useRef } from 'react';
import {
  playGreetSound,
  playHopSound,
  playKiteSound,
  playNotebookSound,
  unlockOwlAudio,
} from '../utils/owlSound';
import { trackEvent } from '../utils/analytics';

type OwlAction = 'greet' | 'kite' | 'notebook';
type EyeState = 'normal' | 'blink' | 'happy' | 'up' | 'down';
type WingState = 'rest' | 'waveA' | 'waveB';
type FeetState = 'idle' | 'walk1' | 'walk2';

const ACTION_TYPES: OwlAction[] = ['greet', 'kite', 'notebook'];

const ACTION_QUOTES: Record<OwlAction, string[]> = {
  greet: [
    'Hú! Chào bạn nhé~',
    'Cú đây! Hôm nay thế nào?',
    'Chào người bạn đêm khuya!',
    'Hoo-hoo! Rất vui được gặp bạn!',
    'Cần mình cổ vũ không nào?',
  ],
  kite: [
    'Gió hôm nay đẹp quá!',
    'Bay cao lên nào diều ơi~',
    'Thư giãn chút cho nhẹ đầu nhé!',
    'Nhìn kìa, diều sắp chạm mây rồi!',
    'Hoo~ Đón gió thôi!',
  ],
  notebook: [
    'Ghi lại kẻo quên mất...',
    'Note nhanh ý tưởng hay này!',
    'Học bài chăm chỉ thôi nào~',
    'Hoo... để xem mục tiếp theo là gì.',
    'Đã lưu vào sổ tay bí kíp!',
  ],
};

const PATROL_PX_PER_SEC = 78;
const PATROL_STEP_MS = 180;

export default function FooterOwl() {
  const trackRef = useRef<HTMLDivElement>(null);
  const actorRef = useRef<HTMLDivElement>(null);
  const hopWrapperRef = useRef<HTMLDivElement>(null);
  const flipWrapperRef = useRef<HTMLDivElement>(null);
  const bodyGroupRef = useRef<SVGGElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const sparklesRef = useRef<HTMLDivElement>(null);

  const kitePropRef = useRef<HTMLDivElement>(null);
  const kiteStringARef = useRef<SVGGElement>(null);
  const kiteStringBRef = useRef<SVGGElement>(null);
  const kiteTailARef = useRef<SVGGElement>(null);
  const kiteTailBRef = useRef<SVGGElement>(null);

  const notebookPropRef = useRef<HTMLDivElement>(null);
  const pixelPencilRef = useRef<SVGGElement>(null);
  const noteLine2Ref = useRef<SVGRectElement>(null);

  const wingRightRestRef = useRef<SVGGElement>(null);
  const wingRightWaveARef = useRef<SVGGElement>(null);
  const wingRightWaveBRef = useRef<SVGGElement>(null);

  const eyesNormalRef = useRef<SVGGElement>(null);
  const eyesBlinkRef = useRef<SVGGElement>(null);
  const eyesHappyRef = useRef<SVGGElement>(null);
  const eyesLookUpRef = useRef<SVGGElement>(null);
  const eyesLookDownRef = useRef<SVGGElement>(null);

  const feetIdleRef = useRef<SVGGElement>(null);
  const feetWalk1Ref = useRef<SVGGElement>(null);
  const feetWalk2Ref = useRef<SVGGElement>(null);

  const triggerHopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    const actor = actorRef.current;
    const hopWrapper = hopWrapperRef.current;
    const flipWrapper = flipWrapperRef.current;
    const bodyGroup = bodyGroupRef.current;
    const bubble = bubbleRef.current;
    const sparklesLayer = sparklesRef.current;
    const kiteProp = kitePropRef.current;
    const notebookProp = notebookPropRef.current;

    if (
      !track ||
      !actor ||
      !hopWrapper ||
      !flipWrapper ||
      !bodyGroup ||
      !bubble ||
      !sparklesLayer ||
      !kiteProp ||
      !notebookProp
    ) {
      return;
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let allowMotion = !motionQuery.matches;

    let posX = Math.max(0, (track.clientWidth - actor.offsetWidth) / 2);
    let direction = 1;
    let isCoolingDown = false;
    let isHopping = false;
    let currentAction: OwlAction | null = null;
    let lastAction: OwlAction | null = null;

    let walkFrame = 0;
    let actionFrame = 0;
    let lastTimestamp = 0;
    let walkTimer = 0;
    let actionTimer = 0;

    let cooldownTimeout: number | null = null;
    let hopTimeout: number | null = null;
    let blinkTimeout: number | null = null;
    let blinkResetTimeout: number | null = null;
    const sparkleTimers = new Set<number>();

    actor.style.transform = `translateX(${Math.round(posX)}px)`;

    const setEyes = (state: EyeState) => {
      if (eyesNormalRef.current)
        eyesNormalRef.current.style.display = state === 'normal' ? 'block' : 'none';
      if (eyesBlinkRef.current)
        eyesBlinkRef.current.style.display = state === 'blink' ? 'block' : 'none';
      if (eyesHappyRef.current)
        eyesHappyRef.current.style.display = state === 'happy' ? 'block' : 'none';
      if (eyesLookUpRef.current)
        eyesLookUpRef.current.style.display = state === 'up' ? 'block' : 'none';
      if (eyesLookDownRef.current)
        eyesLookDownRef.current.style.display = state === 'down' ? 'block' : 'none';
    };

    const setWing = (state: WingState) => {
      if (wingRightRestRef.current)
        wingRightRestRef.current.style.display = state === 'rest' ? 'block' : 'none';
      if (wingRightWaveARef.current)
        wingRightWaveARef.current.style.display = state === 'waveA' ? 'block' : 'none';
      if (wingRightWaveBRef.current)
        wingRightWaveBRef.current.style.display = state === 'waveB' ? 'block' : 'none';
    };

    const setFeet = (state: FeetState) => {
      if (feetIdleRef.current)
        feetIdleRef.current.style.display = state === 'idle' ? 'block' : 'none';
      if (feetWalk1Ref.current)
        feetWalk1Ref.current.style.display = state === 'walk1' ? 'block' : 'none';
      if (feetWalk2Ref.current)
        feetWalk2Ref.current.style.display = state === 'walk2' ? 'block' : 'none';
    };

    const hideProps = () => {
      kiteProp.classList.add('footer-owl__prop--hidden');
      notebookProp.classList.add('footer-owl__prop--hidden');
    };

    const adjustBubblePosition = () => {
      bubble.style.setProperty('--bubble-shift', '0px');
      const trackRect = track.getBoundingClientRect();
      const bubbleRect = bubble.getBoundingClientRect();
      const padding = 8;

      let shift = 0;
      if (bubbleRect.left < trackRect.left + padding) {
        shift = trackRect.left + padding - bubbleRect.left;
      } else if (bubbleRect.right > trackRect.right - padding) {
        shift = trackRect.right - padding - bubbleRect.right;
      }
      bubble.style.setProperty('--bubble-shift', `${Math.round(shift)}px`);
    };

    const positionKiteWithinBounds = () => {
      const fitsRight = posX + 188 <= track.clientWidth;
      if (fitsRight) {
        kiteProp.style.left = '72px';
        kiteProp.style.transform = 'scaleX(1)';
      } else {
        kiteProp.style.left = '-72px';
        kiteProp.style.transform = 'scaleX(-1)';
      }
    };

    const pickRandomAction = (): OwlAction => {
      const candidates = ACTION_TYPES.filter((a) => a !== lastAction);
      return candidates[Math.floor(Math.random() * candidates.length)];
    };

    const pickRandomQuote = (action: OwlAction): string => {
      const list = ACTION_QUOTES[action];
      return list[Math.floor(Math.random() * list.length)];
    };

    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2800;
      blinkTimeout = window.setTimeout(() => {
        if (!currentAction && !isHopping) {
          setEyes('blink');
          blinkResetTimeout = window.setTimeout(() => {
            if (!currentAction && !isHopping) {
              setEyes('normal');
            }
            scheduleBlink();
          }, 130);
        } else {
          scheduleBlink();
        }
      }, delay);
    };

    const startAction = (chosen: OwlAction) => {
      if (cooldownTimeout !== null) {
        window.clearTimeout(cooldownTimeout);
        cooldownTimeout = null;
        isCoolingDown = false;
      }

      currentAction = chosen;
      lastAction = chosen;
      actionFrame = 0;
      actionTimer = 0;

      flipWrapper.style.transform = 'scaleX(1)';
      bodyGroup.setAttribute('transform', 'translate(0, 0)');
      setFeet('idle');
      hideProps();

      if (chosen === 'greet') {
        setEyes('happy');
        setWing('waveA');
        playGreetSound();
      } else if (chosen === 'kite') {
        setEyes('up');
        setWing('waveA');
        positionKiteWithinBounds();
        kiteProp.classList.remove('footer-owl__prop--hidden');
        playKiteSound();
      } else {
        setEyes('down');
        setWing('rest');
        notebookProp.classList.remove('footer-owl__prop--hidden');
        playNotebookSound();
      }

      bubble.textContent = pickRandomQuote(chosen);
      bubble.classList.add('visible');
      adjustBubblePosition();
    };

    const endActionWithCooldown = () => {
      currentAction = null;
      hideProps();
      bubble.classList.remove('visible');
      setWing('rest');
      setEyes('normal');
      setFeet('idle');
      bodyGroup.setAttribute('transform', 'translate(0, 0)');

      isCoolingDown = true;
      if (cooldownTimeout !== null) window.clearTimeout(cooldownTimeout);
      cooldownTimeout = window.setTimeout(() => {
        isCoolingDown = false;
        cooldownTimeout = null;
        flipWrapper.style.transform = `scaleX(${direction})`;
      }, 2000);
    };

    const spawnSparkles = () => {
      const offsets = [
        { x: '15%', y: '18%', dx: '-16px', dy: '-22px' },
        { x: '82%', y: '14%', dx: '18px', dy: '-24px' },
        { x: '50%', y: '4%', dx: '0px', dy: '-26px' },
        { x: '22%', y: '45%', dx: '-20px', dy: '-12px' },
      ];

      for (const cfg of offsets) {
        const sp = document.createElement('span');
        sp.className = 'footer-owl__sparkle';
        sp.textContent = '✦';
        sp.style.left = cfg.x;
        sp.style.top = cfg.y;
        sp.style.setProperty('--dx', cfg.dx);
        sp.style.setProperty('--dy', cfg.dy);
        sparklesLayer.appendChild(sp);

        const t = window.setTimeout(() => {
          sp.remove();
          sparkleTimers.delete(t);
        }, 550);
        sparkleTimers.add(t);
      }
    };

    const triggerHop = () => {
      trackEvent('footer_owl_click');
      unlockOwlAudio();
      if (hopTimeout !== null) window.clearTimeout(hopTimeout);
      isHopping = true;
      playHopSound();

      if (allowMotion) {
        hopWrapper.classList.remove('footer-owl__hop');
        void hopWrapper.offsetWidth;
        hopWrapper.classList.add('footer-owl__hop');
        spawnSparkles();
      }

      const prevText = bubble.textContent;
      const wasVisible = bubble.classList.contains('visible');
      bubble.textContent = 'Hoo! ✦';
      bubble.classList.add('visible');
      adjustBubblePosition();
      setEyes('happy');

      hopTimeout = window.setTimeout(() => {
        isHopping = false;
        hopWrapper.classList.remove('footer-owl__hop');
        if (currentAction) {
          bubble.textContent = prevText;
          adjustBubblePosition();
          setEyes(
            currentAction === 'kite'
              ? 'up'
              : currentAction === 'notebook'
                ? 'down'
                : 'happy',
          );
        } else {
          if (!wasVisible) bubble.classList.remove('visible');
          setEyes('normal');
        }
      }, 420);
    };

    triggerHopRef.current = triggerHop;

    const onMouseEnter = () => {
      startAction(pickRandomAction());
    };

    const onMouseLeave = () => {
      endActionWithCooldown();
    };

    const onFirstUnlock = () => unlockOwlAudio();
    window.addEventListener('pointerdown', onFirstUnlock, { once: true });
    window.addEventListener('keydown', onFirstUnlock, { once: true });

    actor.addEventListener('mouseenter', onMouseEnter);
    actor.addEventListener('mouseleave', onMouseLeave);

    const onResize = () => {
      const maxX = Math.max(0, track.clientWidth - actor.offsetWidth);
      if (posX > maxX) {
        posX = maxX;
        actor.style.transform = `translateX(${Math.round(posX)}px)`;
      }
      if (bubble.classList.contains('visible')) {
        adjustBubblePosition();
      }
    };
    window.addEventListener('resize', onResize, { passive: true });

    let isVisible = true;
    let rafId = 0;

    const animate = (timestamp: number) => {
      if (!isVisible) {
        rafId = 0;
        lastTimestamp = 0;
        return;
      }

      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
      lastTimestamp = timestamp;

      if (currentAction) {
        actionTimer += dt * 1000;
        if (currentAction === 'greet') {
          if (actionTimer >= 220) {
            actionTimer = 0;
            actionFrame = actionFrame === 0 ? 1 : 0;
            setWing(actionFrame === 0 ? 'waveA' : 'waveB');
          }
        } else if (currentAction === 'kite') {
          if (actionTimer >= 320) {
            actionTimer = 0;
            actionFrame = actionFrame === 0 ? 1 : 0;
            if (kiteStringARef.current)
              kiteStringARef.current.style.display = actionFrame === 0 ? 'block' : 'none';
            if (kiteStringBRef.current)
              kiteStringBRef.current.style.display = actionFrame === 1 ? 'block' : 'none';
            if (kiteTailARef.current)
              kiteTailARef.current.style.display = actionFrame === 0 ? 'block' : 'none';
            if (kiteTailBRef.current)
              kiteTailBRef.current.style.display = actionFrame === 1 ? 'block' : 'none';
          }
        } else if (currentAction === 'notebook') {
          if (actionTimer >= 240) {
            actionTimer = 0;
            actionFrame = (actionFrame + 1) % 3;
            const shifts = [0, 2, 1];
            pixelPencilRef.current?.setAttribute('transform', `translate(${shifts[actionFrame]}, 0)`);
            if (noteLine2Ref.current) {
              noteLine2Ref.current.style.display = actionFrame >= 1 ? 'block' : 'none';
            }
            bodyGroup.setAttribute(
              'transform',
              actionFrame === 1 ? 'translate(0, 0.3)' : 'translate(0, 0)',
            );
          }
        }
      } else if (!isCoolingDown && allowMotion) {
        const maxX = Math.max(0, track.clientWidth - actor.offsetWidth);
        posX += direction * PATROL_PX_PER_SEC * dt;

        if (posX >= maxX) {
          posX = maxX;
          direction = -1;
          flipWrapper.style.transform = 'scaleX(-1)';
        } else if (posX <= 0) {
          posX = 0;
          direction = 1;
          flipWrapper.style.transform = 'scaleX(1)';
        }

        actor.style.transform = `translateX(${Math.round(posX)}px)`;

        walkTimer += dt * 1000;
        if (walkTimer >= PATROL_STEP_MS) {
          walkTimer = 0;
          walkFrame = walkFrame === 0 ? 1 : 0;
          if (walkFrame === 0) {
            setFeet('walk1');
            bodyGroup.setAttribute('transform', 'translate(0, 0)');
          } else {
            setFeet('walk2');
            bodyGroup.setAttribute('transform', 'translate(0, -0.5)');
          }
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      allowMotion = !e.matches;
      if (!allowMotion) {
        setFeet('idle');
        bodyGroup.setAttribute('transform', 'translate(0, 0)');
      }
    };
    motionQuery.addEventListener('change', onMotionChange);

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleNow = entries[0]?.isIntersecting ?? true;
        isVisible = visibleNow;
        if (visibleNow && !rafId) {
          lastTimestamp = 0;
          rafId = requestAnimationFrame(animate);
        }
      },
      { rootMargin: '160px 0px', threshold: 0 },
    );
    observer.observe(track);

    scheduleBlink();
    rafId = requestAnimationFrame(animate);

    return () => {
      triggerHopRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (cooldownTimeout !== null) window.clearTimeout(cooldownTimeout);
      if (hopTimeout !== null) window.clearTimeout(hopTimeout);
      if (blinkTimeout !== null) window.clearTimeout(blinkTimeout);
      if (blinkResetTimeout !== null) window.clearTimeout(blinkResetTimeout);
      for (const t of sparkleTimers) window.clearTimeout(t);
      sparkleTimers.clear();

      observer.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onFirstUnlock);
      window.removeEventListener('keydown', onFirstUnlock);
      actor.removeEventListener('mouseenter', onMouseEnter);
      actor.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <div ref={trackRef} className="footer-owl">
      <div
        ref={actorRef}
        className="footer-owl__actor"
        role="button"
        tabIndex={0}
        aria-label="Linh vật Cú Xanh Dương"
        onClick={() => triggerHopRef.current?.()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerHopRef.current?.();
          }
        }}
      >
        <div ref={bubbleRef} className="footer-owl__bubble">
          Hú! Chào bạn nhé~
        </div>

        <div ref={sparklesRef} className="footer-owl__sparkles" aria-hidden="true" />

        {/* Kite Prop Overlay */}
        <div
          ref={kitePropRef}
          className="footer-owl__kite footer-owl__prop--hidden"
          aria-hidden="true"
        >
          <svg
            className="footer-owl__svg"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g ref={kiteStringARef} fill="#737373">
              <rect x="2" y="21" width="1" height="1" />
              <rect x="3" y="20" width="1" height="1" />
              <rect x="4" y="19" width="1" height="1" />
              <rect x="5" y="18" width="1" height="1" />
              <rect x="6" y="16" width="1" height="2" />
              <rect x="7" y="15" width="1" height="1" />
              <rect x="8" y="14" width="1" height="1" />
              <rect x="9" y="13" width="1" height="1" />
              <rect x="10" y="12" width="1" height="1" />
              <rect x="11" y="11" width="1" height="1" />
            </g>
            <g ref={kiteStringBRef} fill="#737373" style={{ display: 'none' }}>
              <rect x="2" y="21" width="1" height="1" />
              <rect x="3" y="20" width="1" height="1" />
              <rect x="4" y="18" width="1" height="2" />
              <rect x="5" y="17" width="1" height="1" />
              <rect x="6" y="16" width="1" height="1" />
              <rect x="7" y="14" width="1" height="2" />
              <rect x="8" y="13" width="1" height="1" />
              <rect x="9" y="12" width="1" height="1" />
              <rect x="10" y="11" width="1" height="1" />
              <rect x="11" y="10" width="1" height="1" />
            </g>

            <g className="footer-owl__kite-body">
              <rect x="14" y="2" width="2" height="1" fill="#F87171" />
              <rect x="13" y="3" width="2" height="2" fill="#F87171" />
              <rect x="15" y="3" width="2" height="2" fill="#FBBF24" />
              <rect x="12" y="5" width="3" height="2" fill="#F87171" />
              <rect x="15" y="5" width="3" height="2" fill="#FBBF24" />
              <rect x="11" y="7" width="4" height="2" fill="#34D399" />
              <rect x="15" y="7" width="4" height="2" fill="#60A5FA" />
              <rect x="12" y="9" width="3" height="2" fill="#34D399" />
              <rect x="15" y="9" width="3" height="2" fill="#60A5FA" />
              <rect x="13" y="11" width="2" height="1" fill="#34D399" />
              <rect x="15" y="11" width="2" height="1" fill="#60A5FA" />
              <rect x="14" y="12" width="2" height="1" fill="#60A5FA" />
              <rect x="14" y="3" width="1" height="9" fill="#FFFBEB" opacity="0.7" />
              <rect x="12" y="7" width="6" height="1" fill="#FFFBEB" opacity="0.7" />
              <g ref={kiteTailARef}>
                <rect x="16" y="13" width="1" height="1" fill="#A3A3A3" />
                <rect x="17" y="14" width="2" height="1" fill="#F472B6" />
                <rect x="19" y="15" width="1" height="1" fill="#A3A3A3" />
                <rect x="20" y="16" width="2" height="1" fill="#FBBF24" />
              </g>
              <g ref={kiteTailBRef} style={{ display: 'none' }}>
                <rect x="16" y="13" width="1" height="1" fill="#A3A3A3" />
                <rect x="18" y="13" width="2" height="1" fill="#F472B6" />
                <rect x="20" y="14" width="1" height="1" fill="#A3A3A3" />
                <rect x="21" y="13" width="2" height="1" fill="#FBBF24" />
              </g>
            </g>
          </svg>
        </div>

        {/* Notebook & Pencil Prop Overlay */}
        <div
          ref={notebookPropRef}
          className="footer-owl__notebook footer-owl__prop--hidden"
          aria-hidden="true"
        >
          <svg
            className="footer-owl__svg"
            viewBox="0 0 18 10"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="1" y="3" width="16" height="7" fill="#374151" />
            <rect x="2" y="2" width="6" height="7" fill="#FEF9C3" />
            <rect x="10" y="2" width="6" height="7" fill="#FEFCE8" />
            <rect x="8" y="2" width="2" height="7" fill="#D1D5DB" />
            <rect x="3" y="4" width="4" height="1" fill="#9CA3AF" />
            <rect x="3" y="6" width="3" height="1" fill="#9CA3AF" />
            <rect x="11" y="4" width="4" height="1" fill="#64748B" />
            <rect
              ref={noteLine2Ref}
              x="11"
              y="6"
              width="3"
              height="1"
              fill="#64748B"
              style={{ display: 'none' }}
            />
            <g ref={pixelPencilRef} transform="translate(0, 0)">
              <rect x="13" y="1" width="1" height="1" fill="#F472B6" />
              <rect x="12" y="2" width="1" height="1" fill="#FBBF24" />
              <rect x="11" y="3" width="1" height="1" fill="#FBBF24" />
              <rect x="10" y="4" width="1" height="1" fill="#FDE68A" />
              <rect x="10" y="5" width="1" height="1" fill="#1F2937" />
            </g>
          </svg>
        </div>

        {/* 16x14 Pixel Owl scaled cleanly to 112x98 */}
        <div ref={hopWrapperRef} className="footer-owl__layer">
          <div ref={flipWrapperRef} className="footer-owl__layer">
            <svg
              className="footer-owl__svg"
              viewBox="0 0 16 14"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g ref={bodyGroupRef}>
                {/* Ear Tufts */}
                <rect fill="#4A90E2" x="3" y="0" width="1" height="2" />
                <rect fill="#4A90E2" x="4" y="1" width="1" height="1" />
                <rect fill="#4A90E2" x="12" y="0" width="1" height="2" />
                <rect fill="#4A90E2" x="11" y="1" width="1" height="1" />

                {/* Main Boxy Body */}
                <rect fill="#4A90E2" x="3" y="2" width="10" height="10" />

                {/* Subtle Lighter Blue Belly Patch */}
                <rect fill="#93C5FD" x="6" y="8" width="4" height="1" />
                <rect fill="#93C5FD" x="5" y="9" width="6" height="3" />

                {/* Golden-Amber Pixel Beak */}
                <rect fill="#FBBF24" x="7" y="6" width="2" height="1" />

                {/* Left Wing (Resting) */}
                <rect fill="#4A90E2" x="1" y="6" width="2" height="3" />

                {/* Right Wing: Resting State */}
                <g ref={wingRightRestRef}>
                  <rect fill="#4A90E2" x="13" y="6" width="2" height="3" />
                </g>

                {/* Right Wing: Wave Frame A (Raised) */}
                <g ref={wingRightWaveARef} style={{ display: 'none' }}>
                  <rect fill="#4A90E2" x="13" y="3" width="2" height="3" />
                  <rect fill="#4A90E2" x="13" y="6" width="1" height="1" />
                </g>

                {/* Right Wing: Wave Frame B (Tilted Out) */}
                <g ref={wingRightWaveBRef} style={{ display: 'none' }}>
                  <rect fill="#4A90E2" x="13" y="5" width="1" height="2" />
                  <rect fill="#4A90E2" x="14" y="3" width="2" height="2" />
                </g>

                {/* Eyes: Normal Open */}
                <g ref={eyesNormalRef}>
                  <rect fill="#161616" x="4" y="4" width="2" height="2" />
                  <rect fill="#161616" x="10" y="4" width="2" height="2" />
                </g>

                {/* Eyes: Blink */}
                <g ref={eyesBlinkRef} style={{ display: 'none' }}>
                  <rect fill="#161616" x="4" y="5" width="2" height="1" />
                  <rect fill="#161616" x="10" y="5" width="2" height="1" />
                </g>

                {/* Eyes: Happy Arcs (^ ^) */}
                <g ref={eyesHappyRef} style={{ display: 'none' }}>
                  <rect fill="#161616" x="4" y="5" width="1" height="1" />
                  <rect fill="#161616" x="5" y="4" width="1" height="1" />
                  <rect fill="#161616" x="6" y="5" width="1" height="1" />
                  <rect fill="#161616" x="9" y="5" width="1" height="1" />
                  <rect fill="#161616" x="10" y="4" width="1" height="1" />
                  <rect fill="#161616" x="11" y="5" width="1" height="1" />
                </g>

                {/* Eyes: Looking Up (Kite) */}
                <g ref={eyesLookUpRef} style={{ display: 'none' }}>
                  <rect fill="#161616" x="4" y="3" width="2" height="2" />
                  <rect fill="#161616" x="10" y="3" width="2" height="2" />
                </g>

                {/* Eyes: Looking Down (Notebook) */}
                <g ref={eyesLookDownRef} style={{ display: 'none' }}>
                  <rect fill="#161616" x="4" y="5" width="2" height="2" />
                  <rect fill="#161616" x="10" y="5" width="2" height="2" />
                </g>
              </g>

              {/* Feet: Idle / Standing */}
              <g ref={feetIdleRef}>
                <rect fill="#4A90E2" x="4" y="12" width="2" height="2" />
                <rect fill="#4A90E2" x="10" y="12" width="2" height="2" />
              </g>

              {/* Feet: Walk Frame 1 */}
              <g ref={feetWalk1Ref} style={{ display: 'none' }}>
                <rect fill="#4A90E2" x="4" y="12" width="2" height="2" />
                <rect fill="#4A90E2" x="10" y="12" width="2" height="1" />
              </g>

              {/* Feet: Walk Frame 2 */}
              <g ref={feetWalk2Ref} style={{ display: 'none' }}>
                <rect fill="#4A90E2" x="4" y="12" width="2" height="1" />
                <rect fill="#4A90E2" x="10" y="12" width="2" height="2" />
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
