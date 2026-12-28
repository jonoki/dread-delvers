// The painted figures of the next update, laid over ink/sprites.json only while it is on, so that nobody downloads them before. `LITE` is for small screens.
import { RANGED } from './ranged-data.js';
export const SHEETS = RANGED ? {
  'rook-turned': {"w": 74, "h": 81, "cell": [74, 81], "s": 3, "file": "rook-turned.webp", "cols": 18, "anchor": [28, 75], "face": "right", "height": 70, "states": {"walk": {"first": 0, "frames": 12, "fps": 12, "loop": true}, "attack": {"first": 12, "frames": 14, "land": 7}}},
  'rook-back': {"w": 66, "h": 99, "cell": [66, 99], "s": 3, "file": "rook-back.webp", "cols": 20, "anchor": [21, 92], "face": "right", "height": 70, "states": {"walk": {"first": 0, "frames": 12, "fps": 12, "loop": true}, "attack": {"first": 12, "frames": 14, "land": 7}}, "turned": "rook-back-turned"},
  'rook-back-turned': {"w": 72, "h": 82, "cell": [72, 82], "s": 3, "file": "rook-back-turned.webp", "cols": 18, "anchor": [29, 76], "face": "right", "height": 70, "states": {"walk": {"first": 0, "frames": 12, "fps": 12, "loop": true}, "attack": {"first": 12, "frames": 14, "land": 7}}},
  'rook-hop-turned': {"w": 54, "h": 73, "cell": [54, 73], "s": 3, "file": "rook-hop-turned.webp", "cols": 8, "anchor": [24, 67], "face": "right", "height": 70, "states": {"roll": {"first": 0, "frames": 8}}},
  'rook-hop-back': {"w": 52, "h": 79, "cell": [52, 79], "s": 3, "file": "rook-hop-back.webp", "cols": 8, "anchor": [26, 73], "face": "right", "height": 70, "states": {"roll": {"first": 0, "frames": 8}}, "turned": "rook-hop-back-turned"},
  'rook': {"w": 90, "h": 100, "cell": [90, 100], "s": 3, "file": "rook.webp", "cols": 14, "anchor": [34, 94], "face": "right", "height": 70, "states": {"walk": {"first": 0, "frames": 12, "fps": 12, "loop": true}, "attack": {"first": 12, "frames": 14, "land": 7}}, "turned": "rook-turned"},
  'rook-hop': {"w": 61, "h": 74, "cell": [61, 74], "s": 3, "file": "rook-hop.webp", "cols": 8, "anchor": [33, 67], "face": "right", "height": 70, "states": {"roll": {"first": 0, "frames": 8}}, "turned": "rook-hop-turned"},
  'rook-hop-back-turned': {"w": 56, "h": 75, "cell": [56, 75], "s": 3, "file": "rook-hop-back-turned.webp", "cols": 8, "anchor": [29, 68], "face": "right", "height": 70, "states": {"roll": {"first": 0, "frames": 8}}}
} : {};
export const LITE = Object.fromEntries(Object.entries(SHEETS).map(([n, e]) => [n, { file: 'lite/' + e.file, s: 2 }]));
