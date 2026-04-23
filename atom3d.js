/* =============================================
   SIMULADOR QUÂNTICO — ATOM3D.JS
   Visualização 3D do Modelo de Bohr com Three.js
   ============================================= */

(function () {
  'use strict';

  // ── State ──
  let renderer, scene, camera, controls;
  let animFrameId = null;
  let electronGroups = []; // each: { group, electrons: [{mesh, angle, speed, radius, tiltAxis}] }
  let nucleusMesh = null;
  let isInitialized = false;
  let currentCamadas = null;

  // Layer colors (same as 2D)
  const COLORS_HEX = {
    K: 0x22d3ee,
    L: 0xa78bfa,
    M: 0x34d399,
    N: 0xf472b6,
    O: 0xfbbf24,
    P: 0xfb923c,
    Q: 0xf87171,
  };

  const LAYER_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

  // ── Initialize Three.js ──
  function init() {
    if (isInitialized) return;

    const canvas = document.getElementById('atom3dCanvas');
    const wrapper = document.getElementById('canvasWrapper');
    if (!canvas || !wrapper) return;

    // Scene
    scene = new THREE.Scene();

    // Camera
    camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
    camera.position.set(0, 3, 8);

    // Renderer
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    resizeRenderer3D();

    // Controls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 18;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;

    // Ambient light (soft fill)
    const ambLight = new THREE.AmbientLight(0x334466, 0.6);
    scene.add(ambLight);

    // Point light at center (nucleus glow)
    const pointLight = new THREE.PointLight(0x8b5cf6, 2.5, 20);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);

    // Secondary fill light
    const fillLight = new THREE.PointLight(0x22d3ee, 0.8, 25);
    fillLight.position.set(3, 4, 5);
    scene.add(fillLight);

    // Resize handler
    window.addEventListener('resize', resizeRenderer3D);

    isInitialized = true;
    animate();
  }

  // ── Resize ──
  window.resizeRenderer3D = function () {
    if (!renderer) return;
    const wrapper = document.getElementById('canvasWrapper');
    if (!wrapper) return;
    const w = wrapper.clientWidth;
    const h = wrapper.clientHeight || w; // square fallback
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  // ── Animation Loop ──
  function animate() {
    animFrameId = requestAnimationFrame(animate);

    const time = performance.now() * 0.001;

    // Animate electrons in their LOCAL coordinate system (XZ plane)
    // Since electrons are children of the tilted group, they stay on the orbit ring
    electronGroups.forEach(({ electrons }) => {
      electrons.forEach((e) => {
        e.angle += e.speed;
        const x = e.radius * Math.cos(e.angle);
        const z = e.radius * Math.sin(e.angle);

        // Position in local group space (flat XZ plane — the group handles tilting)
        e.mesh.position.set(x, 0, z);

        // Pulse glow
        if (e.glowMesh) {
          const pulse = 1 + 0.3 * Math.sin(time * 2.5 + e.angle);
          e.glowMesh.position.set(x, 0, z);
          e.glowMesh.scale.setScalar(pulse);
        }
      });
    });

    // Nucleus pulse
    if (nucleusMesh) {
      const nucPulse = 1 + 0.04 * Math.sin(time * 1.8);
      nucleusMesh.scale.setScalar(nucPulse);
    }

    controls.update();
    renderer.render(scene, camera);
  }

  // ── Clear scene (keep lights & camera) ──
  function clearAtom() {
    // Remove old atom objects
    const toRemove = [];
    scene.traverse((obj) => {
      if (obj.userData && obj.userData.atomPart) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach((obj) => {
      if (obj.parent) obj.parent.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    electronGroups = [];
    nucleusMesh = null;
  }

  // ── Build 3D Atom ──
  window.renderAtom3D = function (camadas, valenceLayer, totalEl) {
    if (!isInitialized) init();
    if (!isInitialized) return; // Three.js not loaded yet

    // Hide placeholder
    const ph = document.getElementById('canvas3dPlaceholder');
    if (ph) ph.classList.add('hidden');

    clearAtom();

    currentCamadas = camadas;

    const activeLayers = LAYER_NAMES.filter((c) => camadas[c] > 0);
    const numOrbits = activeLayers.length;

    // ── NUCLEUS ──
    const nucR = 0.35;
    const nucGeo = new THREE.SphereGeometry(nucR, 32, 32);
    const nucMat = new THREE.MeshPhysicalMaterial({
      color: 0xa78bfa,
      emissive: 0x6d28d9,
      emissiveIntensity: 1.8,
      metalness: 0.3,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    nucleusMesh = new THREE.Mesh(nucGeo, nucMat);
    nucleusMesh.userData.atomPart = true;
    scene.add(nucleusMesh);

    // Nucleus glow
    const nucGlowGeo = new THREE.SphereGeometry(nucR * 2.2, 16, 16);
    const nucGlowMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
    });
    const nucGlow = new THREE.Mesh(nucGlowGeo, nucGlowMat);
    nucGlow.userData.atomPart = true;
    scene.add(nucGlow);

    // ── ORBITS & ELECTRONS ──
    const maxOrbitR = 5.5;
    const minOrbitR = 1.0;
    const spacing =
      numOrbits === 1 ? 0 : (maxOrbitR - minOrbitR) / (numOrbits - 1);

    activeLayers.forEach((layer, idx) => {
      const count = camadas[layer];
      const color = COLORS_HEX[layer];
      const isValence = layer === valenceLayer;
      const orbitR = minOrbitR + idx * spacing;

      // Tilt each orbit at a different angle for 3D look
      const tiltX = ((idx * 37 + 15) % 180) * (Math.PI / 180);
      const tiltZ = ((idx * 23 + 5) % 90) * (Math.PI / 180);

      // ── Create a shared group for this orbit ──
      // The group handles tilting — everything inside lives in a flat XZ plane
      const orbitGroup = new THREE.Group();
      orbitGroup.rotation.x = tiltX;
      orbitGroup.rotation.z = tiltZ;
      orbitGroup.userData.atomPart = true;
      scene.add(orbitGroup);

      // ── Draw orbit ring (inside the group, flat on XZ) ──
      const ringGeo = new THREE.RingGeometry(
        orbitR - 0.008,
        orbitR + 0.008,
        128
      );
      const ringMat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: isValence ? 0.45 : 0.18,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      // RingGeometry is in XY by default — rotate to XZ to match electron plane
      ring.rotation.x = -Math.PI / 2;
      ring.userData.atomPart = true;
      orbitGroup.add(ring);

      // ── Electrons on this orbit (also inside the group) ──
      const electrons = [];
      const baseSpeed = 0.008 + (numOrbits - idx) * 0.003; // inner = faster

      for (let e = 0; e < count; e++) {
        const startAngle = (2 * Math.PI * e) / count;

        // Electron sphere
        const elGeo = new THREE.SphereGeometry(
          isValence ? 0.12 : 0.09,
          16,
          16
        );
        const elMat = new THREE.MeshPhysicalMaterial({
          color: isValence ? 0xffffff : color,
          emissive: color,
          emissiveIntensity: isValence ? 1.5 : 0.9,
          metalness: 0.1,
          roughness: 0.3,
        });
        const elMesh = new THREE.Mesh(elGeo, elMat);
        elMesh.userData.atomPart = true;
        orbitGroup.add(elMesh);  // child of the group

        // Glow sphere
        const glowGeo = new THREE.SphereGeometry(
          isValence ? 0.28 : 0.2,
          8,
          8
        );
        const glowMat = new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: isValence ? 0.35 : 0.18,
        });
        const glowMesh = new THREE.Mesh(glowGeo, glowMat);
        glowMesh.userData.atomPart = true;
        orbitGroup.add(glowMesh);  // child of the group

        // Direction alternation
        const dir = idx % 2 === 0 ? 1 : -1;

        electrons.push({
          mesh: elMesh,
          glowMesh: glowMesh,
          angle: startAngle,
          speed: baseSpeed * dir,
          radius: orbitR,
        });
      }

      electronGroups.push({
        layer,
        electrons,
      });
    });

    // Adjust camera distance based on orbit count
    const camDist = Math.max(8, maxOrbitR * 1.6 + 2);
    camera.position.set(0, camDist * 0.4, camDist);
    controls.update();
  };
})();
