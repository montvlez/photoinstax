const intro = document.getElementById('intro');
const booth = document.getElementById('booth');
const gallerySection = document.getElementById('gallerySection');
const startButton = document.getElementById('startButton');
const closeBooth = document.getElementById('closeBooth');
const video = document.getElementById('video');
const placeholder = document.getElementById('cameraPlaceholder');
const captureButton = document.getElementById('captureButton');
const switchCameraButton = document.getElementById('switchCamera');
const cameraStatus = document.getElementById('cameraStatus');
const countdown = document.getElementById('countdown');
const canvas = document.getElementById('captureCanvas');
const gallerySpace = document.getElementById('gallerySpace');
const emptyGallery = document.getElementById('emptyGallery');
const photoCount = document.getElementById('photoCount');

let stream = null;
let facingMode = 'user';
let photos = [];
let cardCounter = 0;

async function startCamera() {
  stopCamera();
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    });
    video.srcObject = stream;
    placeholder.classList.add('hidden');
    captureButton.disabled = false;
    cameraStatus.textContent = 'Ready when you are.';
  } catch (error) {
    cameraStatus.textContent = 'Camera unavailable. Check your browser permissions.';
    placeholder.classList.remove('hidden');
    placeholder.querySelector('p').textContent = 'Please allow camera access in your browser.';
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
  video.srcObject = null;
  captureButton.disabled = true;
}

startButton.addEventListener('click', async () => {
  intro.classList.add('hidden');
  gallerySection.classList.add('hidden');
  booth.classList.remove('hidden');
  await startCamera();
});

closeBooth.addEventListener('click', () => {
  stopCamera();
  booth.classList.add('hidden');
  if (photos.length) gallerySection.classList.remove('hidden');
  else intro.classList.remove('hidden');
});

switchCameraButton.addEventListener('click', async () => {
  facingMode = facingMode === 'user' ? 'environment' : 'user';
  await startCamera();
});

function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

captureButton.addEventListener('click', async () => {
  if (!stream || captureButton.disabled) return;
  captureButton.disabled = true;
  for (let number = 3; number >= 1; number--) {
    countdown.textContent = number;
    countdown.classList.remove('hidden');
    await wait(750);
  }
  countdown.textContent = '✦';
  await wait(250);
  countdown.classList.add('hidden');

  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) {
    cameraStatus.textContent = 'Camera is still starting. Try again.';
    captureButton.disabled = false;
    return;
  }
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  // Mirror the selfie so it matches the live preview.
  if (facingMode === 'user') {
    context.translate(width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(video, 0, 0, width, height);
  const imageUrl = canvas.toDataURL('image/jpeg', 0.92);
  addPhoto(imageUrl);
  cameraStatus.textContent = 'Captured. Take another whenever you like.';
  captureButton.disabled = false;
});

function addPhoto(imageUrl) {
  cardCounter += 1;
  photos.push(imageUrl);
  emptyGallery.classList.add('hidden');
  gallerySection.classList.remove('hidden');
  updateCount();

  const card = document.createElement('article');
  card.className = 'photo-card';
  card.setAttribute('aria-label', `Photograph ${cardCounter}`);
  const img = document.createElement('img');
  img.src = imageUrl;
  img.alt = `Photobooth portrait ${cardCounter}`;
  const number = document.createElement('span');
  number.className = 'photo-number';
  number.textContent = `STILL / ${String(cardCounter).padStart(3, '0')}`;
  card.append(img, number);
  gallerySpace.appendChild(card);

  const bounds = gallerySpace.getBoundingClientRect();
  const x = 12 + Math.random() * Math.max(0, bounds.width - 190);
  const y = 18 + Math.random() * Math.max(0, bounds.height - 230);
  const rotateX = -12 + Math.random() * 24;
  const rotateY = -22 + Math.random() * 44;
  const rotateZ = -18 + Math.random() * 36;
  const depth = -40 + Math.random() * 100;
  const scale = 0.88 + Math.random() * 0.22;
  card.dataset.x = x;
  card.dataset.y = y;
  card.dataset.rx = rotateX;
  card.dataset.ry = rotateY;
  card.dataset.rz = rotateZ;
  card.dataset.depth = depth;
  card.dataset.scale = scale;
  placeCard(card);
  enableDrag(card);
}

function placeCard(card) {
  card.style.left = `${card.dataset.x}px`;
  card.style.top = `${card.dataset.y}px`;
  card.style.transform = `translateZ(${card.dataset.depth}px) rotateX(${card.dataset.rx}deg) rotateY(${card.dataset.ry}deg) rotateZ(${card.dataset.rz}deg) scale(${card.dataset.scale})`;
}

function enableDrag(card) {
  let startX = 0, startY = 0, originX = 0, originY = 0;
  let dragging = false;
  card.addEventListener('pointerdown', event => {
    dragging = true;
    card.setPointerCapture(event.pointerId);
    startX = event.clientX;
    startY = event.clientY;
    originX = Number(card.dataset.x);
    originY = Number(card.dataset.y);
    card.style.zIndex = String(100 + Date.now() % 10000);
  });
  card.addEventListener('pointermove', event => {
    if (!dragging) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    card.dataset.x = originX + dx;
    card.dataset.y = originY + dy;
    // A little tilt follows the direction of the drag.
    card.dataset.ry = Math.max(-55, Math.min(55, Number(card.dataset.ry) + dx * 0.025));
    card.dataset.rx = Math.max(-40, Math.min(40, Number(card.dataset.rx) - dy * 0.02));
    placeCard(card);
  });
  const stopDragging = () => { dragging = false; };
  card.addEventListener('pointerup', stopDragging);
  card.addEventListener('pointercancel', stopDragging);
  card.addEventListener('wheel', event => {
    event.preventDefault();
    const scale = Number(card.dataset.scale);
    card.dataset.scale = Math.max(0.65, Math.min(1.35, scale + (event.deltaY < 0 ? 0.04 : -0.04)));
    placeCard(card);
  }, { passive: false });
}

document.getElementById('galleryToggle').addEventListener('click', () => {
  stopCamera();
  booth.classList.add('hidden');
  intro.classList.add('hidden');
  gallerySection.classList.remove('hidden');
  gallerySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('newPhotoButton').addEventListener('click', async () => {
  gallerySection.classList.add('hidden');
  booth.classList.remove('hidden');
  await startCamera();
  booth.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.getElementById('clearButton').addEventListener('click', () => {
  if (!photos.length) return;
  const confirmed = window.confirm('Clear all photographs from this session?');
  if (!confirmed) return;
  photos = [];
  cardCounter = 0;
  gallerySpace.querySelectorAll('.photo-card').forEach(card => card.remove());
  emptyGallery.classList.remove('hidden');
  updateCount();
});

function updateCount() {
  photoCount.textContent = String(photos.length).padStart(2, '0');
}

// A gentle pointer parallax gives the gallery a little depth.
gallerySpace.addEventListener('pointermove', event => {
  if (event.target.closest('.photo-card')) return;
  const rect = gallerySpace.getBoundingClientRect();
  const nx = (event.clientX - rect.left) / rect.width - 0.5;
  const ny = (event.clientY - rect.top) / rect.height - 0.5;
  gallerySpace.querySelectorAll('.photo-card').forEach((card, index) => {
    if (card.matches(':active')) return;
    card.style.marginLeft = `${nx * (index % 2 ? -7 : 7)}px`;
    card.style.marginTop = `${ny * (index % 2 ? -5 : 5)}px`;
  });
});

window.addEventListener('beforeunload', stopCamera);
