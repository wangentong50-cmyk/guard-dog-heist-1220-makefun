import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { deflateSync } from "node:zlib";

// Wordless sight gag, flat shapes, no lettering anywhere: a proud guard
// dog (cap, badge, beaming grin) serves a tray of cookies waiter-style
// to a raccoon who is already stuffing its cheeks on the kitchen
// counter beside a tipped-over cookie jar. Pure Node stdlib with a
// hand-rolled PNG encoder, so the sandbox needs no dependencies.
const W = 1024;
const H = 1024;
type RGBA = [number, number, number, number];
const px = new Uint8Array(W * H * 4);

function paint(x: number, y: number, c: RGBA): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const a = c[3] / 255;
  px[i] = Math.round(c[0] * a + px[i] * (1 - a));
  px[i + 1] = Math.round(c[1] * a + px[i + 1] * (1 - a));
  px[i + 2] = Math.round(c[2] * a + px[i + 2] * (1 - a));
  px[i + 3] = 255;
}
const col = (r: number, g: number, b: number, a = 255): RGBA => [r, g, b, a];

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) paint(x, y, c);
}
function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGBA): void {
  for (let y = Math.floor(y0); y <= y1; y++)
    for (let x = Math.floor(x0); x <= x1; x++) {
      const qx = Math.max(x0 + r - x, 0, x - (x1 - r));
      const qy = Math.max(y0 + r - y, 0, y - (y1 - r));
      if (qx * qx + qy * qy <= r * r) paint(x, y, c);
    }
}
function poly(pts: [number, number][], c: RGBA): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y && by > y) || (by <= y && ay > y))
        xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) paint(x, y, c);
  }
}
// Thick round-capped stroke between two points (limbs, tails, smiles).
function limb(x0: number, y0: number, x1: number, y1: number, w: number, c: RGBA): void {
  const minX = Math.floor(Math.min(x0, x1) - w), maxX = Math.ceil(Math.max(x0, x1) + w);
  const minY = Math.floor(Math.min(y0, y1) - w), maxY = Math.ceil(Math.max(y0, y1) + w);
  const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const ex = x0 + t * dx - x, ey = y0 + t * dy - y;
      if (ex * ex + ey * ey <= w * w) paint(x, y, c);
    }
}
// Arc stroke: angles in radians, 0 = east, growing clockwise (y down).
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGBA): void {
  for (let y = Math.floor(cy - r - w); y <= cy + r + w; y++)
    for (let x = Math.floor(cx - r - w); x <= cx + r + w; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (Math.abs(d - r) > w) continue;
      let a = Math.atan2(y - cy, x - cx);
      if (a < a0) a += Math.PI * 2;
      if (a >= a0 && a <= a1) paint(x, y, c);
    }
}
function cookie(cx: number, cy: number, r: number): void {
  ellipse(cx, cy, r, r * 0.92, col(196, 132, 66));
  ellipse(cx, cy - r * 0.12, r * 0.86, r * 0.72, col(222, 164, 92));
  const chips: [number, number][] = [[-0.4, -0.25], [0.25, -0.45], [0.45, 0.2], [-0.15, 0.35], [0.05, -0.05]];
  for (const [fx, fy] of chips) ellipse(cx + fx * r, cy + fy * r, r * 0.16, r * 0.14, col(92, 52, 30));
}
function heart(cx: number, cy: number, s: number, c: RGBA): void {
  ellipse(cx - s * 0.45, cy - s * 0.25, s * 0.52, s * 0.52, c);
  ellipse(cx + s * 0.45, cy - s * 0.25, s * 0.52, s * 0.52, c);
  poly([[cx - s * 0.92, cy], [cx + s * 0.92, cy], [cx, cy + s * 1.15]], c);
}

