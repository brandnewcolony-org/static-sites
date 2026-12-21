// Each service has its own family of curves. A common sampling grid lets the
// pen strokes change shape in place, including on rapid changes of selection.
function initServicePlots(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { PI, cos, sin, exp, pow, sign, abs } = Math;
  const tau = PI * 2;
  const bell = x => exp(-x * x);
  const square = x => sign(x) * pow(abs(x), .29);

  // u runs along each line, v across the family. All positions are relative
  // to the centre of the plot in a 520 by 440 drawing space.
  const forms = {
    "ai-upskilling"(u, v) {
      const a = tau * v;
      const b = tau * u;
      const radius = 118 + 63 * cos(b);
      const x = radius * cos(a) - 74 * sin(b) * sin(a);
      const y = radius * sin(a) + 74 * sin(b) * cos(a);
      const z = 74 * sin(b) + 42 * sin(2 * a - .7);
      return [x + .21 * y, y * .67 - z * .8 - x * .2];
    },
    "developer-experience"(u, v) {
      const a = u * tau;
      const b = v * tau;
      const x = (163 + 46 * cos(b)) * sin(a);
      const y = 100 * sin(2 * a) + 40 * cos(a + b);
      return [x, y - x * .18];
    },
    "ai-workflows"(u, v) {
      const strand = Math.floor(v * 3);
      const offset = v * 3 - strand - .5;
      const a = (u * 1.2 + strand / 3) * tau;
      return [(u - .5) * 426, (99 + offset * 43) * sin(a + offset * .55) + 33 * cos(u * PI)];
    },
    "ai-evaluations"(u, v) {
      const x = 2 * u - 1;
      const y = 2 * v - 1;
      return [144 * x + 74 * y, 83 - 36 * x + 67 * y - 225 * bell(2.3 * x) * bell(2.2 * y)];
    },
    "local-models"(u, v) {
      const a = tau * u;
      const b = tau * v;
      const x = 122 * square(cos(a));
      const y = 122 * square(sin(a));
      const z = 111 * sin(b);
      const r = .66 + .34 * cos(b);
      return [(x + y * .56) * r, (x * .3 - y * .52) * r + z];
    },
    "infrastructure"(u, v) {
      const layer = Math.floor(v * 3);
      const edge = u * 4;
      const r = (3 * v - layer) * 216;
      const x = 1 - abs(2 - edge);
      const y = abs(2 - (edge + 1) % 4) - 1;
      return [x * r, y * r * .44 + (layer - 1) * 86];
    },
    "data-analytics"(u, v) {
      const x = u * 2 - 1;
      const y = v * 2 - 1;
      const peak = 142 * bell(3.6 * x - 1.1 + .6 * cos(5 * y)) * bell(2 * y + .6);
      const ridge = 76 * bell(4 * x + 1.5 + .55 * sin(y * 6)) * bell(2.7 * y - .98);
      return [x * 183 - y * 30, 36 + y * 132 - peak - ridge - 10 * sin(6 * x + y * 3)];
    },
    "hardware-firmware"(u, v) {
      const a = tau * u;
      return [(145 + 52 * v) * sin(3 * a + v * .86), (164 - 63 * v) * sin(2 * a)];
    }
  };

  const lines = 60;
  const samples = 180;
  const points = new Float32Array(lines * (samples + 1) * 2);
  let current;
  let frame;
  function draw() {
    const w = canvas.width / 520;
    ctx.setTransform(w, 0, 0, w, canvas.width / 2, canvas.height / 2);
    ctx.clearRect(-260, -220, 520, 440);
    ctx.beginPath();
    for (const x of [-238, 238]) {
      for (const y of [-196, 196]) {
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
      }
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#97968b";
    ctx.stroke();
    ctx.fillStyle = "#ebe8e027";
    for (let x = -216; x <= 216; x += 24) {
      for (let y = -168; y <= 168; y += 24) ctx.fillRect(x, y, 1.3, 1.3);
    }
    const ink = ctx.createLinearGradient(-65, -154, 84, 138);
    ink.addColorStop(0, "#efecdf");
    ink.addColorStop(.35, "#ffc557");
    ink.addColorStop(.72, "#ff7a3e");
    ink.addColorStop(1, "#ef4934");
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.35;
    ctx.globalAlpha = .88;
    ctx.lineJoin = "round";
    let k = 0;
    for (let i = 0; i < lines; i++) {
      ctx.beginPath();
      for (let j = 0; j <= samples; j++) {
        ctx.lineTo(points[k++], points[k++]);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    const width = Math.min(1800, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)));
    if (width && width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * 440 / 520);
      draw();
    }
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  return (id, animate) => {
    if (current === id) return;
    current = id;
    cancelAnimationFrame(frame);
    const target = new Float32Array(points.length);
    let k = 0;
    for (let i = 0; i < lines; i++) {
      for (let j = 0; j <= samples; j++) {
        const [x, y] = forms[id](j / samples, (i + .5) / lines);
        target[k++] = x;
        target[k++] = y;
      }
    }
    if (!animate) {
      points.set(target);
      draw();
      return;
    }
    const start = performance.now();
    const from = points.slice();
    function move(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 590));
      const blend = t * t * (3 - 2 * t);
      for (let i = 0; i < points.length; i++) points[i] = from[i] + (target[i] - from[i]) * blend;
      draw();
      if (t < 1) frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  };
}
