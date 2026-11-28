import { useEffect, useRef } from 'react';

/**
 * Quantum Circuit Grid background (Green variant).
 * Matches:
 * - Speed: 0.6x
 * - Grid Density: 1.7x
 * - Signal Count: 14
 * - Node Spawn Rate: 1x
 * - Glow Intensity: 1x
 * - Signal Brightness: 1x
 * - Path Complexity: 1x
 * - Corner Brackets / Anchors: Hidden
 */

const CFG = {
  bgBase: '#020a06',
  cellSize: 40, // ~1.7x grid density
  signalCount: 14,
  speedPxPerSec: 115, // ~0.6x speed
  tailLength: 140,
  nodeSpawnIntervalMs: 1400,
  maxActiveNodes: 6,
  gridLineColor: 'rgba(26, 148, 96, 0.07)',
  traceColors: [
    'rgba(22, 163, 106, 0.10)',
    'rgba(34, 197, 130, 0.14)',
    'rgba(52, 211, 153, 0.18)',
  ],
};

type Point = { x: number; y: number };

type CircuitPath = {
  points: Point[];
  cumLengths: number[];
  totalLength: number;
  colorIndex: number;
};

type Signal = {
  pathIndex: number;
  distance: number;
  speedMultiplier: number;
  tailLength: number;
  brightness: number;
};

type PulseNode = {
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
};

function buildCircuitPaths(cols: number, rows: number, cell: number): CircuitPath[] {
  const paths: CircuitPath[] = [];
  const pathCount = Math.max(24, Math.floor((cols * rows) / 14));

  const dirs: Point[] = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  for (let i = 0; i < pathCount; i++) {
    let gx = Math.floor(Math.random() * (cols + 1));
    let gy = Math.floor(Math.random() * (rows + 1));
    let dirIdx = Math.floor(Math.random() * 4);

    const points: Point[] = [{ x: gx * cell, y: gy * cell }];
    const segments = 4 + Math.floor(Math.random() * 7);

    for (let s = 0; s < segments; s++) {
      const steps = 1 + Math.floor(Math.random() * 5);
      const d = dirs[dirIdx];

      // Occasional 45-degree chamfered corner jog for futuristic PCB look
      if (s > 0 && Math.random() < 0.18) {
        const nextDirIdx = (dirIdx + (Math.random() < 0.5 ? 1 : 3)) % 4;
        const nd = dirs[nextDirIdx];
        gx += d.x + nd.x;
        gy += d.y + nd.y;
        points.push({ x: gx * cell, y: gy * cell });
        dirIdx = nextDirIdx;
      } else {
        gx += d.x * steps;
        gy += d.y * steps;
        points.push({ x: gx * cell, y: gy * cell });
        // Turn 90 degrees
        dirIdx = (dirIdx + (Math.random() < 0.5 ? 1 : 3)) % 4;
      }

      if (gx < -2 || gx > cols + 2 || gy < -2 || gy > rows + 2) break;
    }

    if (points.length < 2) continue;

    const cumLengths: number[] = [0];
    let totalLength = 0;
    for (let p = 1; p < points.length; p++) {
      const len = Math.hypot(points[p].x - points[p - 1].x, points[p].y - points[p - 1].y);
      totalLength += len;
      cumLengths.push(totalLength);
    }

    if (totalLength > cell * 2) {
      paths.push({
        points,
        cumLengths,
        totalLength,
        colorIndex: i % CFG.traceColors.length,
      });
    }
  }

  return paths;
}

function pointAtDistance(path: CircuitPath, dist: number): Point {
  const { points, cumLengths, totalLength } = path;
  if (dist <= 0) return points[0];
  if (dist >= totalLength) return points[points.length - 1];

  for (let i = 1; i < cumLengths.length; i++) {
    if (dist <= cumLengths[i]) {
      const segStart = cumLengths[i - 1];
      const segLen = cumLengths[i] - segStart;
      const t = segLen > 0 ? (dist - segStart) / segLen : 0;
      const a = points[i - 1];
      const b = points[i];
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
    }
  }
  return points[points.length - 1];
}

function getSubPathPoints(path: CircuitPath, startDist: number, endDist: number): Point[] {
  const clampedStart = Math.max(0, startDist);
  const clampedEnd = Math.min(path.totalLength, endDist);
  if (clampedEnd <= clampedStart) return [];

  const result: Point[] = [pointAtDistance(path, clampedStart)];
  for (let i = 1; i < path.cumLengths.length - 1; i++) {
    const d = path.cumLengths[i];
    if (d > clampedStart && d < clampedEnd) {
      result.push(path.points[i]);
    }
  }
  result.push(pointAtDistance(path, clampedEnd));
  return result;
}

