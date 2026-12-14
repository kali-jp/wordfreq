// Top-10 word frequency for the make.fun "Fastest Top-10 Word Frequency
// Sprint" bounty. Reads the one /input/<id>.in file and writes /output/<id>.out
// as up to ten "<word> <count>" lines, count descending, then word ascending.
//
// The text is ASCII, words are runs of the bytes a-z, and every other byte is
// whitespace. The file is read whole and scanned once, byte by byte: each word
// is hashed in place and looked up in an open-addressing table that stores the
// word's byte range and its count. Nothing is allocated per occurrence, so the
// word bytes are touched again only when two entries share a hash and a length
// (then compared byte for byte, which is what keeps hash collisions apart), and
// for the ten words written out. Counts are 32-bit, so values past 65,535 are
// exact. Ties are broken by comparing the word bytes, not by insertion order.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

let name = '';
for (const entry of readdirSync(inputDir)) {
  if (entry.endsWith('.in')) {
    name = entry;
    break;
  }
}

if (name !== '') {
  const buf = readFileSync(join(inputDir, name));
  const n = buf.length;

  // Slot arrays, indexed by word id 1..used. len 0 marks a free slot: every
  // word is at least one byte. Sized from the text so prose-like inputs need no
  // rehash; grow() doubles and reinserts when a text has more distinct words.
  let cap = 1 << 10;
  while (cap < (n >> 3) && cap < (1 << 22)) cap <<= 1;
  let mask = cap - 1;
  let slots = new Uint32Array(cap);
  let offs = new Int32Array(cap);
  let lens = new Int32Array(cap);
  let hashes = new Int32Array(cap);
  let counts = new Uint32Array(cap);
  let used = 0;

  const grow = () => {
    const ncap = cap << 1;
    const nmask = ncap - 1;
    const nslots = new Uint32Array(ncap);
    for (let id = 1; id <= used; id++) {
      const h = hashes[id];
      let s = h & nmask;
      while (nslots[s] !== 0) s = (s + 1) & nmask;
      nslots[s] = id;
    }
    const no = new Int32Array(ncap);
    const nl = new Int32Array(ncap);
    const nh = new Int32Array(ncap);
    const nc = new Uint32Array(ncap);
    no.set(offs.subarray(0, used + 1));
    nl.set(lens.subarray(0, used + 1));
    nh.set(hashes.subarray(0, used + 1));
    nc.set(counts.subarray(0, used + 1));
    slots = nslots;
    mask = nmask;
    cap = ncap;
    offs = no;
    lens = nl;
    hashes = nh;
    counts = nc;
  };

  let i = 0;
  while (i < n) {
    let b = buf[i];
    if (b < 97 || b > 122) {
      i++;
      continue;
    }
    const start = i;
    let h = 0;
    for (;;) {
      h = (Math.imul(h, 33) + b) | 0;
      i++;
      if (i >= n) break;
      b = buf[i];
      if (b < 97 || b > 122) break;
    }
    const len = i - start;

    let s = h & mask;
    for (;;) {
      const id = slots[s];
      if (id === 0) {
        if (used * 4 >= cap * 3) {
          grow();
          s = h & mask;
          continue;
        }
        used++;
        slots[s] = used;
        offs[used] = start;
        lens[used] = len;
        hashes[used] = h;
        counts[used] = 1;
        break;
      }
      if (lens[id] === len && hashes[id] === h) {
        const o = offs[id];
        let k = 0;
        while (k < len && buf[start + k] === buf[o + k]) k++;
        if (k === len) {
          counts[id]++;
          break;
        }
      }
      s = (s + 1) & mask;
    }
  }

  // Keep the best ten in rank order: count descending, then the word ascending
  // byte by byte, a word that begins another coming first.
  const tOff = new Int32Array(10);
  const tLen = new Int32Array(10);
  const tCnt = new Uint32Array(10);
  let tn = 0;

  for (let id = 1; id <= used; id++) {
    const cnt = counts[id];
    const len = lens[id];
    const off = offs[id];

    if (tn === 10) {
      const c9 = tCnt[9];
      if (cnt < c9) continue;
      if (cnt === c9) {
        const l9 = tLen[9];
        const o9 = tOff[9];
        const lim = len < l9 ? len : l9;
        let k = 0;
        while (k < lim && buf[off + k] === buf[o9 + k]) k++;
        if (k === lim ? len > l9 : buf[off + k] > buf[o9 + k]) continue;
      }
    }

    let pos = tn < 10 ? tn : 9;
    while (pos > 0) {
      const c2 = tCnt[pos - 1];
      let before;
      if (cnt !== c2) before = cnt > c2;
      else {
        const l2 = tLen[pos - 1];
        const o2 = tOff[pos - 1];
        const lim = len < l2 ? len : l2;
        let k = 0;
        while (k < lim && buf[off + k] === buf[o2 + k]) k++;
        before = k === lim ? len < l2 : buf[off + k] < buf[o2 + k];
      }
      if (!before) break;
      pos--;
    }

    const last = tn < 10 ? tn : 9;
    for (let k = last; k > pos; k--) {
      tOff[k] = tOff[k - 1];
      tLen[k] = tLen[k - 1];
      tCnt[k] = tCnt[k - 1];
    }
    tOff[pos] = off;
    tLen[pos] = len;
    tCnt[pos] = cnt;
    if (tn < 10) tn++;
  }

  let out = '';
  for (let j = 0; j < tn; j++) {
    out += buf.toString('latin1', tOff[j], tOff[j] + tLen[j]) + ' ' + tCnt[j] + '\n';
  }
  writeFileSync(join(outputDir, name.slice(0, -3) + '.out'), out);
}
