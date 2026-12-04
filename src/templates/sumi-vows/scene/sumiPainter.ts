import * as THREE from "three";

export interface SumiWeddingTextures {
  distantHills: THREE.CanvasTexture;
  blossomLeft: THREE.CanvasTexture;
  blossomRight: THREE.CanvasTexture;
  courtyardArch: THREE.CanvasTexture;
  twinCranes: THREE.CanvasTexture;
  festiveLanterns: THREE.CanvasTexture;
  weddingChime: THREE.CanvasTexture;
  dispose: () => void;
}

function createSeededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable for sumi-e painter");
  }
  return [canvas, ctx];
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawBrushStroke(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  width: number,
  color: string,
  alpha: number,
  rand: () => number,
  bristles = 5
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;

  for (let b = 0; b < bristles; b++) {
    const spread = ((b / Math.max(1, bristles - 1)) - 0.5) * width * 0.42;
    ctx.globalAlpha = alpha * (0.42 + rand() * 0.5);
    ctx.lineWidth = Math.max(0.8, width * (0.28 + rand() * 0.48));
    ctx.beginPath();
    ctx.moveTo(points[0][0] + spread, points[0][1] + spread * 0.3);
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const midX = (prev[0] + curr[0]) * 0.5 + (rand() - 0.5) * 2.2;
      const midY = (prev[1] + curr[1]) * 0.5 + (rand() - 0.5) * 2.2;
      ctx.quadraticCurveTo(prev[0] + spread, prev[1] + spread * 0.35, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last[0] + spread, last[1] + spread * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEtchedHatching(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing: number,
  angleRad: number,
  color: string,
  alpha: number,
  rand: () => number
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.0;
  ctx.globalAlpha = alpha;
  ctx.translate(x + w * 0.5, y + h * 0.5);
  ctx.rotate(angleRad);
  const diag = Math.hypot(w, h) * 0.55;
  for (let offset = -diag; offset <= diag; offset += spacing) {
    ctx.beginPath();
    ctx.moveTo(-diag, offset + (rand() - 0.5) * 1.8);
    ctx.lineTo(diag, offset + (rand() - 0.5) * 1.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlossomCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rand: () => number,
  vermilionAccent: boolean
): void {
  ctx.save();
  const petals = 5;
  for (let i = 0; i < petals; i++) {
    const angle = (i / petals) * Math.PI * 2 + rand() * 0.25;
    const px = cx + Math.cos(angle) * radius * 0.58;
    const py = cy + Math.sin(angle) * radius * 0.58;
    ctx.fillStyle = vermilionAccent ? "rgba(184, 59, 40, 0.78)" : "rgba(251, 248, 241, 0.92)";
    ctx.strokeStyle = "rgba(26, 25, 23, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(px, py, radius * 0.48, radius * 0.34, angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = vermilionAccent ? "#FBF8F1" : "#B83B28";
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintDistantHills(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 512);
  const rand = createSeededRandom(201);

  // Layered sunlit sumi-wash mountain ridges
  const layers = [
    { baseY: 365, amp: 85, freq: 0.0045, phase: 0.4, color: "rgba(42, 39, 34, 0.14)" },
    { baseY: 392, amp: 68, freq: 0.0062, phase: 1.8, color: "rgba(32, 30, 26, 0.22)" },
    { baseY: 422, amp: 46, freq: 0.0084, phase: 3.1, color: "rgba(26, 25, 23, 0.34)" },
  ];

  for (const layer of layers) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 512);
    const ridgePts: Array<[number, number]> = [];
    for (let x = 0; x <= 1024; x += 24) {
      const y =
        layer.baseY -
        Math.sin(x * layer.freq + layer.phase) * layer.amp -
        Math.cos(x * layer.freq * 2.1) * (layer.amp * 0.28);
      ctx.lineTo(x, y);
      ridgePts.push([x, y]);
    }
    ctx.lineTo(1024, 512);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, layer.baseY - layer.amp, 0, 512);
    grad.addColorStop(0, layer.color);
    grad.addColorStop(0.78, layer.color);
    grad.addColorStop(1, "rgba(246, 241, 231, 0)");
    ctx.fillStyle = grad;
    ctx.fill();

    // Fine copperplate ridge etching
    ctx.clip();
    drawEtchedHatching(ctx, 0, layer.baseY - layer.amp, 1024, 140, 9, -0.35, "#1A1917", 0.16, rand);
    ctx.restore();

    drawBrushStroke(ctx, ridgePts, 3.2, "#1A1917", 0.38, rand, 3);
  }

  return toTexture(canvas);
}

function paintBlossomBranch(mirrored: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(800, 640);
  const rand = createSeededRandom(mirrored ? 319 : 307);

  ctx.save();
  if (mirrored) {
    ctx.translate(800, 0);
    ctx.scale(-1, 1);
  }

  // Sweeping main calligraphic sumi branch
  const mainBranch: Array<[number, number]> = [
    [-20, 120],
    [120, 175],
    [275, 220],
    [440, 200],
    [595, 255],
    [710, 235],
  ];
  drawBrushStroke(ctx, mainBranch, 16, "#1A1917", 0.82, rand, 6);

  const upperTwig: Array<[number, number]> = [
    [195, 195],
    [295, 125],
    [415, 92],
    [520, 110],
  ];
  drawBrushStroke(ctx, upperTwig, 8, "#1A1917", 0.72, rand, 4);

  const lowerTwig: Array<[number, number]> = [
    [340, 212],
    [435, 305],
    [545, 345],
    [640, 330],
  ];
  drawBrushStroke(ctx, lowerTwig, 7, "#1A1917", 0.68, rand, 4);

  // Delicate ink-wash leaves
  const leafSpots: Array<[number, number, number]> = [
    [160, 160, -0.5],
    [255, 240, 0.6],
    [380, 110, -0.3],
    [480, 215, 0.35],
    [560, 320, 0.5],
    [665, 245, -0.25],
  ];
  for (const [lx, ly, rot] of leafSpots) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = "rgba(42, 39, 34, 0.42)";
    ctx.strokeStyle = "rgba(26, 25, 23, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Joyful cotton-white & vermilion plum blossoms
  const blossoms: Array<[number, number, number, boolean]> = [
    [235, 168, 22, false],
    [322, 118, 26, true],
    [420, 96, 20, false],
    [475, 195, 28, false],
    [535, 238, 22, true],
    [605, 258, 24, false],
    [690, 236, 18, true],
    [455, 315, 22, false],
    [565, 342, 24, true],
  ];
  for (const [bx, by, br, accent] of blossoms) {
    drawBlossomCluster(ctx, bx, by, br, rand, accent);
  }

  ctx.restore();
  return toTexture(canvas);
}

function paintCourtyardArch(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(960, 820);
  const rand = createSeededRandom(419);

  // Hand-etched copperplate garden pavilion arch
  const cx = 480;
  const archR = 290;
  const baseY = 740;
  const springY = 390;

  // Left & right carved pillars with copperplate shading
  for (const px of [cx - archR - 22, cx + archR - 22]) {
    ctx.save();
    ctx.fillStyle = "rgba(246, 241, 231, 0.72)";
    ctx.fillRect(px, springY, 44, baseY - springY);
    ctx.beginPath();
    ctx.rect(px, springY, 44, baseY - springY);
    ctx.clip();
    drawEtchedHatching(ctx, px, springY, 44, baseY - springY, 6, 0.28, "#1A1917", 0.32, rand);
    ctx.restore();

    drawBrushStroke(ctx, [[px, springY], [px, baseY]], 3.2, "#1A1917", 0.85, rand, 3);
    drawBrushStroke(ctx, [[px + 44, springY], [px + 44, baseY]], 3.2, "#1A1917", 0.85, rand, 3);
  }

  // Double semicircular arch ribs
  for (const radius of [archR - 14, archR + 18]) {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 36; i++) {
      const angle = Math.PI + (i / 36) * Math.PI;
      pts.push([cx + Math.cos(angle) * radius, springY + Math.sin(angle) * radius]);
    }
    drawBrushStroke(ctx, pts, 4.2, "#1A1917", 0.86, rand, 4);
  }

  // Hanging celebratory garland & vermilion blossoms along top of arch
  const garlandSpots = [0.22, 0.35, 0.5, 0.65, 0.78];
  for (let i = 0; i < garlandSpots.length; i++) {
    const angle = Math.PI + garlandSpots[i] * Math.PI;
    const gx = cx + Math.cos(angle) * (archR + 2);
    const gy = springY + Math.sin(angle) * (archR + 2);
    drawBlossomCluster(ctx, gx, gy, i === 2 ? 28 : 21, rand, i % 2 === 0);
  }

  return toTexture(canvas);
}

function paintTwinCranes(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(900, 560);
  const rand = createSeededRandom(523);

  const drawCrane = (ox: number, oy: number, scale: number, tilt: number) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    // Graceful sweeping wings in sumi-e ink + copperplate feather hatching
    const upperWing: Array<[number, number]> = [
      [-15, 0],
      [-75, -88],
      [-150, -118],
      [-95, -45],
      [-35, -8],
    ];
    const lowerWing: Array<[number, number]> = [
      [15, 8],
      [95, -52],
      [175, -72],
      [115, -10],
      [35, 16],
    ];

    for (const wing of [upperWing, lowerWing]) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wing[0][0], wing[0][1]);
      for (let i = 1; i < wing.length; i++) {
        ctx.lineTo(wing[i][0], wing[i][1]);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(251, 248, 241, 0.88)";
      ctx.fill();
      ctx.clip();
      drawEtchedHatching(ctx, -180, -130, 360, 180, 6.5, -0.45, "#1A1917", 0.34, rand);
      ctx.restore();
      drawBrushStroke(ctx, wing, 3.4, "#1A1917", 0.86, rand, 3);
    }

    // Neck, head, and celebratory vermilion crown dot
    const bodyNeck: Array<[number, number]> = [
      [-90, 42],
      [-20, 12],
      [55, 2],
      [118, -14],
      [148, -10],
    ];
    drawBrushStroke(ctx, bodyNeck, 7.5, "#1A1917", 0.88, rand, 4);

    // Tail brush plumes
    drawBrushStroke(
      ctx,
      [
        [-80, 38],
        [-138, 64],
        [-172, 72],
      ],
      9,
      "#1A1917",
      0.84,
      rand,
      5
    );

    // Red-crowned crane vermilion crest
    ctx.fillStyle = "#B83B28";
    ctx.beginPath();
    ctx.arc(124, -18, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  drawCrane(310, 260, 1.05, -0.14);
  drawCrane(605, 325, 0.92, -0.06);

  return toTexture(canvas);
}

function paintFestiveLanterns(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(960, 560);
  const rand = createSeededRandom(631);

  const lanterns = [
    { x: 220, y: 210, rx: 46, ry: 60 },
    { x: 480, y: 170, rx: 56, ry: 72 },
    { x: 740, y: 225, rx: 44, ry: 56 },
  ];

  // Curved hanging cord across top
  drawBrushStroke(
    ctx,
    [
      [40, 55],
      [220, 105],
      [480, 82],
      [740, 118],
      [920, 65],
    ],
    2.4,
    "#1A1917",
    0.72,
    rand,
    3
  );

  for (const l of lanterns) {
    drawBrushStroke(ctx, [[l.x, 92], [l.x, l.y - l.ry]], 1.8, "#1A1917", 0.75, rand, 2);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, Math.PI * 2);
    const glow = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, l.ry * 1.15);
    glow.addColorStop(0, "rgba(255, 246, 232, 0.95)");
    glow.addColorStop(0.7, "rgba(242, 224, 202, 0.88)");
    glow.addColorStop(1, "rgba(184, 59, 40, 0.25)");
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.clip();
    drawEtchedHatching(ctx, l.x - l.rx, l.y - l.ry, l.rx * 2, l.ry * 2, 10, 0.0, "#1A1917", 0.14, rand);
    ctx.restore();

    // Lantern outline & caps
    ctx.strokeStyle = "rgba(26, 25, 23, 0.82)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#1A1917";
    ctx.fillRect(l.x - l.rx * 0.44, l.y - l.ry - 6, l.rx * 0.88, 12);
    ctx.fillRect(l.x - l.rx * 0.4, l.y + l.ry - 4, l.rx * 0.8, 10);

    // Vermilion seal stamp on each lantern + flowing silk tassel
    ctx.fillStyle = "#B83B28";
    ctx.fillRect(l.x - 10, l.y - 12, 20, 24);
    ctx.strokeStyle = "#FBF8F1";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(l.x - 7, l.y - 9, 14, 18);

    drawBrushStroke(
      ctx,
      [
        [l.x, l.y + l.ry + 6],
        [l.x + (rand() - 0.5) * 14, l.y + l.ry + 54],
      ],
      4.2,
      "#B83B28",
      0.78,
      rand,
      3
    );
  }

  return toTexture(canvas);
}

