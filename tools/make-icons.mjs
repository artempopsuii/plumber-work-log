// Generates the PNG app icons without external dependencies.
// Run: node tools/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
mkdirSync(OUT_DIR, { recursive: true });

const STOPS = [
  [0.0, [11, 35, 81]],
  [0.5, [18, 60, 143]],
  [1.0, [27, 90, 216]]
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

function gradient(t) {
  t = clamp(t);
  for (let i = 1; i < STOPS.length; i++) {
    const [p0, c0] = STOPS[i - 1];
    const [p1, c1] = STOPS[i];
    if (t <= p1) {
      const k = (t - p0) / (p1 - p0);
      return [mix(c0[0], c1[0], k), mix(c0[1], c1[1], k), mix(c0[2], c1[2], k)];
    }
  }
  return STOPS[STOPS.length - 1][1].slice();
}

// Shapes in a 0..1 coordinate space.
function inDrop(x, y) {
  const cx = 0.5;
  const tipY = 0.18;
  const centerY = 0.62;
  const radius = 0.195;
  if (y < tipY || y > centerY + radius) return false;
  let half;
  if (y <= centerY) {
    const t = (y - tipY) / (centerY - tipY);
    half = radius * Math.pow(t, 0.62);
  } else {
    const dy = y - centerY;
    half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
  }
  return Math.abs(x - cx) <= half;
}

function inHighlight(x, y) {
  const cx = 0.425;
  const cy = 0.652;
  const angle = (-16 * Math.PI) / 180;
  const dx = x - cx;
  const dy = y - cy;
  const rx = dx * Math.cos(angle) + dy * Math.sin(angle);
  const ry = -dx * Math.sin(angle) + dy * Math.cos(angle);
  return (rx * rx) / (0.031 * 0.031) + (ry * ry) / (0.079 * 0.079) <= 1;
}

function sample(x, y) {
  // Background gradient.
  let rgb = gradient((x + y) / 2);
  // Soft light glow in the top-right corner.
  const gx = x - 0.81;
  const gy = y - 0.16;
  const glow = 0.26 * Math.max(0, 1 - Math.sqrt(gx * gx + gy * gy) / 0.36);
  rgb = rgb.map((c) => mix(c, 255, glow * 0.42));
  if (inDrop(x, y)) {
    rgb = [255, 255, 255];
    if (inHighlight(x, y)) rgb = [200, 219, 255];
  }
  return rgb;
}

function render(size) {
  const SS = 3;
  const rgba = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = sample((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size);
          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const n = SS * SS;
      const i = (py * size + px) * 4;
      rgba[i] = Math.round(r / n);
      rgba[i + 1] = Math.round(g / n);
      rgba[i + 2] = Math.round(b / n);
      rgba[i + 3] = 255;
    }
  }
  return rgba;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function writeIcon(name, size) {
  const png = encodePng(size, render(size));
  writeFileSync(join(OUT_DIR, name), png);
  console.log(`icons/${name}  ${size}x${size}  ${(png.length / 1024).toFixed(1)} KB`);
}

writeIcon('icon-512.png', 512);
writeIcon('icon-maskable-512.png', 512);
writeIcon('icon-192.png', 192);
writeIcon('icon-180.png', 180);
