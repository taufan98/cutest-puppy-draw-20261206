// Draw the Cutest Puppy — program/v1 entry.
// Draws ONE original cute puppy image with code (shapes, pixels, procedural
// drawing only — no photos, no copied artwork) and writes /output/entry.png.
// Node 22+ stdlib only, no network, no extra files.
import * as fs from 'node:fs';
import * as zlib from 'node:zlib';

const W = 1024, H = 1024, SS = 2; // supersample 2x, box-downsample
const SW = W * SS, SH = H * SS;
const buf = new Uint8Array(SW * SH * 3);

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }

// Blend colour c over pixel (x, y) at supersampled resolution with alpha a (0..1).
function setPx(x, y, c, a) {
  if (x < 0 || y < 0 || x >= SW || y >= SH) return;
  const i = (y * SW + x) * 3;
  if (a >= 1) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; return; }
  buf[i] = buf[i] + (c[0] - buf[i]) * a;
  buf[i + 1] = buf[i + 1] + (c[1] - buf[i + 1]) * a;
  buf[i + 2] = buf[i + 2] + (c[2] - buf[i + 2]) * a;
}

// Axis-aligned or rotated ellipse, analytic anti-aliased edge.
// cx, cy, rx, ry in final-image pixels (scaled by SS internally).
function ellipse(cx, cy, rx, ry, c, a = 1, rot = 0) {
  const X = cx * SS, Y = cy * SS, RX = rx * SS, RY = ry * SS;
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const m = Math.max(RX, RY) + 2;
  const x0 = Math.max(0, Math.floor(X - m)), x1 = Math.min(SW - 1, Math.ceil(X + m));
  const y0 = Math.max(0, Math.floor(Y - m)), y1 = Math.min(SH - 1, Math.ceil(Y + m));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - X, dy = y + 0.5 - Y;
      const u = (cos * dx + sin * dy) / RX;
      const v = (-sin * dx + cos * dy) / RY;
      const q = Math.sqrt(u * u + v * v);
      if (q >= 1.02) continue;
      const cov = clamp((1 - q) * SS * 0.9 + 0.5, 0, 1);
      setPx(x, y, c, a * cov);
    }
  }
}

function circle(cx, cy, r, c, a = 1) { ellipse(cx, cy, r, r, c, a); }

// Filled polygon (even-odd scanline) at supersampled resolution.
function polygon(pts, c, a = 1) {
  const P = pts.map(([x, y]) => [x * SS, y * SS]);
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
  for (const [x, y] of P) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(SH - 1, Math.ceil(maxY));
  const x0 = Math.max(0, Math.floor(minX)), x1 = Math.min(SW - 1, Math.ceil(maxX));
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5;
    const xs = [];
    for (let i = 0; i < P.length; i++) {
      const [x1p, y1p] = P[i], [x2p, y2p] = P[(i + 1) % P.length];
      if ((y1p <= yc && y2p > yc) || (y2p <= yc && y1p > yc)) {
        xs.push(x1p + (yc - y1p) * (x2p - x1p) / (y2p - y1p));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(x0, Math.ceil(xs[k])), xb = Math.min(x1, Math.floor(xs[k + 1]));
      for (let x = xa; x <= xb; x++) setPx(x, y, c, a);
    }
  }
}

// Thick smooth curve: stamp circles along a quadratic bezier.
function quadCurve(x0, y0, cx, cy, x1, y1, width, c, a = 1) {
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    circle(x, y, width / 2, c, a);
  }
}

// Thick straight segment.
function segment(x0, y0, x1, y1, width, c, a = 1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.ceil(len / (width / 2)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(lerp(x0, x1, t), lerp(y0, y1, t), width / 2, c, a);
  }
}

// ---------- palette ----------
const FUR = [246, 201, 150];
const FUR_DARK = [232, 180, 120];
const EAR = [192, 130, 71];
const EAR_IN = [169, 107, 56];
const OUTLINE = [156, 107, 63];
const CREAM = [255, 247, 234];
const NOSE = [222, 107, 126];
const TONGUE = [244, 154, 168];
const TONGUE_LINE = [217, 123, 140];
const EYE = [46, 27, 16];
const BLUSH = [242, 160, 168];
const BANDANA = [228, 87, 75];
const BANDANA_DOT = [255, 243, 224];
const MOUTH = [138, 90, 59];

