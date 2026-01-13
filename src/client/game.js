import * as THREE from 'three';

const { Client } = Colyseus;

// === THREE.JS SETUP ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Floor
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(50, 50),
  new THREE.MeshStandardMaterial({ color: 0x228B22 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// Grid
const grid = new THREE.GridHelper(50, 50, 0x000000, 0x444444);
scene.add(grid);

// Lighting
const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(5, 10, 5);
scene.add(light);
scene.add(new THREE.AmbientLight(0x606060));

// === PLAYERS ===
const playerMeshes = new Map();
let room, mySessionId;
let myPosition = { x: 0, y: 0, z: 0 };
let myRotation = 0;

function createBeanMesh(color) {
  const group = new THREE.Group();
  
  const bodyGeometry = new THREE.CapsuleGeometry(0.3, 0.8, 8, 16);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.y = 0.7;
  group.add(body);
  
  const eyeGeometry = new THREE.SphereGeometry(0.08, 8, 8);
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const pupilGeometry = new THREE.SphereGeometry(0.04, 8, 8);
  const pupilMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
  
  const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  leftEye.position.set(-0.12, 0.95, -0.25);
  group.add(leftEye);
  const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
  leftPupil.position.set(-0.12, 0.95, -0.32);
  group.add(leftPupil);
  
  const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  rightEye.position.set(0.12, 0.95, -0.25);
  group.add(rightEye);
  const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
  rightPupil.position.set(0.12, 0.95, -0.32);
  group.add(rightPupil);
  
  return group;
}

function createPlayerMesh(sessionId, x = 0, z = 0, rotation = 0) {
  const isMe = sessionId === mySessionId;
  const color = isMe ? 0x4444ff : Math.random() * 0xffffff;
  
  const mesh = createBeanMesh(color);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = rotation;
  
  // Only add other players to scene (first person = don't see self)
  if (!isMe) {
    scene.add(mesh);
  }
  
  playerMeshes.set(sessionId, mesh);
  console.log('Created mesh for', sessionId, isMe ? '(me - hidden)' : '(other)');
  return mesh;
}

async function connect() {
  const client = new Client(`ws://${window.location.hostname}:2567`);
  
  try {
    room = await client.joinOrCreate('my_room', { name: 'Player' });
    mySessionId = room.sessionId;
    console.log('Connected as:', mySessionId);

    // Create my own mesh (hidden in first person)
    createPlayerMesh(mySessionId);

    // When another player joins
    room.onMessage("playerJoined", (data) => {
      console.log('Player joined:', data.sessionId);
      if (!playerMeshes.has(data.sessionId)) {
        createPlayerMesh(data.sessionId, data.x, data.z, data.rotation);
      }
    });

    // When another player moves
    room.onMessage("playerMoved", (data) => {
      const mesh = playerMeshes.get(data.sessionId);
      if (mesh) {
        mesh.position.set(data.x, 0, data.z);
        mesh.rotation.y = data.rotation;
      }
    });

    // When a player leaves
    room.onMessage("playerLeft", (data) => {
      console.log('Player left:', data.sessionId);
      const mesh = playerMeshes.get(data.sessionId);
      if (mesh) {
        scene.remove(mesh);
        playerMeshes.delete(data.sessionId);
      }
    });

  } catch (error) {
    console.error('Connection error:', error);
  }
}

// === INPUT ===
const keys = {};
document.addEventListener('keydown', (e) => keys[e.key.toLowerCase()] = true);
document.addEventListener('keyup', (e) => keys[e.key.toLowerCase()] = false);

// Mouse look
let isPointerLocked = false;
renderer.domElement.addEventListener('click', () => {
  renderer.domElement.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  isPointerLocked = document.pointerLockElement === renderer.domElement;
});

document.addEventListener('mousemove', (e) => {
  if (!isPointerLocked) return;
  myRotation -= e.movementX * 0.002;
});

let lastSentTime = 0;
const SEND_RATE = 50; // 20 updates per second

function handleInput() {
  if (!room) return;
  
  const speed = 0.1;
  let moved = false;
  
  const forward = new THREE.Vector3(
    Math.sin(myRotation),
    0,
    Math.cos(myRotation)
  );
  const right = new THREE.Vector3(
    Math.sin(myRotation + Math.PI / 2),
    0,
    Math.cos(myRotation + Math.PI / 2)
  );
  
  if (keys['w']) {
    myPosition.x -= forward.x * speed;
    myPosition.z -= forward.z * speed;
    moved = true;
  }
  if (keys['s']) {
    myPosition.x += forward.x * speed;
    myPosition.z += forward.z * speed;
    moved = true;
  }
  if (keys['a']) {
    myPosition.x -= right.x * speed;
    myPosition.z -= right.z * speed;
    moved = true;
  }
  if (keys['d']) {
    myPosition.x += right.x * speed;
    myPosition.z += right.z * speed;
    moved = true;
  }
  
  // Update camera (first person)
  camera.position.set(myPosition.x, 0.95, myPosition.z);
  camera.rotation.y = myRotation;
  
  // Rate-limited network updates
  const now = Date.now();
  if ((moved || isPointerLocked) && now - lastSentTime > SEND_RATE) {
    room.send('move', { 
      x: myPosition.x, 
      y: myPosition.y, 
      z: myPosition.z,
      rotation: myRotation 
    });
    lastSentTime = now;
  }
}

function animate() {
  requestAnimationFrame(animate);
  handleInput();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

connect();
animate();