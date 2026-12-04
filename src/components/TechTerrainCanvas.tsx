import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { TechIconKey, TechNode, TechTerrainHandle, Theme } from '../types/index.type';
import { createTechBadgeTexture, preloadTechLogos } from '../utils/techBadgeTexture';

interface TechTerrainCanvasProps {
  nodes: TechNode[];
  theme: Theme;
  selectedId: string | null;
  onSelectNode: (id: string | null) => void;
  onViewDirtyChange?: (dirty: boolean) => void;
  ref?: Ref<TechTerrainHandle>;
}

interface WorldNode {
  node: TechNode;
  wx: number;
  wz: number;
  sigma: number;
}

const WORLD_W = 54;
const WORLD_D = 38;
const SEG_X = 144;
const SEG_Z = 102;
const WELL_COUNT = 14;

const DEFAULT_CAM_POS = new THREE.Vector3(0, 9.6, 13.8);
const DEFAULT_TARGET = new THREE.Vector3(0, -0.85, 0.25);

const GRID_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  uniform vec3 uBaseColor;
  uniform vec4 uWellPosDepth[${WELL_COUNT}];
  uniform vec3 uWellColor[${WELL_COUNT}];
  uniform int uActiveIndex;
  uniform float uHoverBoost;
  uniform float uColorMixStrength;
  uniform float uLineBoost;
  uniform float uHalfW;
  uniform float uHalfD;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float disp = 0.0;
    vec3 colorAccum = vec3(0.0);
    float weightSum = 0.0;
    float activeProximity = 0.0;

    for (int i = 0; i < ${WELL_COUNT}; i++) {
      vec4 w = uWellPosDepth[i];
      vec2 d = pos.xz - w.xy;
      float d2 = dot(d, d);
      float sigma = w.w;
      float g = exp(-d2 / (2.0 * sigma * sigma));
      float depth = w.z;
      if (i == uActiveIndex) {
        depth *= (1.0 + 0.16 * uHoverBoost);
        activeProximity = g;
      }
      disp -= depth * g;

      float cw = g * (i == uActiveIndex ? (1.25 + 0.9 * uHoverBoost) : 1.0);
      colorAccum += uWellColor[i] * cw;
      weightSum += cw;
    }

    if (uMotion > 0.5) {
      disp += sin(pos.x * 0.42 + uTime * 0.55) * cos(pos.z * 0.48 - uTime * 0.4) * 0.06;
    }

    pos.y += disp;

    vec3 tint = weightSum > 0.0001 ? (colorAccum / weightSum) : uBaseColor;
    float mixAmt = clamp(weightSum * uColorMixStrength, 0.0, 0.94);
    float boost = 1.0 + activeProximity * uHoverBoost * uLineBoost;
    vColor = mix(uBaseColor, tint * boost, mixAmt);

    float fadeSide = 1.0 - smoothstep(uHalfW * 0.84, uHalfW * 1.0, abs(pos.x));
    float fadeFront = 1.0 - smoothstep(uHalfD * 0.82, uHalfD * 1.0, pos.z);
    float fadeHorizon = 1.0 - smoothstep(uHalfD * 0.42, uHalfD * 0.96, -pos.z);
    vAlpha = fadeSide * fadeFront * fadeHorizon;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const GRID_FRAGMENT_SHADER = /* glsl */ `
  uniform float uLineOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float alpha = vAlpha * uLineOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

const SURFACE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  uniform vec4 uWellPosDepth[${WELL_COUNT}];
  uniform vec3 uWellColor[${WELL_COUNT}];
  uniform int uActiveIndex;
  uniform float uHoverBoost;
  uniform float uHalfW;
  uniform float uHalfD;

  varying vec3 vTint;
  varying float vWellGlow;
  varying float vCoreGlow;
  varying float vEdgeFade;

  void main() {
    vec3 pos = position;
    float disp = 0.0;
    vec3 colorAccum = vec3(0.0);
    float weightSum = 0.0;
    float maxG = 0.0;
    float maxCore = 0.0;

    for (int i = 0; i < ${WELL_COUNT}; i++) {
      vec4 w = uWellPosDepth[i];
      vec2 d = pos.xz - w.xy;
      float d2 = dot(d, d);
      float sigma = w.w;
      float g = exp(-d2 / (2.0 * sigma * sigma));
      float core = exp(-d2 / (0.68 * sigma * sigma));
      float depth = w.z;
      float boostMul = 1.0;
      if (i == uActiveIndex) {
        depth *= (1.0 + 0.16 * uHoverBoost);
        boostMul = 1.0 + 0.55 * uHoverBoost;
      }
      disp -= depth * g;

      float cw = g * (i == uActiveIndex ? (1.25 + 0.9 * uHoverBoost) : 1.0);
      colorAccum += uWellColor[i] * cw;
      weightSum += cw;
      maxG = max(maxG, g * boostMul);
      maxCore = max(maxCore, core * boostMul);
    }

    if (uMotion > 0.5) {
      disp += sin(pos.x * 0.42 + uTime * 0.55) * cos(pos.z * 0.48 - uTime * 0.4) * 0.06;
    }

    pos.y += disp - 0.035;

    vTint = weightSum > 0.0001 ? (colorAccum / weightSum) : vec3(0.0);
    vWellGlow = clamp(weightSum * 0.58 + maxG * 0.34, 0.0, 1.15);
    vCoreGlow = clamp(maxCore, 0.0, 1.35);

    float fadeSide = 1.0 - smoothstep(uHalfW * 0.85, uHalfW * 1.0, abs(pos.x));
    float fadeFront = 1.0 - smoothstep(uHalfD * 0.83, uHalfD * 1.0, pos.z);
    float fadeHorizon = 1.0 - smoothstep(uHalfD * 0.44, uHalfD * 0.96, -pos.z);
    vEdgeFade = fadeSide * fadeFront * fadeHorizon;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const SURFACE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSurfaceBg;
  uniform float uGlowStrength;
  uniform float uCoreStrength;
  varying vec3 vTint;
  varying float vWellGlow;
  varying float vCoreGlow;
  varying float vEdgeFade;

  void main() {
    vec3 col = mix(uSurfaceBg, vTint, clamp(vWellGlow * uGlowStrength, 0.0, 0.72));
    col += vTint * (vCoreGlow * uCoreStrength);
    gl_FragColor = vec4(col, vEdgeFade * 0.95);
  }
`;

