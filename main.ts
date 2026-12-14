// Top-10 word frequency: reads /input/<id>.in, writes /output/<id>.out.
//
// The text is ASCII lowercase words over the bytes a-z, separated by spaces,
// tabs, LFs and CRs. The file is read whole into a Buffer, scanned once byte by
// byte, and every word is hashed in place (FNV-1a) into an open-addressing hash
// table that stores the word's byte range and count. No per-occurrence string
// is allocated; the word bytes are only touched again when two candidates share
// a hash and a length, or when the top ten are written out.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

let fileName = '';
for (const entry of readdirSync(inputDir)) {
  if (entry.endsWith('.in')) {
    fileName = entry;
    break;
  }
}

if (fileName !== '') {
  const id = fileName.slice(0, -3);
  const buf: Buffer = readFileSync(join(inputDir, fileName));
  const n = buf.length;

  // Open-addressing table: lens[j] === 0 marks an empty slot (a word is at
  // least one byte), so offs and hashes need no sentinel.
  let cap = 1 << 14;
  let mask = cap - 1;
  let offs = new Int32Array(cap);
  let lens = new Int32Array(cap);
  let hashes = new Int32Array(cap);
  let counts = new Uint32Array(cap);
  let used = 0;

  const grow = () => {
    const oldOffs = offs;
    const oldLens = lens;
    const oldHashes = hashes;
    const oldCounts = counts;
    cap <<= 1;
    mask = cap - 1;
    offs = new Int32Array(cap);
    lens = new Int32Array(cap);
    hashes = new Int32Array(cap);
    counts = new Uint32Array(cap);
    for (let j = 0; j < oldLens.length; j++) {
      const len = oldLens[j];
      if (len === 0) continue;
      const h = oldHashes[j];
      let slot = (h ^ (h >>> 16)) & mask;
      while (lens[slot] !== 0) slot = (slot + 1) & mask;
      offs[slot] = oldOffs[j];
      lens[slot] = len;
      hashes[slot] = h;
      counts[slot] = oldCounts[j];
    }
  };

  const same = (a: number, b: number, len: number): boolean => {
    for (let k = 0; k < len; k++) {
      if (buf[a + k] !== buf[b + k]) return false;
    }
    return true;
  };

  let i = 0;
  while (i < n) {
    let b = buf[i];
    if (b < 97 || b > 122) {
      i++;
      continue;
    }
    const start = i;
    let h = 2166136261;
    for (;;) {
      h = Math.imul(h ^ b, 16777619);
      i++;
      if (i >= n) break;
      b = buf[i];
      if (b < 97 || b > 122) break;
    }
    const len = i - start;

    let slot = (h ^ (h >>> 16)) & mask;
    for (;;) {
      const other = lens[slot];
      if (other === 0) {
        offs[slot] = start;
        lens[slot] = len;
        hashes[slot] = h;
        counts[slot] = 1;
        used++;
        if (used * 2 >= cap) grow();
        break;
      }
      if (other === len && hashes[slot] === h && same(start, offs[slot], len)) {
        counts[slot]++;
        break;
      }
      slot = (slot + 1) & mask;
    }
  }

  // Keep the best ten in rank order: count descending, then word ascending.
  const topOff = new Int32Array(10);
  const topLen = new Int32Array(10);
  const topCnt = new Uint32Array(10);
  let topN = 0;

  const ranksBefore = (o1: number, l1: number, c1: number, o2: number, l2: number, c2: number): boolean => {
    if (c1 !== c2) return c1 > c2;
    const lim = l1 < l2 ? l1 : l2;
    for (let k = 0; k < lim; k++) {
      const d = buf[o1 + k] - buf[o2 + k];
      if (d !== 0) return d < 0;
    }
    return l1 < l2;
  };

  for (let j = 0; j < cap; j++) {
    const len = lens[j];
    if (len === 0) continue;
    const off = offs[j];
    const cnt = counts[j];
    if (topN === 10 && !ranksBefore(off, len, cnt, topOff[9], topLen[9], topCnt[9])) continue;
    let pos = topN < 10 ? topN : 9;
    while (pos > 0 && ranksBefore(off, len, cnt, topOff[pos - 1], topLen[pos - 1], topCnt[pos - 1])) pos--;
    const last = topN < 10 ? topN : 9;
    for (let k = last; k > pos; k--) {
      topOff[k] = topOff[k - 1];
      topLen[k] = topLen[k - 1];
      topCnt[k] = topCnt[k - 1];
    }
    topOff[pos] = off;
    topLen[pos] = len;
    topCnt[pos] = cnt;
    if (topN < 10) topN++;
  }

  let out = '';
  for (let j = 0; j < topN; j++) {
    out += `${buf.toString('latin1', topOff[j], topOff[j] + topLen[j])} ${topCnt[j]}\n`;
  }
  writeFileSync(join(outputDir, `${id}.out`), out);
}