// ---------- background: warm vertical gradient + glow ----------
const BG_TOP = [255, 239, 217], BG_BOT = [255, 221, 190];
for (let y = 0; y < SH; y++) {
  const t = y / (SH - 1);
  const c = mix(BG_TOP, BG_BOT, t);
  for (let x = 0; x < SW; x++) {
    const i = (y * SW + x) * 3;
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
  }
}
// soft radial glow behind the puppy
ellipse(512, 520, 470, 460, [255, 250, 238], 0.55);
// gentle vignette corners
ellipse(512, 512, 760, 760, [214, 164, 120], 0.0); // no-op keep
for (let y = 0; y < SH; y += 2) {
  for (let x = 0; x < SW; x += 2) {
    const dx = (x + 0.5) / SS - 512, dy = (y + 0.5) / SS - 512;
    const d = Math.sqrt(dx * dx + dy * dy) / 512;
    if (d > 0.82) setPx(x, y, [226, 178, 128], (d - 0.82) * 0.55);
  }
}

// ---------- background decorations: soft bokeh, paw prints, hearts ----------
function bokeh(x, y, r, c, a) { circle(x, y, r, c, a); }
bokeh(150, 180, 34, [255, 255, 255], 0.35);
bokeh(880, 150, 26, [255, 255, 255], 0.30);
bokeh(920, 830, 40, [255, 255, 255], 0.25);
bokeh(110, 820, 28, [255, 255, 255], 0.28);
bokeh(830, 950, 22, [255, 255, 255], 0.30);

function pawPrint(x, y, s, a) {
  ellipse(x, y, 26 * s, 20 * s, [242, 160, 168], a);
  circle(x - 24 * s, y - 24 * s, 11 * s, [242, 160, 168], a);
  circle(x, y - 30 * s, 11 * s, [242, 160, 168], a);
  circle(x + 24 * s, y - 24 * s, 11 * s, [242, 160, 168], a);
}
pawPrint(150, 300, 0.8, 0.28);
pawPrint(880, 320, 0.7, 0.25);
pawPrint(120, 620, 0.6, 0.22);

function heart(x, y, s, c, a) {
  circle(x - 9 * s, y - 4 * s, 11 * s, c, a);
  circle(x + 9 * s, y - 4 * s, 11 * s, c, a);
  polygon([[x - 19 * s, y - 2 * s], [x + 19 * s, y - 2 * s], [x, y + 18 * s]], c, a);
}
heart(905, 600, 1.0, [242, 160, 168], 0.5);
heart(115, 140, 0.8, [242, 160, 168], 0.45);
heart(850, 90, 0.7, [242, 160, 168], 0.4);

// ---------- puppy: ears (behind head), flopping out to the sides ----------
ellipse(238, 545, 112, 262, OUTLINE, 1, 0.52);          // left ear outline
ellipse(238, 545, 102, 250, EAR, 1, 0.52);              // left ear
ellipse(232, 575, 62, 185, EAR_IN, 1, 0.52);            // left ear inner
ellipse(786, 545, 112, 262, OUTLINE, 1, -0.52);         // right ear outline
ellipse(786, 545, 102, 250, EAR, 1, -0.52);             // right ear
ellipse(792, 575, 62, 185, EAR_IN, 1, -0.52);           // right ear inner

// ---------- chest (behind head bottom) ----------
ellipse(512, 930, 250, 150, CREAM, 1);

// ---------- head ----------
ellipse(512, 540, 315, 285, OUTLINE, 1);                // head outline
ellipse(512, 540, 305, 275, FUR, 1);                    // head
// forehead tuft: two small soft spikes on top
polygon([[466, 300], [484, 270], [500, 300]], FUR_DARK, 1);
polygon([[524, 300], [542, 270], [558, 300]], FUR_DARK, 1);
// white forehead blaze
ellipse(512, 348, 30, 58, CREAM, 0.9);

// ---------- muzzle ----------
ellipse(512, 668, 152, 96, CREAM, 1);
ellipse(512, 668, 152, 96, [255, 255, 255], 0.25);

// ---------- tongue (peeking out, slightly to the side) ----------
ellipse(548, 748, 52, 62, TONGUE, 1, 0.12);
segment(548, 712, 552, 792, 5, TONGUE_LINE, 0.9);

