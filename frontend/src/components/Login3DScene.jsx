import React, { useEffect, useRef } from 'react';

function normalize(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

// Precompute parametric trefoil torus knot mesh (zero per-frame geometry allocation)
function createTorusKnotMesh(majorR = 1.05, tubeR = 0.27, p = 2, q = 3, segs = 72, sides = 10) {
  const vertCount = segs * sides;
  const baseVerts = new Float32Array(vertCount * 3);
  const rotVerts = new Float32Array(vertCount * 3);
  const projVerts = new Float32Array(vertCount * 3); // sx, sy, depth

  const spinePoint = (t) => {
    const ct = Math.cos(p * t);
    const st = Math.sin(p * t);
    const r = majorR * (1 + 0.42 * Math.cos(q * t));
    return [
      r * ct,
      r * st,
      majorR * 0.45 * Math.sin(q * t),
    ];
  };

  for (let i = 0; i < segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    const tNext = ((i + 0.01) / segs) * Math.PI * 2;
    const p0 = spinePoint(t);
    const p1 = spinePoint(tNext);
    const [tx, ty, tz] = normalize(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);

    // Stable Frenet-like frame
    let upX = 0;
    let upY = 0;
    let upZ = 1;
    if (Math.abs(tz) > 0.9) {
      upX = 1;
      upZ = 0;
    }
    const [bx, by, bz] = normalize(
      ty * upZ - tz * upY,
      tz * upX - tx * upZ,
      tx * upY - ty * upX
    );
    const [nx, ny, nz] = normalize(
      by * tz - bz * ty,
      bz * tx - bx * tz,
      bx * ty - by * tx
    );

    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const ca = Math.cos(a) * tubeR;
      const sa = Math.sin(a) * tubeR;
      const idx = (i * sides + j) * 3;
      baseVerts[idx] = p0[0] + ca * nx + sa * bx;
      baseVerts[idx + 1] = p0[1] + ca * ny + sa * by;
      baseVerts[idx + 2] = p0[2] + ca * nz + sa * bz;
    }
  }

  const faces = [];
  for (let i = 0; i < segs; i++) {
    const nextI = (i + 1) % segs;
    for (let j = 0; j < sides; j++) {
      const nextJ = (j + 1) % sides;
      const a = i * sides + j;
      const b = nextI * sides + j;
      const c = nextI * sides + nextJ;
      const d = i * sides + nextJ;
      faces.push({ a, b, c, d, z: 0, nx: 0, ny: 0, nz: 0 });
    }
  }

  return { vertCount, baseVerts, rotVerts, projVerts, faces };
}

// True golden-ratio icosahedron crystal mesh
function createIcosahedronMesh(radius = 0.62) {
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  const vertCount = raw.length;
  const baseVerts = new Float32Array(vertCount * 3);
  const rotVerts = new Float32Array(vertCount * 3);
  const projVerts = new Float32Array(vertCount * 3);

  for (let i = 0; i < vertCount; i++) {
    const [nx, ny, nz] = normalize(raw[i][0], raw[i][1], raw[i][2]);
    baseVerts[i * 3] = nx * radius;
    baseVerts[i * 3 + 1] = ny * radius;
    baseVerts[i * 3 + 2] = nz * radius;
  }

  const triIdx = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  const faces = triIdx.map(([a, b, c]) => ({ a, b, c, z: 0 }));
  return { vertCount, baseVerts, rotVerts, projVerts, faces };
}

function rotateAndProject(mesh, rx, ry, rz, cx, cy, scalePx, fov = 4.6) {
  const cxA = Math.cos(rx), sxA = Math.sin(rx);
  const cyA = Math.cos(ry), syA = Math.sin(ry);
  const czA = Math.cos(rz), szA = Math.sin(rz);

  const { vertCount, baseVerts, rotVerts, projVerts } = mesh;
  for (let i = 0; i < vertCount; i++) {
    const ix = i * 3;
    const x0 = baseVerts[ix];
    const y0 = baseVerts[ix + 1];
    const z0 = baseVerts[ix + 2];

    // Rotate X
    const y1 = y0 * cxA - z0 * sxA;
    const z1 = y0 * sxA + z0 * cxA;
    // Rotate Y
    const x2 = x0 * cyA + z1 * syA;
    const z2 = -x0 * syA + z1 * cyA;
    // Rotate Z
    const x3 = x2 * czA - y1 * szA;
    const y3 = x2 * szA + y1 * czA;

    rotVerts[ix] = x3;
    rotVerts[ix + 1] = y3;
    rotVerts[ix + 2] = z2;

    const p = fov / Math.max(0.8, fov - z2);
    projVerts[ix] = cx + x3 * scalePx * p;
    projVerts[ix + 1] = cy + y3 * scalePx * p;
    projVerts[ix + 2] = z2;
  }
}

