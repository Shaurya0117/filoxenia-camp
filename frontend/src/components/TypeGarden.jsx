import React, { useEffect, useRef, useState } from 'react';
import './TypeGarden.css';

// Change this one line to swap the botanical serif font:
const TYPE_GARDEN_SERIF = "'Playfair Display', Georgia, serif";

// Add a palette by appending one line: [name, background, [outer, mid, heart], stemAndLeaf, flowerLine, typeColor]
const TYPE_GARDEN_PALETTES = [
  ['Dusk',       '#0B0B12', ['#FFB3C7', '#F06292', '#B0174F'], '#3E8C72', '#FFE3EC', '#F5F0EA'],
  ['Marigold',   '#15110A', ['#FFD180', '#FF9800', '#D24A00'], '#6A9A2E', '#FFF3D6', '#FFF8EC'],
  ['Lavender',   '#EFEBF6', ['#D9CCF0', '#9575CD', '#4B2A9B'], '#2E5E4E', '#F6F1FF', '#1B1530'],
  ['Coral reef', '#0E1C1F', ['#FFCCBC', '#FF7043', '#C2361A'], '#4DB6AC', '#FFF1EA', '#FFFFFF'],
  ['Peony',      '#FBF3EE', ['#F8BBD0', '#EC407A', '#9C0F4E'], '#1F5F2A', '#FFF0F5', '#151515'],
  ['Indigo',     '#0A0F2C', ['#C5CAE9', '#6F7FD6', '#2A3596'], '#8BC34A', '#EEF0FF', '#FFFFFF'],
  ['Saffron',    '#7A1F12', ['#FFE7A3', '#FFC233', '#F08A00'], '#F3D9B1', '#7A1F12', '#FFF4E0'],
  ['Mint',       '#E6F2EC', ['#FFD3C2', '#FF8A65', '#D84315'], '#2F7D5B', '#FFF6F1', '#0F2A20'],
  ['Ember',      '#000000', ['#FF8A5B', '#FF3D00', '#9E0000'], '#3257FF', '#FFD3C2', '#FFFFFF'],
  ['Mono',       '#000000', ['#F5F5F5', '#BDBDBD', '#7A7A7A'], '#5A5A5A', '#111111', '#FFFFFF'],
];

const PRESETS = [
  { id: 'breathe', label: 'Breathe', cycle: 3000 },
  { id: 'grow-wither', label: 'Grow & wither', cycle: 6000 },
  { id: 'typed', label: 'Typed', cycle: 5000 },
  { id: 'gust', label: 'Gust', cycle: 4000 },
  { id: 'reach', label: 'Reach', cycle: 6000 },
  { id: 'scatter', label: 'Scatter', cycle: 6000 },
  { id: 'visitor', label: 'Visitor', cycle: 7000 },
];