// ---- kitchen: warm wall, tile hints, counter, cabinets ----
rrect(0, 0, W, H, 0, col(250, 233, 200));
for (let x = 128; x < W; x += 128) limb(x, 40, x, 620, 3, col(238, 214, 172));
for (let y = 150; y < 620; y += 118) limb(0, y, W, y, 3, col(238, 214, 172));
ellipse(880, 150, 92, 92, col(255, 244, 205)); // soft window glow
rrect(788, 58, 972, 242, 18, col(255, 250, 226));
limb(880, 58, 880, 242, 7, col(214, 178, 128));
limb(788, 150, 972, 150, 7, col(214, 178, 128));
// hanging pans, top left, kept small so the gag stays readable
limb(120, 0, 120, 92, 6, col(120, 96, 74));
ellipse(120, 150, 58, 58, col(150, 160, 172));
ellipse(120, 150, 44, 44, col(196, 204, 214));
// counter slab and cabinet front
rrect(0, 636, W, 692, 10, col(146, 96, 58));
rrect(0, 636, W, 656, 8, col(178, 124, 78));
rrect(0, 692, W, H, 0, col(84, 128, 124));
for (const x of [70, 330, 590, 830]) {
  rrect(x, 726, x + 190, 962, 16, col(72, 112, 108));
  ellipse(x + 95, 762, 34, 10, col(232, 196, 120));
}
ellipse(512, 1006, 470, 26, col(60, 44, 30, 70)); // floor shadow

// ---- raccoon on the counter (right): the delighted thief ----
const grey = col(128, 134, 146), darkGrey = col(74, 78, 92), cream = col(240, 236, 224);
// striped tail curling up behind it
limb(846, 610, 936, 520, 34, grey);
limb(912, 546, 928, 530, 34, darkGrey);
limb(878, 580, 894, 564, 34, darkGrey);
ellipse(770, 560, 104, 92, grey); // body
ellipse(770, 586, 66, 58, cream); // belly
ellipse(706, 642, 42, 20, darkGrey); // feet on the counter
ellipse(838, 642, 42, 20, darkGrey);
// head with pointy ears and the bandit mask
poly([[700, 428], [688, 348], [756, 396]], grey);
poly([[840, 428], [852, 348], [784, 396]], grey);
poly([[706, 414], [700, 372], [738, 398]], col(226, 168, 168));
poly([[834, 414], [840, 372], [802, 398]], col(226, 168, 168));
ellipse(770, 452, 96, 84, grey);
ellipse(770, 492, 62, 44, cream); // muzzle
ellipse(706, 496, 34, 30, cream); // stuffed cheeks, bulging both sides
ellipse(834, 496, 34, 30, cream);
ellipse(770, 446, 92, 40, darkGrey); // mask band
ellipse(728, 446, 21, 24, col(255, 255, 255));
ellipse(812, 446, 21, 24, col(255, 255, 255));
ellipse(720, 440, 10, 12, col(28, 26, 34)); // eyes glancing at the dog
ellipse(804, 440, 10, 12, col(28, 26, 34));
ellipse(770, 478, 17, 12, col(40, 34, 40)); // nose
arc(770, 492, 30, 0.25, Math.PI - 0.25, 6, col(40, 34, 40)); // smug grin
cookie(742, 522, 26); // a cookie already half in its mouth
// arms hugging a stolen stack to its chest
limb(692, 540, 748, 588, 24, grey);
limb(848, 540, 792, 588, 24, grey);
cookie(770, 586, 40);
cookie(736, 612, 34);
cookie(806, 614, 34);
ellipse(742, 596, 20, 16, darkGrey); // paws over the loot
ellipse(798, 596, 20, 16, darkGrey);
// tipped cookie jar spilling across the counter
poly([[884, 560], [980, 606], [946, 672], [852, 626]], col(168, 205, 214));
poly([[884, 560], [980, 606], [964, 634], [870, 590]], col(205, 232, 238));
ellipse(932, 638, 58, 30, col(120, 168, 182));
arc(916, 614, 52, 0.4, 2.4, 7, col(96, 140, 156)); // jar mouth rim, tipped toward the spill
cookie(896, 656, 30);
cookie(852, 668, 24);
cookie(958, 668, 22);
for (const [x, y] of [[820, 664], [916, 678], [700, 668], [640, 660]] as [number, number][])
  ellipse(x, y, 7, 5, col(150, 96, 50)); // crumbs

