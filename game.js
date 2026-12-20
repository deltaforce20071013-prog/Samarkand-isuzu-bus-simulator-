
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/* =========================================
   SAMARKAND BUS SIMULATOR
   ========================================= */

const container = document.getElementById("game-container");

const loadingScreen = document.getElementById("loading-screen");
const loadingStatus = document.getElementById("loading-status");
const loadingDetail = document.getElementById("loading-detail");
const progressText = document.getElementById("progress-text");
const progressFill = document.getElementById("progress-fill");
const loadingError = document.getElementById("loading-error");
const retryButton = document.getElementById("retry-button");

const startScreen = document.getElementById("start-screen");
const startButton = document.getElementById("start-button");
const gameUI = document.getElementById("game-ui");

const speedDisplay = document.getElementById("speed");
const gearDisplay = document.getElementById("gear-display");
const gameMessage = document.getElementById("game-message");

let scene;
let camera;
let renderer;
let clock;

let bus = null;
let busLights = [];
let frontCamera;
let chaseCamera;

let gameReady = false;
let gameStarted = false;
let engineOn = false;
let lightsOn = false;

let speed = 0;
let steering = 0;
let steeringInput = 0;
let throttle = false;
let braking = false;
let clutchPressed = false;

let currentGear = "N";
let gearNumber = 0;

let cameraMode = "TPP";
let signal = 0;

let loadingProgress = 0;
let loadingTimer = null;
let animationStarted = false;

const MAX_SPEED = 90;
const ACCELERATION = 5.5;
const BRAKE_POWER = 15;
const FRICTION = 1.2;

const keys = {};

const gears = ["R", "N", "1", "2", "3", "4", "5", "6"];

/* =========================================
   LOADING SYSTEM
   ========================================= */

function setProgress(value, detail) {
  loadingProgress = Math.max(
    loadingProgress,
    Math.min(100, Math.floor(value))
  );

  progressFill.style.width = loadingProgress + "%";
  progressText.textContent = loadingProgress + "%";

  if (detail) {
    loadingDetail.textContent = detail;
  }
}

function beginLoading() {
  loadingScreen.hidden = false;
  startScreen.hidden = true;
  gameUI.hidden = true;

  loadingError.textContent = "";
  retryButton.hidden = true;

  loadingProgress = 0;
  setProgress(0, "Grafik tizim ishga tushmoqda");

  loadingStatus.textContent = "O'yin tayyorlanmoqda...";

  if (loadingTimer) {
    clearInterval(loadingTimer);
  }

  loadingTimer = setInterval(() => {
    if (loadingProgress < 88) {
      setProgress(
        loadingProgress + 1,
        "Avtobus modeli yuklanmoqda..."
      );
    }
  }, 300);
}

function finishLoading() {
  if (loadingTimer) {
    clearInterval(loadingTimer);
    loadingTimer = null;
  }

  setProgress(96, "Sahna tayyorlanmoqda...");

  setTimeout(() => {
    setProgress(100, "Yuklash yakunlandi");

    loadingStatus.textContent = "O'yin tayyor!";

    setTimeout(() => {
      loadingScreen.hidden = true;
      startScreen.hidden = false;
      gameReady = true;
    }, 500);
  }, 300);
}

function loadingFailed(message) {
  if (loadingTimer) {
    clearInterval(loadingTimer);
    loadingTimer = null;
  }

  loadingStatus.textContent = "Yuklash amalga oshmadi";
  loadingDetail.textContent = "Xatolik yuz berdi";
  loadingError.textContent = message;
  retryButton.hidden = false;
}

/* =========================================
   THREE.JS INITIALIZATION
   ========================================= */

function initializeGraphics() {
  scene = new THREE.Scene();

  scene.background = new THREE.Color(0x8bb7d1);

  scene.fog = new THREE.Fog(
    0x8bb7d1,
    80,
    240
  );

  camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.1,
    500
  );

  camera.position.set(0, 5, 12);

  renderer = new THREE.WebGLRenderer({
    antialias: false,
    alpha: false,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
  );

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.shadowMap.enabled = false;

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  const ambient = new THREE.HemisphereLight(
    0xffffff,
    0x657080,
    2.0
  );

  scene.add(ambient);

  const sun = new THREE.DirectionalLight(
    0xffffff,
    2.0
  );

  sun.position.set(40, 70, 30);
  scene.add(sun);

  createWorld();
}

/* =========================================
   100 x 100 METER WORLD
   ========================================= */

