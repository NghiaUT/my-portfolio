import * as THREE from 'three';
import type { TechIconKey, TechNode, Theme } from '../types/index.type';

import nodejsLogo from '../assets/tech-logos/nodejs.svg';
import springbootLogo from '../assets/tech-logos/springboot.svg';
import postgresqlLogo from '../assets/tech-logos/postgresql.svg';
import typescriptLogo from '../assets/tech-logos/typescript.svg';
import reactLogo from '../assets/tech-logos/react.svg';
import javaLogo from '../assets/tech-logos/java.svg';
import javascriptLogo from '../assets/tech-logos/javascript.svg';
import mysqlLogo from '../assets/tech-logos/mysql.svg';
import redisLogo from '../assets/tech-logos/redis.svg';
import dockerLogo from '../assets/tech-logos/docker.svg';
import pythonLogo from '../assets/tech-logos/python.svg';
import prismaLogo from '../assets/tech-logos/prisma.svg';
import cplusplusLogo from '../assets/tech-logos/cplusplus.svg';
import grafanaLogo from '../assets/tech-logos/grafana.svg';

const LOGO_URLS: Record<TechIconKey, string> = {
  nodejs: nodejsLogo,
  springboot: springbootLogo,
  postgresql: postgresqlLogo,
  typescript: typescriptLogo,
  react: reactLogo,
  java: javaLogo,
  javascript: javascriptLogo,
  mysql: mysqlLogo,
  redis: redisLogo,
  docker: dockerLogo,
  python: pythonLogo,
  prisma: prismaLogo,
  cplusplus: cplusplusLogo,
  grafana: grafanaLogo,
};

const DARK_MONOCHROME_LOGOS = new Set<TechIconKey>(['prisma']);

let cachedLogosPromise: Promise<Map<TechIconKey, HTMLImageElement>> | null = null;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function preloadTechLogos(): Promise<Map<TechIconKey, HTMLImageElement>> {
  if (!cachedLogosPromise) {
    const entries = Object.entries(LOGO_URLS) as [TechIconKey, string][];
    cachedLogosPromise = Promise.all(
      entries.map(async ([key, url]) => [key, await loadImage(url)] as const),
    ).then((loaded) => {
      const map = new Map<TechIconKey, HTMLImageElement>();
      for (const [key, img] of loaded) {
        if (img) map.set(key, img);
      }
      return map;
    });
  }
  return cachedLogosPromise;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function createTechBadgeTexture(
  node: TechNode,
  theme: Theme,
  active: boolean,
  logoImg?: HTMLImageElement,
): THREE.CanvasTexture {
  const width = 384;
  const height = 436;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  const cx = width / 2;
  const cy = 166;
  const radius = 98;
  const isDark = theme === 'dark';

  ctx.clearRect(0, 0, width, height);

  // Secondary concentric halo ring when hovered or selected
  if (active) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2);
    ctx.strokeStyle = hexToRgba(node.color, isDark ? 0.55 : 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Outer ambient glow + circular medallion fill
  ctx.save();
  ctx.shadowColor = hexToRgba(node.color, active ? 0.65 : isDark ? 0.4 : 0.24);
  ctx.shadowBlur = active ? 32 : 18;

  const fillGrad = ctx.createRadialGradient(cx, cy - 30, 14, cx, cy + 18, radius);
  if (isDark) {
    fillGrad.addColorStop(0, 'rgba(28, 37, 54, 0.97)');
    fillGrad.addColorStop(1, 'rgba(10, 15, 25, 0.98)');
  } else {
    fillGrad.addColorStop(0, 'rgba(253, 250, 244, 0.98)');
    fillGrad.addColorStop(1, 'rgba(233, 226, 212, 0.98)');
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = fillGrad;
  ctx.fill();
  ctx.restore();

  // Subtle colored bottom tint inside medallion
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1.5, 0, Math.PI * 2);
  ctx.clip();
  const tintGrad = ctx.createLinearGradient(cx, cy - radius, cx, cy + radius);
  tintGrad.addColorStop(0, hexToRgba(node.color, 0));
  tintGrad.addColorStop(1, hexToRgba(node.color, active ? 0.34 : isDark ? 0.17 : 0.13));
  ctx.fillStyle = tintGrad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();

  // Crisp outer accent ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = hexToRgba(node.color, active ? 1.0 : isDark ? 0.85 : 0.78);
  ctx.lineWidth = active ? 5.5 : 3.5;
  ctx.stroke();

  // Inner top specular rim (stronger when active)
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
  ctx.strokeStyle = isDark
    ? `rgba(255, 255, 255, ${active ? 0.24 : 0.13})`
    : `rgba(30, 27, 22, ${active ? 0.14 : 0.08})`;
  ctx.lineWidth = 1.75;
  ctx.stroke();

  // Official SVG logo centered inside medallion
  if (logoImg) {
    const iconBox = 112;
    const natW = logoImg.naturalWidth || iconBox;
    const natH = logoImg.naturalHeight || iconBox;
    const aspect = natW / natH;
    const drawW = aspect >= 1 ? iconBox : iconBox * aspect;
    const drawH = aspect >= 1 ? iconBox / aspect : iconBox;

    ctx.save();
    if (isDark && DARK_MONOCHROME_LOGOS.has(node.iconKey)) {
      ctx.filter = 'brightness(0) invert(1)';
    }
    ctx.drawImage(logoImg, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // Frosted legibility capsule beneath medallion (>= 7:1 contrast on grid lines)
  const labelY = 328;
  ctx.save();
  ctx.font = '600 38px "Space Grotesk", "Inter", system-ui, sans-serif';
  const textWidth = ctx.measureText(node.name).width;
  const pillW = Math.min(width - 24, textWidth + 46);
  const pillH = 58;
  const pillX = cx - pillW / 2;
  const pillY = labelY - pillH / 2;

  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = isDark ? 'rgba(9, 14, 24, 0.82)' : 'rgba(245, 242, 234, 0.9)';
  ctx.fill();

  ctx.strokeStyle = active
    ? hexToRgba(node.color, 0.72)
    : isDark
      ? 'rgba(255, 255, 255, 0.1)'
      : 'rgba(30, 27, 22, 0.12)';
  ctx.lineWidth = active ? 2.5 : 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isDark ? (active ? '#FFFFFF' : '#E9EEF6') : active ? '#11100D' : '#1E1B16';
  ctx.fillText(node.name, cx, labelY + 1);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