function paintWeddingChime(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = createSeededRandom(743);

  const cx = 256;
  const cy = 220;

  // Hanging cord
  drawBrushStroke(ctx, [[cx, 24], [cx, 124]], 2.4, "#1A1917", 0.82, rand, 2);

  // Sculpted fine-press dome wind chime (furin) with copperplate hatching
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 88, Math.PI, 0, false);
  ctx.lineTo(cx + 98, cy + 44);
  ctx.quadraticCurveTo(cx, cy + 64, cx - 98, cy + 44);
  ctx.closePath();
  ctx.fillStyle = "rgba(251, 248, 241, 0.92)";
  ctx.fill();
  ctx.clip();
  drawEtchedHatching(ctx, cx - 100, cy - 92, 200, 150, 6, 0.38, "#1A1917", 0.28, rand);
  ctx.restore();

  ctx.strokeStyle = "#1A1917";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, Math.PI, 0, false);
  ctx.lineTo(cx + 98, cy + 44);
  ctx.quadraticCurveTo(cx, cy + 64, cx - 98, cy + 44);
  ctx.closePath();
  ctx.stroke();

  // Vermilion wish strip (tanzaku) hanging below chime
  ctx.fillStyle = "#B83B28";
  ctx.fillRect(cx - 22, cy + 78, 44, 152);
  ctx.strokeStyle = "#FBF8F1";
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 16, cy + 84, 32, 140);

  drawBrushStroke(ctx, [[cx, cy + 54], [cx, cy + 82]], 2, "#1A1917", 0.85, rand, 2);
  drawBlossomCluster(ctx, cx, cy - 12, 24, rand, true);

  return toTexture(canvas);
}

export function createSumiWeddingTextures(): SumiWeddingTextures {
  const distantHills = paintDistantHills();
  const blossomLeft = paintBlossomBranch(false);
  const blossomRight = paintBlossomBranch(true);
  const courtyardArch = paintCourtyardArch();
  const twinCranes = paintTwinCranes();
  const festiveLanterns = paintFestiveLanterns();
  const weddingChime = paintWeddingChime();

  return {
    distantHills,
    blossomLeft,
    blossomRight,
    courtyardArch,
    twinCranes,
    festiveLanterns,
    weddingChime,
    dispose: () => {
      distantHills.dispose();
      blossomLeft.dispose();
      blossomRight.dispose();
      courtyardArch.dispose();
      twinCranes.dispose();
      festiveLanterns.dispose();
      weddingChime.dispose();
    },
  };
}
