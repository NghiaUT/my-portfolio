import type { Project, ContactLink, SkillGroup } from "../types/index.type";

export const skillGroups: SkillGroup[] = [
  {
    category: "Languages",
    items: ["TypeScript", "JavaScript", "Java", "Python", "C++"],
  },
  {
    category: "Backend & Databases",
    items: [
      "Node.js",
      "Express",
      "Spring Boot",
      "Prisma",
      "PostgreSQL",
      "MySQL",
      "Redis",
    ],
  },
  {
    category: "Frontend",
    items: ["React", "Vite", "TailwindCSS", "React Query"],
  },
  {
    category: "DevOps & Observability",
    items: ["Docker", "Git", "Prometheus", "Grafana"],
  },
];

export const projects: Project[] = [
  {
    id: "ticket-booking-api",
    title: "Ticket Booking API",
    role: "Backend Developer · Personal Project",
    description:
      "High-concurrency event ticketing backend engineered to handle flash-sale seat reservations without double-booking, with real-time seat updates and payment webhooks.",
    highlights: [
      "Prevented double-booking via PostgreSQL atomic Compare-and-Swap paired with a scheduled safety-net job releasing expired 5-minute seat holds",
      "Broadcast live seat availability over WebSocket STOMP and implemented extensible Strategy/Factory payment flows (VNPay, Mock) with async IPN webhooks",
      "Built stateless JWT auth with DB-backed refresh token rotation, RBAC, AWS S3 uploads, and Micrometer + Prometheus + Grafana latency metrics (p50/p95/p99), deployed via Docker",
    ],
    techStack: [
      "Java 21",
      "Spring Boot",
      "PostgreSQL",
      "Spring Security (JWT)",
      "WebSocket STOMP",
      "AWS S3",
      "Prometheus",
      "Grafana",
      "Docker",
    ],
    repoUrl: "https://github.com/NghiaUT/TicketBooking-Java",
    demoUrl: "https://ticketbooking-java.onrender.com/swagger-ui/index.html",
    demoLabel: "Swagger UI",
  },
  {
    id: "fotobook",
    title: "Fotobook",
    role: "Full-stack Developer · NUS Technology Internship",
    description:
      "Full-stack photo-sharing platform built from Figma as a TypeScript monorepo during an internship at NUS Technology.",
    highlights: [
      "Wrapped multi-step photo uploads in Prisma transactions to roll back cleanly on failure instead of leaving orphaned DB records",
      "Resolved a race condition during rapid consecutive uploads to prevent duplicate or lost records",
      "Decoupled verification emails and image processing from the request cycle using Redis + BullMQ, with JWT auth and Multer uploads",
    ],
    techStack: [
      "TypeScript",
      "Node.js",
      "Express",
      "Prisma",
      "PostgreSQL",
      "Redis",
      "BullMQ",
      "React",
      "Vite",
      "TailwindCSS",
      "React Query",
    ],
    repoUrl: "https://github.com/NghiaUT/NUS-Final-App",
    demoUrl: "https://nus-final-app.vercel.app",
  },
  {
    id: "eventpass",
    title: "EventPass",
    role: "Business Analyst → Fullstack Developer",
    description:
      "Scrum-based event ticketing platform supporting dynamic QR code check-in and social login via Google and Facebook.",
    highlights: [
      "Gathered requirements and mapped booking and check-in business flows during early sprints",
      "Transitioned into development in later sprints to ship backlog features and OAuth login integration",
      "Built a responsive React UX tailored for fast feedback during live-event QR check-in",
    ],
    techStack: ["React", "Vite", "TailwindCSS"],
    repoUrl: "https://github.com/NghiaUT/EventPass_Frontend",
    demoUrl: "https://qldapm-front-end.vercel.app/",
  },
  {
    id: "coursecamp",
    title: "CourseCamp",
    role: "Fullstack Developer",
    description:
      "Online course management and payment platform, developed as a university capstone project (HK251).",
    highlights: [
      "Designed the backend API and data model for course management and payments",
      "Built the matching frontend to consume the API end to end",
    ],
    techStack: ["React", "Node.js", "Express", "JavaScript"],
    repoUrl: "https://github.com/NghiaUT/CourseCamp_Frontend",
    secondaryRepoUrl: "https://github.com/NghiaUT/CourseCamp-Backend",
    secondaryRepoLabel: "Backend Repo",
  },
];

// TODO: replace with your real email address before deploying
export const contactLinks: ContactLink[] = [
  {
    label: "Email",
    value: "nghia.trantrong0905@gmail.com",
    href: "mailto:nghia.trantrong0905@gmail.com",
    icon: "email",
  },
  {
    label: "GitHub",
    value: "github.com/NghiaUT",
    href: "https://github.com/NghiaUT",
    icon: "github",
  },
  {
    label: "LinkedIn",
    value: "in/tran-nghia",
    href: "https://www.linkedin.com/in/tr%E1%BA%A7n-ngh%C4%A9a-23ba28339/",
    icon: "linkedin",
  },
];
