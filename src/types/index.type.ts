export type Theme = "dark" | "light";

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface Project {
  id: string;
  title: string;
  role?: string;
  description: string;
  highlights: string[];
  techStack: string[];
  repoUrl: string;
  secondaryRepoUrl?: string;
  secondaryRepoLabel?: string;
  demoUrl?: string;
  demoLabel?: string;
}

export interface ContactLink {
  label: string;
  value: string;
  href: string;
  icon: "github" | "linkedin" | "email";
}

export interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

export type TechIconKey =
  | "nodejs"
  | "springboot"
  | "postgresql"
  | "typescript"
  | "react"
  | "java"
  | "javascript"
  | "mysql"
  | "redis"
  | "docker"
  | "python"
  | "prisma"
  | "cplusplus"
  | "grafana";

export interface GitHubRepoRef {
  name: string;
  url: string;
  note: string;
}

export interface TechNode {
  id: string;
  name: string;
  category: string;
  summary: string;
  x: number;
  z: number;
  depth: number;
  radius: number;
  scale: number;
  color: string;
  iconKey: TechIconKey;
  projectIds: string[];
  githubRefs: GitHubRepoRef[];
}

export interface TechTerrainHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  focusNode: (nodeId: string) => void;
}