// ---- guard dog (left, foreground): thrilled to be helping ----
const fur = col(232, 176, 102), furDark = col(196, 132, 66), muzzle = col(252, 234, 200);
// wagging tail with motion arcs
limb(238, 820, 128, 716, 30, furDark);
ellipse(122, 708, 34, 30, fur);
arc(150, 760, 96, Math.PI * 0.95, Math.PI * 1.45, 7, col(196, 132, 66, 150));
arc(150, 760, 132, Math.PI * 1.0, Math.PI * 1.4, 7, col(196, 132, 66, 100));
// body standing on hind legs, belly out, chest badge shining
ellipse(392, 742, 172, 252, fur);
ellipse(392, 790, 112, 176, muzzle);
ellipse(292, 984, 86, 34, furDark); // hind feet
ellipse(500, 984, 86, 34, furDark);
for (const fx of [258, 292, 466, 500]) limb(fx, 962, fx, 986, 5, col(150, 96, 50));
ellipse(392, 648, 40, 40, col(246, 196, 64)); // badge
poly([[392, 620], [402, 640], [424, 642], [408, 656], [413, 678], [392, 666], [371, 678], [376, 656], [360, 642], [382, 640]], col(255, 226, 120));
// left paw waving the thief in, right paw presenting the tray
limb(268, 640, 168, 520, 42, fur);
ellipse(158, 502, 48, 54, fur);
for (const [fx, fy] of [[128, 462], [158, 450], [188, 462]] as [number, number][])
  ellipse(fx, fy, 17, 26, fur); // spread toes of the wave
limb(512, 660, 632, 596, 42, fur);
ellipse(640, 592, 40, 30, furDark);
// silver serving tray with a fresh pile, offered like a waiter
ellipse(668, 572, 118, 26, col(172, 180, 192));
ellipse(668, 562, 118, 24, col(214, 220, 230));
cookie(612, 540, 38);
cookie(680, 528, 42);
cookie(736, 544, 34);
cookie(648, 500, 30);
// head: floppy ears, guard cap, eyes shut with joy
ellipse(252, 392, 58, 128, furDark);
ellipse(548, 392, 58, 128, furDark);
ellipse(400, 384, 168, 152, fur);
ellipse(400, 452, 104, 76, muzzle);
ellipse(400, 414, 36, 26, col(52, 40, 40)); // nose
arc(400, 448, 74, 0.15, Math.PI - 0.15, 10, col(52, 40, 40)); // huge grin
rrect(352, 486, 448, 524, 18, col(226, 110, 120)); // tongue lolling out
limb(400, 494, 400, 516, 5, col(196, 84, 96));
arc(318, 356, 40, Math.PI * 1.08, Math.PI * 1.92, 11, col(52, 40, 40)); // happy closed eyes
arc(482, 356, 40, Math.PI * 1.08, Math.PI * 1.92, 11, col(52, 40, 40));
ellipse(282, 436, 34, 22, col(244, 168, 140, 170)); // blush
ellipse(518, 436, 34, 22, col(244, 168, 140, 170));
// navy guard cap, tilted with pride
poly([[282, 300], [316, 196], [492, 196], [524, 300]], col(44, 62, 110));
rrect(262, 288, 544, 326, 18, col(34, 48, 88));
ellipse(403, 248, 30, 30, col(246, 196, 64));
poly([[403, 228], [410, 242], [426, 243], [414, 253], [418, 268], [403, 259], [388, 268], [392, 253], [380, 243], [396, 242]], col(255, 226, 120));
heart(606, 300, 34, col(232, 92, 110)); // pure friendliness
heart(660, 222, 22, col(232, 92, 110, 180));

// ---- PNG encoding (RGBA, filter 0 per scanline) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
const raw = new Uint8Array(H * (1 + W * 4));
for (let y = 0; y < H; y++) raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
const ihdr = new Uint8Array(13);
const ihdrView = new DataView(ihdr.buffer);
ihdrView.setUint32(0, W);
ihdrView.setUint32(4, H);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // colour type RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
]);

// Gate check before writing: real PNG signature, IHDR says 1024x1024,
// and the whole file stays under the 1 MiB cap.
function checkPng(buf: Buffer): void {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!sig.every((b, i) => buf[i] === b)) throw new Error("not a PNG");
  if (buf.readUInt32BE(16) !== 1024 || buf.readUInt32BE(20) !== 1024)
    throw new Error("image must be 1024x1024");
  if (buf.length > 1024 * 1024) throw new Error("image over 1 MiB");
}
checkPng(png);

const out = process.env.ENTRY_OUT ?? "/output/entry.png";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
chmodSync(out, 0o644);
console.log(`wrote ${out} (${png.length} bytes, ${W}x${H})`);
