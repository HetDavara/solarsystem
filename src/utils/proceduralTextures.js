import * as THREE from 'three';

const textureCache = new Map();

// Deterministic pseudo-random generator for reproducible planet surfaces
function mulberry32(seed) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Simple 2D value noise with smoothstep for organic terrain & clouds
function createNoise2D(seed = 42) {
  const rand = mulberry32(seed);
  const size = 64;
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();

  const sample = (x, y) => {
    const xi = ((Math.floor(x) % size) + size) % size;
    const yi = ((Math.floor(y) % size) + size) % size;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);

    const x1 = (xi + 1) % size;
    const y1 = (yi + 1) % size;

    const a = grid[yi * size + xi];
    const b = grid[yi * size + x1];
    const c = grid[y1 * size + xi];
    const d = grid[y1 * size + x1];

    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  return (x, y, octaves = 4) => {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += sample(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  };
}

function makeCanvas(width = 1024, height = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawCraters(ctx, width, height, count, seed, minR = 3, maxR = 28, darkAlpha = 0.35) {
  const rand = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = (0.08 + rand() * 0.84) * height;
    const r = minR + Math.pow(rand(), 2) * (maxR - minR);

    // Outer rim highlight
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.08 + rand() * 0.1})`;
    ctx.fill();

    // Inner shadow bowl
    ctx.beginPath();
    ctx.arc(x + r * 0.08, y + r * 0.08, r * 0.82, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(15, 15, 20, ${darkAlpha * (0.4 + rand() * 0.6)})`;
    ctx.fill();
  }
}

function createMercuryTextures() {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: bumpCanvas, ctx: bumpCtx } = makeCanvas(w, h);
  const noise = createNoise2D(101);

  const img = ctx.createImageData(w, h);
  const bumpImg = bumpCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = noise((x / w) * 14, (y / h) * 7, 5);
      const fine = noise((x / w) * 42, (y / h) * 21, 3);
      const v = Math.floor(85 + n * 75 + fine * 28);
      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, v + 6);
      img.data[idx + 1] = Math.min(255, v + 2);
      img.data[idx + 2] = Math.min(255, v - 4);
      img.data[idx + 3] = 255;

      const bv = Math.floor(n * 180 + fine * 75);
      bumpImg.data[idx] = bv;
      bumpImg.data[idx + 1] = bv;
      bumpImg.data[idx + 2] = bv;
      bumpImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  drawCraters(ctx, w, h, 260, 102, 2, 34, 0.42);
  drawCraters(bumpCtx, w, h, 260, 102, 2, 34, 0.65);

  return {
    map: toTexture(canvas, true),
    bumpMap: toTexture(bumpCanvas, false),
  };
}

function createVenusTextures() {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: cloudCanvas, ctx: cloudCtx } = makeCanvas(w, h);
  const noise = createNoise2D(202);
  const cloudNoise = createNoise2D(203);
  const img = ctx.createImageData(w, h);
  const cImg = cloudCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const lat = Math.abs(ny - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const swirl = noise(nx * 6 + Math.sin(ny * 8) * 0.4, ny * 10, 5);
      const band = Math.sin(ny * 18 + swirl * 4.5) * 0.5 + 0.5;
      const t = band * 0.45 + swirl * 0.55 - lat * 0.12;

      const r = Math.floor(195 + t * 55);
      const g = Math.floor(145 + t * 65);
      const b = Math.floor(72 + t * 48);

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.max(0, r));
      img.data[idx + 1] = Math.min(255, Math.max(0, g));
      img.data[idx + 2] = Math.min(255, Math.max(0, b));
      img.data[idx + 3] = 255;

      // Super-rotating sulfuric cloud veil
      const cVal = cloudNoise(nx * 9 + Math.cos(ny * 10) * 0.5, ny * 12, 4);
      const cAlpha = cVal > 0.44 ? Math.min(180, Math.floor((cVal - 0.44) * 320)) : 0;
      cImg.data[idx] = 252;
      cImg.data[idx + 1] = 228;
      cImg.data[idx + 2] = 168;
      cImg.data[idx + 3] = cAlpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  cloudCtx.putImageData(cImg, 0, 0);

  return {
    map: toTexture(canvas, true),
    bumpMap: toTexture(canvas, false),
    cloudMap: toTexture(cloudCanvas, true),
  };
}

