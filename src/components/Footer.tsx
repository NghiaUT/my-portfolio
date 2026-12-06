import { contactLinks } from '../data/portfolio';
import FooterOwl from './FooterOwl';
import { trackEvent } from '../utils/analytics';

export default function Footer() {
  const year = new Date().getFullYear();
  const github = contactLinks.find((link) => link.icon === 'github');
  const linkedin = contactLinks.find((link) => link.icon === 'linkedin');

  return (
    <footer className="footer">
      <FooterOwl />
      <p>&copy; {year} Trọng Nghĩa</p>

      <div className="footer__links">
        {github && (
          <a
            href={github.href}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackEvent('footer_github_click', { contact_clicked: 'github' })
            }
          >
            GitHub
          </a>
        )}
        {linkedin && (
          <a
            href={linkedin.href}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackEvent('footer_linkedin_click', { contact_clicked: 'linkedin' })
            }
          >
            LinkedIn
          </a>
        )}
      </div>
    </footer>
  );
}
