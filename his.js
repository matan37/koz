// Top vurulunca oyunun kısa bir an donması ve ekranın sarsılması bu dosyadan gelir.
/* Game-Anything vuruş hissi: https://github.com/HKUDS/Game-Anything

MIT License

Copyright (c) 2026 Game-Anything contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// A renderer owns this clock. Pass ordered contact times from the fixed-step loop.
// Each actor loses only the time spent in its own stop intervals.
window.createActionFeel = function createActionFeel() {
  const holds = new Map();
  let camera;

  return {
    contact({ owners, hitStopMs }, now) {
      if (hitStopMs <= 0) return;
      for (const id of owners) {
        const last = holds.get(id);
        if (last && now <= last.end) {
          last.end = Math.max(last.end, now + hitStopMs);
        } else {
          holds.set(id, {
            start: now,
            end: now + hitStopMs,
            paused: last ? last.paused + last.end - last.start : 0,
          });
        }
      }
    },
    actor(id, now, reduced = false) {
      const hold = holds.get(id);
      if (!hold || reduced) return { time: now, held: false };
      return {
        time: now - hold.paused - Math.max(0, Math.min(now, hold.end) - hold.start),
        held: hold.start <= now && now < hold.end,
      };
    },
    focus({ pixels, zoom = 1, duration }, now) {
      camera = { pixels, zoom, duration, start: now };
    },
    camera(now, reduced = false) {
      if (!camera || reduced || now < camera.start || now >= camera.start + camera.duration) {
        return { x: 0, zoom: 1 };
      }
      const age = now - camera.start;
      const weight = 1 - age / camera.duration;
      return {
        x: camera.pixels * Math.cos(age / 22) * weight,
        zoom: 1 + (camera.zoom - 1) * weight,
      };
    },
    releaseCamera() { camera = undefined; },
    reset() {
      holds.clear();
      this.releaseCamera();
    },
  };
};