function createEarthTextures() {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: bumpCanvas, ctx: bumpCtx } = makeCanvas(w, h);
  const { canvas: roughCanvas, ctx: roughCtx } = makeCanvas(w, h);
  const { canvas: nightCanvas, ctx: nightCtx } = makeCanvas(w, h);
  const { canvas: cloudCanvas, ctx: cloudCtx } = makeCanvas(w, h);

  const noise = createNoise2D(303);
  const detailNoise = createNoise2D(304);
  const cloudNoise = createNoise2D(305);

  const img = ctx.createImageData(w, h);
  const bumpImg = bumpCtx.createImageData(w, h);
  const roughImg = roughCtx.createImageData(w, h);
  const nightImg = nightCtx.createImageData(w, h);
  const cloudImg = cloudCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const polar = Math.abs(ny - 0.5) * 2; // 0 equator -> 1 poles
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const continent = noise(nx * 5.2, ny * 3.1, 6);
      const ridge = detailNoise(nx * 18, ny * 10, 4);
      const elevation = continent * 0.78 + ridge * 0.22;
      const idx = (y * w + x) * 4;

      const isIce = polar > 0.87 + (ridge - 0.5) * 0.08;
      const isLand = elevation > 0.515;

      if (isIce) {
        img.data[idx] = 238;
        img.data[idx + 1] = 245;
        img.data[idx + 2] = 252;
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = 160;
        roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = 175;
      } else if (isLand) {
        const landH = (elevation - 0.515) / 0.485;
        const arid = detailNoise(nx * 9 + 4, ny * 6 + 2, 3);
        let r, g, b;
        if (landH > 0.52) {
          // Mountain peaks
          r = 145 + landH * 65;
          g = 138 + landH * 60;
          b = 132 + landH * 60;
        } else if (arid > 0.58 && polar < 0.48) {
          // Deserts
          r = 188 + arid * 30;
          g = 158 + arid * 20;
          b = 104 + arid * 12;
        } else {
          // Forests & grasslands
          r = 38 + landH * 60;
          g = 98 + landH * 65;
          b = 46 + landH * 30;
        }
        img.data[idx] = Math.min(255, r);
        img.data[idx + 1] = Math.min(255, g);
        img.data[idx + 2] = Math.min(255, b);

        const bv = Math.floor(135 + landH * 120);
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = bv;
        roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = 215;

        // City lights on low/mid coastal & temperate land
        if (landH < 0.36 && polar < 0.68 && ridge > 0.66) {
          const cityGlow = Math.min(255, Math.floor((ridge - 0.66) * 750));
          nightImg.data[idx] = cityGlow;
          nightImg.data[idx + 1] = Math.floor(cityGlow * 0.78);
          nightImg.data[idx + 2] = Math.floor(cityGlow * 0.38);
          nightImg.data[idx + 3] = 255;
        } else {
          nightImg.data[idx + 3] = 255;
        }
      } else {
        // Deep & shallow oceans
        const depth = elevation / 0.515;
        const shallow = Math.pow(depth, 4);
        img.data[idx] = Math.floor(8 + shallow * 24);
        img.data[idx + 1] = Math.floor(38 + shallow * 72);
        img.data[idx + 2] = Math.floor(96 + shallow * 85);

        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = 95;
        roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = 55;
        nightImg.data[idx + 3] = 255;
      }
      img.data[idx + 3] = 255;
      bumpImg.data[idx + 3] = 255;
      roughImg.data[idx + 3] = 255;

      // Cloud layer
      const c = cloudNoise(nx * 7.5 + Math.sin(ny * 6) * 0.3, ny * 5.2, 5);
      const cAlpha = c > 0.51 ? Math.min(235, Math.floor((c - 0.51) * 520)) : 0;
      cloudImg.data[idx] = 248;
      cloudImg.data[idx + 1] = 252;
      cloudImg.data[idx + 2] = 255;
      cloudImg.data[idx + 3] = cAlpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  nightCtx.putImageData(nightImg, 0, 0);
  cloudCtx.putImageData(cloudImg, 0, 0);

  return {
    map: toTexture(canvas, true),
    bumpMap: toTexture(bumpCanvas, false),
    roughnessMap: toTexture(roughCanvas, false),
    nightMap: toTexture(nightCanvas, true),
    cloudMap: toTexture(cloudCanvas, true),
  };
}

