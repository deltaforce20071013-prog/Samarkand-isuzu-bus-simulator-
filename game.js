
import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import { GLTFLoader } from
'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

// =====================================
// SAMARKAND BUS SIMULATOR
// COMPLETE GAME.JS
// =====================================

const game = document.getElementById('game');
const loading = document.getElementById('loading');

let scene;
let camera;
let renderer;
let bus = null;
let clock;

let currentProgress = 0;
let gameStarted = false;

// =====================================
// LOADING SYSTEM
// =====================================

function updateLoading(percent, message) {

    const safePercent = Math.max(
        0,
        Math.min(100, Math.floor(percent))
    );

    currentProgress = Math.max(
        currentProgress,
        safePercent
    );

    const fill =
        document.getElementById('progress-fill');

    const text =
        document.getElementById('progress-text');

    const status =
        document.getElementById('loading-status');

    if (fill) {
        fill.style.width = currentProgress + '%';
    }

    if (text) {
        text.textContent = currentProgress + '%';
    }

    if (status && message) {
        status.textContent = message;
    }
}

function hideLoading() {

    updateLoading(
        100,
        'O‘yin tayyor!'
    );

    setTimeout(() => {

        if (loading) {
            loading.style.display = 'none';
        }

    }, 500);
}

function loadingError(message) {

    const status =
        document.getElementById('loading-status');

    if (status) {
        status.textContent = message;
    }

    console.error(message);
}

// =====================================
// CREATE SCENE
// =====================================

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

// =====================================
// CREATE CAMERA
// =====================================

function createCamera() {

    camera = new THREE.PerspectiveCamera(
        65,
        window.innerWidth / window.innerHeight,
        0.1,
        300
    );

    camera.position.set(
        12,
        7,
        14
    );

    camera.lookAt(
        0,
        2,
        0
    );
}

// =====================================
// CREATE RENDERER
// =====================================

function createRenderer() {

    renderer = new THREE.WebGLRenderer({

        antialias: false,

        alpha: false,

        powerPreference: 'high-performance'

    });

    renderer.setPixelRatio(
        Math.min(
            window.devicePixelRatio,
            1.5
        )
    );

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.shadowMap.enabled = false;

    renderer.outputColorSpace =
        THREE.SRGBColorSpace;

    renderer.toneMapping =
        THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.15;

    game.appendChild(
        renderer.domElement
    );
}

// =====================================
// LIGHTING
// =====================================

function createLights() {

    const ambient =
        new THREE.HemisphereLight(
            0xffffff,
            0x52616b,
            2
        );

    scene.add(ambient);

    const sunlight =
        new THREE.DirectionalLight(
            0xffffff,
            2.2
        );

    sunlight.position.set(
        35,
        55,
        25
    );

    scene.add(sunlight);
}

// =====================================
// CREATE 100 x 100 MAP
// =====================================

function createMap() {

    // Ground

    const ground =
        new THREE.Mesh(

            new THREE.PlaneGeometry(
                100,
                100
            ),

            new THREE.MeshStandardMaterial({

                color: 0x527b43,

                roughness: 1

            })

        );

    ground.rotation.x = -Math.PI / 2;

    ground.position.y = -0.03;

    scene.add(ground);

    // Road

    const road =
        new THREE.Mesh(

            new THREE.PlaneGeometry(
                12,
                100
            ),

            new THREE.MeshStandardMaterial({

                color: 0x33383d,

                roughness: 0.95

            })

        );

    road.rotation.x = -Math.PI / 2;

    road.position.y = 0.01;

    scene.add(road);

    // Road markings

    const lineMaterial =
        new THREE.MeshBasicMaterial({

            color: 0xffffff

        });

    for (
        let z = -46;
        z <= 46;
        z += 8
    ) {

        const line =
            new THREE.Mesh(

                new THREE.PlaneGeometry(
                    0.18,
                    4
                ),

                lineMaterial

            );

        line.rotation.x = -Math.PI / 2;

        line.position.set(
            0,
            0.035,
            z
        );

        scene.add(line);
    }

    // Map boundary

    const boundary =
        new THREE.GridHelper(
            100,
            20,
            0x9acb80,
            0x77966b
        );

    boundary.position.y = 0.025;

    scene.add(boundary);
}

