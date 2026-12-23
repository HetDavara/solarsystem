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

// Seamless 3D value noise for equirectangular spherical sampling (zero longitudinal seams)
function createNoise3D(seed = 42) {
  const rand = mulberry32(seed);
  const size = 32;
  const grid = new Float32Array(size * size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();

  const sample = (x, y, z) => {
    const xi = ((Math.floor(x) % size) + size) % size;
    const yi = ((Math.floor(y) % size) + size) % size;
    const zi = ((Math.floor(z) % size) + size) % size;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const zf = z - Math.floor(z);

    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const w = zf * zf * (3 - 2 * zf);

    const x1 = (xi + 1) % size;
    const y1 = (yi + 1) % size;
    const z1 = (zi + 1) % size;

    const idx = (ax, ay, az) => (az * size + ay) * size + ax;

    const c000 = grid[idx(xi, yi, zi)];
    const c100 = grid[idx(x1, yi, zi)];
    const c010 = grid[idx(xi, y1, zi)];
    const c110 = grid[idx(x1, y1, zi)];
    const c001 = grid[idx(xi, yi, z1)];
    const c101 = grid[idx(x1, yi, z1)];
    const c011 = grid[idx(xi, y1, z1)];
    const c111 = grid[idx(x1, y1, z1)];

    const x00 = c000 + (c100 - c000) * u;
    const x10 = c010 + (c110 - c010) * u;
    const x01 = c001 + (c101 - c001) * u;
    const x11 = c011 + (c111 - c011) * u;

    const y0 = x00 + (x10 - x00) * v;
    const y1_ = x01 + (x11 - x01) * v;

    return y0 + (y1_ - y0) * w;
  };

  return (x, y, z, octaves = 4) => {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += sample(x * freq + 17.3, y * freq + 31.7, z * freq + 53.1) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return val / norm;
  };
}

// Convert equirectangular (nx, ny in [0,1]) to 3D unit sphere coordinates
function sphereCoords(nx, ny) {
  const theta = nx * Math.PI * 2;
  const phi = ny * Math.PI;
  const sinPhi = Math.sin(phi);
  return [sinPhi * Math.cos(theta), Math.cos(phi), sinPhi * Math.sin(theta)];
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

function drawCraters(ctx, width, height, count, seed, minR = 2, maxR = 26, darkAlpha = 0.35, rayChance = 0.08) {
  const rand = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = (0.08 + rand() * 0.84) * height;
    const r = minR + Math.pow(rand(), 2.2) * (maxR - minR);

    // Optional bright ejecta rays on fresh craters
    if (rand() < rayChance && r > 6) {
      ctx.save();
      ctx.strokeStyle = 'rgba(220, 218, 212, 0.14)';
      ctx.lineWidth = 1;
      for (let ray = 0; ray < 6; ray++) {
        const a = rand() * Math.PI * 2;
        const len = r * (2.2 + rand() * 2.4);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Outer rim highlight
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(215, 212, 206, ${0.07 + rand() * 0.09})`;
    ctx.fill();

    // Inner shadow bowl
    ctx.beginPath();
    ctx.arc(x + r * 0.07, y + r * 0.07, r * 0.82, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(24, 22, 22, ${darkAlpha * (0.45 + rand() * 0.55)})`;
    ctx.fill();
  }
}

// 1. MERCURY: Dark grey rocky regolith with subtle brown-grey mineral variations & dense craters
function createMercuryTextures(scale = 1) {
  const w = Math.round(1024 * scale);
  const h = Math.round(512 * scale);
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: bumpCanvas, ctx: bumpCtx } = makeCanvas(w, h);
  const noise = createNoise3D(101);
  const detail = createNoise3D(105);

  const img = ctx.createImageData(w, h);
  const bumpImg = bumpCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const [sx, sy, sz] = sphereCoords(x / w, ny);
      const n = noise(sx * 3.4, sy * 3.4, sz * 3.4, 5);
      const fine = detail(sx * 11, sy * 11, sz * 11, 3);
      const warmTint = detail(sx * 2.2 + 5, sy * 2.2, sz * 2.2, 3);

      // Dark grey to mid-grey with subtle brown-grey regolith warmth
      const base = 74 + n * 62 + fine * 24;
      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.floor(base + warmTint * 10));
      img.data[idx + 1] = Math.min(255, Math.floor(base + warmTint * 4));
      img.data[idx + 2] = Math.min(255, Math.floor(base - 4));
      img.data[idx + 3] = 255;

      const bv = Math.floor(n * 175 + fine * 80);
      bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = bv;
      bumpImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  drawCraters(ctx, w, h, 280, 102, 2, 32, 0.42, 0.1);
  drawCraters(bumpCtx, w, h, 280, 102, 2, 32, 0.65, 0);

  return {
    map: toTexture(canvas, true),
    bumpMap: toTexture(bumpCanvas, false),
  };
}

// 2. VENUS: Pale yellowish-white atmosphere with creamy golden clouds & subtle swirling chevrons
function createVenusTextures(scale = 1) {
  const w = Math.round(1024 * scale);
  const h = Math.round(512 * scale);
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: cloudCanvas, ctx: cloudCtx } = makeCanvas(w, h);
  const noise = createNoise3D(202);
  const cloudNoise = createNoise3D(203);
  const img = ctx.createImageData(w, h);
  const cImg = cloudCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const lat = Math.abs(ny - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const [sx, sy, sz] = sphereCoords(x / w, ny);
      const swirl = noise(sx * 2.6, sy * 4.8, sz * 2.6, 5);
      // Subtle Y-shaped / chevron super-rotation cloud bands
      const chevron = Math.sin((ny * 10 + Math.abs(ny - 0.5) * 4.5 + swirl * 2.4) * Math.PI);
      const t = 0.5 + chevron * 0.24 + (swirl - 0.5) * 0.36 - lat * 0.08;

      // Pale yellowish-white to creamy pale gold (never bright orange)
      const r = 216 + t * 28;
      const g = 198 + t * 32;
      const b = 152 + t * 36;

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.max(0, Math.floor(r)));
      img.data[idx + 1] = Math.min(255, Math.max(0, Math.floor(g)));
      img.data[idx + 2] = Math.min(255, Math.max(0, Math.floor(b)));
      img.data[idx + 3] = 255;

      // Pale creamy-ivory upper cloud veil
      const cVal = cloudNoise(sx * 3.8, sy * 6.5, sz * 3.8, 4);
      const cAlpha = cVal > 0.48 ? Math.min(145, Math.floor((cVal - 0.48) * 290)) : 0;
      cImg.data[idx] = 248;
      cImg.data[idx + 1] = 241;
      cImg.data[idx + 2] = 216;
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

// 3. EARTH: Realistic deep blue oceans, green/brown continents, white clouds & polar ice caps
function createEarthTextures(scale = 1) {
  const w = Math.round(1024 * scale);
  const h = Math.round(512 * scale);
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: bumpCanvas, ctx: bumpCtx } = makeCanvas(w, h);
  const { canvas: roughCanvas, ctx: roughCtx } = makeCanvas(w, h);
  const { canvas: nightCanvas, ctx: nightCtx } = makeCanvas(w, h);
  const { canvas: cloudCanvas, ctx: cloudCtx } = makeCanvas(w, h);

  const noise = createNoise3D(303);
  const detailNoise = createNoise3D(304);
  const cloudNoise = createNoise3D(305);

  const img = ctx.createImageData(w, h);
  const bumpImg = bumpCtx.createImageData(w, h);
  const roughImg = roughCtx.createImageData(w, h);
  const nightImg = nightCtx.createImageData(w, h);
  const cloudImg = cloudCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const polar = Math.abs(ny - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const [sx, sy, sz] = sphereCoords(x / w, ny);
      const continent = noise(sx * 2.1, sy * 2.1, sz * 2.1, 6);
      const ridge = detailNoise(sx * 7.5, sy * 7.5, sz * 7.5, 4);
      const elevation = continent * 0.78 + ridge * 0.22;
      const idx = (y * w + x) * 4;

      const isIce = polar > 0.87 + (ridge - 0.5) * 0.08;
      const isLand = elevation > 0.515;

      if (isIce) {
        img.data[idx] = 236;
        img.data[idx + 1] = 243;
        img.data[idx + 2] = 250;
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = 165;
        roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = 185;
      } else if (isLand) {
        const landH = (elevation - 0.515) / 0.485;
        const arid = detailNoise(sx * 3.8 + 4, sy * 3.8 + 2, sz * 3.8, 3);
        let r, g, b;
        if (landH > 0.54) {
          // Rocky highlands & snow-capped peaks
          r = 128 + landH * 65;
          g = 122 + landH * 62;
          b = 114 + landH * 62;
        } else if (arid > 0.55 && polar < 0.52) {
          // Deserts & savannah (Sahara / Arabian / Outback ochre-tan)
          r = 176 + arid * 32;
          g = 148 + arid * 24;
          b = 102 + arid * 16;
        } else {
          // Temperate & tropical forests / grasslands
          r = 42 + landH * 48;
          g = 92 + landH * 52;
          b = 44 + landH * 28;
        }
        img.data[idx] = Math.min(255, Math.floor(r));
        img.data[idx + 1] = Math.min(255, Math.floor(g));
        img.data[idx + 2] = Math.min(255, Math.floor(b));

        const bv = Math.floor(135 + landH * 120);
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = bv;
        roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = 225;

        if (landH < 0.36 && polar < 0.68 && ridge > 0.67) {
          const cityGlow = Math.min(255, Math.floor((ridge - 0.67) * 680));
          nightImg.data[idx] = cityGlow;
          nightImg.data[idx + 1] = Math.floor(cityGlow * 0.78);
          nightImg.data[idx + 2] = Math.floor(cityGlow * 0.38);
          nightImg.data[idx + 3] = 255;
        } else {
          nightImg.data[idx + 3] = 255;
        }
      } else {
        // Deep marine blue oceans + shallow turquoise continental shelves
        const depth = elevation / 0.515;
        const shallow = Math.pow(depth, 4.5);
        img.data[idx] = Math.floor(10 + shallow * 26);
        img.data[idx + 1] = Math.floor(40 + shallow * 68);
        img.data[idx + 2] = Math.floor(92 + shallow * 76);

        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = 95;
        roughImg.data[idx] = roughImg.data[idx + 1] = roughImg.data[idx + 2] = 80;
        nightImg.data[idx + 3] = 255;
      }
      img.data[idx + 3] = 255;
      bumpImg.data[idx + 3] = 255;
      roughImg.data[idx + 3] = 255;

      // Natural white cloud systems
      const c = cloudNoise(sx * 3.4 + Math.sin(ny * 5) * 0.2, sy * 3.6, sz * 3.4, 5);
      const cAlpha = c > 0.52 ? Math.min(225, Math.floor((c - 0.52) * 520)) : 0;
      cloudImg.data[idx] = 248;
      cloudImg.data[idx + 1] = 251;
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

// 4. MARS: Rusty reddish-orange surface, dusty brown regions, dark rocky basalt & polar ice caps
function createMarsTextures(scale = 1) {
  const w = Math.round(1024 * scale);
  const h = Math.round(512 * scale);
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: bumpCanvas, ctx: bumpCtx } = makeCanvas(w, h);
  const noise = createNoise3D(404);
  const detail = createNoise3D(406);
  const img = ctx.createImageData(w, h);
  const bumpImg = bumpCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const polar = Math.abs(ny - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const [sx, sy, sz] = sphereCoords(x / w, ny);
      const n = noise(sx * 2.8, sy * 2.8, sz * 2.8, 5);
      const fine = detail(sx * 9.5, sy * 9.5, sz * 9.5, 3);
      const idx = (y * w + x) * 4;

      if (polar > 0.89 + (fine - 0.5) * 0.06) {
        // Clearly visible polar ice caps
        img.data[idx] = 242;
        img.data[idx + 1] = 238;
        img.data[idx + 2] = 234;
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = 185;
      } else {
        // Dark basaltic regions (Syrtis Major style) vs rusty reddish-orange & dusty ochre
        const isDarkBasalt = n < 0.43;
        const shade = isDarkBasalt ? 0.58 + (n / 0.43) * 0.14 : 1.0;
        const dust = (n - 0.43) * 0.65 + fine * 0.35;
        img.data[idx] = Math.min(255, Math.floor((172 + dust * 52) * shade));
        img.data[idx + 1] = Math.min(255, Math.floor((82 + dust * 42) * shade));
        img.data[idx + 2] = Math.min(255, Math.floor((50 + dust * 26) * shade));

        const bv = Math.floor(n * 165 + fine * 85);
        bumpImg.data[idx] = bumpImg.data[idx + 1] = bumpImg.data[idx + 2] = bv;
      }
      img.data[idx + 3] = 255;
      bumpImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  drawCraters(ctx, w, h, 150, 405, 3, 24, 0.32, 0.02);
  drawCraters(bumpCtx, w, h, 150, 405, 3, 24, 0.58, 0);

  // Valles Marineris canyon scar
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 26, 18, 0.55)';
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

// 5. JUPITER: Cream, beige, tan & reddish-brown atmospheric bands + Great Red Spot
function createJupiterTextures(scale = 1) {
  const w = Math.round(1024 * scale);
  const h = Math.round(512 * scale);
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise3D(505);
  const img = ctx.createImageData(w, h);

  const palette = [
    [232, 222, 202], // Cream zone
    [186, 138, 100], // Tan belt
    [224, 206, 178], // Pale beige zone
    [154, 84, 56],   // Reddish-brown Equatorial Belt
    [214, 186, 152], // Warm cream/tan
    [138, 92, 68],   // Dark ochre-brown belt
  ];

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const polarDark = 1 - Math.pow(Math.abs(ny - 0.5) * 2, 3.2) * 0.34;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const [sx, sy, sz] = sphereCoords(nx, ny);
      const turb = noise(sx * 4.5, sy * 8.0, sz * 4.5, 4) * 0.055;
      const bandCoord = ((ny + turb) * 15) % palette.length;
      const i0 = Math.floor(bandCoord + palette.length) % palette.length;
      const i1 = (i0 + 1) % palette.length;
      const f = bandCoord - Math.floor(bandCoord);
      const smoothF = f * f * (3 - 2 * f);

      let r = palette[i0][0] * (1 - smoothF) + palette[i1][0] * smoothF;
      let g = palette[i0][1] * (1 - smoothF) + palette[i1][1] * smoothF;
      let b = palette[i0][2] * (1 - smoothF) + palette[i1][2] * smoothF;

      // Great Red Spot with subtle pale collar
      const dx = (nx - 0.38) * 1.9;
      const dy = (ny - 0.62) * 4.2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.25) {
        if (dist > 0.20) {
          const collar = 1 - Math.abs(dist - 0.225) / 0.025;
          r = r * (1 - collar * 0.4) + 236 * (collar * 0.4);
          g = g * (1 - collar * 0.4) + 224 * (collar * 0.4);
          b = b * (1 - collar * 0.4) + 206 * (collar * 0.4);
        } else {
          const spot = Math.pow(1 - dist / 0.2, 1.25);
          const swirl = Math.sin(dist * 36) * 12;
          r = r * (1 - spot) + (192 + swirl) * spot;
          g = g * (1 - spot) + (78 + swirl * 0.5) * spot;
          b = b * (1 - spot) + 52 * spot;
        }
      }

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.max(0, Math.floor(r * polarDark)));
      img.data[idx + 1] = Math.min(255, Math.max(0, Math.floor(g * polarDark)));
      img.data[idx + 2] = Math.min(255, Math.max(0, Math.floor(b * polarDark)));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { map: toTexture(canvas, true) };
}

