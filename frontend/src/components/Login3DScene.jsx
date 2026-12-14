import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export default function Login3DScene({ pointer = { x: 0, y: 0 } }) {
  const mountRef = useRef(null);
  const pointerRef = useRef(pointer);

  useEffect(() => {
    pointerRef.current = pointer;
  }, [pointer]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      50
    );
    camera.position.set(0, 0, 8.4);

    // Studio environment reflections for crisp glass & ceramic sheen
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Lighting rig
    const ambient = new THREE.AmbientLight(0xeef6f2, 0.55);
    const keyLight = new THREE.DirectionalLight(0xfff3d6, 2.2);
    keyLight.position.set(-5, 6, 6);
    const rimLight = new THREE.DirectionalLight(0x86efac, 1.8);
    rimLight.position.set(6, -3, 4);
    const accentGlow = new THREE.PointLight(0xfbbf24, 3.2, 16);
    accentGlow.position.set(2.5, 2.2, 3.2);
    scene.add(ambient, keyLight, rimLight, accentGlow);

    // Track disposables cleanly
    const geometries = [];
    const materials = [];
    const trackGeo = (g) => {
      geometries.push(g);
      return g;
    };
    const trackMat = (m) => {
      materials.push(m);
      return m;
    };

    // Shared PBR Materials
    const emeraldCeramicMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e6b4c,
        roughness: 0.14,
        metalness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        iridescence: 0.8,
        iridescenceIOR: 1.4,
        envMapIntensity: 1.35,
      })
    );

    const champagneGoldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe6b655,
        metalness: 0.92,
        roughness: 0.18,
        clearcoat: 0.65,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.45,
      })
    );

    const sageMetalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3f7d4e,
        metalness: 0.78,
        roughness: 0.22,
        clearcoat: 0.5,
        envMapIntensity: 1.3,
      })
    );

    const glassCrystalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transmission: 0.92,
        opacity: 1,
        transparent: true,
        roughness: 0.08,
        metalness: 0.02,
        ior: 1.48,
        thickness: 1.4,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        sheen: 0.6,
        sheenColor: new THREE.Color(0xa7f3d0),
        envMapIntensity: 1.6,
      })
    );

    // RIGHT HERO GROUP: Smooth Glossy Torus Knot + Orbiting Brushed Gold Halos
    const rightGroup = new THREE.Group();
    const knotGeo = trackGeo(new THREE.TorusKnotGeometry(0.68, 0.21, 220, 48, 2, 3));
    const knotMesh = new THREE.Mesh(knotGeo, emeraldCeramicMat);
    rightGroup.add(knotMesh);

    const rightRing1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.16, 0.018, 24, 128)),
      champagneGoldMat
    );
    rightRing1.rotation.set(Math.PI * 0.34, Math.PI * 0.18, 0);
    rightGroup.add(rightRing1);

    const rightRing2 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.34, 0.012, 24, 128)),
      sageMetalMat
    );
    rightRing2.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, 0.2);
    rightGroup.add(rightRing2);

    const rightOrb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 40, 40)),
      champagneGoldMat
    );
    rightOrb.position.set(1.16, 0, 0);
    rightRing1.add(rightOrb);

    scene.add(rightGroup);

    // LEFT HERO GROUP: Translucent Refractive Glass Sphere & Facet Accent + Orbiting Halos
    const leftGroup = new THREE.Group();
    const glassSphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.62, 64, 64)),
      glassCrystalMat
    );
    leftGroup.add(glassSphere);

    // Subtle floating inner emerald core pearl visible through the refractive glass
    const innerCore = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.24, 1)),
      emeraldCeramicMat
    );
    leftGroup.add(innerCore);

    const leftRing1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.98, 0.018, 24, 128)),
      champagneGoldMat
    );
    leftRing1.rotation.set(Math.PI * 0.42, -Math.PI * 0.22, 0.1);
    leftGroup.add(leftRing1);

    const leftRing2 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.14, 0.013, 24, 128)),
      sageMetalMat
    );
    leftRing2.rotation.set(-Math.PI * 0.32, Math.PI * 0.26, -0.3);
    leftGroup.add(leftRing2);

    const leftPearl = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.15, 40, 40)),
      emeraldCeramicMat
    );
    leftPearl.position.set(-0.98, 0.18, 0.2);
    leftRing1.add(leftPearl);

    scene.add(leftGroup);

    // Ambient floating specular pearls at varied Z depths
    const beadGeo = trackGeo(new THREE.SphereGeometry(0.08, 32, 32));
    const beads = [
      { pos: [-3.95, 1.65, -0.9], mat: champagneGoldMat, scale: 1.0, phase: 0.4 },
      { pos: [3.85, 1.62, -1.2], mat: glassCrystalMat, scale: 1.35, phase: 1.8 },
      { pos: [-3.85, -1.58, -0.6], mat: glassCrystalMat, scale: 1.25, phase: 3.1 },
      { pos: [3.75, -1.62, -0.7], mat: champagneGoldMat, scale: 0.9, phase: 4.5 },
    ].map((cfg) => {
      const m = new THREE.Mesh(beadGeo, cfg.mat);
      m.scale.setScalar(cfg.scale);
      m.position.set(...cfg.pos);
      m.userData = { baseY: cfg.pos[1], baseX: cfg.pos[0], phase: cfg.phase };
      scene.add(m);
      return m;
    });

    const updateLayout = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
      const halfW = halfH * camera.aspect;

      const isDesktop = w >= 920;
      const sideOffset = isDesktop ? Math.min(3.1, Math.max(2.35, halfW * 0.62)) : halfW * 0.85;
      const scaleAll = isDesktop ? THREE.MathUtils.clamp(w / 1400, 0.82, 1.08) : 0.65;

      rightGroup.position.set(isDesktop ? sideOffset : sideOffset * 0.72, isDesktop ? 0.04 : 1.45, 0);
      rightGroup.scale.setScalar(scaleAll);

      leftGroup.position.set(isDesktop ? -sideOffset : -sideOffset * 0.72, isDesktop ? -0.04 : -1.55, 0);
      leftGroup.scale.setScalar(scaleAll * 0.96);
    };

    updateLayout();
    window.addEventListener('resize', updateLayout);

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = reduceQuery.matches;
    const onReduce = (e) => {
      reduced = e.matches;
      if (reduced) renderer.render(scene, camera);
    };
    reduceQuery.addEventListener('change', onReduce);

    const smoothPtr = { x: 0, y: 0 };
    let rafId = 0;

    const animate = (now) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      const t = reduced ? 1.1 : now * 0.001;
      smoothPtr.x += (pointerRef.current.x - smoothPtr.x) * 0.05;
      smoothPtr.y += (pointerRef.current.y - smoothPtr.y) * 0.05;

      // Subtle camera parallax
      camera.position.x = smoothPtr.x * 0.24;
      camera.position.y = -smoothPtr.y * 0.16;
      camera.lookAt(0, 0, 0);

      // Right glossy emerald torus knot & rings
      knotMesh.rotation.x = t * 0.32 + smoothPtr.y * 0.35;
      knotMesh.rotation.y = t * 0.44 + smoothPtr.x * 0.35;
      rightRing1.rotation.z = t * 0.35;
      rightRing1.rotation.x = Math.PI * 0.34 + smoothPtr.y * 0.22;
      rightRing2.rotation.z = -t * 0.25;
      rightGroup.position.y += Math.sin(t * 0.9) * 0.0015;

      // Left crystal glass & inner jewel
      innerCore.rotation.x = -t * 0.5 + smoothPtr.y * 0.4;
      innerCore.rotation.y = t * 0.65 + smoothPtr.x * 0.4;
      leftRing1.rotation.z = -t * 0.3;
      leftRing1.rotation.y = -Math.PI * 0.22 + smoothPtr.x * 0.25;
      leftRing2.rotation.z = t * 0.24;
      leftGroup.position.y += Math.cos(t * 0.85) * 0.0015;

      for (let i = 0; i < beads.length; i++) {
        const b = beads[i];
        b.position.y = b.userData.baseY + Math.sin(t * 0.9 + b.userData.phase) * 0.14;
        b.position.x = b.userData.baseX - smoothPtr.x * 0.12;
      }

      renderer.render(scene, camera);

      if (!reduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    const onVisibility = () => {
      if (!document.hidden && !reduced && !rafId) {
        rafId = requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateLayout);
      reduceQuery.removeEventListener('change', onReduce);
      document.removeEventListener('visibilitychange', onVisibility);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[2]"
    />
  );
}
