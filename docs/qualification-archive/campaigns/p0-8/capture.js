// P0.8 throwaway phone capture harness. No network; the still is downloaded
// locally. ImageCapture is used when available; otherwise the input-capture
// fallback returns a full-resolution still. Live video is preview only.
const startBtn = document.getElementById('start');
const stillBtn = document.getElementById('still');
const fileInput = document.getElementById('file');
const video = document.getElementById('preview');
const shot = document.getElementById('shot');
const download = document.getElementById('download');
const logEl = document.getElementById('log');
const cameraStatus = document.getElementById('cameraStatus');
let stream = null;
let imageCapture = null;
let lastLog = {};

function setLog(patch) {
  lastLog = { ...lastLog, ...patch, at: new Date().toISOString() };
  logEl.textContent = JSON.stringify(lastLog, null, 2);
}

async function dimensions(blob) {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  await img.decode();
  const plain = { width: img.naturalWidth, height: img.naturalHeight };
  URL.revokeObjectURL(url);
  let fromImage = null;
  try {
    const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    fromImage = { width: bmp.width, height: bmp.height };
    bmp.close?.();
  } catch (error) {
    fromImage = { error: String(error && error.message ? error.message : error) };
  }
  return { natural: plain, fromImage };
}

async function useBlob(blob, path) {
  const dims = await dimensions(blob);
  const url = URL.createObjectURL(blob);
  shot.src = url;
  download.href = url;
  download.download = `p0-8-${path}-${Date.now()}.jpg`;
  setLog({
    userAgent: navigator.userAgent,
    capturePath: path,
    blobType: blob.type,
    blobSize: blob.size,
    image: dims.natural,
    createImageBitmapFromImage: dims.fromImage,
    orientationHonoured: dims.fromImage && dims.fromImage.width === dims.natural.width && dims.fromImage.height === dims.natural.height,
  });
}

startBtn.addEventListener('click', async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraStatus.textContent = 'getUserMedia unavailable. Use the input-capture fallback.';
    return;
  }
  if (!('ImageCapture' in window)) {
    cameraStatus.textContent = 'ImageCapture unavailable. Use the input-capture fallback.';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    video.srcObject = stream;
    await video.play();
    imageCapture = new ImageCapture(stream.getVideoTracks()[0]);
    stillBtn.disabled = false;
    cameraStatus.textContent = 'Camera ready. Live video is preview only.';
  } catch (error) {
    cameraStatus.textContent = `Camera permission/error: ${error.message}. Use the input-capture fallback.`;
  }
});

stillBtn.addEventListener('click', async () => {
  if (!imageCapture) return;
  try {
    const blob = await imageCapture.takePhoto();
    await useBlob(blob, 'ImageCapture');
  } catch (error) {
    cameraStatus.textContent = `takePhoto failed: ${error.message}. Use the input-capture fallback.`;
    setLog({ error: String(error && error.message ? error.message : error) });
  }
});

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  await useBlob(file, 'input-capture');
});

document.getElementById('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(logEl.textContent);
    cameraStatus.textContent = 'Log copied.';
  } catch {
    cameraStatus.textContent = 'Copy failed; select the log manually.';
  }
});

setLog({ status: 'ready', note: 'Use the bubble sheet; keep all four markers in frame.' });