// 6. SATURN: Pale golden-yellow body with subtle beige bands + cream/grey/golden rings
function createSaturnTextures(scale = 1) {
  const w = Math.round(1024 * scale);
  const h = Math.round(512 * scale);
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise3D(606);
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const polar = Math.abs(ny - 0.5) * 2;
    const polarDark = 1 - Math.pow(polar, 3.2) * 0.26;
    for (let x = 0; x < w; x++) {
      const [sx, sy, sz] = sphereCoords(x / w, ny);
      const turb = noise(sx * 3.5, sy * 6.0, sz * 3.5, 3) * 0.022;
      const band = Math.sin((ny + turb) * 32) * 0.5 + 0.5;
      const fineBand = Math.cos((ny + turb) * 68) * 0.5 + 0.5;

      // Pale golden-yellow to muted butterscotch-beige
      let r = (204 + band * 24 + fineBand * 8) * polarDark;
      let g = (184 + band * 22 + fineBand * 7) * polarDark;
      let b = (140 + band * 18 + fineBand * 6) * polarDark;

      // Subtle muted olive-grey polar hood
      if (polar > 0.78) {
        const pMix = (polar - 0.78) / 0.22;
        r = r * (1 - pMix * 0.25) + 132 * (pMix * 0.25);
        g = g * (1 - pMix * 0.2) + 130 * (pMix * 0.2);
        b = b * (1 - pMix * 0.15) + 114 * (pMix * 0.15);
      }

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.floor(r));
      img.data[idx + 1] = Math.min(255, Math.floor(g));
      img.data[idx + 2] = Math.min(255, Math.floor(b));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Radial ring texture with realistic cream, grey and golden variations
  const rw = 512;
  const rh = 32;
  const { canvas: ringCanvas, ctx: ringCtx } = makeCanvas(rw, rh);
  const rImg = ringCtx.createImageData(rw, rh);
  const rNoise = createNoise3D(607);

  for (let x = 0; x < rw; x++) {
    const t = x / (rw - 1);
    let alpha = 0;
    let r = 210;
    let g = 198;
    let b = 172;

    const ripple = rNoise(t * 28, 0.5, 0.5, 3);

    if (t > 0.05 && t < 0.22) {
      // C Ring (dusky grey-taupe)
      alpha = 0.2 + ripple * 0.12;
      r = 158;
      g = 150;
      b = 136;
    } else if (t >= 0.22 && t < 0.58) {
      // B Ring (bright cream & pale gold variations)
      alpha = 0.72 + ripple * 0.22;
      r = 224 + ripple * 16;
      g = 210 + ripple * 14;
      b = 178 + ripple * 12;
    } else if (t >= 0.58 && t < 0.65) {
      // Cassini Division
      alpha = 0.04;
    } else if (t >= 0.65 && t < 0.91) {
      // A Ring (cream-grey)
      alpha = 0.5 + ripple * 0.16;
      if (t > 0.82 && t < 0.84) alpha = 0.08;
      r = 202;
      g = 192;
      b = 170;
    } else if (t >= 0.94 && t <= 0.97) {
      // F Ring
      alpha = 0.32;
    }

    for (let y = 0; y < rh; y++) {
      const idx = (y * rw + x) * 4;
      rImg.data[idx] = Math.min(255, Math.floor(r));
      rImg.data[idx + 1] = Math.min(255, Math.floor(g));
      rImg.data[idx + 2] = Math.min(255, Math.floor(b));
      rImg.data[idx + 3] = Math.floor(Math.min(1, alpha) * 255);
    }
  }
  ringCtx.putImageData(rImg, 0, 0);

  return {
    map: toTexture(canvas, true),
    ringMap: toTexture(ringCanvas, true),
  };
}

