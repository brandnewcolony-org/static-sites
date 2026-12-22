// Each pen stroke uses the same sampling grid, so even a half-drawn transition
// can become the starting point for the next one. Coordinates are relative to
// the centre of a 520 by 440 plot.
function initServicePlots(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { PI, cos, sin, exp, min, max, abs, sqrt } = Math;
  const tau = 2 * PI;
  const samples = 96;

  function illustration(id) {
    const strokes = [];
    const signals = [];

    function curve(point, width = 1.45, opacity = .9) {
      const xy = new Float32Array((samples + 1) * 2);
      for (let i = 0; i <= samples; i++) {
        const [x, y] = point(i / samples);
        xy[2 * i] = x;
        xy[2 * i + 1] = y;
      }
      strokes.push({ xy, width, opacity });
      return xy;
    }

    function line([x, y], [a, b], width, opacity) {
      return curve(t => [x + (a - x) * t, y + (b - y) * t], width, opacity);
    }

    function dot(point, radius) {
      line(point, point, 2 * radius, 1);
    }

    function circle([x, y], r, width, opacity) {
      curve(t => [x + r * cos(tau * t), y + r * sin(tau * t)], width, opacity);
    }

    // Trace one side from top centre to bottom centre. Give each corner
    // its own samples so it stays smooth even when the straight runs are long.
    function panel(side, y, w, h, r, width) {
      curve(t => {
        const u = 6 * min(t, 1 - t);
        const a = max(0, min(1, u - 1)) * PI / 2;
        const dx = (w - r) * min(u, 1) + r * sin(a);
        const dy = (h - r) * min(3 - u, 1) + r * cos(a);
        return [side * dx, y + (t < .5 ? -dy : dy)];
      }, width);
    }

    // Keep the layers first and in the same order in both illustrations.
    // The model itself moves into the lock when switching between them.
    function model(y, scale) {
      const layers = [4, 6, 6, 4].map((count, i) =>
        Array.from({ length: count }, (_, j) =>
          [(i - 1.5) * 60 * scale, y + (j - (count - 1) / 2) * 29 * scale]));
      const links = layers.slice(1).map((layer, i) =>
        layers[i].map(a => layer.map(b =>
          line(a, b, 1.2, .8 - abs(a[1] - b[1]) / 260))));
      for (const node of layers.flat()) dot(node, 4.5 * scale);
      return { layers, links };
    }

    function portrait() {
      // Height, back, front, curvature and facial relief at each cross section.
      // Taper the nose and lips towards the cheek rather than across the head.
      const sections = [
        [-25,-160,-160,0,0], [-22,-179,-140,4,0], [-14,-194,-125,9,0],
        [-2,-205,-114,11,0], [13,-210,-110,11,0], [26,-211,-109,10,1],
        [34,-210,-109,9,-2], [46,-207,-109,7,5], [55,-203,-109,5,12],
        [59,-201,-109,4,11], [62,-199,-109,3,3], [67,-196,-109,2,3],
        [70,-194,-109,1,6], [74,-191,-109,0,2], [77,-189,-109,-1,4],
        [81,-187,-110,-2,1], [89,-184,-112,-3,4], [95,-183,-119,-4,7],
        [98,-183,-134,-4,0], [108,-185,-137,-3,0], [119,-194,-134,-1,0],
        [130,-216,-109,3,0], [144,-228,-97,9,0], [157,-233,-92,15,0]
      ];
      return (t, u) => {
        const a = t * (sections.length - 1);
        const i = min(Math.floor(a), sections.length - 2);
        const f = a - i;
        const [y, left, right, bow, relief] = sections[i].map((v, j) => {
          const next = sections[i + 1][j];
          const m = (next - sections[max(0, i - 1)][j]) / 2;
          const n = (sections[min(i + 2, sections.length - 1)][j] - v) / 2;
          return v + (next - v) * f * f * (3 - 2 * f) + f * (1 - f) * ((1 - f) * m - f * n);
        });
        return [left + (right - left) * u + relief * u ** 6, y + 2 * bow * sqrt(u * (1 - u))];
      };
    }

    function globe(x, y) {
      const tilt = -.35;
      return [
        151 + 84 * (x * cos(tilt) - y * sin(tilt)),
        76 + 84 * (x * sin(tilt) + y * cos(tilt))
      ];
    }

    function developer() {
      const { layers, links } = model(-88, 1);
      // Follow the same cables and connections with a moving point of light.
      const inputs = [], outputs = [];
      for (let i = 0; i < 16; i++) {
        const port = Math.floor(i / 4);
        const y = layers[0][port][1];
        const x = 183 - i * 3.1;
        const top = -25 + (x - 160) ** 2 / 112;
        const end = 76 - sqrt(84 ** 2 - (x - 151) ** 2);
        const bend = u => 1 - cos(PI * u / 2);
        inputs.push(curve(t => [-x + (x - 90) * bend(t), y + (top - y) * bend(1 - t)]));
        outputs.push(curve(t => [90 + (x - 90) * (1 - bend(1 - t)), y + (end - y) * bend(t)]));
      }
      signals.push([inputs[1], links[0][0][2], links[1][2][1], links[2][1][2], outputs[9]]);
      signals.push([inputs[10], links[0][2][4], links[1][4][3], links[2][3][0], outputs[2]]);

      // The two sets of meridians become the two halves of the lock case.
      const head = portrait();
      for (let i = 0; i <= 14; i++) {
        curve(t => head(t, i / 14), i === 0 || i === 14 ? 2.3 : 1.25);
        const longitude = (7 - i) * PI / 16;
        curve(t => globe(sin(PI * t) * sin(longitude), -cos(PI * t)));
      }
      for (const row of [2,3,4,5,6,7,8,10,13,16,18,19,20,21,22,23]) {
        curve(u => head(row / 23, u), 1.25);
      }
      for (let i = -6; i <= 6; i++) {
        const lat = i * PI / 14;
        curve(t => globe(cos(lat) * cos(PI * t), sin(lat) + .11 * cos(lat) * sin(PI * t)));
      }
      circle([151, 76], 84, 2.3);
    }

    function sovereignty() {
      model(59, 1.06);
      // Match the direction and order of the input and output cables.
      for (let i = 0; i < 16; i++) {
        const r = 110 - i * 3;
        function shackle(t, side) {
          const a = max(0, (t * 8 - 1) / 7) * PI / 2;
          return [side * r * cos(a), -66 - 18 * min(1, 8 * t) - r * sin(a)];
        }
        curve(t => shackle(t, -1));
        curve(t => shackle(1 - t, 1));
      }
      for (let i = 0; i <= 14; i++) {
        const r = 40 - i * 2.55;
        for (const side of [-1, 1]) panel(side, 59, 123 + r, 85 + r, r, 1.25);
      }
    }

    function infrastructure() {
      // Junctions and routes share coordinates, so the pulse always reaches
      // the next node even when the drawing is scaled down for a phone.
      const nodes = [
        [-203,-85], [-105,-155], [-12,-117], [95,-166], [187,-109],
        [-156,-26], [-76,-65], [42,-50], [138,-37], [225,3],
        [-222,30], [-102,55], [4,20], [65,63], [176,89],
        [-169,139], [-44,158], [56,126], [113,174],
        [-222,108], [-131,93], [-47,-184], [128,-106], [-40,85], [3,172]
      ];
      const routes = [
        [0,5,6,12,13,14,9], [3,2,6,11,20,15,19], [10,11,23,16,24,17,18],
        [1,21,2,7,8,22,4], [15,16,17,13,7,3,4], [9,8,13,12,11,5,1]
      ];
      for (const route of routes) {
        signals.push(route.slice(1).map((b, i) => line(nodes[route[i]], nodes[b], 1.8)));
      }
      for (const [a, b] of [[0,1],[0,10],[1,6],[3,22],[4,9],[5,10],[6,7],[7,12],
        [7,22],[8,14],[10,19],[12,23],[13,23],[14,18],[16,20],[17,23],[19,20]]) {
        line(nodes[a], nodes[b], 1.35, .62);
      }
      nodes.forEach((point, i) => {
        const r = [2,5,7,8,11,12,13,16].includes(i) ? 7 : i > 18 ? 3.3 : 5;
        if (r === 7) circle(point, 14, 1.5);
        dot(point, r);
      });
    }

    function dashboard() {
      for (const side of [-1, 1]) panel(side, 0, 222, 166, 19, 2.2);
      line([-222, -130], [222, -130]);
      for (const x of [-198, -184, -170]) dot([x, -148], 3.2);
      line([-222, -6], [222, -6], 1.2, .65);
      line([-78, -130], [-78, -6], 1.2, .65);

      // The original torus, three signal traces and ridgeline plot, now
      // fitted to the three panels of the same dashboard.
      for (let i = 0; i < 26; i++) {
        const a = tau * i / 26;
        curve(t => {
          const b = tau * t;
          const radius = 118 + 63 * cos(b);
          const x = radius * cos(a) - 74 * sin(b) * sin(a);
          const y = radius * sin(a) + 74 * sin(b) * cos(a);
          const z = 74 * sin(b) + 42 * sin(2 * a - .7);
          return [-150 + .26 * (x + .21 * y), -68 + .26 * (y * .67 - z * .8 - x * .2)];
        }, 1.25);
      }
      for (let i = 0; i < 24; i++) {
        const strand = Math.floor(i / 8);
        const offset = (i % 8) / 8 - .5;
        curve(t => {
          const a = (t * 1.2 + strand / 3) * tau;
          return [72 + (t - .5) * 258, -68 + .34 * ((99 + offset * 43) * sin(a + offset * .55) + 33 * cos(t * PI))];
        }, 1.2);
      }
      const bell = x => exp(-x * x);
      for (let i = 0; i < 35; i++) {
        const y = i / 17 - 1;
        curve(t => {
          const x = t * 2 - 1;
          const peak = 142 * bell(3.6 * x - 1.1 + .6 * cos(5 * y)) * bell(2 * y + .6);
          const ridge = 76 * bell(4 * x + 1.5 + .55 * sin(y * 6)) * bell(2.7 * y - .98);
          return [x * 172 - y * 28, 88 + .43 * (y * 132 - peak - ridge - 10 * sin(6 * x + y * 3))];
        }, 1.3);
      }
    }

    function instrument() {
      // Look along three coaxial sensor rings, with the signal running
      // through their centres. Only the nearer half of each rim is ribbed.
      const tilt = .43;
      const project = (x, y) => [x * cos(tilt) + y * sin(tilt), y * cos(tilt) - x * sin(tilt)];
      const rim = (x, r, a) => project(x + .48 * r * cos(a), r * sin(a));
      for (const x of [-160, 0, 160]) {
        const radius = x ? 102 : 138;
        const depth = x ? 12 : 19;
        for (const r of [radius, radius - 7, radius - 27, radius - 32]) {
          curve(t => rim(x - depth, r, tau * t), r === radius ? 2.3 : 1.4);
        }
        curve(t => rim(x + depth, radius, PI * (t - .5)), 2);
        for (let i = 0; i < 48; i++) {
          const a = tau * i / 48;
          line(rim(x - depth, radius - 27, a), rim(x - depth, radius - 7, a), 1.4);
          if (i <= 12 || i >= 36) line(rim(x - depth, radius, a), rim(x + depth, radius, a), 1.2, .75);
        }
      }

      const trace = x => project(x, 54 * sin(x * PI / 36) * exp(-((x / 137) ** 2)));
      signals.push([-2, -1, 0, 1].map(i => curve(t => trace((i + t) * 120), 2.5)));
      for (const x of [-240, 240]) dot(trace(x), 4);
    }

    // Keep the original looping DevEx graph as the shape the pen passes
    // through when moving between drawings without a shared model.
    function ribbon() {
      for (let i = 0; i < 60; i++) {
        const b = i * tau / 60;
        curve(t => {
          const a = t * tau;
          const x = (163 + 46 * cos(b)) * sin(a);
          return [x, 100 * sin(2 * a) + 40 * cos(a + b) - x * .18];
        }, 1.35, .88);
      }
    }

    const draw = {
      "developer-experience": developer,
      "ai-sovereignty": sovereignty,
      infrastructure,
      "data-analytics": dashboard,
      "scientific-computing": instrument,
      ribbon
    };
    draw[id]();
    return { strokes, signals, hasModel: draw[id] === developer || draw[id] === sovereignty };
  }

  let current, scene, frame, ribbon;
  let strokes = [];
  let playing = false;
  let phase = 0;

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
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const { xy, width, opacity } of strokes) {
      ctx.lineWidth = width;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      for (let j = 0; j < xy.length; j += 2) ctx.lineTo(xy[j], xy[j + 1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Only the signals move once the morph is complete. Cache the line drawing
  // instead of redrawing thousands of points on every animation frame.
  const still = document.createElement("canvas");
  function light(x, y, r, opacity) {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  }

  function pulses() {
    ctx.clearRect(-260, -220, 520, 440);
    ctx.drawImage(still, -260, -220, 520, 440);
    scene.signals.forEach((route, i) => {
      const t = (phase + i * 2.45) % (route.length + 1);
      const edge = route[Math.floor(t)];
      if (!edge) return;
      const u = t % 1;
      const p = 2 * Math.round(u * samples);
      const x = edge[p], y = edge[p + 1];
      const glow = (1 + cos(u * tau)) / 2;
      const r = 14 + 16 * glow;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
      halo.addColorStop(0, "#ffe195");
      halo.addColorStop(.3, "#ff91297a");
      halo.addColorStop(1, "#ff580000");
      ctx.fillStyle = halo;
      light(x, y, r, 1);
      ctx.fillStyle = "#fffada";
      light(x, y, 3 + 2.5 * glow, 1);
    });
    ctx.globalAlpha = 1;
  }

  function settle() {
    cancelAnimationFrame(frame);
    strokes = scene.strokes;
    draw();
    if (!scene.signals.length || !playing) return;
    still.width = canvas.width;
    still.height = canvas.height;
    still.getContext("2d").drawImage(canvas, 0, 0);
    let last = performance.now();
    function tick(now) {
      if (now - last >= 32) {
        phase += min(100, now - last) / 770;
        last = now;
        pulses();
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  function morph(to, duration, done) {
    const from = strokes;
    // Spare curves branch from or fold into an existing stroke as they fade.
    strokes = Array.from({ length: max(from.length, to.length) }, () =>
      ({ xy: new Float32Array((samples + 1) * 2) }));
    const start = performance.now();
    function move(now) {
      const t = max(0, min(1, (now - start) / duration));
      if (t === 1) {
        strokes = to;
        return done();
      }
      const blend = t * t * (3 - 2 * t);
      strokes.forEach((stroke, i) => {
        const a = from[i % from.length];
        const b = to[i % to.length];
        for (let j = 0; j < stroke.xy.length; j++) {
          stroke.xy[j] = a.xy[j] + (b.xy[j] - a.xy[j]) * blend;
        }
        stroke.opacity = (from[i]?.opacity || 0) * (1 - blend) + (to[i]?.opacity || 0) * blend;
        // Nodes keep their size when they move together, but shrink quickly
        // when they turn into a line (and vice versa).
        const weight = a.width > 3 && b.width <= 3 ? 1 - (1 - blend) ** 10
          : b.width > 3 && a.width <= 3 ? blend ** 10 : blend;
        stroke.width = a.width + (b.width - a.width) * weight;
      });
      draw();
      frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  }

  function show(id) {
    if (current === id) return;
    current = id;
    cancelAnimationFrame(frame);
    const previous = scene;
    scene = illustration(id);
    if (!playing || !previous) return settle();
    if (previous.hasModel && scene.hasModel) {
      morph(scene.strokes, 590, settle);
    } else {
      ribbon ??= illustration("ribbon").strokes;
      morph(ribbon, 390, () => morph(scene.strokes, 390, settle));
    }
  }

  function resize() {
    const width = min(1800, Math.round(canvas.clientWidth * min(2, devicePixelRatio)));
    if (width && width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round(width * 440 / 520);
      if (scene) settle();
    }
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  return {
    show,
    setPlaying(enabled) {
      if (playing === enabled) return;
      playing = enabled;
      if (scene) settle();
    }
  };
}
