// Geometric Canadian maple leaf emblem for Canada PR & Citizenship Days.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

// Stylized 11-point Canadian maple leaf polygon normalized to [-1, 1].
const LEAF = [
  [0, -0.58],
  [0.10, -0.34],
  [0.27, -0.39],
  [0.21, -0.11],
  [0.43, -0.22],
  [0.40, -0.06],
  [0.57, 0.02],
  [0.32, 0.21],
  [0.36, 0.32],
  [0.05, 0.24],
  [0.05, 0.56],
  [-0.05, 0.56],
  [-0.05, 0.24],
  [-0.36, 0.32],
  [-0.32, 0.21],
  [-0.57, 0.02],
  [-0.40, -0.06],
  [-0.43, -0.22],
  [-0.21, -0.11],
  [-0.27, -0.39],
  [-0.10, -0.34]
];

function inLeaf(nx, ny) {
  let inside = false;
  for (let i = 0, j = LEAF.length - 1; i < LEAF.length; j = i++) {
    const xi = LEAF[i][0], yi = LEAF[i][1];
    const xj = LEAF[j][0], yj = LEAF[j][1];
    const intersect = ((yi > ny) !== (yj > ny)) &&
      (nx < ((xj - xi) * (ny - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = ((x + 0.5) / n - 0.5) * 2;
      const ny = ((y + 0.5) / n - 0.5) * 2;
      const leaf = inLeaf(nx, ny);
      const border = Math.max(Math.abs(nx), Math.abs(ny)) > 0.78 && Math.max(Math.abs(nx), Math.abs(ny)) < 0.82;
      const color = leaf ? 0xf5f3ec : border ? 0x5c7b6d : 0x345747;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
