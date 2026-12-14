// Top-10 word frequency: main entry.
//
// The bounty's rule sheet names main.ts as the file make.fun runs (`node
// main.ts`), and allows a main.ts whose body is one import of a .mjs file. That
// costs about 50 ms less CPU per run than the same code in main.ts, because
// Node 22 strips types from a .ts file before it runs it and the cost grows
// with the file's size. So the program lives in main.mjs and this file only
// loads it.
import './main.mjs';