const SENTINEL = '\u200B';
const GROW_MS = 900;
const WITHER_MS = 700;
const WOBBLE_POINTS = 14;
const SPIRAL_POINTS = 26;
const STEM_STEPS = 10;

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function easeOvershoot(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = t - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

function prng(seed) {
  let s = (seed | 0) ^ 0x9e3779b9;
  return function next() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseHexRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgbString(rgbA, rgbB, t) {
  const k = clamp(t, 0, 1);
  const r = Math.round(rgbA[0] + (rgbB[0] - rgbA[0]) * k);
  const g = Math.round(rgbA[1] + (rgbB[1] - rgbA[1]) * k);
  const b = Math.round(rgbA[2] + (rgbB[2] - rgbA[2]) * k);
  return `rgb(${r},${g},${b})`;
}

function isLightHex(hex) {
  const [r, g, b] = parseHexRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58;
}

function buildWobbledRing(rand, radiusX, radiusY, wobbleAmp, angleOffset) {
  const pts = new Float32Array(WOBBLE_POINTS * 2);
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;
  const freq1 = 3 + Math.floor(rand() * 3);
  const freq2 = 5 + Math.floor(rand() * 3);
  const cosA = Math.cos(angleOffset);
  const sinA = Math.sin(angleOffset);

  for (let i = 0; i < WOBBLE_POINTS; i++) {
    const theta = (i / WOBBLE_POINTS) * Math.PI * 2;
    const w =
      1 +
      wobbleAmp * 0.55 * Math.sin(theta * freq1 + phase1) +
      wobbleAmp * 0.45 * Math.cos(theta * freq2 + phase2) +
      (rand() - 0.5) * wobbleAmp * 0.45;
    const lx = Math.cos(theta) * radiusX * w;
    const ly = Math.sin(theta) * radiusY * w;
    pts[i * 2] = lx * cosA - ly * sinA;
    pts[i * 2 + 1] = lx * sinA + ly * cosA;
  }
  return pts;
}

function buildSpiralPoints(rand, maxR) {
  const pts = new Float32Array(SPIRAL_POINTS * 2);
  const rot = rand() * Math.PI * 2;
  const turns = 2.25;
  for (let i = 0; i < SPIRAL_POINTS; i++) {
    const u = i / (SPIRAL_POINTS - 1);
    const theta = rot + u * Math.PI * 2 * turns;
    const r = maxR * Math.pow(u, 0.88);
    pts[i * 2] = Math.cos(theta) * r;
    pts[i * 2 + 1] = Math.sin(theta) * r;
  }
  return pts;
}

function drawClosedSmoothPts(ctx, pts, scale) {
  const n = pts.length / 2;
  if (n < 3) return;
  const lastX = pts[(n - 1) * 2] * scale;
  const lastY = pts[(n - 1) * 2 + 1] * scale;
  const firstX = pts[0] * scale;
  const firstY = pts[1] * scale;
  ctx.beginPath();
  ctx.moveTo((lastX + firstX) * 0.5, (lastY + firstY) * 0.5);
  for (let i = 0; i < n; i++) {
    const x1 = pts[i * 2] * scale;
    const y1 = pts[i * 2 + 1] * scale;
    const ni = (i + 1) % n;
    const x2 = pts[ni * 2] * scale;
    const y2 = pts[ni * 2 + 1] * scale;
    ctx.quadraticCurveTo(x1, y1, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
  }
  ctx.closePath();
}

function smoothClosedPtsSvgPath(pts, cx, cy, scale) {
  const n = pts.length / 2;
  if (n < 3) return '';
  const lastX = cx + pts[(n - 1) * 2] * scale;
  const lastY = cy + pts[(n - 1) * 2 + 1] * scale;
  const firstX = cx + pts[0] * scale;
  const firstY = cy + pts[1] * scale;
  let d = `M ${((lastX + firstX) * 0.5).toFixed(2)} ${((lastY + firstY) * 0.5).toFixed(2)} `;
  for (let i = 0; i < n; i++) {
    const x1 = cx + pts[i * 2] * scale;
    const y1 = cy + pts[i * 2 + 1] * scale;
    const ni = (i + 1) % n;
    const x2 = cx + pts[ni * 2] * scale;
    const y2 = cy + pts[ni * 2 + 1] * scale;
    d += `Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${((x1 + x2) * 0.5).toFixed(2)} ${((y1 + y2) * 0.5).toFixed(2)} `;
  }
  return `${d}Z`;
}

function drawTeardropLeaf(ctx, px, py, angle, length, width) {
  if (length < 0.8) return;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.35, -width, length * 0.86, -width * 0.55, length, 0);
  ctx.bezierCurveTo(length * 0.86, width * 0.55, length * 0.35, width, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function teardropSvgPath(px, py, angle, length, width) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const rot = (lx, ly) => [
    (px + lx * cos - ly * sin).toFixed(2),
    (py + lx * sin + ly * cos).toFixed(2),
  ];
  const [x1, y1] = rot(length * 0.35, -width);
  const [x2, y2] = rot(length * 0.86, -width * 0.55);
  const [tipX, tipY] = rot(length, 0);
  const [x3, y3] = rot(length * 0.86, width * 0.55);
  const [x4, y4] = rot(length * 0.35, width);
  return `M ${px.toFixed(2)} ${py.toFixed(2)} C ${x1} ${y1} ${x2} ${y2} ${tipX} ${tipY} C ${x3} ${y3} ${x4} ${y4} ${px.toFixed(2)} ${py.toFixed(2)} Z`;
}

// Extract pixel-outline anchor points from rendered serif glyph and cache by char@size
function getGlyphOutline(st, ch, fontSize) {
  const roundedSize = Math.round(fontSize);
  const key = `${ch}@${roundedSize}`;
  const existing = st.glyphCache.get(key);
  if (existing) return existing;

  if (!st.scratchCanvas) {
    st.scratchCanvas = document.createElement('canvas');
    st.scratchCtx = st.scratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  const sCtx = st.scratchCtx;
  sCtx.font = `700 ${roundedSize}px ${TYPE_GARDEN_SERIF}`;
  const advance = sCtx.measureText(ch).width;

  if (ch === ' ') {
    const spaceData = { advance, minX: 0, maxX: advance, pool: [], stemBaseX: advance * 0.5, isTiny: true };
    st.glyphCache.set(key, spaceData);
    return spaceData;
  }

  const padX = Math.ceil(roundedSize * 0.45);
  const boxW = Math.max(24, Math.ceil(advance + padX * 2));
  const boxH = Math.max(24, Math.ceil(roundedSize * 1.6));
  const baseY = Math.ceil(roundedSize * 1.12);

  st.scratchCanvas.width = boxW;
  st.scratchCanvas.height = boxH;
  sCtx.clearRect(0, 0, boxW, boxH);
  sCtx.font = `700 ${roundedSize}px ${TYPE_GARDEN_SERIF}`;
  sCtx.fillStyle = '#000';
  sCtx.textBaseline = 'alphabetic';
  sCtx.textAlign = 'left';
  sCtx.fillText(ch, padX, baseY);

  const img = sCtx.getImageData(0, 0, boxW, boxH).data;
  const edgePts = [];
  const inkPts = [];
  let minX = advance;
  let maxX = 0;
  let minY = 0;
  let maxY = -roundedSize;
  let bottomSumX = 0;
  let bottomCount = 0;

  for (let y = 1; y < boxH - 1; y += 2) {
    for (let x = 1; x < boxW - 1; x += 2) {
      const a = img[(y * boxW + x) * 4 + 3];
      if (a < 130) continue;

      const gx = x - padX;
      const gy = y - baseY;
      if (gx < minX) minX = gx;
      if (gx > maxX) maxX = gx;
      if (gy < minY) minY = gy;
      if (gy > maxY) maxY = gy;

      inkPts.push(gx, gy);
      if (gy >= -roundedSize * 0.12) {
        bottomSumX += gx;
        bottomCount++;
      }

      const up = img[((y - 1) * boxW + x) * 4 + 3];
      const dn = img[((y + 1) * boxW + x) * 4 + 3];
      const lf = img[(y * boxW + (x - 1)) * 4 + 3];
      const rt = img[(y * boxW + (x + 1)) * 4 + 3];
      if (up < 90 || dn < 90 || lf < 90 || rt < 90) {
        edgePts.push(gx, gy);
      }
    }
  }

  const pool = edgePts.length >= 8 ? edgePts : inkPts;
  const isTiny = inkPts.length < 18 || maxX - minX < roundedSize * 0.14;
  const stemBaseX = bottomCount > 0 ? bottomSumX / bottomCount : advance * 0.5;

  const glyphData = {
    advance,
    minX: inkPts.length ? minX : 0,
    maxX: inkPts.length ? maxX : advance,
    minY: inkPts.length ? minY : -roundedSize * 0.7,
    maxY: inkPts.length ? maxY : 0,
    stemBaseX,
    pool,
    isTiny,
  };
  st.glyphCache.set(key, glyphData);
  return glyphData;
}

// Precompute stem curve, leaves, and wobbled rose petals on first layout
function ensureLetterBotanicalCache(letter, glyphData, fontSize) {
  const rand = prng(letter.seed * 7919 + 13);
  const pool = glyphData.pool;
  const poolLen = pool.length / 2;

  const pickOutlinePt = (preferUpper) => {
    if (poolLen === 0) return [glyphData.advance * 0.5, -fontSize * 0.45];
    let bestX = pool[0];
    let bestY = pool[1];
    let bestScore = -1e9;
    const samples = Math.min(24, poolLen);
    for (let i = 0; i < samples; i++) {
      const idx = Math.floor(rand() * poolLen) * 2;
      const px = pool[idx];
      const py = pool[idx + 1];
      const upperBias = preferUpper ? -py * 1.4 : -Math.abs(py + fontSize * 0.32);
      const score = upperBias + (rand() - 0.5) * fontSize * 0.45;
      if (score > bestScore) {
        bestScore = score;
        bestX = px;
        bestY = py;
      }
    }
    return [bestX, bestY];
  };

  const [anchor1X, anchor1Y] = pickOutlinePt(true);
  let [anchor2X, anchor2Y] = pickOutlinePt(false);
  for (let retry = 0; retry < 8; retry++) {
    const d = Math.hypot(anchor2X - anchor1X, anchor2Y - anchor1Y);
    if (d >= fontSize * 0.24) break;
    const candidate = pickOutlinePt(false);
    anchor2X = candidate[0];
    anchor2Y = candidate[1];
  }

  const rootX = clamp(
    glyphData.stemBaseX + (rand() - 0.5) * fontSize * 0.14,
    glyphData.minX - fontSize * 0.04,
    glyphData.maxX + fontSize * 0.04
  );
  const rootY = Math.max(fontSize * 0.05, glyphData.maxY + fontSize * 0.05);

  const midX = (rootX + anchor1X) * 0.5;
  const midY = (rootY + anchor1Y) * 0.5;
  const archDir = (rand() > 0.5 ? 1 : -1) * (0.14 + rand() * 0.16) * fontSize;
  const ctrlX = midX + archDir;
  const ctrlY = midY + fontSize * 0.04;

  const stemPts = new Float32Array((STEM_STEPS + 1) * 4);
  for (let i = 0; i <= STEM_STEPS; i++) {
    const t = i / STEM_STEPS;
    const mt = 1 - t;
    const x = mt * mt * rootX + 2 * mt * t * ctrlX + t * t * anchor1X;
    const y = mt * mt * rootY + 2 * mt * t * ctrlY + t * t * anchor1Y;
    const tx = 2 * mt * (ctrlX - rootX) + 2 * t * (anchor1X - ctrlX);
    const ty = 2 * mt * (ctrlY - rootY) + 2 * t * (anchor1Y - ctrlY);
    const len = Math.hypot(tx, ty) || 1;
    stemPts[i * 4] = x;
    stemPts[i * 4 + 1] = y;
    stemPts[i * 4 + 2] = -ty / len;
    stemPts[i * 4 + 3] = tx / len;
  }

  const leaves = [
    {
      t: 0.34 + rand() * 0.1,
      angleOffset: -0.68 - rand() * 0.25,
      length: fontSize * (0.16 + rand() * 0.06),
      width: fontSize * (0.048 + rand() * 0.016),
      appearAt: 0.22,
    },
    {
      t: 0.62 + rand() * 0.12,
      angleOffset: 0.68 + rand() * 0.25,
      length: fontSize * (0.14 + rand() * 0.06),
      width: fontSize * (0.044 + rand() * 0.015),
      appearAt: 0.38,
    },
  ];

  const buildRose = (rx, ry, baseSize, startDelay) => {
    const outerRx = baseSize * (0.95 + rand() * 0.2);
    const outerRy = baseSize * (0.86 + rand() * 0.2);
    const rot = rand() * Math.PI * 2;
    return {
      ox: rx,
      oy: ry,
      startDelay,
      outer: buildWobbledRing(rand, outerRx, outerRy, 0.22, rot),
      mid: buildWobbledRing(rand, outerRx * 0.68, outerRy * 0.66, 0.2, rot + 0.55),
      heart: buildWobbledRing(rand, outerRx * 0.38, outerRy * 0.36, 0.18, rot + 1.15),
      spiral: buildSpiralPoints(rand, outerRx * 0.26),
    };
  };

  const roses = [];
  if (!glyphData.isTiny) {
    roses.push(buildRose(anchor1X, anchor1Y, fontSize * (0.125 + rand() * 0.03), 0.38));
    if (rand() > 0.25) {
      roses.push(buildRose(anchor2X, anchor2Y, fontSize * (0.082 + rand() * 0.025), 0.52));
    }
  } else {
    roses.push(buildRose(anchor1X, anchor1Y, fontSize * 0.068, 0.4));
  }

  letter.cache = {
    fontSize,
    glyphData,
    rootX,
    rootY,
    stemPts,
    leaves,
    roses,
    clumpSeed: rand(),
  };
}

function layoutGarden(st, ctx) {
  const { letters, width, height, mode } = st;

  let availW = width;
  let availH = height;
  let centerX = width * 0.5;
  let centerY = height * 0.5;

  if (mode === 'poster') {
    const maxH = height * 0.78;
    const maxW = width * 0.78;
    let pH = maxH;
    let pW = pH * 0.8;
    if (pW > maxW) {
      pW = maxW;
      pH = pW / 0.8;
    }
    st.posterRect = {
      x: (width - pW) * 0.5,
      y: (height - pH) * 0.5,
      w: pW,
      h: pH,
    };
    availW = pW;
    availH = pH;
    centerX = st.posterRect.x + pW * 0.5;
    centerY = st.posterRect.y + pH * 0.48;
  }

  const livingCount = letters.length;
  const baseScale = mode === 'poster' ? availW * 0.175 : Math.min(availW * 0.125, availH * 0.24);
  const adaptiveShrink = livingCount > 14 ? Math.max(0.56, 1 - (livingCount - 14) * 0.018) : 1;
  const fontSize = clamp(baseScale * adaptiveShrink, 34, mode === 'poster' ? 112 : 126);
  st.fontSize = fontSize;

  const maxLineWidth = availW * 0.86;
  ctx.font = `700 ${fontSize}px ${TYPE_GARDEN_SERIF}`;

  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    const gd = getGlyphOutline(st, letter.char, fontSize);
    if (!letter.cache || Math.abs(letter.cache.fontSize - fontSize) > 0.5) {
      ensureLetterBotanicalCache(letter, gd, fontSize);
    }
    letter.advance = gd.advance;
  }

  const words = [];
  let currentWord = [];
  for (let i = 0; i < letters.length; i++) {
    const l = letters[i];
    if (l.isSpace) {
      if (currentWord.length) {
        words.push(currentWord);
        currentWord = [];
      }
      words.push([l]);
    } else {
      currentWord.push(l);
    }
  }
  if (currentWord.length) words.push(currentWord);

  const lines = [[]];
  let curLineW = 0;
  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    let wordW = 0;
    for (let k = 0; k < word.length; k++) wordW += word[k].advance;

    const isSpaceToken = word.length === 1 && word[0].isSpace;
    if (!isSpaceToken && curLineW > 0 && curLineW + wordW > maxLineWidth) {
      lines.push([]);
      curLineW = 0;
    }
    if (isSpaceToken && lines[lines.length - 1].length === 0) continue;

    if (!isSpaceToken && wordW > maxLineWidth) {
      for (let k = 0; k < word.length; k++) {
        const ch = word[k];
        if (curLineW > 0 && curLineW + ch.advance > maxLineWidth) {
          lines.push([]);
          curLineW = 0;
        }
        lines[lines.length - 1].push(ch);
        curLineW += ch.advance;
      }
    } else {
      const targetLine = lines[lines.length - 1];
      for (let k = 0; k < word.length; k++) targetLine.push(word[k]);
      curLineW += wordW;
    }
  }

  const lineHeight = fontSize * 1.24;
  const totalHeight = lines.length * lineHeight;
  const startBaselineY = centerY - totalHeight * 0.5 + fontSize * 0.86;

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    let trimmedLen = line.length;
    while (trimmedLen > 0 && line[trimmedLen - 1].isSpace) trimmedLen--;

    let lineW = 0;
    for (let i = 0; i < trimmedLen; i++) lineW += line[i].advance;

    let cursorX = centerX - lineW * 0.5;
    const baselineY = startBaselineY + li * lineHeight;

    for (let i = 0; i < line.length; i++) {
      const letter = line[i];
      letter.x = cursorX;
      letter.y = baselineY;
      letter.lineIndex = li;
      cursorX += letter.advance;
    }
  }

  st.layoutDirty = false;
}

function renderScene(st, ctx, w, h, now, isExport = false) {
  const palette = TYPE_GARDEN_PALETTES[st.paletteIdx] || TYPE_GARDEN_PALETTES[0];
  const [palName, bg, petals, stemHex, lineHex, typeHex] = palette;
  const [petalOuter, petalMid, petalHeart] = petals;

  const stemRgb = parseHexRgb(stemHex);
  const outerRgb = parseHexRgb(petalOuter);
  const midRgb = parseHexRgb(petalMid);
  const heartRgb = parseHexRgb(petalHeart);
  const brownStemRgb = [107, 78, 53];
  const brownPetalRgb = [122, 92, 72];

  ctx.clearRect(0, 0, w, h);

  if (isExport) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isLightHex(bg) ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.45)';
    ctx.font = `500 ${Math.round(w * 0.018)}px 'DM Mono', monospace`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillText('FILOXENIA · TYPE GARDEN', w * 0.055, h * 0.945);
    ctx.textAlign = 'right';
    ctx.fillText(palName.toUpperCase(), w * 0.945, h * 0.945);
  } else if (st.mode === 'poster') {
    const { x, y, w: pw, h: ph } = st.posterRect;
    ctx.save();
    ctx.fillStyle = bg;
    ctx.strokeStyle = isLightHex(bg) ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.25;
    ctx.fillRect(x, y, pw, ph);
    ctx.strokeRect(x, y, pw, ph);
    ctx.fillStyle = isLightHex(bg) ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.45)';
    ctx.font = "500 9px 'DM Mono', monospace";
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillText('FILOXENIA · TYPE GARDEN', x + 18, y + ph - 16);
    ctx.textAlign = 'right';
    ctx.fillText(palName.toUpperCase(), x + pw - 18, y + ph - 16);
    ctx.restore();
  }

  const letters = st.letters;
  if (!letters.length) return;

  const fontSize = st.fontSize;
  const reduced = st.reducedMotion;
  const preset = st.presetId;

  const reachT = (now % 6000) / 6000;
  const sunX = w * 0.5 + Math.sin(reachT * Math.PI * 2) * (w * 0.34);
  const sunY = h * 0.19 + Math.cos(reachT * Math.PI * 4) * (h * 0.055);
  if (!reduced && preset === 'reach') {
    const grad = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, fontSize * 1.4);
    grad.addColorStop(0, isLightHex(bg) ? 'rgba(255,205,90,0.42)' : 'rgba(255,235,160,0.28)');
    grad.addColorStop(1, 'rgba(255,235,160,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, fontSize * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const N = letters.length;
  const gustPhase = ((now % 4000) / 4000) * 1.5 - 0.25;
  const gwCyc = (now % 6000) / 6000;
  const typedCyc = (now % 5000) / 5000;
  const scatterCyc = (now % 6000) / 6000;
  const visitorCyc = (now % 7000) / 7000;

  let visitorAnchorX = w * 0.5;
  let visitorAnchorY = h * 0.45;
  let hasVisitorTarget = false;
  const midLivingIdx = Math.floor(N * 0.5);

  for (let i = 0; i < N; i++) {
    const letter = letters[i];
    if (letter.isSpace || !letter.cache) continue;

    let liveP = reduced ? 1 : clamp((now - letter.born) / GROW_MS, 0, 1);
    let witherP = letter.died !== null ? clamp((now - letter.died) / WITHER_MS, 0, 1) : 0;
    if (reduced && letter.died !== null) witherP = 1;

    let swayX = 0;
    let droopY = witherP * fontSize * 0.22;
    let rotOffset = witherP * ((letter.seed % 2 ? 1 : -1) * 0.24);
    let presetWither = 0;

    if (!reduced && letter.died === null) {
      if (preset === 'breathe') {
        const theta = (now % 3000) * ((Math.PI * 2) / 3000) + i * 0.55;
        swayX = Math.sin(theta) * fontSize * 0.035;
        rotOffset += Math.sin(theta) * 0.04;
      } else if (preset === 'grow-wither') {
        const stag = (i / Math.max(1, N)) * 0.14;
        const u = (gwCyc - stag + 1) % 1;
        if (u < 0.4) {
          liveP = clamp(u / 0.35, 0, 1);
        } else if (u < 0.58) {
          liveP = 1;
        } else if (u < 0.92) {
          liveP = 1;
          presetWither = clamp((u - 0.58) / 0.32, 0, 1);
        } else {
          liveP = 0;
        }
      } else if (preset === 'typed') {
        const appear = (i / Math.max(1, N)) * 0.62;
        if (typedCyc < appear) {
          liveP = 0;
        } else if (typedCyc < 0.86) {
          liveP = clamp((typedCyc - appear) / 0.18, 0, 1);
        } else {
          presetWither = clamp((typedCyc - 0.86) / 0.12, 0, 1);
        }
      } else if (preset === 'gust') {
        const nx = letter.x / Math.max(1, w);
        const dist = nx - gustPhase;
        const pulse = Math.exp(-dist * dist * 24);
        swayX = pulse * fontSize * 0.16;
        rotOffset += pulse * 0.18;
      } else if (preset === 'reach') {
        const dx = sunX - (letter.x + letter.advance * 0.5);
        swayX = clamp(dx * 0.085, -fontSize * 0.14, fontSize * 0.14);
        rotOffset += clamp(dx * 0.0005, -0.15, 0.15);
      } else if (preset === 'scatter') {
        const off = (letter.cache.clumpSeed || 0.3) * 0.85;
        const s = Math.sin(((scatterCyc + off) % 1) * Math.PI);
        liveP = clamp(s * 1.35, 0.05, 1);
      } else if (preset === 'visitor' && i >= midLivingIdx && !hasVisitorTarget) {
        visitorAnchorX = letter.x + letter.cache.roses[0].ox;
        visitorAnchorY = letter.y + letter.cache.roses[0].oy;
        hasVisitorTarget = true;
        if (visitorCyc >= 0.28 && visitorCyc <= 0.72) {
          const perchT = (visitorCyc - 0.28) / 0.44;
          droopY += Math.sin(perchT * Math.PI) * fontSize * 0.032;
        }
      }
    }

    const effWither = Math.max(witherP, presetWither);
    droopY += presetWither * fontSize * 0.16;
    const easedLive = reduced ? 1 : easeOvershoot(liveP);
    const shrinkScale = Math.max(0, 1 - effWither);
    const stemColor = effWither > 0 ? mixRgbString(stemRgb, brownStemRgb, effWither) : stemHex;
    const outerCol = effWither > 0 ? mixRgbString(outerRgb, brownPetalRgb, effWither) : petalOuter;
    const midCol = effWither > 0 ? mixRgbString(midRgb, brownPetalRgb, effWither) : petalMid;
    const heartCol = effWither > 0 ? mixRgbString(heartRgb, brownPetalRgb, effWither) : petalHeart;

    const c = letter.cache;
    const baseX = letter.x;
    const baseY = letter.y;

    // Connect same-clump consecutive stems at baseline unless cut by Space
    if (
      i > 0 &&
      easedLive > 0.05 &&
      shrinkScale > 0.05 &&
      !letters[i - 1].isSpace &&
      !letters[i - 1].cut &&
      letters[i - 1].cache &&
      letters[i - 1].lineIndex === letter.lineIndex
    ) {
      const prevL = letters[i - 1];
      const rx0 = prevL.x + prevL.cache.rootX;
      const ry0 = prevL.y + prevL.cache.rootY;
      const rx1 = baseX + c.rootX;
      const ry1 = baseY + c.rootY;
      ctx.strokeStyle = stemColor;
      ctx.lineWidth = Math.max(1.1, fontSize * 0.018) * shrinkScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx0, ry0);
      ctx.quadraticCurveTo((rx0 + rx1) * 0.5, Math.max(ry0, ry1) + fontSize * 0.06, rx1, ry1);
      ctx.stroke();
    }

    // 1) BEHIND LAYER: tapered stem + mirrored alternating teardrop leaves
    if (easedLive > 0.01 && shrinkScale > 0.01) {
      const stemT = clamp(liveP / 0.6, 0, 1) * shrinkScale;
      const maxSeg = Math.max(1, Math.floor(stemT * STEM_STEPS));
      const baseW = Math.max(1.2, fontSize * 0.03);
      const tipW = Math.max(0.6, fontSize * 0.009);

      ctx.strokeStyle = stemColor;
      ctx.fillStyle = stemColor;
      ctx.lineCap = letter.cut ? 'butt' : 'round';

      for (let s = 0; s < maxSeg; s++) {
        const frac0 = s / STEM_STEPS;
        const frac1 = (s + 1) / STEM_STEPS;
        const x0 = baseX + c.stemPts[s * 4] + swayX * frac0 * frac0;
        const y0 = baseY + c.stemPts[s * 4 + 1] + droopY * frac0;
        const x1 = baseX + c.stemPts[(s + 1) * 4] + swayX * frac1 * frac1;
        const y1 = baseY + c.stemPts[(s + 1) * 4 + 1] + droopY * frac1;
        ctx.lineWidth = (baseW + (tipW - baseW) * frac0) * (1 - effWither * 0.25);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      for (let lf = 0; lf < c.leaves.length; lf++) {
        const leaf = c.leaves[lf];
        if (liveP < leaf.appearAt) continue;
        const lp = easeOvershoot(clamp((liveP - leaf.appearAt) / 0.34, 0, 1)) * shrinkScale;
        if (lp <= 0.02) continue;
        const sIdx = clamp(Math.round(leaf.t * STEM_STEPS), 0, STEM_STEPS);
        const lx = baseX + c.stemPts[sIdx * 4] + swayX * leaf.t * leaf.t;
        const ly = baseY + c.stemPts[sIdx * 4 + 1] + droopY * leaf.t;
        const nx = c.stemPts[sIdx * 4 + 2];
        const ny = c.stemPts[sIdx * 4 + 3];
        const stemAngle = Math.atan2(-nx, ny);
        drawTeardropLeaf(
          ctx,
          lx,
          ly,
          stemAngle + leaf.angleOffset + rotOffset * 0.8,
          leaf.length * lp,
          leaf.width * lp
        );
      }
    }

    // 2) MIDDLE LAYER: Real serif glyph on canvas
    if (shrinkScale > 0.02 && liveP > 0.02) {
      ctx.save();
      ctx.globalAlpha = clamp(liveP * 1.4, 0, 1) * shrinkScale;
      ctx.fillStyle = typeHex;
      ctx.font = `700 ${fontSize}px ${TYPE_GARDEN_SERIF}`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillText(letter.char, baseX, baseY + droopY * 0.35);
      ctx.restore();
    }

    // 3) FRONT LAYER: Three concentric wobbled petal bands + center spiral
    for (let r = 0; r < c.roses.length; r++) {
      const rose = c.roses[r];
      if (liveP < rose.startDelay) continue;
      const roseScale =
        easeOvershoot(clamp((liveP - rose.startDelay) / (1 - rose.startDelay), 0, 1)) * shrinkScale;
      if (roseScale <= 0.02) continue;

      const rx = baseX + rose.ox + swayX;
      const ry = baseY + rose.oy + droopY;

      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(rotOffset);

      ctx.fillStyle = outerCol;
      drawClosedSmoothPts(ctx, rose.outer, roseScale);
      ctx.fill();

      ctx.fillStyle = midCol;
      drawClosedSmoothPts(ctx, rose.mid, roseScale);
      ctx.fill();

      ctx.fillStyle = heartCol;
      drawClosedSmoothPts(ctx, rose.heart, roseScale);
      ctx.fill();

      ctx.strokeStyle = lineHex;
      ctx.lineWidth = Math.max(0.9, fontSize * 0.012) * roseScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let sp = 0; sp < SPIRAL_POINTS; sp++) {
        const sx = rose.spiral[sp * 2] * roseScale;
        const sy = rose.spiral[sp * 2 + 1] * roseScale;
        if (sp === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.restore();
    }
  }

  for (let i = letters.length - 1; i >= 0; i--) {
    if (letters[i].died !== null && (reduced || now - letters[i].died >= WITHER_MS)) {
      letters.splice(i, 1);
      st.layoutDirty = true;
    }
  }

  if (!reduced && preset === 'visitor' && hasVisitorTarget) {
    let bx = 0;
    let by = 0;
    let angle = 0;
    let flapSpeed = 22;

    if (visitorCyc < 0.28) {
      const t = visitorCyc / 0.28;
      const et = t * (2 - t);
      const startX = w + 36;
      const startY = h * 0.16;
      const ctrlX = w * 0.72;
      const ctrlY = h * 0.12;
      const mt = 1 - et;
      bx = mt * mt * startX + 2 * mt * et * ctrlX + et * et * visitorAnchorX;
      by = mt * mt * startY + 2 * mt * et * ctrlY + et * et * (visitorAnchorY - fontSize * 0.08);
      angle = -0.35 * mt - 0.15;
    } else if (visitorCyc <= 0.72) {
      const pt = (visitorCyc - 0.28) / 0.44;
      bx = visitorAnchorX;
      by = visitorAnchorY - fontSize * 0.06 + Math.sin(pt * Math.PI) * fontSize * 0.025;
      angle = -0.15;
      flapSpeed = 6;
    } else {
      const t = (visitorCyc - 0.72) / 0.28;
      const et = t * t;
      const endX = -36;
      const endY = h * 0.14;
      const ctrlX = w * 0.28;
      const ctrlY = h * 0.14;
      const mt = 1 - et;
      bx = mt * mt * visitorAnchorX + 2 * mt * et * ctrlX + et * et * endX;
      by = mt * mt * (visitorAnchorY - fontSize * 0.06) + 2 * mt * et * ctrlY + et * et * endY;
      angle = -0.55;
    }

    const flap = 0.45 + 0.55 * Math.abs(Math.sin(now * 0.001 * flapSpeed));
    const wingS = clamp(fontSize * 0.18, 11, 22);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(angle);
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 1.1;

    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(side * flap, 1);
      ctx.fillStyle = petalOuter;
      ctx.beginPath();
      ctx.ellipse(wingS * 0.55, -wingS * 0.28, wingS * 0.62, wingS * 0.42, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = petalMid;
      ctx.beginPath();
      ctx.ellipse(wingS * 0.42, wingS * 0.26, wingS * 0.44, wingS * 0.3, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = lineHex;
    ctx.fillRect(-1, -wingS * 0.42, 2, wingS * 0.85);
    ctx.restore();
  }
}

export default function TypeGarden({ initialWord = 'FILOXENIA', campers = [], onSendPostcard = null }) {
  const appRef = useRef(null);
  const canvasRef = useRef(null);
  const inputRef = useRef(null);

  const [paletteIdx, setPaletteIdx] = useState(0);
  const [presetId, setPresetId] = useState('breathe');
  const [mode, setMode] = useState('type');
  const [viewportH, setViewportH] = useState(null);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [postcardNote, setPostcardNote] = useState('');
  const [sendingPostcard, setSendingPostcard] = useState(false);

  const stateRef = useRef({
    letters: [],
    nextId: 1,
    lastInputVal: SENTINEL,
    paletteIdx: 0,
    presetId: 'breathe',
    mode: 'type',
    reducedMotion: false,
    width: 800,
    height: 540,
    dpr: 1,
    layoutDirty: true,
    fontsReady: false,
    fontSize: 96,
    posterRect: { x: 0, y: 0, w: 400, h: 500 },
    needsStaticDraw: true,
    glyphCache: new Map(),
    scratchCanvas: null,
    scratchCtx: null,
  });

  useEffect(() => {
    stateRef.current.paletteIdx = paletteIdx;
    stateRef.current.needsStaticDraw = true;
  }, [paletteIdx]);

  useEffect(() => {
    stateRef.current.presetId = presetId;
    stateRef.current.needsStaticDraw = true;
  }, [presetId]);

  useEffect(() => {
    stateRef.current.mode = mode;
    stateRef.current.layoutDirty = true;
    stateRef.current.needsStaticDraw = true;
  }, [mode]);

  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    document.documentElement.dataset.touch = isTouch ? 'true' : 'false';

    if (!isTouch || !window.visualViewport) return undefined;
    const onVvResize = () => {
      if (document.activeElement === inputRef.current) {
        setViewportH(Math.max(360, Math.floor(window.visualViewport.height - 20)));
        stateRef.current.layoutDirty = true;
      } else {
        setViewportH(null);
      }
    };
    window.visualViewport.addEventListener('resize', onVvResize);
    window.visualViewport.addEventListener('scroll', onVvResize);
    return () => {
      window.visualViewport.removeEventListener('resize', onVvResize);
      window.visualViewport.removeEventListener('scroll', onVvResize);
    };
  }, []);

  const witherLastLiving = (now) => {
    const st = stateRef.current;
    for (let i = st.letters.length - 1; i >= 0; i--) {
      if (st.letters[i].died === null) {
        st.letters[i].died = now;
        break;
      }
    }
    st.needsStaticDraw = true;
  };

  const clearGarden = () => {
    const st = stateRef.current;
    st.letters = [];
    st.lastInputVal = SENTINEL;
    if (inputRef.current) {
      inputRef.current.value = SENTINEL;
    }
    st.layoutDirty = true;
    st.needsStaticDraw = true;
  };

  const handleInputDiff = () => {
    const el = inputRef.current;
    if (!el) return;
    const st = stateRef.current;
    const now = performance.now();

    let raw = el.value;
    const prev = st.lastInputVal;

    if (prev === SENTINEL && raw === '') {
      el.value = SENTINEL;
      st.lastInputVal = SENTINEL;
      witherLastLiving(now);
      return;
    }

    if (!raw.startsWith(SENTINEL)) {
      raw = SENTINEL + raw.replace(/\u200B/g, '');
    }

    let p = 0;
    while (p < prev.length && p < raw.length && prev[p] === raw[p]) {
      p++;
    }
    const removedCount = Math.max(0, prev.length - p);
    const added = raw.slice(p).replace(/\u200B/g, '');

    if (added.includes('\n') || added.includes('\r')) {
      clearGarden();
      return;
    }

    for (let r = 0; r < removedCount; r++) {
      witherLastLiving(now);
    }

    for (let a = 0; a < added.length; a++) {
      const ch = added[a];
      if (ch === ' ') {
        for (let j = st.letters.length - 1; j >= 0; j--) {
          if (st.letters[j].died === null && !st.letters[j].isSpace) {
            st.letters[j].cut = true;
            break;
          }
        }
        st.letters.push({
          id: st.nextId++,
          char: ' ',
          isSpace: true,
          seed: st.nextId,
          born: now,
          died: null,
          cut: true,
          x: 0,
          y: 0,
          lineIndex: 0,
          advance: 0,
          cache: null,
        });
      } else {
        st.letters.push({
          id: st.nextId++,
          char: ch,
          isSpace: false,
          seed: st.nextId * 37 + ch.charCodeAt(0),
          born: now,
          died: null,
          cut: false,
          x: 0,
          y: 0,
          lineIndex: 0,
          advance: 0,
          cache: null,
        });
      }
    }

    let livingStr = '';
    for (let i = 0; i < st.letters.length; i++) {
      if (st.letters[i].died === null) livingStr += st.letters[i].char;
    }
    const normalized = SENTINEL + livingStr;
    if (el.value !== normalized) {
      el.value = normalized;
    }
    st.lastInputVal = normalized;
    st.layoutDirty = true;
    st.needsStaticDraw = true;
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearGarden();
    }
  };

  const redrawIfReduced = () => {
    const st = stateRef.current;
    const canvas = canvasRef.current;
    if (!st.reducedMotion || !st.fontsReady || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (st.layoutDirty) layoutGarden(st, ctx);
    renderScene(st, ctx, st.width, st.height, performance.now());
  };

  const exportPosterPng = () => {
    const st = stateRef.current;
    const outW = 1600;
    const outH = 2000;
    const off = document.createElement('canvas');
    off.width = outW;
    off.height = outH;
    const octx = off.getContext('2d');

    const prevMode = st.mode;
    const prevW = st.width;
    const prevH = st.height;
    const prevRect = { ...st.posterRect };

    st.mode = 'poster';
    st.width = outW;
    st.height = outH;
    st.posterRect = { x: 0, y: 0, w: outW, h: outH };
    layoutGarden(st, octx);
    renderScene(st, octx, outW, outH, performance.now(), true);

    st.mode = prevMode;
    st.width = prevW;
    st.height = prevH;
    st.posterRect = prevRect;
    st.layoutDirty = true;
    st.needsStaticDraw = true;
    redrawIfReduced();

    const palName = TYPE_GARDEN_PALETTES[st.paletteIdx][0].toLowerCase().replace(/\s+/g, '-');
    off.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `filoxenia-type-garden-${palName}-2x.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const exportPosterSvg = () => {
    const st = stateRef.current;
    const outW = 800;
    const outH = 1000;
    const palette = TYPE_GARDEN_PALETTES[st.paletteIdx] || TYPE_GARDEN_PALETTES[0];
    const [palName, bg, [petalOuter, petalMid, petalHeart], stemHex, lineHex, typeHex] = palette;

    const tmpCanvas = document.createElement('canvas');
    const tctx = tmpCanvas.getContext('2d');

    const prevMode = st.mode;
    const prevW = st.width;
    const prevH = st.height;
    const prevRect = { ...st.posterRect };

    st.mode = 'poster';
    st.width = outW;
    st.height = outH;
    st.posterRect = { x: 0, y: 0, w: outW, h: outH };
    layoutGarden(st, tctx);

    const fontSize = st.fontSize;
    const behindPaths = [];
    const textEls = [];
    const frontPaths = [];

    for (let i = 0; i < st.letters.length; i++) {
      const letter = st.letters[i];
      if (letter.isSpace || !letter.cache) continue;
      const c = letter.cache;
      const bx = letter.x;
      const by = letter.y;

      if (
        i > 0 &&
        !st.letters[i - 1].isSpace &&
        !st.letters[i - 1].cut &&
        st.letters[i - 1].cache &&
        st.letters[i - 1].lineIndex === letter.lineIndex
      ) {
        const prevL = st.letters[i - 1];
        const rx0 = prevL.x + prevL.cache.rootX;
        const ry0 = prevL.y + prevL.cache.rootY;
        const rx1 = bx + c.rootX;
        const ry1 = by + c.rootY;
        const cx = ((rx0 + rx1) * 0.5).toFixed(2);
        const cy = (Math.max(ry0, ry1) + fontSize * 0.06).toFixed(2);
        behindPaths.push(
          `<path d="M ${rx0.toFixed(2)} ${ry0.toFixed(2)} Q ${cx} ${cy} ${rx1.toFixed(2)} ${ry1.toFixed(2)}" fill="none" stroke="${stemHex}" stroke-width="${Math.max(1.1, fontSize * 0.018).toFixed(2)}" stroke-linecap="round"/>`
        );
      }

      const baseW = Math.max(1.2, fontSize * 0.03);
      const tipW = Math.max(0.6, fontSize * 0.009);
      for (let s = 0; s < STEM_STEPS; s++) {
        const f0 = s / STEM_STEPS;
        const x0 = (bx + c.stemPts[s * 4]).toFixed(2);
        const y0 = (by + c.stemPts[s * 4 + 1]).toFixed(2);
        const x1 = (bx + c.stemPts[(s + 1) * 4]).toFixed(2);
        const y1 = (by + c.stemPts[(s + 1) * 4 + 1]).toFixed(2);
        const lw = (baseW + (tipW - baseW) * f0).toFixed(2);
        behindPaths.push(
          `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${stemHex}" stroke-width="${lw}" stroke-linecap="${letter.cut ? 'butt' : 'round'}"/>`
        );
      }

      for (let lf = 0; lf < c.leaves.length; lf++) {
        const leaf = c.leaves[lf];
        const sIdx = clamp(Math.round(leaf.t * STEM_STEPS), 0, STEM_STEPS);
        const lx = bx + c.stemPts[sIdx * 4];
        const ly = by + c.stemPts[sIdx * 4 + 1];
        const nx = c.stemPts[sIdx * 4 + 2];
        const ny = c.stemPts[sIdx * 4 + 3];
        const stemAngle = Math.atan2(-nx, ny);
        const d = teardropSvgPath(lx, ly, stemAngle + leaf.angleOffset, leaf.length, leaf.width);
        behindPaths.push(`<path d="${d}" fill="${stemHex}"/>`);
      }

      const safeChar = letter.char
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      textEls.push(
        `<text x="${bx.toFixed(2)}" y="${by.toFixed(2)}" font-family="'Playfair Display', Georgia, serif" font-weight="700" font-size="${fontSize.toFixed(2)}" fill="${typeHex}">${safeChar}</text>`
      );

      for (let r = 0; r < c.roses.length; r++) {
        const rose = c.roses[r];
        const rx = bx + rose.ox;
        const ry = by + rose.oy;
        frontPaths.push(`<path d="${smoothClosedPtsSvgPath(rose.outer, rx, ry, 1)}" fill="${petalOuter}"/>`);
        frontPaths.push(`<path d="${smoothClosedPtsSvgPath(rose.mid, rx, ry, 1)}" fill="${petalMid}"/>`);
        frontPaths.push(`<path d="${smoothClosedPtsSvgPath(rose.heart, rx, ry, 1)}" fill="${petalHeart}"/>`);

        let sd = '';
        for (let sp = 0; sp < SPIRAL_POINTS; sp++) {
          const sx = (rx + rose.spiral[sp * 2]).toFixed(2);
          const sy = (ry + rose.spiral[sp * 2 + 1]).toFixed(2);
          sd += sp === 0 ? `M ${sx} ${sy} ` : `L ${sx} ${sy} `;
        }
        frontPaths.push(
          `<path d="${sd.trim()}" fill="none" stroke="${lineHex}" stroke-width="${Math.max(0.9, fontSize * 0.012).toFixed(2)}" stroke-linecap="round"/>`
        );
      }
    }

    st.mode = prevMode;
    st.width = prevW;
    st.height = prevH;
    st.posterRect = prevRect;
    st.layoutDirty = true;
    st.needsStaticDraw = true;
    redrawIfReduced();

    const captionFill = isLightHex(bg) ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.45)';
    const svgSource = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${outW} ${outH}" width="${outW}" height="${outH}">
  <defs>
    <style>@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&amp;family=Playfair+Display:wght@700&amp;display=swap');</style>
  </defs>
  <rect width="100%" height="100%" fill="${bg}"/>
  <g id="stems-and-leaves">${behindPaths.join('')}</g>
  <g id="glyphs">${textEls.join('')}</g>
  <g id="flowers">${frontPaths.join('')}</g>
  <text x="44" y="948" font-family="'DM Mono', monospace" font-size="14" fill="${captionFill}">FILOXENIA · TYPE GARDEN</text>
  <text x="756" y="948" text-anchor="end" font-family="'DM Mono', monospace" font-size="14" fill="${captionFill}">${palName.toUpperCase()}</text>
