import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0";

const video = document.getElementById("camera");
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");
const overlay = document.getElementById("overlay");
const scoreEl = document.getElementById("score");
const targetCountEl = document.getElementById("target-count");

let handLandmarker;
let lastVideoTime = -1;
let lastFrameTime = performance.now();
let handResults;

let running = false;
let score = 0;
let targets = [];
let crosshair = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let pinchCooldown = 0;
const SHOOT_COOLDOWN = 280; // ms

const TARGET_COUNT = 6;
const BASE_TARGET_RADIUS = 28;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function updateHandState(timestamp) {
  if (!handLandmarker) return;
  if (video.readyState < HTMLMediaElement.HAVE_ENOUGH_DATA) return;

  const nowInMs = performance.now();
  if (lastVideoTime === video.currentTime) return;

  lastVideoTime = video.currentTime;
  handResults = handLandmarker.detectForVideo(video, timestamp ?? nowInMs);

  if (handResults?.landmarks?.length) {
    const indexTip = handResults.landmarks[0][8];

    // Mirror horizontally to behave like a front-facing camera preview.
    crosshair.x = (1 - indexTip.x) * canvas.width;
    crosshair.y = indexTip.y * canvas.height;

    targetCountEl.textContent = targets.filter((t) => t.alive).length;
  }
}

window.addEventListener("resize", resize);
resize();

function createTarget() {
  const radius = BASE_TARGET_RADIUS + Math.random() * 14;
  const spawnEdge = Math.random();
  const { width, height } = canvas;
  let x, y, vx, vy;

  // Spawn along edges and move inward.
  if (spawnEdge < 0.25) {
    x = -radius;
    y = Math.random() * height;
    vx = 0.8 + Math.random() * 1.4;
    vy = (Math.random() - 0.5) * 1.4;
  } else if (spawnEdge < 0.5) {
    x = width + radius;
    y = Math.random() * height;
    vx = -(0.8 + Math.random() * 1.4);
    vy = (Math.random() - 0.5) * 1.4;
  } else if (spawnEdge < 0.75) {
    x = Math.random() * width;
    y = -radius;
    vx = (Math.random() - 0.5) * 1.4;
    vy = 0.8 + Math.random() * 1.4;
  } else {
    x = Math.random() * width;
    y = height + radius;
    vx = (Math.random() - 0.5) * 1.4;
    vy = -(0.8 + Math.random() * 1.4);
  }

  targets.push({ x, y, vx, vy, radius, alive: true, hue: 180 + Math.random() * 120 });
}

function resetGame() {
  score = 0;
  scoreEl.textContent = "0";
  targets = [];
  for (let i = 0; i < TARGET_COUNT; i++) createTarget();
  running = true;
  resetBtn.disabled = false;
}

async function setup() {
  overlay.classList.remove("hidden");
  overlay.textContent = "Permite la cámara y espera al modelo de manos...";

  const filesetResolver = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
  );
  handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
    },
    runningMode: "VIDEO",
    numHands: 1,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  overlay.textContent = "Activando cámara...";
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
  video.srcObject = stream;

  await new Promise((res) => (video.onloadedmetadata = res));
  overlay.classList.add("hidden");
  resetGame();
  requestAnimationFrame(loop);
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, "#0b1220");
  gradient.addColorStop(1, "#0a0c16");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(72,225,255,0.05)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function drawCrosshair() {
  const { x, y } = crosshair;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "rgba(72,225,255,0.8)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(72,225,255,0.9)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(-8, 0);
  ctx.moveTo(22, 0);
  ctx.lineTo(8, 0);
  ctx.moveTo(0, -22);
  ctx.lineTo(0, -8);
  ctx.moveTo(0, 22);
  ctx.lineTo(0, 8);
  ctx.stroke();
  ctx.restore();
}

function drawTargets(delta) {
  const { width, height } = canvas;
  targets.forEach((t) => {
    t.x += t.vx * (delta / 16);
    t.y += t.vy * (delta / 16);

    if (t.x < -t.radius - 40 || t.x > width + t.radius + 40 || t.y < -t.radius - 40 || t.y > height + t.radius + 40) {
      t.x = Math.random() * width;
      t.y = Math.random() * height;
    }

    if (!t.alive) return;

    const gradient = ctx.createRadialGradient(t.x, t.y, t.radius * 0.1, t.x, t.y, t.radius * 1.1);
    gradient.addColorStop(0, `hsla(${t.hue}, 100%, 75%, 0.9)`);
    gradient.addColorStop(1, `hsla(${t.hue}, 100%, 55%, 0.25)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function drawTrail(from, to) {
  ctx.save();
  const gradient = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  gradient.addColorStop(0, "rgba(255,255,255,0.0)");
  gradient.addColorStop(1, "rgba(72,225,255,0.9)");
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 3;
  ctx.shadowColor = "rgba(72,225,255,0.9)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

function detectShot() {
  if (!handResults?.landmarks?.length) return false;

  const landmarks = handResults.landmarks[0];
  const indexTip = landmarks[8];
  const thumbTip = landmarks[4];

  const dx = indexTip.x - thumbTip.x;
  const dy = indexTip.y - thumbTip.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const normalizedDistance = distance * Math.max(canvas.width, canvas.height);

  const now = performance.now();
  if (normalizedDistance < 24 && now - pinchCooldown > SHOOT_COOLDOWN) {
    pinchCooldown = now;
    return true;
  }
  return false;
}

function handleShot() {
  const hit = targets.find((t) => t.alive && Math.hypot(t.x - crosshair.x, t.y - crosshair.y) <= t.radius + 6);
  if (hit) {
    hit.alive = false;
    score += 10;
    scoreEl.textContent = score;
    setTimeout(() => {
      targets = targets.filter((t) => t !== hit);
      createTarget();
      targetCountEl.textContent = targets.filter((t) => t.alive).length;
    }, 80);
  }
  drawTrail(crosshair, { x: crosshair.x, y: crosshair.y - 24 });
}

async function loop(timestamp) {
  if (!running) return;
  const delta = timestamp - lastFrameTime;
  lastFrameTime = timestamp;

  drawBackground();
  updateHandState(timestamp);
  drawTargets(delta);
  drawCrosshair();

  if (pinchCooldown) {
    const timeSince = performance.now() - pinchCooldown;
    if (timeSince < 160) {
      ctx.save();
      ctx.globalAlpha = 1 - timeSince / 160;
      ctx.fillStyle = "rgba(72,225,255,0.2)";
      ctx.beginPath();
      ctx.arc(crosshair.x, crosshair.y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  if (detectShot()) {
    handleShot();
  }

  requestAnimationFrame(loop);
}

startBtn.addEventListener("click", async () => {
  startBtn.disabled = true;
  try {
    await setup();
    resetBtn.disabled = false;
  } catch (err) {
    overlay.classList.remove("hidden");
    overlay.textContent = `No se pudo activar la cámara o el modelo: ${err?.message ?? err}`;
    startBtn.disabled = false;
  }
});

resetBtn.addEventListener("click", () => {
  resetGame();
});

window.addEventListener("keydown", (ev) => {
  if (ev.key === "r") {
    resetGame();
  }
});

const tooltip = document.createElement("div");
tooltip.className = "tooltip";
tooltip.innerHTML =
  '<span class="badge">👋 Control con mano</span> Apunta con el índice. Pellizca con pulgar+índice para disparar. Mantenemos todo en el navegador.';
document.body.appendChild(tooltip);

window.addEventListener("beforeunload", () => {
  const tracks = video.srcObject?.getTracks?.();
  tracks?.forEach((t) => t.stop());
});
