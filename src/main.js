import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as Astro from 'astronomy-engine'

console.log('Main.js loaded');
console.log('THREE:', THREE ? 'Loaded' : 'Missing');
console.log('Astro:', Astro ? 'Loaded' : 'Missing');

// --- Configuration ---
const AU = 100; // 1 AU = 100 Three.js units
const PLANET_SCALE = 5; // Scale planet sizes for visibility. Increased for better visibility.
const SUN_SIZE = 5;

const bodies = [
  { name: 'Mercury', body: Astro.Body.Mercury, color: 0x8c8c8c, size: 0.38 },
  { name: 'Venus', body: Astro.Body.Venus, color: 0xffcc33, size: 0.95 },
  { name: 'Earth', body: Astro.Body.Earth, color: 0x2271b3, size: 1.0 },
  { name: 'Mars', body: Astro.Body.Mars, color: 0xe27b58, size: 0.53 },
  { name: 'Jupiter', body: Astro.Body.Jupiter, color: 0xd39c7e, size: 11.2 },
  { name: 'Saturn', body: Astro.Body.Saturn, color: 0xc5ab6e, size: 9.45 },
  { name: 'Uranus', body: Astro.Body.Uranus, color: 0xbbe1e4, size: 4.0 },
  { name: 'Neptune', body: Astro.Body.Neptune, color: 0x6081ff, size: 3.88 },
];

// --- Scene Setup ---
const canvas = document.querySelector('#solar-canvas');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 10000);
camera.position.set(150, 150, 150);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

// --- Lighting ---
const sunLight = new THREE.PointLight(0xffffff, 2, 0); // Infinite range
scene.add(sunLight);

const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
scene.add(ambientLight);

// --- Sun ---
const sunGeometry = new THREE.SphereGeometry(SUN_SIZE, 32, 32);
const sunMaterial = new THREE.MeshStandardMaterial({
  color: 0xffcc00,
  emissive: 0xffaa00,
  emissiveIntensity: 1,
});
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
scene.add(sun);

// --- Starfield ---
function createStarfield() {
  const starGeometry = new THREE.BufferGeometry();
  const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5 });
  const starVertices = [];
  for (let i = 0; i < 10000; i++) {
    const x = (Math.random() - 0.5) * 5000;
    const y = (Math.random() - 0.5) * 5000;
    const z = (Math.random() - 0.5) * 5000;
    starVertices.push(x, y, z);
  }
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);
}
createStarfield();

// --- Planets ---
const planetMeshes = {};
bodies.forEach(data => {
  const geometry = new THREE.SphereGeometry(data.size * PLANET_SCALE, 32, 32);
  const material = new THREE.MeshStandardMaterial({ color: data.color });
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);
  planetMeshes[data.name] = mesh;

  // --- Orbit Lines ---
  const period = Astro.PlanetOrbitalPeriod(data.body);
  const orbitPoints = [];
  const startTime = new Date('2000-01-01T12:00:00Z'); // Consistent start for sampling

  // Sample 256 points for a smooth orbit path
  for (let i = 0; i <= 256; i++) {
    const timeOffset = (i / 256) * period;
    const sampleTime = new Date(startTime.getTime() + timeOffset * 24 * 60 * 60 * 1000);
    const pos = Astro.HelioVector(data.body, sampleTime);
    orbitPoints.push(new THREE.Vector3(pos.x * AU, pos.z * AU, pos.y * AU));
  }

  const orbitGeometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);
  const orbitMaterial = new THREE.LineBasicMaterial({
    color: data.color,
    opacity: 0.4,
    transparent: true
  });
  const orbitLine = new THREE.LineLoop(orbitGeometry, orbitMaterial);
  scene.add(orbitLine);
});

// --- Time & Animation ---
let timeMultiplier = 1;
const speedSlider = document.querySelector('#speed-slider');
const speedValue = document.querySelector('#speed-value');
const timeLabel = document.querySelector('#current-time');

speedSlider.addEventListener('input', (e) => {
  timeMultiplier = parseFloat(e.target.value);
  speedValue.textContent = timeMultiplier + 'x';
});

document.querySelector('#reset-camera').addEventListener('click', () => {
  camera.position.set(150, 150, 150);
  controls.target.set(0, 0, 0);
});

let currentTime = new Date();

function updatePlanets() {
  try {
    // astronomy-engine functions accept Date objects (FlexibleDateTime) directly
    bodies.forEach(data => {
      const mesh = planetMeshes[data.name];
      const pos = Astro.HelioVector(data.body, currentTime);

      // pos.x, pos.y, pos.z are in AU
      mesh.position.set(pos.x * AU, pos.z * AU, pos.y * AU); // Swap Y and Z for Three.js coordinate system (Y is up)
    });

    timeLabel.textContent = currentTime.toLocaleString();
  } catch (error) {
    console.error('Error updating planets:', error);
  }
}

function animate() {
  requestAnimationFrame(animate);

  const delta = 16.67 * timeMultiplier; // Approx 60fps
  currentTime = new Date(currentTime.getTime() + delta);

  if (Math.random() < 0.01) console.log('Animating...', currentTime.toLocaleString());

  updatePlanets();
  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Start loop
animate();