// 7. URANUS: Pale cyan-blue with subtle smooth atmospheric shading
function createUranusTextures() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise3D(707);
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    const polar = Math.abs(ny - 0.5) * 2;
    for (let x = 0; x < w; x++) {
      const [sx, sy, sz] = sphereCoords(x / w, ny);
      const n = noise(sx * 2.2, sy * 3.5, sz * 2.2, 3);
      const band = Math.sin(ny * 10) * 0.5 + 0.5;
      const haze = polar * 12;

      const idx = (y * w + x) * 4;
      img.data[idx] = Math.min(255, Math.floor(146 + band * 12 + n * 10 + haze));
      img.data[idx + 1] = Math.min(255, Math.floor(212 + band * 10 + n * 10 + haze * 0.6));
      img.data[idx + 2] = Math.min(255, Math.floor(224 + band * 10 + n * 8));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle faint ring texture
  const rw = 256;
  const rh = 16;
  const { canvas: ringCanvas, ctx: ringCtx } = makeCanvas(rw, rh);
  const rImg = ringCtx.createImageData(rw, rh);
  for (let x = 0; x < rw; x++) {
    const t = x / (rw - 1);
    const alpha = Math.sin(t * Math.PI * 7) > 0.65 ? 0.24 : 0.04;
    for (let y = 0; y < rh; y++) {
      const idx = (y * rw + x) * 4;
      rImg.data[idx] = 178;
      rImg.data[idx + 1] = 224;
      rImg.data[idx + 2] = 234;
      rImg.data[idx + 3] = Math.floor(alpha * 255);
    }
  }
  ringCtx.putImageData(rImg, 0, 0);

  return {
    map: toTexture(canvas, true),
    ringMap: toTexture(ringCanvas, true),
  };
}

