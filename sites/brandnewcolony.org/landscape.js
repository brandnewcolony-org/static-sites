(() => {
  const canvas = document.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const button = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, cos, exp, PI, min, max, floor, ceil, sqrt } = Math;
  const ridge = n => max(0, 1 - sqrt(n * n + .001));
  const hill = n => exp(-n * n);

  let w, h, height, scale, sun, pixels, horizon;
  let phase = 1.65;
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
    const drift = .025 * sin(phase);
    pixels.data.fill(35);
    for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = 0;
    horizon.fill(h);

    // Project the rows front to back. Each ridge hides the dots behind it.
    for (let row = rows; row >= 0; row--) {
      const z = row / rows;
      const spacing = (2.8 + 5.4 * z) * size;
      const offset = w * (.5 + .075 * sin(5 * z + phase * .4)) % spacing;
      const near = hill((z - .79) * 5.5);
      const middle = hill((z - .38) * 6);
      const far = hill((z - .14) * 7);
      const fade = z < .84 ? 1 : .15 + .85 * hill((z - .84) * 12);
      const radius = size * fade * (.32 + 1.05 * z
        + .68 * hill((z - .31) * 8) + .63 * hill((z - .85) * 12));

      let last;
      for (let px = offset - spacing; px < w + spacing; px += spacing) {
        const x = px / w;
        const u = x + .22 * (z - .38) + drift;
        // Uneven shoulders on one summit, with a lower ridge sweeping in from the right.
        const crags = .012 * sin(39 * u + 5 * z + phase)
          + .009 * sin(76 * u - 9 * z) + .004 * cos(148 * u + z * 7);
        const y = .573 + .31 * z + .038 * near * sin(x * 10 + z * 5 + phase)
          - middle * (.418 * ridge((u - .28) * 4.25) + .075 * ridge((u - .094) * 8) + .055 + crags)
          - far * (.193 * ridge((u - .35) * 3.4) + .047 * ridge((u - .504) * 7) + crags)
          - near * (.405 * ridge((x - 1.02 - drift) * 1.35) + .048 * ridge((x - .77) * 8) + crags * .45)
          + .034 * cos(x * 9 + z * 7.5 + phase)
          + .027 * sin(x * 15 - z * 7 + phase);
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
    ctx.arc(.732 * w, base + .425 * height, min(w * .138, height * .207), 0, PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x < w; x++) ctx.lineTo(x, horizon[x]);
    ctx.lineTo(w, 0);
    ctx.fillStyle = sun;
    ctx.fill();
    ctx.restore();
  }

  function resize() {
    scale = min(devicePixelRatio, 2, 2880 / canvas.clientWidth);
    w = canvas.width = Math.round(canvas.clientWidth * scale);
    h = canvas.height = Math.round(canvas.clientHeight * scale);
    height = min(h, w * .76);
    const base = (h - height) / 2;
    const styles = getComputedStyle(document.body);
    sun = ctx.createLinearGradient(0, base + .22 * height, 0, base + .63 * height);
    sun.addColorStop(0, styles.getPropertyValue("--sun"));
    sun.addColorStop(1, styles.getPropertyValue("--haze"));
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
  button.addEventListener("click", () => setMotion(!playing));
  reduced.addEventListener("change", () => setMotion(!reduced.matches));
  setMotion(!reduced.matches);
})();
