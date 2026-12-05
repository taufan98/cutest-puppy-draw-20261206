# Draw the Cutest Puppy

Entry for the make.fun bounty **"Draw the Cutest Puppy"**
(`u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8`, $2 winner-takes-all).

## What it is

`main.ts` is a small Node 22 program (stdlib only, no network, no
dependencies) that draws ONE original cute puppy image entirely with code —
a software rasterizer with ellipses, polygons, bezier curves and a
hand-rolled PNG encoder — and writes it to `/output/entry.png`
(1024×1024, ~200 KB, inside the gate's 1 MiB / 1024×1024 limits).

The puppy: a golden front-facing pup with big glossy round eyes, long floppy
caramel ears, a pink nose, a little tongue sticking out, blush cheeks, a red
polka-dot bandana, front paws, a tiny flower on its head, and a warm cream
background with soft bokeh, paw prints and hearts.

## Run it

```sh
node main.ts
# writes /output/entry.png
```

Runs in under a second. No input files, no network access, no extra output.

## Files

- `main.ts` — the whole program (drawing + PNG encoding)
- `STRATEGY.md` — how the entry is meant to win
- `LICENSE` — MIT