export default function Login3DScene({ pointer = { x: 0, y: 0 } }) {
  const canvasRef = useRef(null);
  const pointerRef = useRef(pointer);

  useEffect(() => {
    pointerRef.current = pointer;
  }, [pointer]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    const knot = createTorusKnotMesh(1.0, 0.25, 2, 3, 76, 10);
    const crystal = createIcosahedronMesh(0.58);
    const miniGem = createIcosahedronMesh(0.32);

    // Z-depth ambient dust / sun-motes
    const motes = Array.from({ length: 34 }, (_, idx) => ({
      bx: ((idx * 97) % 100) / 100,
      by: ((idx * 53 + 17) % 100) / 100,
      depth: 0.35 + ((idx * 29) % 10) * 0.08,
      r: 1.8 + (idx % 4) * 1.1,
      phase: idx * 0.7,
      warm: idx % 3 === 0,
    }));

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = reduceQuery.matches;
    const onReduce = (e) => {
      reduced = e.matches;
    };
    reduceQuery.addEventListener('change', onReduce);

    let width = 1200;
    let height = 800;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const smoothPtr = { x: 0, y: 0 };
    let rafId = 0;

    const drawRing3D = (cx, cy, rxPx, ryPx, tiltX, tiltY, spin, color, lw) => {
      const steps = 64;
      ctx.save();
      ctx.lineWidth = lw;
      ctx.strokeStyle = color;
      ctx.beginPath();
      const cosTX = Math.cos(tiltX), sinTX = Math.sin(tiltX);
      const cosTY = Math.cos(tiltY), sinTY = Math.sin(tiltY);

      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2 + spin;
        const x0 = Math.cos(a) * rxPx;
        const y0 = Math.sin(a) * ryPx;
        const z0 = 0;

        const y1 = y0 * cosTX - z0 * sinTX;
        const z1 = y0 * sinTX + z0 * cosTX;
        const x2 = x0 * cosTY + z1 * sinTY;
        const z2 = -x0 * sinTY + z1 * cosTY;

        const p = 750 / Math.max(220, 750 - z2);
        const sx = cx + x2 * p;
        const sy = cy + y1 * p;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
    };

    const drawFrame = (now) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      const t = reduced ? 1.2 : now * 0.001;
      smoothPtr.x += (pointerRef.current.x - smoothPtr.x) * 0.06;
      smoothPtr.y += (pointerRef.current.y - smoothPtr.y) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const isDesktop = width >= 900;
      const heroX = isDesktop ? width * 0.74 + smoothPtr.x * 16 : width * 0.76;
      const heroY = isDesktop ? height * 0.48 + smoothPtr.y * 14 : height * 0.20;
      const heroScale = isDesktop ? Math.min(width, height) * 0.16 : Math.min(width, height) * 0.11;

      // Soft ambient 3D glow aura behind hero sculpture
      const aura = ctx.createRadialGradient(heroX, heroY, 12, heroX, heroY, heroScale * 1.9);
      aura.addColorStop(0, 'rgba(63, 125, 78, 0.24)');
      aura.addColorStop(0.55, 'rgba(245, 158, 11, 0.11)');
      aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(heroX, heroY, heroScale * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Parallax 3D sun-mote particles at varied depths
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const px = m.bx * width + smoothPtr.x * 38 * m.depth + Math.sin(t * 0.6 + m.phase) * 14 * m.depth;
        const py = m.by * height + smoothPtr.y * 28 * m.depth + Math.cos(t * 0.5 + m.phase) * 12 * m.depth;
        ctx.fillStyle = m.warm
          ? `rgba(251, 191, 36, ${0.22 + m.depth * 0.3})`
          : `rgba(255, 255, 255, ${0.25 + m.depth * 0.35})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r * m.depth, 0, Math.PI * 2);
        ctx.fill();
      }

      // Orbiting 3D gyroscope halo rings
      drawRing3D(
        heroX,
        heroY,
        heroScale * 1.48,
        heroScale * 1.48,
        0.95 + smoothPtr.y * 0.16,
        t * 0.28 + smoothPtr.x * 0.22,
        t * 0.4,
        'rgba(245, 158, 11, 0.58)',
        2.8
      );
      drawRing3D(
        heroX,
        heroY,
        heroScale * 1.26,
        heroScale * 1.26,
        -0.75 + smoothPtr.x * 0.18,
        -t * 0.22,
        -t * 0.3,
        'rgba(63, 125, 78, 0.62)',
        2.4
      );

      // 1) Render Faceted Crystal Icosahedron (top-center-right accent)
      if (isDesktop) {
        const cryX = width * 0.54 - smoothPtr.x * 14;
        const cryY = height * 0.25 - smoothPtr.y * 12 + Math.sin(t * 1.1) * 8;
        const cryScale = Math.min(width, height) * 0.115;
        rotateAndProject(crystal, t * 0.45 + smoothPtr.y * 0.3, t * 0.6 + smoothPtr.x * 0.3, 0.3, cryX, cryY, cryScale);

        const cFaces = crystal.faces;
        const crv = crystal.rotVerts;
        const cpv = crystal.projVerts;
        for (let i = 0; i < cFaces.length; i++) {
          const f = cFaces[i];
          f.z = (crv[f.a * 3 + 2] + crv[f.b * 3 + 2] + crv[f.c * 3 + 2]) / 3;
        }
        cFaces.sort((u, v) => u.z - v.z);

        for (let i = 0; i < cFaces.length; i++) {
          const f = cFaces[i];
          const ax = crv[f.a * 3], ay = crv[f.a * 3 + 1], az = crv[f.a * 3 + 2];
          const bx = crv[f.b * 3] - ax, by = crv[f.b * 3 + 1] - ay, bz = crv[f.b * 3 + 2] - az;
          const cxv = crv[f.c * 3] - ax, cyv = crv[f.c * 3 + 1] - ay, czv = crv[f.c * 3 + 2] - az;
          const [nx, ny, nz] = normalize(by * czv - bz * cyv, bz * cxv - bx * czv, bx * cyv - by * cxv);
          const diff = Math.max(0.12, nx * -0.55 + ny * -0.65 + nz * 0.52);

          ctx.beginPath();
          ctx.moveTo(cpv[f.a * 3], cpv[f.a * 3 + 1]);
          ctx.lineTo(cpv[f.b * 3], cpv[f.b * 3 + 1]);
          ctx.lineTo(cpv[f.c * 3], cpv[f.c * 3 + 1]);
          ctx.closePath();

          ctx.fillStyle = `rgba(${Math.round(215 + diff * 40)}, ${Math.round(240 + diff * 15)}, ${Math.round(225 + diff * 25)}, ${0.22 + diff * 0.34})`;
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 + diff * 0.4})`;
          ctx.lineWidth = 1;
          ctx.fill();
          ctx.stroke();
        }

        // Smaller golden prism lower-left/mid accent
        const gX = width * 0.56 + smoothPtr.x * 16;
        const gY = height * 0.72 + smoothPtr.y * 12 + Math.cos(t * 0.9) * 8;
        rotateAndProject(miniGem, -t * 0.55, t * 0.4, 0.5, gX, gY, cryScale * 0.85);
        const mFaces = miniGem.faces;
        const mrv = miniGem.rotVerts;
        const mpv = miniGem.projVerts;
        for (let i = 0; i < mFaces.length; i++) {
          const f = mFaces[i];
          f.z = (mrv[f.a * 3 + 2] + mrv[f.b * 3 + 2] + mrv[f.c * 3 + 2]) / 3;
        }
        mFaces.sort((u, v) => u.z - v.z);
        for (let i = 0; i < mFaces.length; i++) {
          const f = mFaces[i];
          const ax = mrv[f.a * 3], ay = mrv[f.a * 3 + 1], az = mrv[f.a * 3 + 2];
          const bx = mrv[f.b * 3] - ax, by = mrv[f.b * 3 + 1] - ay, bz = mrv[f.b * 3 + 2] - az;
          const cxv = mrv[f.c * 3] - ax, cyv = mrv[f.c * 3 + 1] - ay, czv = mrv[f.c * 3 + 2] - az;
          const [nx, ny, nz] = normalize(by * czv - bz * cyv, bz * cxv - bx * czv, bx * cyv - by * cxv);
          const diff = Math.max(0.15, nx * -0.5 + ny * -0.6 + nz * 0.6);

          ctx.beginPath();
          ctx.moveTo(mpv[f.a * 3], mpv[f.a * 3 + 1]);
          ctx.lineTo(mpv[f.b * 3], mpv[f.b * 3 + 1]);
          ctx.lineTo(mpv[f.c * 3], mpv[f.c * 3 + 1]);
          ctx.closePath();

          ctx.fillStyle = `rgba(${Math.round(235 + diff * 20)}, ${Math.round(170 + diff * 65)}, ${Math.round(40 + diff * 90)}, ${0.28 + diff * 0.35})`;
          ctx.strokeStyle = 'rgba(255, 245, 200, 0.5)';
          ctx.lineWidth = 0.9;
          ctx.fill();
          ctx.stroke();
        }
      }

      // 2) Render Primary Parametric Glossy 3D Torus Knot Sculpture
      rotateAndProject(
        knot,
        0.55 + t * 0.36 + smoothPtr.y * 0.45,
        -0.4 + t * 0.52 + smoothPtr.x * 0.45,
        t * 0.18,
        heroX,
        heroY,
        heroScale
      );

      const kFaces = knot.faces;
      const krv = knot.rotVerts;
      const kpv = knot.projVerts;
      for (let i = 0; i < kFaces.length; i++) {
        const f = kFaces[i];
        f.z = (krv[f.a * 3 + 2] + krv[f.b * 3 + 2] + krv[f.c * 3 + 2] + krv[f.d * 3 + 2]) * 0.25;
      }
      kFaces.sort((u, v) => u.z - v.z);

      for (let i = 0; i < kFaces.length; i++) {
        const f = kFaces[i];
        const ia = f.a * 3, ib = f.b * 3, ic = f.c * 3, id = f.d * 3;
        const ax = krv[ia], ay = krv[ia + 1], az = krv[ia + 2];
        const ux = krv[ib] - ax, uy = krv[ib + 1] - ay, uz = krv[ib + 2] - az;
        const vx = krv[ic] - ax, vy = krv[ic + 1] - ay, vz = krv[ic + 2] - az;
        const [nx, ny, nz] = normalize(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);

        // Backface cull relative to viewer + Phong shading
        if (nz < -0.15) continue;
        const keyDiff = Math.max(0, nx * -0.52 + ny * -0.64 + nz * 0.56);
        const rim = Math.max(0, 1 - Math.abs(nz)) * Math.max(0, nx * 0.7 - ny * 0.3);
        const spec = Math.pow(Math.max(0, nx * -0.35 + ny * -0.45 + nz * 0.82), 18);

        // Emerald jade core shifting to turquoise sheen & golden rim specular
        const r = Math.min(255, Math.round(24 + keyDiff * 44 + rim * 195 + spec * 170));
        const g = Math.min(255, Math.round(78 + keyDiff * 110 + rim * 125 + spec * 150));
        const b = Math.min(255, Math.round(62 + keyDiff * 98 + spec * 135));

        ctx.beginPath();
        ctx.moveTo(kpv[ia], kpv[ia + 1]);
        ctx.lineTo(kpv[ib], kpv[ib + 1]);
        ctx.lineTo(kpv[ic], kpv[ic + 1]);
        ctx.lineTo(kpv[id], kpv[id + 1]);
        ctx.closePath();

        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.strokeStyle = `rgba(255,255,255,${0.08 + spec * 0.35})`;
        ctx.lineWidth = 0.5;
        ctx.fill();
        ctx.stroke();
      }

      if (!reduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const onVisibility = () => {
      if (!document.hidden && !reduced && !rafId) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      reduceQuery.removeEventListener('change', onReduce);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[2]"
    />
  );
}
