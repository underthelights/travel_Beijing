import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.178.0/build/three.module.js';

const vector = (x, y, z) => new THREE.Vector3(x, y, z);

function palaceScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d9af8c');
  scene.fog = new THREE.FogExp2('#e0ba95', .00082);

  const sun = new THREE.DirectionalLight('#ffe1ae', 3.2);
  sun.position.set(-350, 310, 440);
  scene.add(sun, new THREE.HemisphereLight('#ecdcce', '#4e3439', 2.35));

  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const roofGeometry = new THREE.BufferGeometry();
  const roofVertices = [];
  const roofIndices = [];
  const strips = 12;
  for (let row = 0; row <= strips; row++) {
    const depth = row / strips * 2 - 1;
    const side = Math.abs(depth);
    const taper = .66 + .34 * side;
    for (let col = 0; col <= strips; col++) {
      const width = col / strips * 2 - 1;
      const sweptCorner = Math.pow(Math.abs(width), 5) * Math.pow(side, 4) * .32;
      roofVertices.push(width * taper / 2, Math.pow(1 - side, 1.55) + sweptCorner, depth / 2);
      if (row < strips && col < strips) {
        const a = row * (strips + 1) + col;
        const b = a + strips + 1;
        roofIndices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  roofGeometry.setAttribute('position', new THREE.Float32BufferAttribute(roofVertices, 3));
  roofGeometry.setIndex(roofIndices);
  roofGeometry.computeVertexNormals();

  const batches = new Map();
  function piece(color, width, height, depth, x, y, z, geometry = boxGeometry) {
    const key = color + (geometry === roofGeometry ? ':roof' : '');
    if (!batches.has(key)) batches.set(key, { color, geometry, transforms: [] });
    const matrix = new THREE.Matrix4().makeScale(width, height, depth);
    matrix.setPosition(x, y, z);
    batches.get(key).transforms.push(matrix);
  }

  function roof(x, y, z, width, depth, rise, tone) {
    piece(tone, width, rise, depth, x, y, z, roofGeometry);
    piece('#bd7130', width * .66, 1.15, 1.05, x, y + rise, z);
    for (const side of [-1, 1]) {
      piece('#9e5325', width * .98, .7, 1.7, x, y, z + side * depth / 2);
    }
  }

  function hall(x, z, width, depth, height, options = {}) {
    const { base = 3, roofTone = '#b36525', tiers = 1 } = options;
    piece('#bdafa0', width + 14, base, depth + 14, x, base / 2, z);
    piece('#d8c4ab', width + 7, 1.1, depth + 7, x, base + .55, z);
    piece('#762d24', width, height, depth, x, base + height / 2, z);
    piece('#482b29', width * .76, height * .7, .55, x, base + height * .46, z + depth / 2 + .35);
    for (let i = -4; i <= 4; i++) {
      piece('#a94c35', .85, height * .92, 1, x + i * width / 10, base + height * .46, z + depth / 2 + .75);
    }
    const eaves = base + height;
    piece('#54564b', width + 3, .85, depth + 3, x, eaves - .6, z);
    roof(x, eaves, z, width + 8, depth + 9, depth * .24, roofTone);
    if (tiers > 1) {
      piece('#83382a', width * .78, 5, depth * .72, x, eaves + 4.5, z);
      roof(x, eaves + 7, z, width * .87, depth * .82, depth * .26, roofTone);
    }
  }

  // Stylized north–south layout. Distances and building dimensions are illustrative.
  piece('#82735c', 2200, 3, 2600, 0, -9, 0);
  piece('#526a65', 859, .6, 1086, 0, -3.4, -8);
  piece('#ac9575', 752, 3, 985, 0, -1.55, -6);
  piece('#b7a38a', 410, .16, 942, 0, .02, -4);
  piece('#d2bd9c', 23, .24, 919, 0, .12, 0);
  for (let z = -436; z <= 446; z += 28) {
    piece('#a9967d', 390, .08, .33, 0, .14, z);
  }

  for (const x of [-371, 371]) {
    piece('#743e35', 9, 13, 974, x, 6.5, -6);
    piece('#ae7950', 11, 1.4, 976, x, 13.35, -6);
  }
  for (const z of [-490, 481]) {
    piece('#743e35', 735, 12, 9, 0, 6, z);
    piece('#ae7950', 738, 1.4, 11, 0, 12.7, z);
    for (const x of [-368, 368]) hall(x, z, 21, 24, 16, { base: 10, tiers: 2 });
  }

  // Meridian Gate and its projecting wings.
  piece('#8c4034', 177, 15, 32, 0, 7.5, 414);
  for (const x of [-24, 0, 24]) piece('#332925', 9, 10, .8, x, 5, 430.4);
  hall(0, 414, 112, 26, 16, { base: 15, tiers: 2 });
  for (const x of [-80, 80]) {
    piece('#8c4034', 15, 15, 104, x, 7.5, 464);
    hall(x, 470, 13, 68, 10, { base: 15 });
    hall(x, 513, 25, 22, 11, { base: 15 });
  }

  hall(0, 263, 72, 27, 12, { base: 4, tiers: 2 });
  // The Hall of Supreme Harmony sits on a broad three-level terrace.
  for (let step = 0; step < 3; step++) {
    piece('#d5c8b9', 112 - step * 12, 2.8, 102 - step * 11, 0, 1.4 + step * 2.8, 102);
  }
  hall(0, 102, 83, 35, 17, { base: 8.4, tiers: 2, roofTone: '#c37828' });
  hall(0, 31, 33, 29, 12, { base: 5 });
  hall(0, -28, 63, 34, 15, { base: 5, tiers: 2 });
  hall(0, -108, 37, 21, 10, { base: 3 });
  hall(0, -179, 61, 27, 14, { base: 4, tiers: 2 });
  hall(0, -227, 28, 23, 9);
  hall(0, -275, 46, 24, 12);
  hall(0, -365, 37, 24, 11, { base: 4, tiers: 2 });
  hall(0, -477, 52, 26, 14, { base: 12, tiers: 2 });

  for (const side of [-1, 1]) {
    for (const x of [101, 159, 224, 286, 336]) {
      for (let row = 0; row < 11; row++) {
        const z = -425 + row * 83 + (x % 3) * 4;
        const width = x === 101 ? 47 : 34 + row % 3 * 5;
        hall(side * x, z, width, 18 + row % 3 * 4, 7 + row % 3 * 2, { roofTone: row % 4 === 0 ? '#866047' : '#9e592b' });
        if (row % 3 === 1 && x > 150) {
          piece('#94584a', 46, 3.8, 2.2, side * x, 1.9, z + 24);
        }
      }
    }
    for (const z of [-413, -382, -347, 200, 213, 227]) {
      for (const x of [29, 43, 57]) {
        piece('#4a5340', 7, 9 + x % 3, 7.5, x * side, 5, z + x % 5);
      }
    }
  }

  for (const { color, geometry, transforms } of batches.values()) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: .88, flatShading: geometry === roofGeometry });
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    scene.add(mesh);
  }
  return scene;
}