// =====================================
// LOAD BUS MODEL
// =====================================

function loadBus() {

    updateLoading(
        0,
        'Avtobus modeli yuklanmoqda...'
    );

    const loader = new GLTFLoader();

    loader.load(

        './assets/bus.glb',

        function(gltf) {

            try {

                updateLoading(
                    95,
                    'Avtobus tayyorlanmoqda...'
                );

                bus = gltf.scene;

                bus.name = 'ISUZU_SAZ_HC40';

                // Calculate dimensions

                const box =
                    new THREE.Box3().setFromObject(bus);

                const size =
                    new THREE.Vector3();

                box.getSize(size);

                const horizontalSize =
                    Math.max(
                        size.x,
                        size.z
                    );

                // Normalize size

                if (horizontalSize > 0) {

                    const scale =
                        9 / horizontalSize;

                    bus.scale.multiplyScalar(
                        scale
                    );
                }

                // Center model

                const centerBox =
                    new THREE.Box3().setFromObject(bus);

                const centerPoint =
                    new THREE.Vector3();

                centerBox.getCenter(
                    centerPoint
                );

                bus.position.x -= centerPoint.x;

                bus.position.z -= centerPoint.z;

                // Place on ground

                const finalBox =
                    new THREE.Box3().setFromObject(bus);

                bus.position.y -= finalBox.min.y;

                // Model optimization

                bus.traverse(function(object) {

                    if (object.isMesh) {

                        object.frustumCulled = true;

                    }

                });

                scene.add(bus);

                console.log(
                    'BUS MODEL LOADED SUCCESSFULLY'
                );

                console.log(
                    'Bus object:',
                    bus
                );

                hideLoading();

            } catch (error) {

                console.error(
                    'BUS PROCESSING ERROR:',
                    error
                );

                loadingError(
                    'Avtobus modelini tayyorlashda xatolik!'
                );
            }
        },

        function(xhr) {

            if (xhr.total > 0) {

                const percent =
                    (xhr.loaded / xhr.total) * 95;

                updateLoading(
                    percent,
                    'Avtobus yuklanmoqda...'
                );

            } else {

                updateLoading(
                    currentProgress,
                    'Avtobus yuklanmoqda...'
                );
            }
        },

        function(error) {

            console.error(
                'BUS LOAD ERROR:',
                error
            );

            loadingError(
                'Avtobus yuklanmadi! assets/bus.glb manzilini tekshiring.'
            );
        }
    );
}

// =====================================
// WINDOW RESIZE
// =====================================

function resizeGame() {

    if (!camera || !renderer) {
        return;
    }

    camera.aspect =
        window.innerWidth /
        window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.setPixelRatio(
        Math.min(
            window.devicePixelRatio,
            1.5
        )
    );
}

window.addEventListener(
    'resize',
    resizeGame
);

// =====================================
// GAME LOOP
// =====================================

function animate() {

    requestAnimationFrame(animate);

    if (!renderer || !scene || !camera) {
        return;
    }

    const delta =
        Math.min(
            clock.getDelta(),
            0.05
        );

    if (bus) {

        bus.updateMatrixWorld();

    }

    renderer.render(
        scene,
        camera
    );
}

// =====================================
// START GAME
// =====================================

function startGame() {

    if (gameStarted) {
        return;
    }

    gameStarted = true;

    updateLoading(
        0,
        '3D dvigatel ishga tushmoqda...'
    );

    try {

        createScene();

        createCamera();

        createRenderer();

        createLights();

        createMap();

        updateLoading(
            0,
            'Avtobus modeli yuklanmoqda...'
        );

        animate();

        loadBus();

    } catch (error) {

        console.error(
            'GAME START ERROR:',
            error
        );

        loadingError(
            'O‘yinni ishga tushirishda xatolik!'
        );
    }
}

// =====================================
// INITIALIZATION
// =====================================

startGame();
