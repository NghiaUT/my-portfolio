import type { Project } from '../types/index.type';
import { trackEvent } from '../utils/analytics';

interface ProjectCardProps {
  project: Project;
  featured?: boolean;
  spotlight?: boolean;
}

export default function ProjectCard({
  project,
  featured = false,
  spotlight = false,
}: ProjectCardProps) {
  const eventSlug = project.id.replace(/-/g, '_');

  return (
    <article
      id={`project-${project.id}`}
      className={`project-card ${featured ? 'project-card--featured' : ''} ${
        spotlight ? 'project-card--spotlight' : ''
      }`}
    >
      <div className="project-card__lead">
        <div className="project-card__header">
          <h3 className="project-card__title">{project.title}</h3>
          {project.role && (
            <span className="project-card__role">{project.role}</span>
          )}
        </div>

        <p className="project-card__description">{project.description}</p>

        <ul className="project-card__tech" aria-label="Technologies used">
          {project.techStack.map((tech) => (
            <li key={tech}>{tech}</li>
          ))}
        </ul>

        <div className="project-card__links">
          {project.demoUrl && (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn--primary btn--small"
              onClick={() => {
                trackEvent('project_demo_click', { project_demo: project.id });
                trackEvent(`project_demo_${eventSlug}`);
              }}
            >
              <span>{project.demoLabel ?? 'Open live demo'}</span>
              <span className="link-arrow-up" aria-hidden="true">↗</span>
            </a>
          )}

          <a
            href={project.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn--outline btn--small"
            onClick={() => {
              trackEvent('project_source_click', { project_source: project.id });
              trackEvent(`project_source_${eventSlug}`);
            }}
          >
            <span>{project.secondaryRepoUrl ? 'View frontend' : 'View source'}</span>
            <span className="link-arrow-up" aria-hidden="true">↗</span>
          </a>

          {project.secondaryRepoUrl && (
            <a
              href={project.secondaryRepoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn--outline btn--small"
              onClick={() => {
                trackEvent('project_secondary_source_click', {
                  project_source: `${project.id}-backend`,
                });
                trackEvent(`project_source_${eventSlug}_backend`);
              }}
            >
              <span>{project.secondaryRepoLabel ?? 'View backend'}</span>
              <span className="link-arrow-up" aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>

      <ul className="project-card__highlights" aria-label="Engineering highlights">
        {project.highlights.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </article>
  );
}