// ---------- nose ----------
polygon([[466, 606], [558, 606], [512, 660]], NOSE, 1);
ellipse(512, 610, 46, 30, NOSE, 1);
ellipse(496, 600, 13, 8, [255, 255, 255], 0.75, -0.3);  // nose shine

// ---------- mouth ----------
quadCurve(512, 660, 512, 690, 470, 700, 7, MOUTH, 1);
quadCurve(512, 660, 512, 690, 554, 700, 7, MOUTH, 1);

// ---------- eyes: big, round, glossy ----------
function eye(cx, cy) {
  circle(cx, cy, 54, [255, 255, 255], 0.35);            // soft halo
  circle(cx, cy, 50, EYE, 1);
  circle(cx, cy, 34, [74, 46, 26], 1);                  // iris depth
  circle(cx - 16, cy - 18, 17, [255, 255, 255], 1);     // big highlight
  circle(cx + 15, cy + 14, 7, [255, 255, 255], 0.9);    // small sparkle
  // upper lid line for a gentle happy look
  quadCurve(cx - 44, cy - 34, cx, cy - 62, cx + 44, cy - 34, 6, OUTLINE, 0.85);
  // two tiny lashes at the outer corner
  segment(cx + 40, cy - 38, cx + 56, cy - 52, 5, OUTLINE, 0.9);
  segment(cx + 46, cy - 26, cx + 62, cy - 32, 5, OUTLINE, 0.9);
}
eye(402, 516);
eye(622, 516);

// eyebrows: soft raised arcs
quadCurve(356, 448, 402, 428, 448, 448, 8, FUR_DARK, 1);
quadCurve(576, 448, 622, 428, 668, 448, 8, FUR_DARK, 1);

// ---------- blush ----------
ellipse(332, 636, 44, 27, BLUSH, 0.55);
ellipse(692, 636, 44, 27, BLUSH, 0.55);

// ---------- bandana around the neck ----------
polygon([[296, 792], [728, 792], [700, 872], [324, 872]], BANDANA, 1);
polygon([[470, 872], [554, 872], [512, 936]], BANDANA, 1);   // knot tails
polygon([[486, 872], [512, 872], [492, 922]], [196, 70, 60], 1);
circle(512, 862, 26, BANDANA, 1);                             // knot
// polka dots
for (const [dx, dy] of [[-170, 28], [-90, 22], [0, 26], [90, 22], [170, 28], [-130, 58], [-45, 60], [45, 60], [130, 58]]) {
  circle(512 + dx, 806 + dy, 9, BANDANA_DOT, 0.95);
}

// ---------- front paws at the bottom ----------
ellipse(392, 962, 100, 62, OUTLINE, 1);
ellipse(392, 958, 92, 56, CREAM, 1);
ellipse(632, 962, 100, 62, OUTLINE, 1);
ellipse(632, 958, 92, 56, CREAM, 1);
// toe lines
for (const px of [362, 392, 422]) segment(px, 930, px, 972, 5, [210, 180, 150], 0.9);
for (const px of [602, 632, 662]) segment(px, 930, px, 972, 5, [210, 180, 150], 0.9);

// ---------- little flower on the head ----------
function flower(x, y, s) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    circle(x + Math.cos(a) * 16 * s, y + Math.sin(a) * 16 * s, 12 * s, [255, 214, 120], 1);
  }
  circle(x, y, 10 * s, [232, 120, 90], 1);
}
flower(706, 322, 1.0);

// ---------- downsample 2x2 box -> 1024x1024 ----------
const out = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let dy = 0; dy < SS; dy++) {
      for (let dx = 0; dx < SS; dx++) {
        const i = ((y * SS + dy) * SW + (x * SS + dx)) * 3;
        r += buf[i]; g += buf[i + 1]; b += buf[i + 2];
      }
    }
    const o = (y * W + x) * 3, n = SS * SS;
    out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n); out[o + 2] = Math.round(b / n);
  }
}

// ---------- PNG encode (filter 0 rows, zlib level 9) ----------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function crc32(b) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  out.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.mkdirSync('/output', { recursive: true });
fs.writeFileSync('/output/entry.png', png);
console.log('wrote /output/entry.png', png.length, 'bytes,', W + 'x' + H);