export default function QuantumCircuitBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let paths: CircuitPath[] = [];
    let signals: Signal[] = [];
    let nodes: PulseNode[] = [];
    let intersections: Point[] = [];
    let raf = 0;
    let lastTime = performance.now();
    let nodeSpawnTimer = 0;

    // Offscreen canvas for static background + grid + traces
    const staticCanvas = document.createElement('canvas');
    const staticCtx = staticCanvas.getContext('2d');

    const renderStaticLayer = () => {
      if (!staticCtx) return;
      staticCanvas.width = Math.round(W * dpr);
      staticCanvas.height = Math.round(H * dpr);
      staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Base dark emerald fill
      staticCtx.fillStyle = CFG.bgBase;
      staticCtx.fillRect(0, 0, W, H);

      // Subtle ambient emerald radial glows
      const g1 = staticCtx.createRadialGradient(W * 0.28, H * 0.25, 0, W * 0.28, H * 0.25, Math.max(W, H) * 0.6);
      g1.addColorStop(0, 'rgba(12, 74, 46, 0.22)');
      g1.addColorStop(0.55, 'rgba(6, 40, 24, 0.08)');
      g1.addColorStop(1, 'transparent');
      staticCtx.fillStyle = g1;
      staticCtx.fillRect(0, 0, W, H);

      const g2 = staticCtx.createRadialGradient(W * 0.78, H * 0.72, 0, W * 0.78, H * 0.72, Math.max(W, H) * 0.55);
      g2.addColorStop(0, 'rgba(16, 85, 52, 0.16)');
      g2.addColorStop(0.6, 'rgba(5, 32, 20, 0.05)');
      g2.addColorStop(1, 'transparent');
      staticCtx.fillStyle = g2;
      staticCtx.fillRect(0, 0, W, H);

      // Fine orthogonal grid
      staticCtx.strokeStyle = CFG.gridLineColor;
      staticCtx.lineWidth = 1;
      staticCtx.beginPath();
      for (let x = 0; x <= W; x += CFG.cellSize) {
        const px = Math.floor(x) + 0.5;
        staticCtx.moveTo(px, 0);
        staticCtx.lineTo(px, H);
      }
      for (let y = 0; y <= H; y += CFG.cellSize) {
        const py = Math.floor(y) + 0.5;
        staticCtx.moveTo(0, py);
        staticCtx.lineTo(W, py);
      }
      staticCtx.stroke();

      // Circuit traces
      staticCtx.lineCap = 'round';
      staticCtx.lineJoin = 'round';
      for (const path of paths) {
        staticCtx.strokeStyle = CFG.traceColors[path.colorIndex];
        staticCtx.lineWidth = 1.15;
        staticCtx.beginPath();
        staticCtx.moveTo(path.points[0].x, path.points[0].y);
        for (let i = 1; i < path.points.length; i++) {
          staticCtx.lineTo(path.points[i].x, path.points[i].y);
        }
        staticCtx.stroke();

        // Small junction pad at start/end of trace
        const start = path.points[0];
        const end = path.points[path.points.length - 1];
        staticCtx.fillStyle = 'rgba(52, 211, 153, 0.16)';
        staticCtx.beginPath();
        staticCtx.arc(start.x, start.y, 1.8, 0, Math.PI * 2);
        staticCtx.arc(end.x, end.y, 1.8, 0, Math.PI * 2);
        staticCtx.fill();
      }
    };

    const spawnSignal = (randomProgress = false): Signal => {
      const pathIndex = Math.floor(Math.random() * paths.length);
      const path = paths[pathIndex];
      return {
        pathIndex,
        distance: randomProgress ? Math.random() * path.totalLength : -20,
        speedMultiplier: 0.75 + Math.random() * 0.55,
        tailLength: CFG.tailLength * (0.7 + Math.random() * 0.6),
        brightness: 0.7 + Math.random() * 0.3,
      };
    };

    const spawnNode = () => {
      if (intersections.length === 0 || nodes.length >= CFG.maxActiveNodes) return;
      const pt = intersections[Math.floor(Math.random() * intersections.length)];
      nodes.push({
        x: pt.x,
        y: pt.y,
        age: 0,
        duration: 2.4 + Math.random() * 1.8,
        maxRadius: 14 + Math.random() * 14,
      });
    };

    const drawFrame = (dt: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(staticCanvas, 0, 0, W, H);

      if (paths.length === 0) return;

      // Update & draw glowing signals
      for (let i = 0; i < signals.length; i++) {
        const sig = signals[i];
        const path = paths[sig.pathIndex];
        if (!path) continue;

        if (!reduceMotion) {
          sig.distance += CFG.speedPxPerSec * sig.speedMultiplier * dt;
          if (sig.distance - sig.tailLength > path.totalLength) {
            signals[i] = spawnSignal(false);
            continue;
          }
        }

        const headDist = sig.distance;
        const tailDist = headDist - sig.tailLength;
        const segPts = getSubPathPoints(path, tailDist, headDist);
        if (segPts.length < 2) continue;

        const tailPt = segPts[0];
        const headPt = segPts[segPts.length - 1];

        const grad = ctx.createLinearGradient(tailPt.x, tailPt.y, headPt.x, headPt.y);
        grad.addColorStop(0, 'rgba(16, 185, 129, 0)');
        grad.addColorStop(0.55, `rgba(52, 211, 153, ${0.42 * sig.brightness})`);
        grad.addColorStop(0.88, `rgba(167, 243, 208, ${0.85 * sig.brightness})`);
        grad.addColorStop(1, `rgba(236, 253, 245, ${0.98 * sig.brightness})`);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.shadowColor = 'rgba(52, 211, 153, 0.85)';
        ctx.shadowBlur = 12;

        ctx.beginPath();
        ctx.moveTo(segPts[0].x, segPts[0].y);
        for (let p = 1; p < segPts.length; p++) {
          ctx.lineTo(segPts[p].x, segPts[p].y);
        }
        ctx.stroke();

        // Bright head dot
        if (headDist >= 0 && headDist <= path.totalLength) {
          ctx.fillStyle = `rgba(236, 253, 245, ${sig.brightness})`;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(headPt.x, headPt.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Update & draw pulsing diamond/starburst nodes
      if (!reduceMotion) {
        nodeSpawnTimer += dt * 1000;
        if (nodeSpawnTimer >= CFG.nodeSpawnIntervalMs) {
          nodeSpawnTimer = 0;
          spawnNode();
        }
      }

      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        if (!reduceMotion) {
          n.age += dt;
          if (n.age >= n.duration) {
            nodes.splice(i, 1);
            continue;
          }
        }

        const progress = reduceMotion ? 0.5 : n.age / n.duration;
        const alpha = Math.sin(progress * Math.PI); // Smooth fade in and out
        const r = n.maxRadius * (0.65 + 0.35 * alpha);

        ctx.save();
        const rad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r);
        rad.addColorStop(0, `rgba(236, 253, 245, ${0.95 * alpha})`);
        rad.addColorStop(0.25, `rgba(110, 231, 183, ${0.65 * alpha})`);
        rad.addColorStop(0.6, `rgba(16, 185, 129, ${0.18 * alpha})`);
        rad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = rad;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Subtle 4-point star flare
        ctx.fillStyle = `rgba(220, 252, 231, ${0.8 * alpha})`;
        const flare = r * 0.55;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y - flare);
        ctx.quadraticCurveTo(n.x, n.y, n.x + flare, n.y);
        ctx.quadraticCurveTo(n.x, n.y, n.x, n.y + flare);
        ctx.quadraticCurveTo(n.x, n.y, n.x - flare, n.y);
        ctx.quadraticCurveTo(n.x, n.y, n.x, n.y - flare);
        ctx.fill();
        ctx.restore();
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;

      cols = Math.ceil(W / CFG.cellSize);
      rows = Math.ceil(H / CFG.cellSize);
      paths = buildCircuitPaths(cols, rows, CFG.cellSize);

      // Collect unique visible vertices for node spawning
      const seen = new Set<string>();
      intersections = [];
      for (const p of paths) {
        for (const pt of p.points) {
          if (pt.x > 40 && pt.x < W - 40 && pt.y > 40 && pt.y < H - 40) {
            const key = `${pt.x},${pt.y}`;
            if (!seen.has(key)) {
              seen.add(key);
              intersections.push(pt);
            }
          }
        }
      }

      signals = Array.from({ length: CFG.signalCount }, () => spawnSignal(true));
      nodes = [];
      for (let i = 0; i < 3; i++) spawnNode();

      renderStaticLayer();
      drawFrame(0);
    };

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!document.hidden) {
        drawFrame(dt);
      }
      raf = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener('resize', resize);
    if (!reduceMotion) {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="block w-full h-full" />;
}
