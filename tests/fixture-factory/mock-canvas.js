// tests/fixture-factory/mock-canvas.js
// Lightweight mock Canvas2D for fixture geometry verification (dev-only).
// Tracks drawing operations and computes geometry hashes without pixel rendering.
// Actual PNG rendering is reserved for the pinned CI environment (node-canvas).
//
// Implements the subset of Canvas2D API needed by the sheet renderer:
// fillRect, fillText, strokeRect, beginPath, rect, stroke, arc, translate,
// save, restore, createPattern (stub), measureText (stub), lineWidth,
// fillStyle, strokeStyle, font, textAlign, textBaseline, width, height.

class MockPath2D {
  constructor() {
    this.commands = [];
  }

  rect(x, y, w, h) {
    this.commands.push({ type: 'rect', x, y, w, h });
    return this;
  }

  arc(x, y, radius, startAngle, endAngle) {
    this.commands.push({
      type: 'arc',
      x,
      y,
      radius,
      startAngle,
      endAngle,
    });
    return this;
  }

  translate(x, y) {
    this.commands.push({ type: 'translate', x, y });
    return this;
  }

  getCommands() {
    return this.commands;
  }
}

class MockCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.operations = [];
    this._state = {
      fillStyle: '#000000',
      strokeStyle: '#000000',
      lineWidth: 1,
      font: '10px sans-serif',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      transform: [1, 0, 0, 1, 0, 0],
    };
  }

  getContext() {
    return this;
  }

  _applyTransform(op) {
    const [a, b, c, d, tx, ty] = this._state.transform;
    op.x = a * op.x + c * op.y + tx;
    op.y = b * op.x + d * op.y + ty;
    return op;
  }

  fill() {
    this.operations.push({ type: 'fill', fillStyle: this._state.fillStyle });
  }

  fillRect(x, y, w, h) {
    this.operations.push({
      type: 'fillRect',
      ...this._applyTransform({ x, y, w, h }),
      fillStyle: this._state.fillStyle,
    });
  }

  fillText(text, x, y) {
    this.operations.push({
      type: 'fillText',
      text,
      ...this._applyTransform({ x, y }),
      font: this._state.font,
      textAlign: this._state.textAlign,
    });
  }

  strokeRect(x, y, w, h) {
    this.operations.push({
      type: 'strokeRect',
      ...this._applyTransform({ x, y, w, h }),
      strokeStyle: this._state.strokeStyle,
    });
  }

  beginPath() {
    this._currentPath = new MockPath2D();
  }

  rect(x, y, w, h) {
    if (this._currentPath) {
      this._currentPath.rect(x, y, w, h);
    }
  }

  arc(x, y, radius, startAngle, endAngle) {
    if (this._currentPath) {
      this._currentPath.arc(x, y, radius, startAngle, endAngle);
    }
  }

  stroke() {
    if (this._currentPath) {
      this.operations.push({
        type: 'stroke',
        commands: this._currentPath.commands,
      });
    }
  }

  translate(x, y) {
    const [a, b, c, d, tx, ty] = this._state.transform;
    this._state.transform = [a, b, c, d, tx + x, ty + y];
  }

  moveTo(x, y) {
    this.operations.push({
      type: 'moveTo',
      ...this._applyTransform({ x, y }),
    });
  }

  lineTo(x, y) {
    this.operations.push({
      type: 'lineTo',
      ...this._applyTransform({ x, y }),
    });
  }

  closePath() {
    this.operations.push({ type: 'closePath' });
  }

  save() {
    this.operations.push({ type: 'save' });
  }

  restore() {
    this.operations.push({ type: 'restore' });
  }

  createPattern() {
    return null;
  }

  measureText() {
    return { width: 0 };
  }

  getOperations() {
    return this.operations;
  }

  // Compute a geometry hash from operations (deterministic across environments)
  computeGeometryHash() {
    const ops = JSON.stringify(this.operations);
    // Simple hash: sum of char codes mod 2^32
    let hash = 0;
    for (let i = 0; i < ops.length; i++) {
      const char = ops.charCodeAt(i);
      hash = ((hash << 5) - hash + char) | 0;
    }
    return hash >>> 0; // unsigned 32-bit
  }
}

// Factory function
function createMockCanvas(width, height) {
  return new MockCanvas(width, height);
}

export { createMockCanvas, MockCanvas, MockPath2D };
