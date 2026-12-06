import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { projects, techNodes } from '../data/portfolio';
import { useTheme } from '../hooks/useTheme';
import type { TechTerrainHandle } from '../types/index.type';
import { trackEvent } from '../utils/analytics';

const TechTerrainCanvas = lazy(() => import('./TechTerrainCanvas'));

export default function TechTerrain() {
  const { theme } = useTheme();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
  const [isViewDirty, setIsViewDirty] = useState(false);

  const terrainRef = useRef<TechTerrainHandle>(null);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const displayId = selectedId ?? lastSelectedId;
  const displayNode = techNodes.find((n) => n.id === displayId) ?? null;
  const isHudOpen = selectedId !== null && displayNode !== null;
  const matchedProjects = displayNode
    ? projects.filter((p) => displayNode.projectIds.includes(p.id))
    : [];

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId]);

  const handleSelectNode = (id: string | null, focusCamera = false) => {
    setSelectedId(id);
    if (id) {
      if (id !== selectedId) {
        trackEvent('terrain_node_select', { terrain_nodes: id });
      }
      setLastSelectedId(id);
      if (focusCamera) {
        terrainRef.current?.focusNode(id);
      }
    }
  };

  const handleTogglePill = (id: string) => {
    if (selectedId === id) {
      setSelectedId(null);
      terrainRef.current?.resetView();
    } else {
      handleSelectNode(id, true);
    }
  };

  const handleReset = () => {
    setSelectedId(null);
    terrainRef.current?.resetView();
  };

  const handleStageKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLAnchorElement || event.target instanceof HTMLButtonElement) {
      return;
    }
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      terrainRef.current?.zoomIn();
    } else if (event.key === '-') {
      event.preventDefault();
      terrainRef.current?.zoomOut();
    } else if (event.key === '0' && (isViewDirty || selectedId !== null)) {
      event.preventDefault();
      handleReset();
    }
  };

  const handleRailKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (idx + delta + techNodes.length) % techNodes.length;
    pillRefs.current[nextIdx]?.focus();
  };

  const handleJumpToProject = (projectId: string) => {
    trackEvent('terrain_jump_project', { project_jump: projectId });
    window.dispatchEvent(
      new CustomEvent('portfolio:focus-project', { detail: { projectId } }),
    );
  };

  const canReset = isViewDirty || selectedId !== null;

  return (
    <section id="stack-map" className="section stack-map">
      <div className="section__header">
        <h2 className="section__title">Interactive stack terrain</h2>
        <p className="section__hint">
          Rotate and zoom the 3D terrain or select any node to inspect.
        </p>
      </div>

      <div className="stack-map__workspace">
        <div
          className="stack-map__stage"
          tabIndex={0}
          aria-label="Interactive 3D tech stack terrain. Use plus and minus keys to zoom, zero to reset."
          onKeyDown={handleStageKeyDown}
        >
          <div className="stack-map__overlay-top">
            <div className="stack-map__toolbar" role="toolbar" aria-label="3D camera controls">
              <button
                type="button"
                className="stack-map__ctrl-btn hit-target"
                onClick={() => terrainRef.current?.zoomIn()}
                aria-label="Zoom in"
                title="Zoom in (+)"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
              <button
                type="button"
                className="stack-map__ctrl-btn hit-target"
                onClick={() => terrainRef.current?.zoomOut()}
                aria-label="Zoom out"
                title="Zoom out (-)"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14" />
                </svg>
              </button>
              <button
                type="button"
                className="stack-map__ctrl-btn stack-map__ctrl-btn--reset hit-target"
                onClick={handleReset}
                disabled={!canReset}
                aria-label="Reset camera view"
                title="Reset view (0)"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                <span>Reset</span>
              </button>
            </div>
          </div>

          <Suspense
            fallback={
              <div className="stack-map__fallback">
                <p>Loading interactive 3D stack terrain…</p>
              </div>
            }
          >
            <TechTerrainCanvas
              ref={terrainRef}
              nodes={techNodes}
              theme={theme}
              selectedId={selectedId}
              onSelectNode={(id) => handleSelectNode(id, true)}
              onViewDirtyChange={setIsViewDirty}
            />
          </Suspense>
        </div>

        <div
          className="stack-map__hud"
          data-open={isHudOpen ? '' : undefined}
          role="region"
          aria-live="polite"
          aria-label="Selected technology details"
          inert={!isHudOpen}
        >
          {displayNode && (
            <div className="stack-map__hud-inner">
              <div className="stack-map__hud-card">
                <div className="stack-map__hud-head">
                  <div className="stack-map__hud-identity">
                    <span
                      className="stack-map__hud-swatch"
                      style={{ backgroundColor: displayNode.color }}
                      aria-hidden="true"
                    />
                    <strong className="stack-map__hud-name">{displayNode.name}</strong>
                    <span className="stack-map__hud-cat">{displayNode.category}</span>
                  </div>
                  <button
                    type="button"
                    className="stack-map__hud-close hit-target"
                    onClick={() => setSelectedId(null)}
                    aria-label="Close technology details"
                  >
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 6l12 12M18 6l-12 12" />
                    </svg>
                  </button>
                </div>

                <p className="stack-map__hud-summary">{displayNode.summary}</p>

                {matchedProjects.length > 0 && (
                  <div className="stack-map__hud-projects">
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
                )}

                {displayNode.githubRefs.length > 0 && (
                  <div className="stack-map__hud-refs">
                    <span className="stack-map__hud-refs-label">
                      GitHub ({displayNode.githubRefs.length})
                    </span>
                    <div className="stack-map__hud-repo-list">
                      {displayNode.githubRefs.map((repo) => (
                        <a
                          key={repo.name}
                          href={repo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="stack-map__repo-link"
                          title={repo.note}
                          onClick={() =>
                            trackEvent('terrain_repo_click', {
                              terrain_repo: repo.name,
                            })
                          }
                        >
                          <span>{repo.name}</span>
                          <span className="link-arrow-up" aria-hidden="true">↗</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ul className="stack-map__rail" aria-label="Quick select technology node">
        {techNodes.map((node, index) => {
          const isSelected = selectedId === node.id;
          return (
            <li key={node.id}>
              <button
                ref={(el) => {
                  pillRefs.current[index] = el;
                }}
                type="button"
                className={`stack-map__pill ${isSelected ? 'stack-map__pill--active' : ''}`}
                style={{ '--node-color': node.color } as CSSProperties}
                aria-pressed={isSelected}
                aria-label={`${node.name}, ${node.githubRefs.length} GitHub repositories`}
                onClick={() => handleTogglePill(node.id)}
                onKeyDown={(e) => handleRailKeyDown(e, index)}
              >
                <span
                  className="stack-map__pill-dot"
                  style={{ backgroundColor: node.color }}
                  aria-hidden="true"
                />
                <span>{node.name}</span>
                <span className="stack-map__pill-count" aria-hidden="true">
                  {node.githubRefs.length}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