function createMarsTextures() {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: bumpCanvas, ctx: bumpCtx } = makeCanvas(w, h);
  const noise = createNoise2D(404);
  const img = ctx.createImageData(w, h);
  const bumpImg = bumpCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const polar = Math.abs(ny - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const n = noise((x / w) * 8, ny * 5, 5);
      const fine = noise((x / w) * 24, ny * 14, 3);
      const idx = (y * w + x) * 4;

      if (polar > 0.9 + (fine - 0.5) * 0.06) {
        // Polar ice caps
        img.data[idx] = 242;
        img.data[idx + 1] = 236;
        img.data[idx + 2] = 232;
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = 180;
      } else {
        const basalt = n < 0.44 ? 0.68 : 1.0;
        img.data[idx] = Math.min(255, Math.floor((165 + n * 62) * basalt));
        img.data[idx + 1] = Math.min(255, Math.floor((74 + n * 42) * basalt));
        img.data[idx + 2] = Math.min(255, Math.floor((45 + n * 24) * basalt));
        const bv = Math.floor(n * 170 + fine * 80);
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = bv;
      }
      img.data[idx + 3] = 255;
      bumpImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  drawCraters(ctx, w, h, 140, 405, 3, 24, 0.3);
  drawCraters(bumpCtx, w, h, 140, 405, 3, 24, 0.55);

  // Valles Marineris canyon scar
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 24, 16, 0.55)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.32, h * 0.52);
  ctx.bezierCurveTo(w * 0.38, h * 0.50, w * 0.44, h * 0.54, w * 0.51, h * 0.52);
  ctx.stroke();
  ctx.restore();

  return {
    map: toTexture(canvas, true),
    bumpMap: toTexture(bumpCanvas, false),
  };
}

function createJupiterTextures() {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise2D(505);
  const img = ctx.createImageData(w, h);

  const palette = [
    [224, 198, 166],
    [194, 138, 92],
    [235, 222, 198],
    [164, 96, 60],
    [214, 178, 138],
    [140, 88, 62],
  ];

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const turb = noise(nx * 10, ny * 16, 4) * 0.065;
      const bandCoord = ((ny + turb) * 14) % palette.length;
      const i0 = Math.floor(bandCoord + palette.length) % palette.length;
      const i1 = (i0 + 1) % palette.length;
      const f = bandCoord - Math.floor(bandCoord);
      const smoothF = f * f * (3 - 2 * f);

      let r = palette[i0][0] * (1 - smoothF) + palette[i1][0] * smoothF;
      let g = palette[i0][1] * (1 - smoothF) + palette[i1][1] * smoothF;
      let b = palette[i0][2] * (1 - smoothF) + palette[i1][2] * smoothF;

      // Great Red Spot around ny = 0.62, nx = 0.38
      const dx = (nx - 0.38) * 1.9;
      const dy = (ny - 0.62) * 4.2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.22) {
        const spot = Math.pow(1 - dist / 0.22, 1.3);
        const swirl = Math.sin(dist * 34) * 14;
        r = r * (1 - spot) + (205 + swirl) * spot;
        g = g * (1 - spot) + (78 + swirl * 0.5) * spot;
        b = b * (1 - spot) + 52 * spot;
      }

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.max(0, Math.floor(r)));
      img.data[idx + 1] = Math.min(255, Math.max(0, Math.floor(g)));
      img.data[idx + 2] = Math.min(255, Math.max(0, Math.floor(b)));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { map: toTexture(canvas, true) };
}

function createSaturnTextures() {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise2D(606);
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const turb = noise((x / w) * 8, ny * 12, 3) * 0.03;
      const band = Math.sin((ny + turb) * 34) * 0.5 + 0.5;
      const polarDark = 1 - Math.pow(Math.abs(ny - 0.5) * 2, 3) * 0.28;

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.floor((198 + band * 34) * polarDark);
      img.data[idx + 1] = Math.floor((176 + band * 30) * polarDark);
      img.data[idx + 2] = Math.floor((132 + band * 24) * polarDark);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Radial ring texture (u = radial distance from inner to outer)
  const rw = 512;
  const rh = 32;
  const { canvas: ringCanvas, ctx: ringCtx } = makeCanvas(rw, rh);
  const rImg = ringCtx.createImageData(rw, rh);
  const rNoise = createNoise2D(607);

  for (let x = 0; x < rw; x++) {
    const t = x / (rw - 1); // 0 inner -> 1 outer
    let alpha = 0;
    let r = 215;
    let g = 196;
    let b = 158;

    const ripple = rNoise(t * 48, 0.5, 3);

    if (t > 0.05 && t < 0.22) {
      // C Ring (faint, dusky)
      alpha = 0.22 + ripple * 0.14;
      r = 165;
      g = 150;
      b = 128;
    } else if (t >= 0.22 && t < 0.58) {
      // B Ring (bright, dense)
      alpha = 0.72 + ripple * 0.24;
      r = 232;
      g = 214;
      b = 176;
    } else if (t >= 0.58 && t < 0.65) {
      // Cassini Division (dark gap)
      alpha = 0.04;
    } else if (t >= 0.65 && t < 0.91) {
      // A Ring
      alpha = 0.52 + ripple * 0.18;
      if (t > 0.82 && t < 0.84) alpha = 0.08; // Encke Gap
      r = 214;
      g = 198;
      b = 166;
    } else if (t >= 0.94 && t <= 0.97) {
      // F Ring
      alpha = 0.35;
    }

    for (let y = 0; y < rh; y++) {
      const idx = (y * rw + x) * 4;
      rImg.data[idx] = r;
      rImg.data[idx + 1] = g;
      rImg.data[idx + 2] = b;
      rImg.data[idx + 3] = Math.floor(Math.min(1, alpha) * 255);
    }
  }
  ringCtx.putImageData(rImg, 0, 0);

  return {
    map: toTexture(canvas, true),
    ringMap: toTexture(ringCanvas, true),
  };
}

