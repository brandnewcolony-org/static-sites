(() => {
  const canvas = document.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const button = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const { sin, cos, exp, PI, min, max, floor, ceil, sqrt } = Math;
  const hill = n => exp(-n * n);

  let w, h, height, scale, accent, pixels, horizon;
  let phase = 5.7;
  let playing, frame, lastTime;

  // Draw into one alpha mask per frame. Soften the outer pixel of each dot.
  function dot(x, y, radius) {
    const left = max(0, floor(x - radius));
    const right = min(w, ceil(x + radius));
    const top = max(0, floor(y - radius));
    const bottom = ceil(y + radius);
    const opacity = min(1, radius * 1.5) * 255;
    for (let i = left; i < right; i++) {
      const end = min(bottom, horizon[i]);
      const dx = i + .5 - x;
      for (let j = top; j < end; j++) {
        const dy = j + .5 - y;
        const coverage = radius + .5 - sqrt(dx * dx + dy * dy);
        const index = (j * w + i) * 4 + 3;
        pixels.data[index] = max(pixels.data[index], coverage * opacity);
      }
    }
  }

  function draw() {
    const base = (h - height) / 2;
    const size = max(.54 * scale, w / 1570);
    const rows = Math.round(50 + 45 * min(1, w / height / 2.6));
    const drift = .04 * sin(phase);
    pixels.data.fill(dark.matches ? 204 : 10);
    for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = 0;
    horizon.fill(h);

    // Project the rows front to back. Each ridge hides the dots behind it.
    for (let row = rows; row >= 0; row--) {
      const z = row / rows;
      const spacing = (2.8 + 5.4 * z) * size;
      const offset = w * (.5 + .075 * sin(5 * z + phase * .4)) % spacing;
      const near = .29 * hill((z - .74) * 5);
      const middle = .34 * hill((z - .28) * 4.5);
      const far = .255 * hill((z - .15) * 4.6);
      const fade = z < .84 ? 1 : .22 + .78 * hill((z - .84) * 10);
      const radius = size * fade * (.32 + 1.05 * z
        + .68 * hill((z - .31) * 8) + .63 * hill((z - .85) * 12));

      let last;
      for (let px = offset - spacing; px < w + spacing; px += spacing) {
        const x = px / w;
        const y = .575 + .272 * z
          - middle * hill((x - .29 + z * .24 + drift) * 6.8)
          - far * hill((x - .91 + z * .25) * 6.6)
          - near * hill((x - .66 - z * .19) * 6.4)
          + .077 * cos(x * 10 + z * 7.5 + phase)
          + .04 * sin(x * 16 - z * 7 + phase * .35)
          + .03 * sin(x * 8 + z * 2 - phase);
        const py = base + height * y;
        dot(px, py, radius);

        // Interpolate the silhouette between adjacent dots.
        if (last !== undefined) {
          for (let i = max(0, ceil(px - spacing)); i < min(w, px); i++) {
            horizon[i] = min(horizon[i], py + (last - py) * (px - i) / spacing);
          }
        }
        last = py;
      }
    }
    ctx.putImageData(pixels, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.beginPath();
    ctx.arc(.704 * w, base + .42 * height, min(w * .15, height * .225), 0, PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x < w; x++) ctx.lineTo(x, horizon[x]);
    ctx.lineTo(w, 0);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();
  }

  function resize() {
    scale = min(devicePixelRatio, 2, 2880 / canvas.clientWidth);
    w = canvas.width = Math.round(canvas.clientWidth * scale);
    h = canvas.height = Math.round(canvas.clientHeight * scale);
    height = min(h, w * .76);
    accent = getComputedStyle(document.body).getPropertyValue("--accent");
    pixels = ctx.createImageData(w, h);
    horizon = new Float32Array(w);
    draw();
  }

  function animate(now) {
    // Limit drawing to 30 fps and avoid jumping after a backgrounded tab resumes.
    const elapsed = now - lastTime;
    if (elapsed >= 33) {
      phase += min(elapsed, 100) * .00015;
      lastTime = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function setMotion(enabled) {
    playing = enabled;
    cancelAnimationFrame(frame);
    button.querySelector("span").textContent = playing ? "Pause motion" : "Play motion";
    button.querySelector("path").setAttribute("d", playing ? "M1 0h3v12H1zm7 0h3v12H8z" : "M2 0l10 6-10 6z");
    if (playing) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  button.hidden = false;
  resize();
  new ResizeObserver(resize).observe(canvas);
  dark.addEventListener("change", resize);
  button.addEventListener("click", () => setMotion(!playing));
  reduced.addEventListener("change", () => setMotion(!reduced.matches));
  setMotion(!reduced.matches);
})();