function buildQuadGridGeometry(width: number, depth: number, segX: number, segZ: number): THREE.BufferGeometry {
  const cols = segX + 1;
  const rows = segZ + 1;
  const lineCount = segX * rows + segZ * cols;
  const positions = new Float32Array(lineCount * 2 * 3);

  const halfW = width / 2;
  const halfD = depth / 2;
  const dx = width / segX;
  const dz = depth / segZ;

  let ptr = 0;

  for (let iz = 0; iz <= segZ; iz++) {
    const z = -halfD + iz * dz;
    for (let ix = 0; ix < segX; ix++) {
      const x0 = -halfW + ix * dx;
      const x1 = x0 + dx;
      positions[ptr++] = x0;
      positions[ptr++] = 0;
      positions[ptr++] = z;
      positions[ptr++] = x1;
      positions[ptr++] = 0;
      positions[ptr++] = z;
    }
  }

  for (let ix = 0; ix <= segX; ix++) {
    const x = -halfW + ix * dx;
    for (let iz = 0; iz < segZ; iz++) {
      const z0 = -halfD + iz * dz;
      const z1 = z0 + dz;
      positions[ptr++] = x;
      positions[ptr++] = 0;
      positions[ptr++] = z0;
      positions[ptr++] = x;
      positions[ptr++] = 0;
      positions[ptr++] = z1;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geometry;
}

function sampleTerrainY(
  wx: number,
  wz: number,
  worldNodes: WorldNode[],
  activeIndex: number,
  hoverBoost: number,
  time: number,
  motion: boolean,
): number {
  let disp = 0;
  for (let i = 0; i < worldNodes.length; i++) {
    const wn = worldNodes[i];
    const dx = wx - wn.wx;
    const dz = wz - wn.wz;
    const d2 = dx * dx + dz * dz;
    const g = Math.exp(-d2 / (2 * wn.sigma * wn.sigma));
    let depth = wn.node.depth;
    if (i === activeIndex) {
      depth *= 1 + 0.16 * hoverBoost;
    }
    disp -= depth * g;
  }
  if (motion) {
    disp += Math.sin(wx * 0.42 + time * 0.55) * Math.cos(wz * 0.48 - time * 0.4) * 0.06;
  }
  return disp;
}

export default function TechTerrainCanvas({
  nodes,
  theme,
  selectedId,
  onSelectNode,
  onViewDirtyChange,
  ref,
}: TechTerrainCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedIdRef = useRef<string | null>(selectedId);
  const hoveredIndexRef = useRef<number>(-1);
  const onSelectRef = useRef(onSelectNode);
  const onDirtyRef = useRef(onViewDirtyChange);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    onSelectRef.current = onSelectNode;
    onDirtyRef.current = onViewDirtyChange;
  }, [onSelectNode, onViewDirtyChange]);

  const themeSyncRef = useRef<((nextTheme: Theme) => void) | null>(null);
  const cameraGoalRef = useRef<{
    camPos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    camPos: DEFAULT_CAM_POS.clone(),
    target: DEFAULT_TARGET.clone(),
    active: false,
  });

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const worldNodesRef = useRef<WorldNode[]>([]);

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (!camera || !controls) return;
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        const nextDist = Math.max(8.0, dir.length() * 0.82);
        dir.setLength(nextDist);
        cameraGoalRef.current.target.copy(controls.target);
        cameraGoalRef.current.camPos.copy(controls.target).add(dir);
        cameraGoalRef.current.active = true;
      },
      zoomOut: () => {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (!camera || !controls) return;
        const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
        const nextDist = Math.min(21.0, dir.length() * 1.22);
        dir.setLength(nextDist);
        cameraGoalRef.current.target.copy(controls.target);
        cameraGoalRef.current.camPos.copy(controls.target).add(dir);
        cameraGoalRef.current.active = true;
      },
      resetView: () => {
        cameraGoalRef.current.camPos.copy(DEFAULT_CAM_POS);
        cameraGoalRef.current.target.copy(DEFAULT_TARGET);
        cameraGoalRef.current.active = true;
      },
      focusNode: (nodeId: string) => {
        const wn = worldNodesRef.current.find((item) => item.node.id === nodeId);
        if (!wn) return;
        const target = new THREE.Vector3(wn.wx * 0.42, -0.55, wn.wz * 0.42);
        const camPos = new THREE.Vector3(wn.wx * 0.52, 8.2, wn.wz * 0.35 + 11.4);
        cameraGoalRef.current.target.copy(target);
        cameraGoalRef.current.camPos.copy(camPos);
        cameraGoalRef.current.active = true;
      },
    }),
    [],
  );

  useEffect(() => {
    themeSyncRef.current?.(theme);
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const worldNodes: WorldNode[] = nodes.slice(0, WELL_COUNT).map((node) => ({
      node,
      wx: node.x * 9.4,
      wz: node.z * 5.6,
      sigma: node.radius * 0.58,
    }));
    worldNodesRef.current = worldNodes;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      const fallback = document.createElement('div');
      fallback.className = 'stack-map__fallback';
      const p = document.createElement('p');
      p.textContent =
        'Interactive 3D view requires WebGL acceleration. Select any technology below to inspect related projects.';
      fallback.appendChild(p);
      container.replaceChildren(fallback);
      return () => {
        container.replaceChildren();
      };
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.copy(DEFAULT_CAM_POS);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = false;
    controls.minDistance = 8.0;
    controls.maxDistance = 21.0;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2.28;
    controls.update();
    controlsRef.current = controls;

    const cancelGoal = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelGoal);

    const wellPosDepth: THREE.Vector4[] = [];
    const wellColors: THREE.Color[] = [];
    for (let i = 0; i < WELL_COUNT; i++) {
      const wn = worldNodes[i];
      if (wn) {
        wellPosDepth.push(new THREE.Vector4(wn.wx, wn.wz, wn.node.depth, wn.sigma));
        wellColors.push(new THREE.Color(wn.node.color));
      } else {
        wellPosDepth.push(new THREE.Vector4(0, 0, 0, 1));
        wellColors.push(new THREE.Color('#000000'));
      }
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let allowMotion = !motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      allowMotion = !e.matches;
    };
    motionQuery.addEventListener('change', onMotionChange);

    const getThemePalette = (t: Theme) => {
      if (t === 'dark') {
        return {
          baseLine: new THREE.Color('#2d435b'),
          surfaceBg: new THREE.Color('#0c121c'),
          lineOpacity: 0.78,
          colorMixStrength: 0.94,
          lineBoost: 0.26,
          glowStrength: 0.3,
          coreStrength: 0.16,
        };
      }
      return {
        baseLine: new THREE.Color('#9e9788'),
        surfaceBg: new THREE.Color('#ece7dc'),
        lineOpacity: 0.72,
        colorMixStrength: 0.88,
        lineBoost: 0.14,
        glowStrength: 0.2,
        coreStrength: 0.08,
      };
    };

    const initialPalette = getThemePalette(theme);

    // 1. Curved basin illumination & occlusion surface (glow lives directly in terrain material)
    const surfaceGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_D, SEG_X, SEG_Z);
    surfaceGeo.rotateX(-Math.PI / 2);
    const surfaceMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: allowMotion ? 1 : 0 },
        uWellPosDepth: { value: wellPosDepth },
        uWellColor: { value: wellColors },
        uActiveIndex: { value: -1 },
        uHoverBoost: { value: 0 },
        uHalfW: { value: WORLD_W / 2 },
        uHalfD: { value: WORLD_D / 2 },
        uSurfaceBg: { value: initialPalette.surfaceBg.clone() },
        uGlowStrength: { value: initialPalette.glowStrength },
        uCoreStrength: { value: initialPalette.coreStrength },
      },
      vertexShader: SURFACE_VERTEX_SHADER,
      fragmentShader: SURFACE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
    });
    const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
    surfaceMesh.renderOrder = 1;
    scene.add(surfaceMesh);

    // 2. Clean quad-wireframe lattice (horizontal + vertical lines only)
    const gridGeo = buildQuadGridGeometry(WORLD_W, WORLD_D, SEG_X, SEG_Z);
    const gridMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: allowMotion ? 1 : 0 },
        uBaseColor: { value: initialPalette.baseLine.clone() },
        uWellPosDepth: { value: wellPosDepth },
        uWellColor: { value: wellColors },
        uActiveIndex: { value: -1 },
        uHoverBoost: { value: 0 },
        uLineOpacity: { value: initialPalette.lineOpacity },
        uColorMixStrength: { value: initialPalette.colorMixStrength },
        uLineBoost: { value: initialPalette.lineBoost },
        uHalfW: { value: WORLD_W / 2 },
        uHalfD: { value: WORLD_D / 2 },
      },
      vertexShader: GRID_VERTEX_SHADER,
      fragmentShader: GRID_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    });
    const gridLines = new THREE.LineSegments(gridGeo, gridMat);
    gridLines.renderOrder = 2;
    scene.add(gridLines);

    // 3. Grounded circular tech badges (zero flash before official logos load)
    interface NodeVisual {
      wn: WorldNode;
      sprite: THREE.Sprite;
      spriteMat: THREE.SpriteMaterial;
      normalTex: THREE.CanvasTexture;
      activeTex: THREE.CanvasTexture;
      isShowingActive: boolean;
      currentScale: number;
      currentLift: number;
      currentOpacity: number;
    }

    let logoImages = new Map<TechIconKey, HTMLImageElement>();
    let assetsReady = false;
    let introAlpha = 0;

    const visuals: NodeVisual[] = worldNodes.map((wn) => {
      const normalTex = createTechBadgeTexture(wn.node, theme, false);
      const activeTex = createTechBadgeTexture(wn.node, theme, true);
      const spriteMat = new THREE.SpriteMaterial({
        map: normalTex,
        transparent: true,
        opacity: 0,
        depthTest: true,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.renderOrder = 5;
      sprite.userData = { nodeId: wn.node.id };
      sprite.scale.set(1.82 * wn.node.scale, 2.07 * wn.node.scale, 1);
      scene.add(sprite);

      return {
        wn,
        sprite,
        spriteMat,
        normalTex,
        activeTex,
        isShowingActive: false,
        currentScale: 1,
        currentLift: 0,
        currentOpacity: 1,
      };
    });

    const rebuildTextures = (targetTheme: Theme) => {
      const palette = getThemePalette(targetTheme);
      gridMat.uniforms.uBaseColor.value.copy(palette.baseLine);
      gridMat.uniforms.uLineOpacity.value = palette.lineOpacity;
      gridMat.uniforms.uColorMixStrength.value = palette.colorMixStrength;
      gridMat.uniforms.uLineBoost.value = palette.lineBoost;
      surfaceMat.uniforms.uSurfaceBg.value.copy(palette.surfaceBg);
      surfaceMat.uniforms.uGlowStrength.value = palette.glowStrength;
      surfaceMat.uniforms.uCoreStrength.value = palette.coreStrength;

      for (const v of visuals) {
        const oldNormal = v.normalTex;
        const oldActive = v.activeTex;

        const logoImg = logoImages.get(v.wn.node.iconKey);
        v.normalTex = createTechBadgeTexture(v.wn.node, targetTheme, false, logoImg);
        v.activeTex = createTechBadgeTexture(v.wn.node, targetTheme, true, logoImg);
        v.spriteMat.map = v.isShowingActive ? v.activeTex : v.normalTex;
        v.spriteMat.needsUpdate = true;

        oldNormal.dispose();
        oldActive.dispose();
      }
    };

    let activeTheme: Theme = theme;
    themeSyncRef.current = (nextTheme: Theme) => {
      activeTheme = nextTheme;
      rebuildTextures(nextTheme);
    };

    let isDisposed = false;
    Promise.all([preloadTechLogos(), document.fonts?.ready ?? Promise.resolve()]).then(
      ([loadedLogos]) => {
        logoImages = loadedLogos;
        if (!isDisposed) {
          rebuildTextures(activeTheme);
          assetsReady = true;
          if (!allowMotion) {
            introAlpha = 1;
          }
        }
      },
    );

    // Raycasting, honest grab/grabbing cursor & drag-safe click detection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const sprites = visuals.map((v) => v.sprite);

    let downX = 0;
    let downY = 0;
    let isPointerDown = false;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickNodeIndex = (clientX: number, clientY: number): number => {
      updatePointer(clientX, clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(sprites, false);
      if (hits.length === 0) return -1;
      const hitId = hits[0].object.userData.nodeId as string | undefined;
      return visuals.findIndex((v) => v.wn.node.id === hitId);
    };

    const onPointerDown = (event: PointerEvent) => {
      isPointerDown = true;
      downX = event.clientX;
      downY = event.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (event: PointerEvent) => {
      if (isPointerDown) return;
      const idx = pickNodeIndex(event.clientX, event.clientY);
      if (hoveredIndexRef.current !== idx) {
        hoveredIndexRef.current = idx;
      }
      renderer.domElement.style.cursor = idx >= 0 ? 'pointer' : 'grab';
    };

    const onPointerLeave = () => {
      hoveredIndexRef.current = -1;
      if (!isPointerDown) {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const finishPointer = (clientX: number, clientY: number, allowClick: boolean) => {
      if (!isPointerDown) return;
      isPointerDown = false;
      const dist = Math.hypot(clientX - downX, clientY - downY);
      if (allowClick && dist <= 6) {
        const idx = pickNodeIndex(clientX, clientY);
        if (idx >= 0) {
          const clickedId = visuals[idx].wn.node.id;
          const nextId = selectedIdRef.current === clickedId ? null : clickedId;
          onSelectRef.current(nextId);
          renderer.domElement.style.cursor = 'pointer';
          return;
        }
        if (selectedIdRef.current !== null) {
          onSelectRef.current(null);
        }
      }
      renderer.domElement.style.cursor = hoveredIndexRef.current >= 0 ? 'pointer' : 'grab';
    };

    const onWindowPointerUp = (event: PointerEvent) => {
      finishPointer(event.clientX, event.clientY, event.target === renderer.domElement);
    };

    const onWindowPointerCancel = () => {
      finishPointer(0, 0, false);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(Math.floor(entry.contentRect.width), 280);
      const nextH = Math.max(Math.floor(entry.contentRect.height), 280);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(container);

    let isVisible = true;
    let rafId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;
    let hoverBoost = 0;
    let lastDirty = false;

    const animate = () => {
      if (!isVisible || isDisposed) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.05);
      if (allowMotion) {
        elapsed += delta;
      }

      if (assetsReady && introAlpha < 1) {
        introAlpha = allowMotion ? Math.min(1, introAlpha + delta / 0.22) : 1;
      }

      const selectedIdx = selectedIdRef.current
        ? visuals.findIndex((v) => v.wn.node.id === selectedIdRef.current)
        : -1;
      const activeIdx = hoveredIndexRef.current >= 0 ? hoveredIndexRef.current : selectedIdx;
      const targetBoost = activeIdx >= 0 ? 1 : 0;
      hoverBoost += (targetBoost - hoverBoost) * Math.min(1, delta * 9);

      const motionVal = allowMotion ? 1 : 0;
      gridMat.uniforms.uTime.value = elapsed;
      gridMat.uniforms.uMotion.value = motionVal;
      gridMat.uniforms.uActiveIndex.value = activeIdx;
      gridMat.uniforms.uHoverBoost.value = hoverBoost;

      surfaceMat.uniforms.uTime.value = elapsed;
      surfaceMat.uniforms.uMotion.value = motionVal;
      surfaceMat.uniforms.uActiveIndex.value = activeIdx;
      surfaceMat.uniforms.uHoverBoost.value = hoverBoost;

      const hasSelection = selectedIdx >= 0;

      for (let i = 0; i < visuals.length; i++) {
        const v = visuals[i];
        const isHighlighted = i === hoveredIndexRef.current || i === selectedIdx;
        if (v.isShowingActive !== isHighlighted) {
          v.isShowingActive = isHighlighted;
          v.spriteMat.map = isHighlighted ? v.activeTex : v.normalTex;
          v.spriteMat.needsUpdate = true;
        }

        const targetScale = isHighlighted ? 1.13 : 1.0;
        const targetLift = isHighlighted ? 0.14 : 0;
        const targetOpacity = hasSelection && !isHighlighted ? 0.64 : 1.0;
        const lerpRate = allowMotion ? Math.min(1, delta * 10) : 1;

        v.currentScale += (targetScale - v.currentScale) * lerpRate;
        v.currentLift += (targetLift - v.currentLift) * lerpRate;
        v.currentOpacity += (targetOpacity - v.currentOpacity) * lerpRate;
        v.spriteMat.opacity = v.currentOpacity * introAlpha;

        const wellY = sampleTerrainY(
          v.wn.wx,
          v.wn.wz,
          worldNodes,
          activeIdx,
          hoverBoost,
          elapsed,
          allowMotion,
        );

        const bob = allowMotion ? Math.sin(elapsed * 1.4 + i * 1.1) * 0.03 : 0;

        v.sprite.position.set(v.wn.wx, wellY * 0.65 + 0.68 + v.currentLift + bob, v.wn.wz);
        v.sprite.scale.set(
          1.82 * v.wn.node.scale * v.currentScale,
          2.07 * v.wn.node.scale * v.currentScale,
          1,
        );
      }

      if (cameraGoalRef.current.active) {
        const alpha = allowMotion ? Math.min(1, delta * 5.2) : 1;
        camera.position.lerp(cameraGoalRef.current.camPos, alpha);
        controls.target.lerp(cameraGoalRef.current.target, alpha);
        if (
          camera.position.distanceTo(cameraGoalRef.current.camPos) < 0.04 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.02
        ) {
          camera.position.copy(cameraGoalRef.current.camPos);
          controls.target.copy(cameraGoalRef.current.target);
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();

      const isDirty =
        camera.position.distanceTo(DEFAULT_CAM_POS) > 0.25 ||
        controls.target.distanceTo(DEFAULT_TARGET) > 0.15;
      if (isDirty !== lastDirty) {
        lastDirty = isDirty;
        onDirtyRef.current?.(isDirty);
      }

      renderer.render(scene, camera);
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visibleNow = entries[0]?.isIntersecting ?? true;
        isVisible = visibleNow;
        if (visibleNow && !rafId && !isDisposed) {
          clock.getDelta();
          rafId = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.02 },
    );
    intersectionObserver.observe(container);

    rafId = requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      themeSyncRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);

      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);

      controls.removeEventListener('start', cancelGoal);
      controls.dispose();

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);

      surfaceGeo.dispose();
      surfaceMat.dispose();
      gridGeo.dispose();
      gridMat.dispose();

      for (const v of visuals) {
        v.spriteMat.dispose();
        v.normalTex.dispose();
        v.activeTex.dispose();
      }

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [nodes]); // eslint-disable-line react-hooks/exhaustive-deps -- theme is synced live via themeSyncRef without recreating the WebGL context

  return <div ref={containerRef} className="stack-map__canvas" />;
}