function createWorld() {

  const groundGeometry = new THREE.PlaneGeometry(
    100,
    100
  );

  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x71865d,
    roughness: 1
  });

  const ground = new THREE.Mesh(
    groundGeometry,
    groundMaterial
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.1;

  scene.add(ground);

  /* MAIN ROAD */

  const roadGeometry = new THREE.PlaneGeometry(
    14,
    100
  );

  const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0x30343a,
    roughness: 0.95
  });

  const road = new THREE.Mesh(
    roadGeometry,
    roadMaterial
  );

  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;

  scene.add(road);

  /* ROAD CENTER LINE */

  for (let z = -48; z < 50; z += 8) {

    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 4),
      new THREE.MeshBasicMaterial({
        color: 0xffffff
      })
    );

    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.03, z);

    scene.add(line);
  }

  /* ROAD SIDES */

  for (const x of [-7, 7]) {

    const side = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 100),
      new THREE.MeshBasicMaterial({
        color: 0xffffff
      })
    );

    side.rotation.x = -Math.PI / 2;
    side.position.set(x, 0.03, 0);

    scene.add(side);
  }

  /* SIMPLE BUILDINGS */

  const buildingColors = [
    0xbca58a,
    0xc5b8a0,
    0xd3c3a9,
    0xaaa08d,
    0xd8c7ac
  ];

  for (let i = 0; i < 16; i++) {

    const side = i % 2 === 0 ? -1 : 1;

    const x = side * (13 + Math.random() * 12);
    const z = -45 + i * 6;

    const width = 5 + Math.random() * 4;
    const height = 5 + Math.random() * 9;
    const depth = 5 + Math.random() * 4;

    const building = new THREE.Mesh(
      new THREE.BoxGeometry(
        width,
        height,
        depth
      ),
      new THREE.MeshStandardMaterial({
        color: buildingColors[
          Math.floor(Math.random() * buildingColors.length)
        ],
        roughness: 0.95
      })
    );

    building.position.set(
      x,
      height / 2,
      z
    );

    scene.add(building);
  }

  /* SKY DECORATION */

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(5, 12, 12),
    new THREE.MeshBasicMaterial({
      color: 0xffe6a0
    })
  );

  sun.position.set(-70, 80, -100);
  scene.add(sun);
}

/* =========================================
   BUS MODEL LOADING
   ========================================= */

function loadBus() {

  const loader = new GLTFLoader();

  loadingStatus.textContent = "Avtobus yuklanmoqda...";

  loader.load(
    "./assets/bus.glb",

    (gltf) => {

      try {

        bus = gltf.scene;

        bus.name = "ISUZU_SAZ_HC40";

        bus.position.set(0, 0, 0);

        /* MODEL SIZE NORMALIZATION */

        const box = new THREE.Box3().setFromObject(bus);

        const size = new THREE.Vector3();

        box.getSize(size);

        const longest = Math.max(
          size.x,
          size.y,
          size.z
        );

        if (longest > 0) {

          const scale = 10 / longest;

          bus.scale.setScalar(scale);
        }

        /* PLACE MODEL ON GROUND */

        const updatedBox = new THREE.Box3().setFromObject(bus);

        bus.position.y -= updatedBox.min.y;

        bus.position.z = 0;

        scene.add(bus);

        bus.traverse((object) => {

          if (object.isMesh) {

            object.castShadow = false;
            object.receiveShadow = false;

            if (object.material) {
              object.material.needsUpdate = true;
            }
          }
        });

        /* CAMERA POSITIONS */

        frontCamera = new THREE.Vector3(
          0,
          2.2,
          -1
        );

        chaseCamera = new THREE.Vector3(
          0,
          5,
          12
        );

        gameMessage.textContent = "ISUZU SAZ HC 40 yuklandi";

        finishLoading();

      } catch (error) {

        console.error(error);

        loadingFailed(
          "Modelni sahnaga joylashtirishda xato: " +
          error.message
        );
      }
    },

    (event) => {

      if (event.lengthComputable && event.total > 0) {

        const actual = Math.floor(
          (event.loaded / event.total) * 85
        );

        setProgress(
          Math.max(loadingProgress, actual),
          "Avtobus modeli yuklanmoqda..."
        );
      }
    },

    (error) => {

      console.error("BUS LOAD ERROR:", error);

      loadingFailed(
        "assets/bus.glb topilmadi yoki yuklanmadi. " +
        "GitHub fayl manzilini tekshiring."
      );
    }
  );
}

/* =========================================
   GAME START
   ========================================= */

function startGame() {

  if (!gameReady || !bus) return;

  gameStarted = true;

  startScreen.hidden = true;
  gameUI.hidden = false;

  engineOn = true;

  showMessage("Dvigatel ishga tushdi");

  if (!animationStarted) {
    animationStarted = true;
    animate();
  }
}

/* =========================================
   MESSAGE SYSTEM
   ========================================= */

function showMessage(message) {

  gameMessage.textContent = message;

  gameMessage.style.display = "block";

  clearTimeout(showMessage.timer);

  showMessage.timer = setTimeout(() => {
    gameMessage.textContent = "";
  }, 2000);
}