export function playPalaceFlight(stage, onCaption, onFinish) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.replaceChildren(renderer.domElement);

  const scene = palaceScene();
  const camera = new THREE.PerspectiveCamera(57, 1, .8, 3500);
  const duration = 15_500;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cameraPath = new THREE.CatmullRomCurve3([
    vector(10, 30, 594), vector(8, 44, 505), vector(3, 56, 406),
    vector(-6, 58, 266), vector(-12, 57, 155), vector(-10, 53, 54),
    vector(-9, 56, -42), vector(-12, 103, -185), vector(-75, 264, -356),
    vector(-255, 690, -652),
  ]);
  const lookPath = new THREE.CatmullRomCurve3([
    vector(0, 32, 349), vector(0, 35, 267), vector(0, 27, 155),
    vector(0, 32, 90), vector(0, 24, 0), vector(0, 23, -116),
    vector(0, 18, -203), vector(0, 8, -313), vector(0, 0, -288),
    vector(0, 0, -12),
  ]);
  const position = new THREE.Vector3();
  const target = new THREE.Vector3();
  const clock = performance.now();
  let frame;
  let progress = reducedMotion ? 1 : 0;
  let currentCaption;

  function paint() {
    cameraPath.getPoint(progress, position);
    lookPath.getPoint(progress, target);
    // Pull farther back in portrait so the final frame includes the east and west wings.
    const reveal = THREE.MathUtils.smoothstep(progress, .77, 1);
    const portraitPullback = Math.max(1, 1.17 / camera.aspect);
    position.lerpVectors(target, position, 1 + reveal * (portraitPullback - 1));
    camera.position.copy(position);
    camera.lookAt(target);
    renderer.render(scene, camera);

    const label = progress < .31 ? '오문 · 午门'
      : progress < .67 ? '태화전 · 太和殿'
      : '자금성 전경 · 紫禁城';
    if (label !== currentCaption) {
      currentCaption = label;
      onCaption(label);
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  function tick(now) {
    const elapsed = Math.min(1, (now - clock) / duration);
    progress = elapsed < .85 ? elapsed : .85 + .15 * THREE.MathUtils.smoothstep(elapsed, .85, 1);
    paint();
    if (elapsed < 1) frame = requestAnimationFrame(tick);
    else onFinish();
  }
  if (reducedMotion) onFinish();
  else frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    const geometries = new Set();
    const materials = new Set();
    scene.traverse((object) => {
      if (!object.isMesh) return;
      geometries.add(object.geometry);
      materials.add(object.material);
      object.dispose?.();
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
}
