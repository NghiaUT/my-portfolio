import { useEffect, useState } from 'react';
import { projects, skillGroups } from '../data/portfolio';
import type { Project } from '../types/index.type';
import { trackEvent } from '../utils/analytics';

function findProjectsForSkill(skill: string): Project[] {
  const needle = skill.toLowerCase();
  return projects.filter((project) =>
    project.techStack.some((tech) => {
      const normalized = tech.toLowerCase();
      return normalized === needle || normalized.startsWith(`${needle} `);
    }),
  );
}

export default function Skills() {
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [lastSkill, setLastSkill] = useState<string | null>(null);

  const displaySkill = selectedSkill ?? lastSkill;
  const matchedProjects = displaySkill ? findProjectsForSkill(displaySkill) : [];
  const isOpen = selectedSkill !== null && matchedProjects.length > 0;

  useEffect(() => {
    if (!selectedSkill) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedSkill(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSkill]);

  const handleToggleSkill = (skill: string) => {
    if (selectedSkill === skill) {
      setSelectedSkill(null);
    } else {
      trackEvent('skill_select', { skills_selected: skill });
      setSelectedSkill(skill);
      setLastSkill(skill);
    }
  };

  const handleJumpToProject = (projectId: string) => {
    trackEvent('skill_jump_project', { project_jump: projectId });
    window.dispatchEvent(
      new CustomEvent('portfolio:focus-project', { detail: { projectId } }),
    );
  };

  return (
    <section id="skills" className="section skills">
      <div className="section__header">
        <h2 className="section__title">Tools I work with</h2>
        <p className="section__hint">Select a highlighted tool to see where I used it.</p>
      </div>

      <div className="skills__grid">
        {skillGroups.map((group) => (
          <div key={group.category} className="skills__group">
            <h3 className="skills__category">{group.category}</h3>
            <ul className="skills__tags">
              {group.items.map((item) => {
                const matches = findProjectsForSkill(item);
                const isInteractive = matches.length > 0;
                const isSelected = selectedSkill === item;

                return (
                  <li key={item}>
                    {isInteractive ? (
                      <button
                        type="button"
                        className={`skills__tag skills__tag--interactive ${
                          isSelected ? 'skills__tag--active' : ''
                        }`}
                        aria-pressed={isSelected}
                        onClick={() => handleToggleSkill(item)}
                      >
                        <span>{item}</span>
                        <span className="skills__count" aria-hidden="true">
                          {matches.length}
                        </span>
                      </button>
                    ) : (
                      <span className="skills__tag">{item}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="expander skills__panel-wrap" data-open={isOpen ? '' : undefined}>
        <div className="expander__inner" inert={!isOpen}>
          <div className="skills__panel" role="region" aria-live="polite" aria-label="Projects using selected tool">
            <div className="skills__panel-top">
              <p className="skills__panel-label">
                <strong>{displaySkill}</strong> — used in {matchedProjects.length}{' '}
                {matchedProjects.length === 1 ? 'project' : 'projects'}
              </p>
              <button
                type="button"
                className="skills__panel-clear hit-target"
                onClick={() => setSelectedSkill(null)}
              >
                Clear
              </button>
            </div>
            <div className="skills__panel-links">
              {matchedProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  className="skills__project-jump"
                  onClick={() => handleJumpToProject(project.id)}
                >
                  <span>{project.title}</span>
                  <span className="link-arrow" aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
