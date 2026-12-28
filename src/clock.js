// How many screen refreshes each frame stood for. Rounding frame by frame loses time: a headset that takes 1.2 refreshes over every frame
// would count 1 each time, look like full speed, and move the world unevenly. So what rounding leaves over is carried to the next frame.
// It fades slowly, so a refresh rate reported slightly wrong never adds up to a skipped step.
export function beats() {
  let over = 0; return { reset() { over = 0; }, count(raw, hz) { const r = raw*hz+over, n = Math.max(1,Math.round(r)); over = Math.max(-1,Math.min(1,(r-n)*.98)); return n; } };
}
