[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/kali-jp/wordfreq/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/kali-jp/wordfreq/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

# Top-10 word frequency in Node

Finds the ten most frequent words of a text and writes them with their counts.
The entry is `main.ts`, which make.fun runs as `node main.ts`; it loads
`main.mjs`, where the program is.

## Approach

The program reads the one input file whole into a `Buffer` and scans it once,
byte by byte. A word is a run of the bytes `a`-`z`, so every other byte is a
separator and no regular expression or string is built per word.

Each word is hashed in place with a 32-bit polynomial hash and looked up in an
open-addressing hash table sized from the file's length. A slot holds a word id,
and parallel arrays indexed by that id hold the word's byte offset, its length,
its hash and its count, so a repeated word costs one probe and one increment.
When two entries share a hash and a length, the two byte ranges are compared
before the counts are merged, which is what keeps distinct words apart even when
their hashes are equal. Counts are 32-bit, so values above 65,535 are exact, and
the word `constructor` is just another key.

The best ten are then selected in one pass over the table's entries, in rank
order: count descending, then the word ascending byte by byte, so a word that
begins another comes first. The comparison works on ids and byte ranges, so a
string is built only for the ten words that are written. Ties at the tenth place
are resolved by the same comparison, and a text with fewer than ten distinct
words writes all of them.

`main.ts` is one `import './main.mjs'`, which the rules allow. Node 22 strips
the types from a `.ts` file before it runs it, and that pass costs CPU in
proportion to the file's size, so the program sits in the `.mjs` file and the
`.ts` entrypoint only loads it. The null-entry control the score subtracts is
itself a `main.ts`, so this cost cancels in the net figure.

## Run it

Grading hands the program the directories `/input` and `/output`:

```sh
node main.ts
```

For local runs, `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` override them:

```sh
mkdir -p /tmp/out
MAKEFUN_INPUT_DIR=examples/input MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

The program reads the one `*.in` file in the input directory and writes the
matching `<id>.out`.

## Licence

MIT; see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