function createUranusTextures() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise2D(707);
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const n = noise((x / w) * 4, ny * 8, 3);
      const band = Math.sin(ny * 14) * 0.5 + 0.5;
      const idx = (y * w + x) * 4;
      img.data[idx] = Math.floor(115 + band * 18 + n * 16);
      img.data[idx + 1] = Math.floor(205 + band * 18 + n * 14);
      img.data[idx + 2] = Math.floor(218 + band * 16 + n * 12);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle ring texture
  const rw = 256;
  const rh = 16;
  const { canvas: ringCanvas, ctx: ringCtx } = makeCanvas(rw, rh);
  const rImg = ringCtx.createImageData(rw, rh);
  for (let x = 0; x < rw; x++) {
    const t = x / (rw - 1);
    const alpha = Math.sin(t * Math.PI * 7) > 0.65 ? 0.28 : 0.05;
    for (let y = 0; y < rh; y++) {
      const idx = (y * rw + x) * 4;
      rImg.data[idx] = 165;
      rImg.data[idx + 1] = 225;
      rImg.data[idx + 2] = 235;
      rImg.data[idx + 3] = Math.floor(alpha * 255);
    }
  }
  ringCtx.putImageData(rImg, 0, 0);

  return {
    map: toTexture(canvas, true),
    ringMap: toTexture(ringCanvas, true),
  };
}

function createNeptuneTextures() {
  const w = 1024;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise2D(808);
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const n = noise(nx * 9, ny * 14, 4);
      const band = Math.sin((ny + n * 0.04) * 22) * 0.5 + 0.5;
      let r = 34 + band * 24 + n * 16;
      let g = 74 + band * 42 + n * 24;
      let b = 185 + band * 48 + n * 20;

      // High-altitude white methane cirrus streaks
      if (n > 0.71 && band > 0.6) {
        const streak = (n - 0.71) * 3.2;
        r += streak * 150;
        g += streak * 140;
        b += streak * 80;
      }

      // Great Dark Spot
      const dx = (nx - 0.56) * 2.1;
      const dy = (ny - 0.58) * 4.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.2) {
        const dark = 1 - dist / 0.2;
        r *= 1 - dark * 0.45;
        g *= 1 - dark * 0.45;
        b *= 1 - dark * 0.3;
      }

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.floor(r));
      img.data[idx + 1] = Math.min(255, Math.floor(g));
      img.data[idx + 2] = Math.min(255, Math.floor(b));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { map: toTexture(canvas, true) };
}

function createMoonTexture() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise2D(909);
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = noise((x / w) * 10, (y / h) * 6, 4);
      const v = Math.floor(110 + n * 95);
      const idx = (y * w + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v + 4;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  drawCraters(ctx, w, h, 90, 910, 2, 20, 0.38);
  return { map: toTexture(canvas, true) };
}

export function getPlanetTextures(id) {
  if (textureCache.has(id)) return textureCache.get(id);

  let result;
  switch (id) {
    case 'mercury':
      result = createMercuryTextures();
      break;
    case 'venus':
      result = createVenusTextures();
      break;
    case 'earth':
      result = createEarthTextures();
      break;
    case 'mars':
      result = createMarsTextures();
      break;
    case 'jupiter':
      result = createJupiterTextures();
      break;
    case 'saturn':
      result = createSaturnTextures();
      break;
    case 'uranus':
      result = createUranusTextures();
      break;
    case 'neptune':
      result = createNeptuneTextures();
      break;
    case 'moon':
      result = createMoonTexture();
      break;
    default:
      result = createMercuryTextures();
  }

  textureCache.set(id, result);
  return result;
}