// 8. NEPTUNE: Deep blue to vivid azure with subtle atmospheric bands, Great Dark Spot & methane cirrus
function createNeptuneTextures(scale = 1) {
  const w = Math.round(1024 * scale);
  const h = Math.round(512 * scale);
  const { canvas, ctx } = makeCanvas(w, h);
  const noise = createNoise3D(808);
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const [sx, sy, sz] = sphereCoords(nx, ny);
      const n = noise(sx * 3.8, sy * 6.5, sz * 3.8, 4);
      const band = Math.sin((ny + n * 0.035) * 20) * 0.5 + 0.5;

      let r = 32 + band * 18 + n * 14;
      let g = 74 + band * 34 + n * 20;
      let b = 178 + band * 44 + n * 22;

      // Delicate high-altitude white methane-ice cirrus streaks
      if (n > 0.72 && band > 0.62) {
        const streak = (n - 0.72) * 3.0;
        r += streak * 135;
        g += streak * 130;
        b += streak * 75;
      }

      // Great Dark Spot
      const dx = (nx - 0.56) * 2.1;
      const dy = (ny - 0.58) * 4.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.2) {
        const dark = 1 - dist / 0.2;
        r *= 1 - dark * 0.42;
        g *= 1 - dark * 0.42;
        b *= 1 - dark * 0.28;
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
  const noise = createNoise3D(909);
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const [sx, sy, sz] = sphereCoords(x / w, ny);
      const n = noise(sx * 4.5, sy * 4.5, sz * 4.5, 4);
      const v = Math.floor(105 + n * 90);
      const idx = (y * w + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v + 3;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  drawCraters(ctx, w, h, 90, 910, 2, 20, 0.38, 0.04);
  return { map: toTexture(canvas, true) };
}

export function getPlanetTextures(id, isMobile = false) {
  const cacheKey = isMobile ? `${id}:mobile` : id;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey);

  // Use 512x256 on mobile to cut CPU generation time & VRAM by 4x without visible loss
  const scale = isMobile ? 0.5 : 1;

  let result;
  switch (id) {
    case 'mercury':
      result = createMercuryTextures(scale);
      break;
    case 'venus':
      result = createVenusTextures(scale);
      break;
    case 'earth':
      result = createEarthTextures(scale);
      break;
    case 'mars':
      result = createMarsTextures(scale);
      break;
    case 'jupiter':
      result = createJupiterTextures(scale);
      break;
    case 'saturn':
      result = createSaturnTextures(scale);
      break;
    case 'uranus':
      result = createUranusTextures();
      break;
    case 'neptune':
      result = createNeptuneTextures(scale);
      break;
    case 'moon':
      result = createMoonTexture();
      break;
    default:
      result = createMercuryTextures(scale);
  }

  textureCache.set(cacheKey, result);
  return result;
}
