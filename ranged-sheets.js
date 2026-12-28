// The painted figures of the next update, laid over ink/sprites.json only while it is on, so that nobody downloads them before. `LITE` is for small screens.
import { RANGED } from './ranged-data.js';
export const SHEETS = RANGED ? {
  'rook': {"w": 90, "h": 100, "cell": [90, 100], "s": 3, "file": "rook.webp", "cols": 14, "anchor": [34, 94], "face": "right", "height": 70, "states": {"walk": {"first": 0, "frames": 12, "fps": 12, "loop": true}, "attack": {"first": 12, "frames": 14, "land": 7}}},
  'rook-back': {"w": 55, "h": 99, "cell": [55, 99], "s": 3, "file": "rook-back.webp", "cols": 24, "anchor": [19, 93], "face": "right", "height": 70, "states": {"walk": {"first": 0, "frames": 12, "fps": 12, "loop": true}, "attack": {"first": 12, "frames": 14, "land": 7}}},
  'rook-hop': {"w": 61, "h": 74, "cell": [61, 74], "s": 3, "file": "rook-hop.webp", "cols": 8, "anchor": [33, 67], "face": "right", "height": 70, "states": {"roll": {"first": 0, "frames": 8}}},
  'rook-hop-back': {"w": 56, "h": 75, "cell": [56, 75], "s": 3, "file": "rook-hop-back.webp", "cols": 8, "anchor": [29, 68], "face": "right", "height": 70, "states": {"roll": {"first": 0, "frames": 8}}}
} : {};
export const LITE = Object.fromEntries(Object.entries(SHEETS).map(([n, e]) => [n, { file: 'lite/' + e.file, s: 2 }]));
