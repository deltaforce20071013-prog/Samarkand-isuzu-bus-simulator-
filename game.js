
import * as THREE from
  'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import { GLTFLoader } from
  'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

// ===============================
// SAMARKAND BUS SIMULATOR
// 3D ENGINE
// ===============================

const game = document.getElementById('game');
const loading = document.getElementById('loading');

let scene, camera, renderer;
let bus = null;
let clock;

// ===============================
// LOADING MESSAGE
// ===============================

function showLoading(message) {
  loading.style.display = 'flex';
  loading.innerHTML = `
    <h1>SAMARKAND BUS SIMULATOR</h1>
    <p>${message}</p>
  `;
}

function hideLoading() {
  loading.style.display = 'none';
}

// ===============================
// SCENE
// ===============================

function createScene() {
  scene = new THREE.Scene();

  scene.background = new THREE.Color(0x87ceeb);

  scene.fog = new THREE.Fog(
    0x87ceeb,
    65,
    160
  );

  clock = new THREE.Clock();
}

// ===============================
// CAMERA
// ===============================

function createCamera() {
  camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    300
  );

  camera.position.set(12, 7, 14);

  camera.lookAt(0, 2, 0);
}

// ===============================
// RENDERER
// ===============================

function createRenderer() {
  renderer = new THREE.WebGLRenderer({
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance'
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.shadowMap.enabled = false;

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  renderer.toneMappingExposure = 1.15;

  game.appendChild(renderer.domElement);
}

// ===============================
// LIGHTING
// ===============================

function createLights() {
  const ambient = new THREE.HemisphereLight(
    0xffffff,
    0x52616b,
    2
  );

  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(
    0xffffff,
    2.2
  );

  sunlight.position.set(35, 55, 25);

  scene.add(sunlight);
}

// ===============================
// 100 x 100 METER MAP
// ===============================

function createMap() {

  // Ground

  const groundGeometry = new THREE.PlaneGeometry(
    100,
    100
  );

  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x527b43,
    roughness: 1
  });

  const ground = new THREE.Mesh(
    groundGeometry,
    groundMaterial
  );

  ground.rotation.x = -Math.PI / 2;

  ground.position.y = -0.03;

  scene.add(ground);

  // Road

  const roadGeometry = new THREE.PlaneGeometry(
    12,
    100
  );

  const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0x33383d,
    roughness: 0.95
  });

  const road = new THREE.Mesh(
    roadGeometry,
    roadMaterial
  );

  road.rotation.x = -Math.PI / 2;

  road.position.y = 0.01;

  scene.add(road);

  // Road markings

  for (let z = -46; z <= 46; z += 8) {

    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 4),
      new THREE.MeshBasicMaterial({
        color: 0xffffff
      })
    );

    line.rotation.x = -Math.PI / 2;

    line.position.set(0, 0.035, z);

    scene.add(line);
  }

  // Map boundary

  const boundary = new THREE.GridHelper(
    100,
    20,
    0x9acb80,
    0x77966b
  );

  boundary.position.y = 0.025;

  scene.add(boundary);
}

// ===============================
// BUS MODEL
// ===============================

function loadBus() {

  showLoading('Avtobus modeli yuklanmoqda...');

  const loader = new GLTFLoader();

  loader.load(
    './assets/bus.glb',

    function(gltf) {

      bus = gltf.scene;

      bus.name = 'ISUZU_SAZ_HC40';

      // Model dimensions

      const box = new THREE.Box3().setFromObject(bus);

      const size = new THREE.Vector3();

      box.getSize(size);

      // Normalize model size

      const horizontalSize = Math.max(
        size.x,
        size.z
      );

      if (horizontalSize > 0) {
        const scale = 9 / horizontalSize;
        bus.scale.multiplyScalar(scale);
      }

      // Center model

      const center = new THREE.Box3().setFromObject(bus);

      const centerPoint = new THREE.Vector3();

      center.getCenter(centerPoint);

      bus.position.x -= centerPoint.x;
      bus.position.z -= centerPoint.z;

      const finalBox = new THREE.Box3().setFromObject(bus);

      bus.position.y -= finalBox.min.y;

      scene.add(bus);

      console.log('ISUZU BUS LOADED');
      console.log('Bus parts:', []);

      bus.traverse(function(object) {
        if (object.isMesh) {
          object.frustumCulled = true;

          if (object.material) {
            object.material.side = THREE.FrontSide;
          }
        }
      });

      hideLoading();
    },

    function(xhr) {

      if (xhr.total > 0) {
        const percent = Math.round(
          xhr.loaded / xhr.total * 100
        );

        showLoading(
          'Avtobus yuklanmoqda: ' + percent + '%'
        );
      }
    },

    function(error) {

      console.error('BUS LOAD ERROR:', error);

      showLoading(
        'Avtobus yuklanmadi. assets/bus.glb manzilini tekshiring.'
      );
    }
  );
}

// ===============================
// WINDOW RESIZE
// ===============================

function resizeGame() {

  if (!camera || !renderer) return;

  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );
}

window.addEventListener(
  'resize',
  resizeGame
);

// ===============================
// GAME LOOP
// ===============================

function animate() {

  requestAnimationFrame(animate);

  const delta = Math.min(
    clock.getDelta(),
    0.05
  );

  if (bus) {
    // Bus is ready for future controls.
    bus.updateMatrixWorld();
  }

  renderer.render(scene, camera);
}

// ===============================
// START GAME
// ===============================

function startGame() {

  try {

    createScene();

    createCamera();

    createRenderer();

    createLights();

    createMap();

    loadBus();

    animate();

  } catch (error) {

    console.error(error);

    showLoading(
      'O‘yinni ishga tushirishda xatolik yuz berdi.'
    );
  }
}

startGame();
