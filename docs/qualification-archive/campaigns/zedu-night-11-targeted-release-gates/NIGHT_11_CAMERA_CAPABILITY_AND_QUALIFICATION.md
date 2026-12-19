# Night 11 Camera Capability and Qualification

## Capability assessment

- Environment: Windows host, headless Chromium.
- `navigator.mediaDevices`: unavailable in the test browser.
- Video input devices found: **0**.
- Physical/PnP camera found: **no**.
- Real capture performed: **no**.

Evidence: `test-results/camera-capability.json`.

## Application workflow inspection

`scan-view` and `quick-scan-view` request `getUserMedia({video:{facingMode:'environment'}})`, show a live video element, and capture a still through `ImageCapture.takePhoto()` when available. The still is wrapped as a `File` and sent through the same import/recognition path. If `ImageCapture` is unavailable, the UI tells the user to use the file picker.

## Qualification

Camera capture, original-image persistence, result association and review retrieval are **not camera-qualified**. The crop pipeline is tested separately with a synthetic original and must not be called a camera capture.

## External requirement

A real phone/tablet with a camera, permission grant, capture, and restart persistence must be tested before any camera capability claim.
