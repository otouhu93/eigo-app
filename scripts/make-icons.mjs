// public/icon.svg と同じ絵を PNG で書き出す（Android のホーム画面用）。実行: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const BLUE = [0x27, 0x40, 0x8b];
const WHITE = [0xff, 0xff, 0xff];
const inRect = (x, y, l, t, r, b) => x >= l && x < r && y >= t && y < b;

function inCard(x, y) {
  const [l, t, r, b, radius] = [120, 100, 392, 412, 36];
  const dx = Math.max(l + radius - x, x - (r - radius), 0);
  const dy = Math.max(t + radius - y, y - (b - radius), 0);
  return inRect(x, y, l, t, r, b) && dx * dx + dy * dy <= radius * radius;
}

const inLetter = (x, y) =>
  inRect(x, y, 188, 168, 230, 344) ||
  inRect(x, y, 188, 168, 332, 206) ||
  inRect(x, y, 188, 238, 316, 274) ||
  inRect(x, y, 188, 306, 332, 344);

const colorAt = (x, y) => (inCard(x, y) && !inLetter(x, y) ? WHITE : BLUE);

function png(size) {
  const N = 4; // 1 画素を 4×4 に分けて平均し、縁をなめらかにする
  const rows = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      for (let i = 0; i < N * N; i++) {
        const sx = ((x + ((i % N) + 0.5) / N) * 512) / size;
        const sy = ((y + (Math.floor(i / N) + 0.5) / N) * 512) / size;
        colorAt(sx, sy).forEach((v, c) => (sum[c] += v));
      }
      sum.forEach((v, c) => (rows[y * (size * 3 + 1) + 1 + x * 3 + c] = Math.round(v / (N * N))));
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [192, 512]) {
  writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), png(size));
}
