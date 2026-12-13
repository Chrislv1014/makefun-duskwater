// Duskwater — hand-drawn vector fish. One function, eight silhouettes:
// deep-bodied plates, long torpedoes, a whiskered catfish, a ribbon eel,
// and two that carry their own light. Drawn facing right, centred on 0,0;
// size is the body length in pixels before the caller's transform.

function bodyPath(ctx, len, depth, shape) {
  const l = len / 2;
  const d = depth / 2;
  ctx.beginPath();
  if (shape === 'eel') {
    // A swimming ribbon: the spine itself waves, tail to nose.
    const wave = (x) => Math.sin((x / len) * Math.PI * 2.2) * depth * 0.34;
    ctx.moveTo(-l, wave(-l));
    for (let x = -l; x <= l; x += 6) ctx.lineTo(x, wave(x) - d * (1 - Math.abs(x) / l * 0.55));
    for (let x = l; x >= -l; x -= 6) ctx.lineTo(x, wave(x) + d * (1 - Math.abs(x) / l * 0.55));
    ctx.closePath();
    return;
  }
  const nose = shape === 'long' ? 0.16 : 0.34;   // how blunt the head is
  ctx.moveTo(l, 0);
  ctx.bezierCurveTo(l * (1 - nose), -d * 1.05, l * 0.1, -d, -l * 0.72, -d * 0.34);
  ctx.bezierCurveTo(-l * 0.86, -d * 0.12, -l * 0.86, d * 0.12, -l * 0.72, d * 0.34);
  ctx.bezierCurveTo(l * 0.1, d, l * (1 - nose), d * 1.05, l, 0);
  ctx.closePath();
}

function tail(ctx, len, depth, sp, wag) {
  const l = len / 2;
  const spread = depth * (sp.shape === 'long' ? 0.62 : 0.85);
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-l * 0.78, 0);
  ctx.quadraticCurveTo(-l * 1.08, -spread + wag, -l * 1.22, -spread * 1.12 + wag);
  ctx.quadraticCurveTo(-l * 1.02, wag * 0.4, -l * 1.22, spread * 1.12 + wag);
  ctx.quadraticCurveTo(-l * 1.08, spread + wag, -l * 0.78, 0);
  ctx.fill();
}

function fins(ctx, len, depth, sp, wag) {
  const l = len / 2;
  ctx.fillStyle = sp.fin;
  // Dorsal fin along the back.
  ctx.beginPath();
  ctx.moveTo(-l * 0.42, -depth * 0.36);
  ctx.quadraticCurveTo(0, -depth * 0.78, l * 0.34, -depth * 0.4);
  ctx.quadraticCurveTo(0, -depth * 0.5, -l * 0.42, -depth * 0.36);
  ctx.fill();
  // Pectoral fin, paddling.
  ctx.save();
  ctx.translate(l * 0.34, depth * 0.14);
  ctx.rotate(0.7 + wag * 0.02);
  ctx.beginPath();
  ctx.ellipse(0, depth * 0.22, len * 0.07, depth * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFish(ctx, sp, x, y, len, opts = {}) {
  const { flip = false, rot = 0, t = 0, alpha = 1, silhouette = false } = opts;
  const depthRatio = { deep: 0.46, long: 0.24, catfish: 0.34, eel: 0.16 }[sp.shape] || 0.4;
  const depth = len * depthRatio;
  const wag = Math.sin(t * 7 + x * 0.01) * len * 0.045;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;

  if (sp.glow && !silhouette) {
    const halo = ctx.createRadialGradient(0, 0, len * 0.1, 0, 0, len * 0.95);
    halo.addColorStop(0, sp.glow + '55');
    halo.addColorStop(1, sp.glow + '00');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.95, 0, Math.PI * 2); ctx.fill();
  }

  const body = silhouette ? '#101820' : sp.body;
  const belly = silhouette ? '#101820' : sp.belly;
  const finSp = silhouette ? { ...sp, fin: '#101820' } : sp;

  if (sp.shape !== 'eel') tail(ctx, len, depth, finSp, wag);
  fins(ctx, len, depth, finSp, wag);

  // Body with a belly gradient, clipped so markings stay inside.
  bodyPath(ctx, len, depth, sp.shape);
  const grad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.save();
  bodyPath(ctx, len, depth, sp.shape);
  ctx.clip();

  if (!silhouette && sp.stripes) {
    ctx.fillStyle = 'rgba(38,52,30,0.55)';
    for (let i = 0; i < 5; i++) {
      const sx = len * (0.28 - i * 0.17);
      ctx.save(); ctx.translate(sx, 0); ctx.rotate(0.22);
      ctx.fillRect(-len * 0.035, -depth * 0.6, len * 0.07, depth * 1.2);
      ctx.restore();
    }
  }
  if (!silhouette && sp.spots2) {
    ctx.fillStyle = sp.spots2;
    // Deterministic speckle: same trout every frame, no shimmer.
    let seed = 17;
    for (let i = 0; i < 26; i++) {
      seed = (seed * 73 + 41) % 997;
      const px = (seed / 997 - 0.5) * len * 0.92;
      seed = (seed * 73 + 41) % 997;
      const py = (seed / 997 - 0.5) * depth * 0.85;
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, len * 0.016), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (!silhouette) {
    // Scale sheen: three soft arcs catching the evening.
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(len * (0.16 - i * 0.2), 0, depth * 0.42, -1.1, 1.1);
      ctx.stroke();
    }
    // Gill curve.
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, depth * 0.44, -1.25, 1.25);
    ctx.stroke();
  }
  ctx.restore();

  if (sp.shape === 'catfish') {
    // Four whiskers tasting ahead of the mouth.
    ctx.strokeStyle = silhouette ? '#101820' : 'rgba(230,235,240,0.85)';
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    ctx.lineCap = 'round';
    for (const [dy, bend] of [[-0.1, -0.34], [-0.02, -0.12], [0.06, 0.16], [0.14, 0.4]]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.47, depth * dy);
      ctx.quadraticCurveTo(len * 0.66, depth * (dy + bend * 0.4), len * 0.8, depth * (dy + bend));
      ctx.stroke();
    }
  }
  if (sp.id === 'eel' && !silhouette) {
    // The little lamp it is named for, bright at the head.
    const lamp = ctx.createRadialGradient(len * 0.42, 0, 1, len * 0.42, 0, len * 0.2);
    lamp.addColorStop(0, 'rgba(190,255,230,0.95)');
    lamp.addColorStop(1, 'rgba(125,255,212,0)');
    ctx.fillStyle = lamp;
    ctx.beginPath(); ctx.arc(len * 0.42, 0, len * 0.2, 0, Math.PI * 2); ctx.fill();
  }

  // Eye and mouth last, so they read at any size.
  ctx.fillStyle = silhouette ? '#0a0f14' : sp.eye;
  ctx.beginPath();
  ctx.arc(len * 0.37, -depth * 0.14, Math.max(1.6, len * 0.028), 0, Math.PI * 2);
  ctx.fill();
  if (!silhouette) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(len * 0.38, -depth * 0.17, Math.max(0.7, len * 0.011), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = silhouette ? '#0a0f14' : 'rgba(0,0,0,0.4)';
  ctx.lineWidth = Math.max(1, len * 0.011);
  ctx.beginPath();
  ctx.moveTo(len * 0.5, depth * 0.05);
  ctx.quadraticCurveTo(len * 0.44, depth * 0.12, len * 0.38, depth * 0.1);
  ctx.stroke();

  ctx.restore();
}

