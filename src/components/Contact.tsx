import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { contactLinks } from '../data/portfolio';
import { trackEvent } from '../utils/analytics';

const ICONS: Record<string, ReactElement> = {
  github: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.73.5.5 5.73.5 12a11.5 11.5 0 007.86 10.94c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 015.8 0c2.2-1.49 3.17-1.18 3.17-1.18.64 1.6.24 2.77.12 3.06.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.07.78 2.16v3.2c0 .32.2.67.8.56A11.5 11.5 0 0023.5 12C23.5 5.73 18.27.5 12 .5z" />
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 110-4.12 2.06 2.06 0 010 4.12zM7.12 20.45H3.56V9h3.56v11.45z" />
    </svg>
  ),
  email: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  ),
};

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastText, setToastText] = useState('');
  const resetTimerRef = useRef<number>(0);

  useEffect(() => {
    return () => window.clearTimeout(resetTimerRef.current);
  }, []);

  const handleCopyEmail = async (email: string) => {
    trackEvent('contact_email_copy', { contact_clicked: 'email_copy' });
    const ok = await copyText(email);
    window.clearTimeout(resetTimerRef.current);

    if (ok) {
      setCopied(true);
      setToastText(`Copied ${email}`);
      setToastOpen(true);
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        setToastOpen(false);
      }, 2600);
    } else {
      setToastText('Could not copy automatically — select the email address directly.');
      setToastOpen(true);
      resetTimerRef.current = window.setTimeout(() => {
        setToastOpen(false);
      }, 3600);
    }
  };

  return (
    <section id="contact" className="section contact">
      <h2 className="section__title">
        Glad to connect with you.
      </h2>

      <div className="contact__links">
        {contactLinks.map((link) => {
          const isEmail = link.icon === 'email';
          return (
            <div key={link.label} className="contact__row">
              <a
                href={link.href}
                target={isEmail ? undefined : '_blank'}
                rel={isEmail ? undefined : 'noreferrer'}
                className="contact__link"
                onClick={() =>
                  trackEvent(`contact_${link.icon}_click`, {
                    contact_clicked: link.icon,
                  })
                }
              >
                <span className="contact__icon">{ICONS[link.icon]}</span>
                <span className="contact__text">
                  <span className="contact__label">{link.label}</span>
                  <span className="contact__value">{link.value}</span>
                </span>
                {!isEmail && (
                  <span className="contact__trailing link-arrow-up" aria-hidden="true">
                    ↗
                  </span>
                )}
              </a>

              {isEmail && (
                <button
                  type="button"
                  className={`contact__copy hit-target ${copied ? 'contact__copy--done' : ''}`}
                  onClick={() => handleCopyEmail(link.value)}
                  aria-label={copied ? 'Email address copied' : 'Copy email address'}
                >
                  <span className="icon-swap" aria-hidden="true">
                    <span className={`icon-swap__layer ${!copied ? 'icon-swap__layer--active' : ''}`}>
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="9" y="9" width="12" height="12" rx="2" />
                        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                      </svg>
                    </span>
                    <span className={`icon-swap__layer ${copied ? 'icon-swap__layer--active' : ''}`}>
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  </span>
                  <span className="contact__copy-label">{copied ? 'Copied' : 'Copy'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div
        className="toast"
        role="status"
        aria-live="polite"
        data-open={toastOpen ? '' : undefined}
        inert={!toastOpen}
      >
        <span className="toast__dot" aria-hidden="true" />
        <span>{toastText}</span>
      </div>
    </section>
  );
}