</svg>`;

    const blob = new Blob([svgSource], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `filoxenia-type-garden-${palName.toLowerCase().replace(/\s+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const app = appRef.current;
    const canvas = canvasRef.current;
    const input = inputRef.current;
    if (!app || !canvas || !input) return undefined;

    const ctx = canvas.getContext('2d');
    const st = stateRef.current;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    st.reducedMotion = motionQuery.matches;
    const onMotionChange = (e) => {
      st.reducedMotion = e.matches;
      st.needsStaticDraw = true;
    };
    motionQuery.addEventListener('change', onMotionChange);

    const resize = () => {
      const rect = app.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(360, Math.floor(rect.height));

      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      st.width = w;
      st.height = h;
      st.dpr = dpr;
      st.layoutDirty = true;
      st.needsStaticDraw = true;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(app);

    const seedChars = String(initialWord || 'FILOXENIA').slice(0, 14).split('');
    const t0 = performance.now();
    st.letters = seedChars.map((ch, idx) => ({
      id: st.nextId++,
      char: ch,
      isSpace: ch === ' ',
      seed: 100 + idx * 53 + ch.charCodeAt(0),
      born: st.reducedMotion ? t0 - GROW_MS : t0 + idx * 65,
      died: null,
      cut: ch === ' ',
      x: 0,
      y: 0,
      lineIndex: 0,
      advance: 0,
      cache: null,
    }));
    const seededText = seedChars.join('');
    input.value = SENTINEL + seededText;
    st.lastInputVal = SENTINEL + seededText;

    let rafId = 0;

    const tick = (now) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (st.fontsReady) {
        if (st.layoutDirty) layoutGarden(st, ctx);
        if (!st.reducedMotion || st.needsStaticDraw) {
          renderScene(st, ctx, st.width, st.height, now);
          st.needsStaticDraw = false;
        }
      }

      if (!st.reducedMotion) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (!document.hidden && !st.reducedMotion) {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let cancelled = false;
    const readyPromise = document.fonts?.ready || Promise.resolve();
    readyPromise.then(() => {
      if (cancelled) return;
      st.fontsReady = true;
      st.glyphCache.clear();
      for (let i = 0; i < st.letters.length; i++) {
        st.letters[i].cache = null;
      }
      st.layoutDirty = true;
      st.needsStaticDraw = true;
      startLoop();
    });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [initialWord]);

  useEffect(() => {
    const st = stateRef.current;
    const canvas = canvasRef.current;
    if (!st.reducedMotion || !st.fontsReady || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (st.layoutDirty) layoutGarden(st, ctx);
    renderScene(st, ctx, st.width, st.height, performance.now());
  });

  const activePalette = TYPE_GARDEN_PALETTES[paletteIdx] || TYPE_GARDEN_PALETTES[0];
  const [, bg, , , , typeColor] = activePalette;
  const lightBg = isLightHex(bg);
  const pillBg = lightBg ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)';
  const pillBorder = lightBg ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.15)';
  const activeChipBg = lightBg ? '#161616' : '#FFFFFF';
  const activeChipText = lightBg ? '#FFFFFF' : '#111111';

  const focusInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const end = el.value.length;
    try {
      el.setSelectionRange(end, end);
    } catch {
      // Selection API not applicable on certain input states
    }
  };

  const getCurrentLivingWord = () =>
    stateRef.current.letters
      .filter((l) => l.died === null)
      .map((l) => l.char)
      .join('')
      .trim();

  const bloomWord = (word, camperId = '') => {
    const st = stateRef.current;
    const clean = String(word || 'FILOXENIA').slice(0, 18).toUpperCase();
    const t0 = performance.now();
    st.letters = clean.split('').map((ch, idx) => ({
      id: st.nextId++,
      char: ch,
      isSpace: ch === ' ',
      seed: 100 + idx * 53 + ch.charCodeAt(0) + Math.floor(t0 % 97),
      born: st.reducedMotion ? t0 - GROW_MS : t0 + idx * 75,
      died: null,
      cut: ch === ' ',
      x: 0,
      y: 0,
      lineIndex: 0,
      advance: 0,
      cache: null,
    }));
    const synced = SENTINEL + clean;
    if (inputRef.current) inputRef.current.value = synced;
    st.lastInputVal = synced;
    st.layoutDirty = true;
    st.needsStaticDraw = true;
    redrawIfReduced();
    setSelectedChildId(camperId ? String(camperId) : '');
  };

  const handlePostcardSubmit = async (e) => {
    e.preventDefault();
    if (!onSendPostcard) return;
    setSendingPostcard(true);
    try {
      const word = getCurrentLivingWord() || 'FILOXENIA';
      const targetId = selectedChildId || (campers[0]?.id ? String(campers[0].id) : '');
      await onSendPostcard({
        word,
        palette: activePalette[0],
        camper_id: targetId ? Number(targetId) : null,
        note: postcardNote.trim(),
      });
      setPostcardNote('');
    } finally {
      setSendingPostcard(false);
    }
  };

  return (
    <section id="type-garden-section" className="tg-section" aria-label="Type Garden Botanical Studio">
      <div
        id="tg-app"
        ref={appRef}
        onClick={focusInput}
        style={{
          backgroundColor: bg,
          color: typeColor,
          height: viewportH ? `${viewportH}px` : undefined,
        }}
      >
        <canvas ref={canvasRef} className="tg-canvas" />

        <input
          ref={inputRef}
          type="text"
          className="tg-hidden-input"
          aria-label="Type words to grow a botanical garden"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          defaultValue={SENTINEL}
          onInput={handleInputDiff}
          onKeyDown={handleKeyDown}
        />

        {/* Chrome — Top Left */}
        <div className="tg-brand">
          <h2 className="tg-title" style={{ fontFamily: TYPE_GARDEN_SERIF, color: typeColor }}>
            Type Garden
          </h2>
          <p className="tg-credit" style={{ color: typeColor }}>
            FILOXENIA PARENT STUDIO · CLICK &amp; TYPE TO BLOOM
          </p>
        </div>

        {/* Seven Looping Presets */}
        <div
          className="tg-presets"
          onClick={(e) => e.stopPropagation()}
          role="group"
          aria-label="Looping garden presets"
        >
          {PRESETS.map((p) => {
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                className="tg-preset-btn"
                aria-pressed={active}
                onClick={() => setPresetId(p.id)}
                style={{
                  color: active ? activeChipText : typeColor,
                  backgroundColor: active ? activeChipBg : 'transparent',
                  borderColor: active ? activeChipBg : pillBorder,
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Top Right Mode Pill */}
        <div
          className="tg-mode-pill"
          onClick={(e) => e.stopPropagation()}
          style={{ backgroundColor: pillBg, border: `1px solid ${pillBorder}` }}
        >
          {['type', 'poster'].map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                className="tg-mode-btn"
                onClick={() => setMode(m)}
                style={{
                  backgroundColor: active ? activeChipBg : 'transparent',
                  color: active ? activeChipText : typeColor,
                  opacity: active ? 1 : 0.7,
                }}
              >
                {m === 'type' ? 'Type' : 'Poster'}
              </button>
            );
          })}
        </div>

        {/* Right Edge Palette Swatch Rail */}
        <div
          className="tg-palette-rail"
          onClick={(e) => e.stopPropagation()}
          role="group"
          aria-label="Botanical color palettes"
        >
          {TYPE_GARDEN_PALETTES.map((pal, idx) => {
            const [name, , [outer, mid, heart]] = pal;
            const active = idx === paletteIdx;
            return (
              <button
                key={name}
                type="button"
                className="tg-swatch"
                title={name}
                aria-label={`${name} palette`}
                aria-pressed={active}
                onClick={() => setPaletteIdx(idx)}
                style={{
                  background: `conic-gradient(${outer} 0deg 120deg, ${mid} 120deg 240deg, ${heart} 240deg 360deg)`,
                  boxShadow: active ? `0 0 0 2px ${bg}, 0 0 0 3.5px ${typeColor}` : 'none',
                }}
              />
            );
          })}
        </div>

        {/* Bottom Left Key Hints */}
        <div className="tg-hints" style={{ color: typeColor }}>
          {'type -> grow        space -> cut\nbackspace -> wither  enter -> clear'}
        </div>

        {/* Bottom Right Poster Export Buttons */}
        {mode === 'poster' && (
          <div className="tg-exports" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="tg-export-btn"
              onClick={exportPosterPng}
              style={{
                backgroundColor: activeChipBg,
                color: activeChipText,
                border: `1px solid ${pillBorder}`,
              }}
            >
              PNG 2×
            </button>
            <button
              type="button"
              className="tg-export-btn"
              onClick={exportPosterSvg}
              style={{
                backgroundColor: pillBg,
                color: typeColor,
                border: `1px solid ${pillBorder}`,
              }}
            >
              SVG
            </button>
          </div>
        )}
      </div>

      {(campers.length > 0 || onSendPostcard) && (
        <div className="tg-postcard-bar">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#161616]/55 mr-1">
              Bloom Child Name:
            </span>
            <button
              type="button"
              onClick={() => bloomWord('FILOXENIA', '')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                selectedChildId === ''
                  ? 'bg-[#161616] text-white'
                  : 'bg-black/5 hover:bg-black/10 text-[#161616]'
              }`}
            >
              Filoxenia
            </button>
            {campers.map((c) => {
              const isSelected = String(c.id) === selectedChildId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => bloomWord(c.first_name || 'CAMPER', c.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-[#3f7d4e] text-white'
                      : 'bg-[#3f7d4e]/12 hover:bg-[#3f7d4e]/20 text-[#3f7d4e]'
                  }`}
                >
                  {c.first_name}
                </button>
              );
            })}
          </div>

          {onSendPostcard && (
            <form onSubmit={handlePostcardSubmit} className="flex flex-1 min-w-[260px] max-w-xl items-center gap-2">
              <input
                type="text"
                value={postcardNote}
                onChange={(e) => setPostcardNote(e.target.value)}
                placeholder="Write a cheerful cabin note to accompany your floral word..."
                className="flex-1 px-3.5 py-2 rounded-full border border-black/10 bg-white/95 text-xs text-[#161616] outline-none focus:border-[#3f7d4e]"
              />
              <button
                type="submit"
                disabled={sendingPostcard}
                className="px-4 py-2 rounded-full bg-[#3f7d4e] hover:bg-[#336640] text-white text-xs font-semibold whitespace-nowrap transition disabled:opacity-50"
              >
                {sendingPostcard ? 'Sending...' : 'Send Postcard'}
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