/* =========================================
   GEARBOX
   ========================================= */

function changeGear(value) {

  if (speed > 2) {
    showMessage("Avval avtobusni to'xtating");
    return;
  }

  if (!clutchPressed) {
    showMessage("Uzatma uchun clutch bosing");
    return;
  }

  currentGear = value;

  gearDisplay.textContent = value;

  if (value === "R") {
    gearNumber = -1;
  } else if (value === "N") {
    gearNumber = 0;
  } else {
    gearNumber = Number(value);
  }

  showMessage("Uzatma: " + value);
}

/* =========================================
   BUS PHYSICS
   ========================================= */

function updatePhysics(delta) {

  if (!bus || !gameStarted) return;

  if (!engineOn) {
    throttle = false;
  }

  const dt = Math.min(delta, 0.05);

  /* ACCELERATION */

  if (throttle && engineOn && !clutchPressed) {

    if (gearNumber > 0) {

      speed += ACCELERATION * gearNumber / 3 * dt;

    } else if (gearNumber === -1) {

      speed -= ACCELERATION * dt;
    }
  }

  /* BRAKING */

  if (braking) {

    if (speed > 0) {
      speed -= BRAKE_POWER * dt;
    } else if (speed < 0) {
      speed += BRAKE_POWER * dt;
    }
  }

  /* FRICTION */

  if (!throttle && !braking) {

    if (speed > 0) {
      speed -= FRICTION * dt;
    } else if (speed < 0) {
      speed += FRICTION * dt;
    }
  }

  if (Math.abs(speed) < 0.15) {
    speed = 0;
  }

  speed = THREE.MathUtils.clamp(
    speed,
    -20,
    MAX_SPEED
  );

  /* STEERING */

  const steeringSpeed = speed === 0 ? 1.8 : 1.2;

  steering = THREE.MathUtils.damp(
    steering,
    steeringInput,
    steeringSpeed,
    dt
  );

  /* BUS MOVEMENT */

  const speedMS = speed / 3.6;

  const direction = bus.rotation.y;

  const turningStrength = THREE.MathUtils.clamp(
    Math.abs(speedMS) / 5,
    0,
    1
  );

  bus.rotation.y +=
    steering *
    turningStrength *
    speedMS *
    0.035 *
    dt;

  bus.position.x += Math.sin(direction) * speedMS * dt;

  bus.position.z += Math.cos(direction) * speedMS * dt;

  /* WORLD LIMIT */

  bus.position.x = THREE.MathUtils.clamp(
    bus.position.x,
    -45,
    45
  );

  bus.position.z = THREE.MathUtils.clamp(
    bus.position.z,
    -45,
    45
  );

  speedDisplay.textContent = Math.round(
    Math.abs(speed)
  );
}

/* =========================================
   CAMERA SYSTEM
   ========================================= */

function updateCamera(delta) {

  if (!bus) return;

  const dt = Math.min(delta, 0.05);

  const rotation = bus.rotation.y;

  if (cameraMode === "TPP") {

    const distance = 12;

    const target = new THREE.Vector3(
      bus.position.x - Math.sin(rotation) * distance,
      bus.position.y + 5,
      bus.position.z - Math.cos(rotation) * distance
    );

    camera.position.lerp(
      target,
      1 - Math.exp(-4 * dt)
    );

    const lookAt = new THREE.Vector3(
      bus.position.x,
      bus.position.y + 2,
      bus.position.z
    );

    camera.lookAt(lookAt);

  } else {

    const offset = new THREE.Vector3(
      0,
      2.2,
      -1
    );

    offset.applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rotation
    );

    const target = bus.position.clone().add(offset);

    camera.position.lerp(
      target,
      1 - Math.exp(-8 * dt)
    );

    const forward = new THREE.Vector3(
      Math.sin(rotation),
      0,
      Math.cos(rotation)
    );

    camera.lookAt(
      target.clone().add(forward)
    );
  }
}

/* =========================================
   LIGHT SYSTEM
   ========================================= */

function toggleLights() {

  lightsOn = !lightsOn;

  if (!bus) return;

  bus.traverse((object) => {

    if (object.isMesh && object.material) {

      const name = object.name.toLowerCase();

      if (
        name.includes("headlight") ||
        name.includes("light")
      ) {
        if (object.material.emissive) {
          object.material.emissive.set(
            lightsOn ? 0xffffcc : 0x000000
          );
        }
      }
    }
  });

  showMessage(
    lightsOn ? "Chiroqlar yoqildi" : "Chiroqlar o'chirildi"
  );
}

/* =========================================
   ENGINE
   ========================================= */

