import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface HeroEmblem3DProps {
  isRtl: boolean;
  onReady?: () => void;
  onFallbackRequired?: () => void;
}

const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _mid = new THREE.Vector3();

function latLonToVec3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Full-bleed transparent 3D Holographic Digital Globe, Live Fiber-Optic Data Arcs,
 * Orbiting Satellite Telemetry Rings, and Connected Neural Network Constellation.
 * Purpose-built to visually express Advanced Technology: global connectivity,
 * cloud systems, cybersecurity, and applied AI across mobile and desktop viewports.
 */
export const HeroEmblem3D: React.FC<HeroEmblem3DProps> = ({ isRtl, onReady, onFallbackRequired }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollProgressRef = useRef(0);
  const isVisibleRef = useRef(true);
  const isRtlRef = useRef(isRtl);
  const onReadyRef = useRef(onReady);
  const onFallbackRef = useRef(onFallbackRequired);

  useEffect(() => {
    isRtlRef.current = isRtl;
  }, [isRtl]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    onFallbackRef.current = onFallbackRequired;
  }, [onFallbackRequired]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onFallbackRef.current?.();
      return;
    }

    const isSoftwareGl = (() => {
      try {
        const gl = renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    let contextLost = false;
    let contextLostTimer = 0;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      window.clearTimeout(contextLostTimer);
      contextLostTimer = window.setTimeout(() => {
        if (contextLost) {
          onFallbackRef.current?.();
        }
      }, 3000);
    };

    const handleContextRestored = () => {
      contextLost = false;
      window.clearTimeout(contextLostTimer);
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = false;

    const width = container.clientWidth || window.innerWidth || 1280;
    const height = container.clientHeight || window.innerHeight || 720;
    renderer.setSize(width, height, false);
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040b16, 0.026);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 0.25, width < 640 ? 9.4 : 8.4);

    const disposables: { dispose: () => void }[] = [];

    // 1. Central Holographic Digital Technology Globe
    const globeGroup = new THREE.Group();
    globeGroup.position.set(0, 0.05, -1.6);
    globeGroup.rotation.z = THREE.MathUtils.degToRad(14);
    globeGroup.rotation.x = THREE.MathUtils.degToRad(12);
    scene.add(globeGroup);

    const GLOBE_RADIUS = 2.18;

    // 1a. Subtle Translucent Atmospheric Core Glow (lets light-blue tech lines shine through)
    const coreSphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 0.96, 36, 28);
    const coreSphereMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPos)), 0.0), 2.4);
          vec3 innerCol = vec3(0.08, 0.34, 0.82);
          vec3 rimCol = vec3(0.32, 0.80, 1.0);
          vec3 col = mix(innerCol, rimCol, fresnel);
          float alpha = 0.04 + fresnel * 0.30;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const coreSphere = new THREE.Mesh(coreSphereGeo, coreSphereMat);
    globeGroup.add(coreSphere);
    disposables.push(coreSphereGeo, coreSphereMat);

    // 1b. Crisp Holographic Latitude & Longitude Meridian Grid
    const gridPositions: number[] = [];
    const latStep = 22.5;
    const lonSegs = 64;
    for (let lat = -67.5; lat <= 67.5; lat += latStep) {
      const phi = THREE.MathUtils.degToRad(90 - lat);
      const y = GLOBE_RADIUS * Math.cos(phi);
      const r = GLOBE_RADIUS * Math.sin(phi);
      for (let i = 0; i < lonSegs; i++) {
        const a1 = (i / lonSegs) * Math.PI * 2;
        const a2 = ((i + 1) / lonSegs) * Math.PI * 2;
        gridPositions.push(
          r * Math.cos(a1),
          y,
          r * Math.sin(a1),
          r * Math.cos(a2),
          y,
          r * Math.sin(a2)
        );
      }
    }
    const meridians = 16;
    const latSegs = 48;
    for (let m = 0; m < meridians; m++) {
      const theta = (m / meridians) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      for (let i = 0; i < latSegs; i++) {
        const p1 = (i / latSegs) * Math.PI;
        const p2 = ((i + 1) / latSegs) * Math.PI;
        gridPositions.push(
          GLOBE_RADIUS * Math.sin(p1) * cosT,
          GLOBE_RADIUS * Math.cos(p1),
          GLOBE_RADIUS * Math.sin(p1) * sinT,
          GLOBE_RADIUS * Math.sin(p2) * cosT,
          GLOBE_RADIUS * Math.cos(p2),
          GLOBE_RADIUS * Math.sin(p2) * sinT
        );
      }
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPositions, 3));
    const gridMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2,
    });
    const globeGrid = new THREE.LineSegments(gridGeo, gridMat);
    globeGroup.add(globeGrid);
    disposables.push(gridGeo, gridMat);

    // 1c. Luminous Fibonacci Surface Nodes (Iconic Dotted Digital Earth — tuned for fast Frame 1 on mobile)
    const isNarrowViewport = width < 768;
    const dotCount = isSoftwareGl ? 320 : isNarrowViewport ? 420 : 620;
    const dotGeo = new THREE.SphereGeometry(0.022, 6, 6);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.62,
    });
    const globeDots = new THREE.InstancedMesh(dotGeo, dotMat, dotCount);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < dotCount; i++) {
      const y = 1 - (i / (dotCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      // Subtle continent-like density clustering via harmonic wave
      const cluster =
        Math.sin(x * 3.1 + z * 2.4) * Math.cos(y * 3.2 - x * 1.8) +
        0.4 * Math.sin(z * 5.0 + y * 2.7);
      const scale = cluster > -0.15 ? 1.15 : 0.48;

      _dummy.position.set(x * (GLOBE_RADIUS + 0.015), y * (GLOBE_RADIUS + 0.015), z * (GLOBE_RADIUS + 0.015));
      _dummy.scale.setScalar(scale);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      globeDots.setMatrixAt(i, _dummy.matrix);
    }
    globeDots.computeBoundingSphere();
    globeGroup.add(globeDots);
    disposables.push(dotGeo, dotMat);

    // 1d. Global Tech Hubs & Curved 3D Fiber-Optic Data Arcs with Live Data Packets
    const hubCoords: [number, number][] = [
      [15.4, 44.2],   // Middle East / Arabian Peninsula Hub
      [25.2, 55.3],   // Gulf Tech Hub
      [30.0, 31.2],   // North Africa Hub
      [51.5, -0.1],   // Europe West Hub
      [40.7, -74.0],  // Americas East Hub
      [37.7, -122.4], // Silicon Valley Hub
      [35.7, 139.7],  // Tokyo Hub
      [1.3, 103.8],   // Singapore Hub
      [-33.8, 151.2], // Sydney Hub
      [48.8, 2.3],    // Central Europe Hub
      [-23.5, -46.6], // South America Hub
      [19.0, 72.8],   // South Asia Hub
    ];

    const hubVecs = hubCoords.map(([lat, lon]) => latLonToVec3(lat, lon, GLOBE_RADIUS + 0.03));

    // Glowing hub nodes on globe surface
    const hubGeo = new THREE.SphereGeometry(0.052, 10, 10);
    const hubMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.82,
    });
    const hubMesh = new THREE.InstancedMesh(hubGeo, hubMat, hubVecs.length);
    hubVecs.forEach((v, i) => {
      _dummy.position.copy(v);
      _dummy.scale.setScalar(1);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      hubMesh.setMatrixAt(i, _dummy.matrix);
    });
    hubMesh.computeBoundingSphere();
    globeGroup.add(hubMesh);
    disposables.push(hubGeo, hubMat);

    // Build curved 3D fiber-optic network arcs between hubs
    const arcPairs: [number, number][] = [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 7],
      [1, 11],
      [2, 9],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [3, 10],
      [9, 1],
      [11, 6],
    ];

    const arcCurves: THREE.QuadraticBezierCurve3[] = [];
    const arcLinePoints: number[] = [];

    arcPairs.forEach(([aIdx, bIdx]) => {
      const start = hubVecs[aIdx];
      const end = hubVecs[bIdx];
      const dist = start.distanceTo(end);
      _mid.copy(start).add(end).multiplyScalar(0.5);
      const lift = GLOBE_RADIUS + 0.36 + dist * 0.22;
      _mid.normalize().multiplyScalar(lift);

      const curve = new THREE.QuadraticBezierCurve3(start.clone(), _mid.clone(), end.clone());
      arcCurves.push(curve);

      const pts = curve.getPoints(28);
      for (let j = 0; j < pts.length - 1; j++) {
        arcLinePoints.push(
          pts[j].x,
          pts[j].y,
          pts[j].z,
          pts[j + 1].x,
          pts[j + 1].y,
          pts[j + 1].z
        );
      }
    });

    const arcLinesGeo = new THREE.BufferGeometry();
    arcLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcLinePoints, 3));
    const arcLinesMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
    });
    const arcLines = new THREE.LineSegments(arcLinesGeo, arcLinesMat);
    globeGroup.add(arcLines);
    disposables.push(arcLinesGeo, arcLinesMat);

    // Animated Luminous Data Packets traveling along the fiber-optic arcs
    const packetsPerArc = 2;
    const totalPackets = arcCurves.length * packetsPerArc;
    const packetGeo = new THREE.SphereGeometry(0.038, 8, 8);
    const packetMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.82,
    });
    const dataPackets = new THREE.InstancedMesh(packetGeo, packetMat, totalPackets);
    const packetMeta = Array.from({ length: totalPackets }, (_, idx) => ({
      curveIndex: Math.floor(idx / packetsPerArc),
      offset: (idx % packetsPerArc) * 0.5 + (idx * 0.13) % 0.4,
      speed: 0.24 + (idx % 5) * 0.055,
    }));
    globeGroup.add(dataPackets);
    disposables.push(packetGeo, packetMat);

    // 2. Precision Tilted Satellite / Cloud Connectivity Rings
    const ringGroup = new THREE.Group();
    ringGroup.position.copy(globeGroup.position);
    scene.add(ringGroup);

    const outerOrbitGeo = new THREE.TorusGeometry(3.05, 0.016, 12, 128);
    const outerOrbitMat = new THREE.MeshBasicMaterial({
      color: 0x56b4ff,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
    });
    const outerOrbit = new THREE.Mesh(outerOrbitGeo, outerOrbitMat);
    outerOrbit.rotation.set(Math.PI * 0.41, Math.PI * 0.14, 0);
    ringGroup.add(outerOrbit);
    disposables.push(outerOrbitGeo, outerOrbitMat);

    const innerOrbitGeo = new THREE.TorusGeometry(2.62, 0.012, 12, 112);
    const innerOrbitMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
    });
    const innerOrbit = new THREE.Mesh(innerOrbitGeo, innerOrbitMat);
    innerOrbit.rotation.set(-Math.PI * 0.34, Math.PI * 0.22, Math.PI * 0.08);
    ringGroup.add(innerOrbit);
    disposables.push(innerOrbitGeo, innerOrbitMat);

    // 14 Orbiting Cloud/Satellite Telemetry Nodes on Outer Ring
    const satCount = 14;
    const satGeo = new THREE.OctahedronGeometry(0.055, 0);
    const satMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.9,
    });
    const satellites = new THREE.InstancedMesh(satGeo, satMat, satCount);
    for (let i = 0; i < satCount; i++) {
      const angle = (i / satCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(angle) * 3.05, Math.sin(angle) * 3.05, 0);
      _dummy.scale.setScalar(i % 2 === 0 ? 1.1 : 0.72);
      _dummy.rotation.set(angle, angle * 0.5, 0);
      _dummy.updateMatrix();
      satellites.setMatrixAt(i, _dummy.matrix);
    }
    satellites.computeBoundingSphere();
    outerOrbit.add(satellites);
    disposables.push(satGeo, satMat);

    // 3. Full-Viewport Floating Neural / Digital Network Constellation (Nodes + Live Synaptic Links)
    const nodeCount = isSoftwareGl ? 38 : 64;
    const nodeGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.82,
    });
    const networkNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const nodeBase = Array.from({ length: nodeCount }, (_, i) => ({
      x: (Math.sin(i * 2.13) * 0.5 + 0.5) * 15.6 - 7.8,
      y: Math.cos(i * 1.79) * 4.5,
      z: -3.2 + ((i % 7) - 3) * 0.75,
      speed: 0.24 + (i % 5) * 0.06,
      scale: 0.65 + (i % 4) * 0.25,
    }));
    const nodeCurr = nodeBase.map((n) => new THREE.Vector3(n.x, n.y, n.z));
    networkNodes.frustumCulled = false;
    scene.add(networkNodes);
    disposables.push(nodeGeo, nodeMat);

    // Pre-allocated dynamic synaptic line buffer (zero GC per frame)
    const maxLinks = 140;
    const linkPositions = new Float32Array(maxLinks * 6);
    const linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute('position', new THREE.BufferAttribute(linkPositions, 3));
    linkGeo.setDrawRange(0, 0);
    const linkMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
    });
    const networkLinks = new THREE.LineSegments(linkGeo, linkMat);
    networkLinks.frustumCulled = false;
    scene.add(networkLinks);
    disposables.push(linkGeo, linkMat);

    // 4. Subtle Sweeping Quantum Data Horizon Wave (Brand Light-Blue + Electric Cobalt)
    const waveUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
    };
    const waveGeo = new THREE.PlaneGeometry(30, 16, 60, 32);
    const waveMat = new THREE.ShaderMaterial({
      uniforms: waveUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uScroll;
        varying vec2 vUv;
        varying float vCrest;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float w1 = sin(pos.x * 0.32 + uTime * 0.5 + uPointer.x * 0.4) * 0.72;
          float w2 = cos(pos.y * 0.46 - uTime * 0.38 + uPointer.y * 0.32) * 0.48;
          float w3 = sin((pos.x * 0.22 - pos.y * 0.34) + uTime * 0.32) * (0.4 + uScroll * 0.25);
          pos.z += w1 + w2 + w3;
          vCrest = w1 + w2;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying float vCrest;
        void main() {
          float distCenter = length((vUv - vec2(0.5, 0.52)) * vec2(1.15, 1.3));
          float halo = exp(-distCenter * distCenter * 1.4);
          float band = smoothstep(-0.85, 0.95, vCrest);
          vec3 cobalt = vec3(0.08, 0.38, 0.94);
          vec3 skyBlue = vec3(0.28, 0.80, 1.0);
          vec3 col = mix(cobalt, skyBlue, band * 0.75);
          float edgeFade = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x) *
                           smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
          float alpha = edgeFade * halo * (0.09 + band * 0.13);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.set(0, -1.25, -4.6);
    waveMesh.rotation.x = -0.34;
    scene.add(waveMesh);
    disposables.push(waveGeo, waveMat);

    const onPointerMove = (ev: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = ((ev.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.y = ((ev.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onScroll = () => {
      const maxH = Math.max(window.innerHeight, 1);
      scrollProgressRef.current = THREE.MathUtils.clamp(window.scrollY / maxH, 0, 1);
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth || 1280;
      const h = container.clientHeight || window.innerHeight || 720;
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 9.4 : 8.4;
      const responsiveScale = w < 640 ? 0.84 : w < 1024 ? 0.94 : 1.06;
      globeGroup.scale.setScalar(responsiveScale);
      ringGroup.scale.setScalar(responsiveScale);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    onResize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    observer.observe(container);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let firstFrameSignaled = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!isVisibleRef.current || contextLost) {
        timeoutId = window.setTimeout(tick, 180);
        return;
      }

      const dirSign = isRtlRef.current ? -1 : 1;

      // Rotate Holographic Digital Globe continuously
      globeGroup.rotation.y += delta * 0.22 * dirSign;
      const targetY = 0.05 + Math.sin(elapsed * 0.65) * 0.1 - scrollProgressRef.current * 0.6;
      globeGroup.position.y = THREE.MathUtils.damp(globeGroup.position.y, targetY, 3.2, delta);
      ringGroup.position.y = globeGroup.position.y;

      // Subtle tilt response to pointer
      ringGroup.rotation.y = THREE.MathUtils.damp(
        ringGroup.rotation.y,
        pointerRef.current.x * 0.24,
        3.0,
        delta
      );
      ringGroup.rotation.x = THREE.MathUtils.damp(
        ringGroup.rotation.x,
        pointerRef.current.y * 0.16,
        3.0,
        delta
      );

      // Orbit Satellite Telemetry Rings
      outerOrbit.rotation.z += delta * 0.16 * dirSign;
      innerOrbit.rotation.z -= delta * 0.24 * dirSign;

      // Pulse Hub Beacons
      const hubPulse = 1 + Math.sin(elapsed * 2.4) * 0.18;
      for (let i = 0; i < hubVecs.length; i++) {
        _dummy.position.copy(hubVecs[i]);
        _dummy.scale.setScalar(hubPulse * (0.85 + (i % 3) * 0.12));
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        hubMesh.setMatrixAt(i, _dummy.matrix);
      }
      hubMesh.instanceMatrix.needsUpdate = true;

      // Animate Glowing Data Packets racing across Fiber-Optic Arcs
      for (let i = 0; i < totalPackets; i++) {
        const meta = packetMeta[i];
        const t = (elapsed * meta.speed + meta.offset) % 1;
        arcCurves[meta.curveIndex].getPoint(t, _vecA);
        const arcPulse = Math.sin(t * Math.PI);
        _dummy.position.copy(_vecA);
        _dummy.scale.setScalar(0.55 + arcPulse * 0.75);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        dataPackets.setMatrixAt(i, _dummy.matrix);
      }
      dataPackets.instanceMatrix.needsUpdate = true;

      // Update Floating Neural Constellation Nodes & Dynamic Synaptic Links
      for (let i = 0; i < nodeCount; i++) {
        const n = nodeBase[i];
        const nx = n.x + Math.sin(elapsed * n.speed + i) * 0.34 + pointerRef.current.x * 0.2;
        const ny = n.y + Math.cos(elapsed * n.speed * 0.85 + i) * 0.26 - pointerRef.current.y * 0.14;
        const nz = n.z;
        nodeCurr[i].set(nx, ny, nz);
        _dummy.position.set(nx, ny, nz);
        _dummy.scale.setScalar(n.scale);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        networkNodes.setMatrixAt(i, _dummy.matrix);
      }
      networkNodes.instanceMatrix.needsUpdate = true;

      let linkIdx = 0;
      const thresholdSq = 3.05 * 3.05;
      for (let i = 0; i < nodeCount && linkIdx < maxLinks; i++) {
        _vecA.copy(nodeCurr[i]);
        for (let j = i + 1; j < nodeCount && linkIdx < maxLinks; j++) {
          _vecB.copy(nodeCurr[j]);
          if (_vecA.distanceToSquared(_vecB) < thresholdSq) {
            const base = linkIdx * 6;
            linkPositions[base] = _vecA.x;
            linkPositions[base + 1] = _vecA.y;
            linkPositions[base + 2] = _vecA.z;
            linkPositions[base + 3] = _vecB.x;
            linkPositions[base + 4] = _vecB.y;
            linkPositions[base + 5] = _vecB.z;
            linkIdx++;
          }
        }
      }
      linkGeo.setDrawRange(0, linkIdx * 2);
      (linkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

      // Update Quantum Data Horizon Wave
      waveUniforms.uTime.value = elapsed;
      waveUniforms.uScroll.value = scrollProgressRef.current;
      waveUniforms.uPointer.value.x = THREE.MathUtils.damp(
        waveUniforms.uPointer.value.x,
        pointerRef.current.x,
        3.0,
        delta
      );
      waveUniforms.uPointer.value.y = THREE.MathUtils.damp(
        waveUniforms.uPointer.value.y,
        pointerRef.current.y,
        3.0,
        delta
      );

      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        pointerRef.current.x * 0.3,
        3.0,
        delta
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        0.25 - pointerRef.current.y * 0.18,
        3.0,
        delta
      );
      camera.lookAt(0, 0, -1.6);

      renderer.render(scene, camera);
      if (!firstFrameSignaled) {
        firstFrameSignaled = true;
        onReadyRef.current?.();
      }
      if (isSoftwareGl) afterDraw(tick);
      else rafId = window.requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.clearTimeout(contextLostTimer);
      resizeObserver?.disconnect();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
    />
  );
};

export default HeroEmblem3D;