function toggleEngine() {

  engineOn = !engineOn;

  if (!engineOn) {
    throttle = false;
  }

  showMessage(
    engineOn ? "Dvigatel yoqildi" : "Dvigatel o'chirildi"
  );
}

/* =========================================
   CAMERA SWITCH
   ========================================= */

document.getElementById("camera-button").addEventListener(
  "click",
  () => {

    cameraMode = cameraMode === "TPP" ? "FPP" : "TPP";

    showMessage("Kamera: " + cameraMode);
  }
);

/* =========================================
   CONTROL BUTTONS
   ========================================= */

function holdButton(id, callbackDown, callbackUp) {

  const element = document.getElementById(id);

  element.addEventListener("pointerdown", (event) => {
    event.preventDefault();

    element.setPointerCapture(event.pointerId);

    callbackDown();
  });

  const release = (event) => {
    event.preventDefault();
    callbackUp();
  };

  element.addEventListener("pointerup", release);
  element.addEventListener("pointercancel", release);
  element.addEventListener("lostpointercapture", release);
}

holdButton(
  "accelerator",
  () => throttle = true,
  () => throttle = false
);

holdButton(
  "brake",
  () => braking = true,
  () => braking = false
);

holdButton(
  "clutch",
  () => clutchPressed = true,
  () => clutchPressed = false
);

holdButton(
  "steer-left",
  () => steeringInput = -1,
  () => {
    if (steeringInput < 0) steeringInput = 0;
  }
);

holdButton(
  "steer-right",
  () => steeringInput = 1,
  () => {
    if (steeringInput > 0) steeringInput = 0;
  }
);

/* =========================================
   GEAR BUTTONS
   ========================================= */

document.getElementById("gear-up").addEventListener(
  "click",
  () => {

    if (!clutchPressed) {
      showMessage("Clutchni bosing");
      return;
    }

    if (gearNumber >= 6) return;

    changeGear(String(gearNumber + 1));
  }
);

document.getElementById("gear-down").addEventListener(
  "click",
  () => {

    if (!clutchPressed) {
      showMessage("Clutchni bosing");
      return;
    }

    if (gearNumber <= 1) return;

    changeGear(String(gearNumber - 1));
  }
);

document.getElementById("gear-neutral").addEventListener(
  "click",
  () => changeGear("N")
);

document.getElementById("reverse-button").addEventListener(
  "click",
  () => changeGear("R")
);

document.getElementById("lights-button").addEventListener(
  "click",
  toggleLights
);

document.getElementById("engine-button").addEventListener(
  "click",
  toggleEngine
);

/* =========================================
   TURN SIGNAL
   ========================================= */

document.getElementById("signal-button").addEventListener(
  "click",
  () => {

    signal++;

    if (signal > 2) signal = 0;

    if (signal === 0) {
      showMessage("Burilish chiroqlari o'chirildi");
    }

    if (signal === 1) {
      showMessage("Chap burilish");
    }

    if (signal === 2) {
      showMessage("O'ng burilish");
    }
  }
);

/* =========================================
   KEYBOARD SUPPORT
   ========================================= */

window.addEventListener("keydown", (event) => {

  keys[event.code] = true;

  if (event.code === "ArrowUp") throttle = true;
  if (event.code === "ArrowDown") braking = true;

  if (event.code === "ArrowLeft") steeringInput = -1;
  if (event.code === "ArrowRight") steeringInput = 1;

  if (event.code === "Space") clutchPressed = true;
});

window.addEventListener("keyup", (event) => {

  keys[event.code] = false;

  if (event.code === "ArrowUp") throttle = false;
  if (event.code === "ArrowDown") braking = false;

  if (
    event.code === "ArrowLeft" ||
    event.code === "ArrowRight"
  ) {
    steeringInput = 0;
  }

  if (event.code === "Space") clutchPressed = false;
});

/* =========================================
   GAME LOOP
   ========================================= */

function animate() {

  if (!gameStarted) return;

  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  updatePhysics(delta);

  updateCamera(delta);

  renderer.render(scene, camera);
}

/* =========================================
   WINDOW RESIZE
   ========================================= */

window.addEventListener("resize", () => {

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
});

/* =========================================
   BUTTON EVENTS
   ========================================= */

startButton.addEventListener("click", startGame);

retryButton.addEventListener("click", () => {
  window.location.reload();
});

/* =========================================
   INITIALIZATION
   ========================================= */

async function initializeGame() {

  beginLoading();

  try {

    setProgress(3, "Three.js tekshirilmoqda...");

    initializeGraphics();

    setProgress(8, "Xarita yaratilmoqda...");

    loadBus();

  } catch (error) {

    console.error("INITIALIZATION ERROR:", error);

    loadingFailed(
      "O'yinni ishga tushirishda xato: " +
      error.message
    );
  }
}

initializeGame();
