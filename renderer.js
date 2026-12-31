/* ==========================================================================
   1) Standalone Cartoon Campfire Island Animation (#raster-canvas)
   2) 3 Separate Clickable 3D Model Cards + Dedicated Orbit Viewer Modal
   (Zero merged timeline — animation and individual models are separate.)
   ========================================================================== */

(function () {
  const mainCanvas = document.getElementById("raster-canvas");
  if (!mainCanvas) return;
  const mainCtx = mainCanvas.getContext("2d");
  const trisEl = document.getElementById("stat-tris");
  const fpsEl = document.getElementById("stat-fps");
  const playBtn = document.getElementById("play-pause");

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  function rotX(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; }
  function rotY(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; }
  function rotZ(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; }
  function xform(p, t, r) {
    let v = p;
    if (r) { if (r[2]) v = rotZ(v, r[2]); if (r[0]) v = rotX(v, r[0]); if (r[1]) v = rotY(v, r[1]); }
    return t ? [v[0] + t[0], v[1] + t[1], v[2] + t[2]] : v;
  }

  function pushBox(tris, w, h, d, color, t = [0, 0, 0], r = null, glow = false, bias = 0) {
    const x = w * 0.5, y = h * 0.5, z = d * 0.5;
    const v = [
      [-x,-y, z],[ x,-y, z],[ x, y, z],[-x, y, z],
      [-x,-y,-z],[ x,-y,-z],[ x, y,-z],[-x, y,-z],
    ].map((p) => xform(p, t, r));
    const faces = [[0,1,2,3],[5,4,7,6],[1,5,6,2],[4,0,3,7],[3,2,6,7],[4,5,1,0]];
    for (const [a, b, c, e] of faces) {
      tris.push({ a: v[a], b: v[b], c: v[c], color, glow, bias });
      tris.push({ a: v[a], b: v[c], c: v[e], color, glow, bias });
    }
  }

  function pushPyramid(tris, w, h, color, t = [0, 0, 0], glow = false) {
    const x = w * 0.5;
    const apex = xform([0, h, 0], t);
    const b0 = xform([-x, 0,  x], t), b1 = xform([x, 0,  x], t);
    const b2 = xform([ x, 0, -x], t), b3 = xform([-x, 0, -x], t);
    tris.push({ a: b0, b: b1, c: apex, color, glow });
    tris.push({ a: b1, b: b2, c: apex, color, glow });
    tris.push({ a: b2, b: b3, c: apex, color, glow });
    tris.push({ a: b3, b: b0, c: apex, color, glow });
    tris.push({ a: b3, b: b2, c: b1, color, glow });
    tris.push({ a: b3, b: b1, c: b0, color, glow });
  }

  function pushRing(tris, R, r, segs, color, y, rotA) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2 + rotA;
      const a1 = ((i + 1) / segs) * Math.PI * 2 + rotA;
      const p0 = [Math.cos(a0) * R, y, Math.sin(a0) * R];
      const p1 = [Math.cos(a1) * R, y, Math.sin(a1) * R];
      const q0 = [Math.cos(a0) * (R + r), y + 0.04, Math.sin(a0) * (R + r)];
      const q1 = [Math.cos(a1) * (R + r), y + 0.04, Math.sin(a1) * (R + r)];
      tris.push({ a: p0, b: p1, c: q1, color, glow: true, noCull: true });
      tris.push({ a: p0, b: q1, c: q0, color, glow: true, noCull: true });
    }
  }

  function addMecha(tris, t, offset = [0, 0, 0], sc = 1, waving = false) {
    const walk = Math.sin(t * 4.0);
    const bob = Math.abs(Math.cos(t * 4.0)) * 0.06 * sc;
    const p = (x, y, z) => [offset[0] + x * sc, offset[1] + y * sc, offset[2] + z * sc];
    const s = (v) => v * sc;

    pushBox(tris, s(0.92), s(0.98), s(0.54), [96, 138, 210], p(0, 0.25 + bob / sc, 0));
    pushBox(tris, s(1.06), s(0.46), s(0.62), [116, 199, 236], p(0, 0.48 + bob / sc, 0.02));
    pushBox(tris, s(0.26), s(0.26), s(0.1), [166, 227, 161], p(0, 0.46 + bob / sc, 0.35), null, true, 0.35);

    const yaw = Math.sin(t * 1.5) * 0.22;
    const blink = Math.sin(t * 1.9) > 0.94 ? 0.04 : 0.14;
    pushBox(tris, s(0.68), s(0.54), s(0.56), [235, 240, 250], p(0, 1.08 + bob / sc, 0), [0, yaw, 0]);
    pushBox(tris, s(0.52), s(0.2), s(0.08), [36, 44, 68], p(0, 1.1 + bob / sc, 0.28), [0, yaw, 0], false, 0.3);
    pushBox(tris, s(0.1), s(blink), s(0.06), [116, 235, 255], p(-0.12, 1.1 + bob / sc, 0.33), [0, yaw, 0], true, 0.4);
    pushBox(tris, s(0.1), s(blink), s(0.06), [116, 235, 255], p( 0.12, 1.1 + bob / sc, 0.33), [0, yaw, 0], true, 0.4);
    pushBox(tris, s(0.07), s(0.3), s(0.07), [249, 226, 175], p(0.2, 1.46 + bob / sc, -0.02));
    pushBox(tris, s(0.14), s(0.14), s(0.14), [243, 139, 168], p(0.2, 1.62 + bob / sc, -0.02), null, true);

    const rightArmX = waving ? -2.2 + Math.sin(t * 7.0) * 0.42 : walk * 0.5;
    pushBox(tris, s(0.28), s(0.8), s(0.28), [138, 168, 220], p(-0.7, 0.22 + bob / sc, 0), [-walk * 0.48, 0, -0.1]);
    pushBox(tris, s(0.28), s(0.8), s(0.28), [138, 168, 220], p( 0.7, waving ? 0.38 + bob / sc : 0.22 + bob / sc, 0), [rightArmX, 0, waving ? 0.35 : 0.1]);
    pushBox(tris, s(0.36), s(0.24), s(0.4), [249, 226, 175], p(-0.7, 0.62 + bob / sc, 0));
    pushBox(tris, s(0.36), s(0.24), s(0.4), [249, 226, 175], p( 0.7, 0.62 + bob / sc, 0));

    pushBox(tris, s(0.32), s(0.88), s(0.34), [84, 102, 148], p(-0.26, -0.76 + bob * 0.5 / sc, -walk * 0.1), [walk * 0.4, 0, 0]);
    pushBox(tris, s(0.32), s(0.88), s(0.34), [84, 102, 148], p( 0.26, -0.76 + bob * 0.5 / sc,  walk * 0.1), [-walk * 0.4, 0, 0]);
    pushBox(tris, s(0.38), s(0.2), s(0.52), [243, 139, 168], p(-0.26, -1.2, -walk * 0.18 + 0.1));
    pushBox(tris, s(0.38), s(0.2), s(0.52), [243, 139, 168], p( 0.26, -1.2,  walk * 0.18 + 0.1));
  }

  function addSlime(tris, t, offset) {
    const hop = Math.abs(Math.sin(t * 4.4));
    const sx = 1 + (1 - hop) * 0.2;
    const sy = 1 - (1 - hop) * 0.16;
    const y = offset[1] + hop * 0.68;
    pushBox(tris, 0.74 * sx, 0.58 * sy, 0.74 * sx, [166, 227, 161], [offset[0], y, offset[2]]);
    pushBox(tris, 0.58 * sx, 0.2 * sy, 0.58 * sx, [148, 226, 213], [offset[0], y + 0.32 * sy, offset[2]]);
    pushBox(tris, 0.1, 0.14, 0.08, [26, 30, 46], [offset[0] - 0.16 * sx, y + 0.04, offset[2] + 0.37 * sx], null, true, 0.32);
    pushBox(tris, 0.1, 0.14, 0.08, [26, 30, 46], [offset[0] + 0.16 * sx, y + 0.04, offset[2] + 0.37 * sx], null, true, 0.32);
  }

  function buildIslandScene(t) {
    const tris = [];
    // Floating cartoon grass island
    pushBox(tris, 5.2, 0.42, 3.8, [120, 212, 130], [0, -1.16, 0]);
    pushBox(tris, 4.7, 0.52, 3.3, [166, 118, 86], [0, -1.62, 0]);
    pushBox(tris, 3.3, 0.34, 2.3, [128, 88, 62], [0, -2.02, 0]);

    // Pine tree + little mushroom
    pushBox(tris, 0.32, 0.9, 0.32, [130, 88, 62], [-1.85, -0.52, -0.95]);
    pushPyramid(tris, 1.38, 1.05, [76, 184, 118], [-1.85, -0.18, -0.95]);
    pushPyramid(tris, 1.04, 0.88, [110, 218, 146], [-1.85, 0.48, -0.95]);
    pushBox(tris, 0.16, 0.24, 0.16, [242, 232, 212], [1.9, -0.83, -0.95]);
    pushBox(tris, 0.42, 0.2, 0.42, [243, 139, 168], [1.9, -0.62, -0.95]);

    // Flickering low-poly campfire + rising ember cubes!
    pushBox(tris, 0.62, 0.11, 0.14, [118, 76, 48], [0.22, -0.89, 0.72], [0, 0.5, 0]);
    pushBox(tris, 0.62, 0.11, 0.14, [118, 76, 48], [0.22, -0.89, 0.72], [0, -0.7, 0]);
    const flick = 0.52 + Math.sin(t * 14) * 0.1;
    pushPyramid(tris, 0.42, flick, [250, 140, 68], [0.22, -0.86, 0.72], true);
    pushPyramid(tris, 0.24, flick * 0.72, [249, 226, 120], [0.22, -0.84, 0.72], true);
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.9 + i * 0.33) % 1;
      pushBox(tris, 0.08 * (1 - p), 0.08 * (1 - p), 0.08 * (1 - p), [250, 180, 96],
        [0.22 + Math.sin(t * 4 + i * 2) * 0.15, -0.3 + p * 1.45, 0.72 + Math.cos(t * 3 + i) * 0.1], null, true);
    }

    // Drifting clouds
    const c1 = Math.sin(t * 0.5) * 0.5 - 1.3;
    pushBox(tris, 1.25, 0.36, 0.62, [240, 245, 255], [c1, 1.88, -1.25], null, true);
    pushBox(tris, 0.7, 0.28, 0.5, [240, 245, 255], [c1 - 0.16, 2.14, -1.25], null, true);
    const c2 = Math.cos(t * 0.38) * 0.42 + 1.6;
    pushBox(tris, 1.0, 0.32, 0.56, [240, 245, 255], [c2, 2.08, -0.85], null, true);

    // Waving cartoon Mecha Bot & bouncing Slime buddy
    addMecha(tris, t, [-0.85, 0.12, 0.1], 0.82, true);
    addSlime(tris, t, [1.32, -0.64, 0.28]);
    return tris;
  }

  const INV_1 = ["..#.....#..","...#...#...","..#######..",".##.###.##.","###########","#.#######.#","#.#.....#.#","...##.##..."];
  const INV_2 = ["..#.....#..","#..#...#..#","#.#######.#","###.###.###","###########",".#########.", "..#.....#..",".#.......#."];

  function buildModel(name, t) {
    const tris = [];
    if (name === "mecha") {
      pushRing(tris, 1.38, 0.12, 24, [116, 199, 236], -1.42, t * 0.8);
      pushRing(tris, 1.0, 0.08, 22, [249, 226, 175], 0.0, -t * 1.4);
      addMecha(tris, t, [0, 0, 0], 1.0, false);
    } else if (name === "invader") {
      const f = Math.floor(t * 2.4) % 2 === 0 ? INV_1 : INV_2;
      const bob = Math.sin(t * 3.2) * 0.14;
      const s = 0.24;
      for (let r = 0; r < f.length; r++) {
        for (let c = 0; c < f[0].length; c++) {
          if (f[r][c] !== "#") continue;
          const col = r <= 1 ? [166, 227, 161] : r <= 4 ? [116, 199, 236] : [203, 166, 247];
          pushBox(tris, s * 0.94, s * 0.94, 0.34, col, [(c - 5) * s, (3.5 - r) * s + bob, 0], null, r === 3 && (c === 3 || c === 7));
        }
      }
    } else {
      const bank = Math.sin(t * 1.8) * 0.42;
      const hover = Math.sin(t * 2.6) * 0.16;
      const r = [Math.sin(t * 1.1) * 0.1, 0, bank];
      const nose = xform([0, 0.05, 1.55], [0, hover, 0], r);
      const tl = xform([-0.26, 0.18, -0.84], [0, hover, 0], r);
      const tr = xform([ 0.26, 0.18, -0.84], [0, hover, 0], r);
      const bl = xform([-0.28, -0.14, -0.84], [0, hover, 0], r);
      const br = xform([ 0.28, -0.14, -0.84], [0, hover, 0], r);
      tris.push({ a: nose, b: tr, c: tl, color: [232, 238, 250] });
      tris.push({ a: nose, b: bl, c: br, color: [108, 128, 166] });
      tris.push({ a: nose, b: br, c: tr, color: [148, 168, 206] });
      tris.push({ a: nose, b: tl, c: bl, color: [148, 168, 206] });
      tris.push({ a: tl, b: tr, c: br, color: [76, 94, 130] });
      tris.push({ a: tl, b: br, c: bl, color: [76, 94, 130] });
      pushBox(tris, 0.34, 0.18, 0.72, [116, 199, 236], [0, 0.2 + hover, 0.1], r, true, 0.25);
      const wl = xform([-1.46, -0.05, -0.66], [0, hover, 0], r);
      const wr = xform([ 1.46, -0.05, -0.66], [0, hover, 0], r);
      const fl = xform([-0.24, 0.02, 0.45], [0, hover, 0], r);
      const fr = xform([ 0.24, 0.02, 0.45], [0, hover, 0], r);
      tris.push({ a: fl, b: wl, c: tl, color: [249, 226, 175], noCull: true });
      tris.push({ a: fr, b: tr, c: wr, color: [249, 226, 175], noCull: true });
      pushBox(tris, 0.08, 0.08, 0.72, [243, 139, 168], [-1.34, -0.03 + hover, -0.45], r, true);
      pushBox(tris, 0.08, 0.08, 0.72, [243, 139, 168], [ 1.34, -0.03 + hover, -0.45], r, true);
      const p = 0.2 + Math.sin(t * 22) * 0.05;
      pushBox(tris, p, p, 0.34, [166, 227, 161], [-0.22, 0.02 + hover, -1.0], r, true);
      pushBox(tris, p, p, 0.34, [166, 227, 161], [ 0.22, 0.02 + hover, -1.0], r, true);
    }
    return tris;
  }

  function shade(tri, n, depthNorm, lightDir, shader) {
    if (shader === "wire") return null;
    if (shader === "normal") {
      return `rgb(${Math.round((n[0] * 0.5 + 0.5) * 255)},${Math.round((n[1] * 0.5 + 0.5) * 255)},${Math.round((n[2] * 0.5 + 0.5) * 255)})`;
    }
    if (shader === "depth") {
      const v = Math.round(clamp(1 - depthNorm, 0.1, 1) * 235);
      return `rgb(${v},${v},${Math.min(255, v + 12)})`;
    }
    if (tri.glow) return `rgb(${tri.color[0]},${tri.color[1]},${tri.color[2]})`;
    const ndl = clamp(dot(n, lightDir), 0, 1);
    let k = 0.28 + ndl * 0.74, spec = 0;
    if (shader === "toon") k = ndl > 0.7 ? 1.08 : ndl > 0.35 ? 0.78 : ndl > 0.12 ? 0.54 : 0.34;
    else if (shader === "flat") k = 0.92;
    else if (shader === "phong") {
      const h = norm([lightDir[0], lightDir[1], lightDir[2] + 1]);
      spec = Math.pow(clamp(dot(n, h), 0, 1), 18) * 110;
    }
    return `rgb(${Math.round(clamp(tri.color[0] * k + spec, 0, 255))},${Math.round(clamp(tri.color[1] * k + spec, 0, 255))},${Math.round(clamp(tri.color[2] * k + spec, 0, 255))})`;
  }

  function renderTris(ctx, w, h, raw, rx, ry, cam, scale, shader, cull, edges) {
    const lightDir = norm([0.52, 0.78, 0.72]);
    const out = [];
    for (const tri of raw) {
      const a = rotX(rotY(tri.a, ry), rx);
      const b = rotX(rotY(tri.b, ry), rx);
      const c = rotX(rotY(tri.c, ry), rx);
      const n = norm(cross(sub(b, a), sub(c, a)));
      if (cull && !tri.noCull && n[2] < 0) continue;
      const proj = (v) => {
        const iz = 1 / Math.max(0.6, cam - v[2]);
        return [w * 0.5 + v[0] * scale * iz, h * 0.54 - v[1] * scale * iz];
      };
      out.push({ tri, n, avgZ: (a[2] + b[2] + c[2]) / 3, p0: proj(a), p1: proj(b), p2: proj(c) });
    }
    out.sort((p, q) => {
      const pz = p.avgZ + (p.avgZ > 0 ? p.tri.bias || 0 : 0);
      const qz = q.avgZ + (q.avgZ > 0 ? q.tri.bias || 0 : 0);
      return pz - qz;
    });
    const acc = getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#74c7ec";
    for (const it of out) {
      const fill = shade(it.tri, it.n, clamp((2.6 - it.avgZ) / 5.2, 0, 1), lightDir, shader);
      ctx.beginPath();
      ctx.moveTo(it.p0[0], it.p0[1]); ctx.lineTo(it.p1[0], it.p1[1]); ctx.lineTo(it.p2[0], it.p2[1]);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill; ctx.fill();
        if (!edges) {
          ctx.strokeStyle = shader === "toon" ? "rgba(18,22,34,0.52)" : fill;
          ctx.lineWidth = shader === "toon" ? 0.85 : 0.6;
          ctx.stroke();
        }
      }
      if (shader === "wire" || edges) {
        ctx.strokeStyle = shader === "wire" ? acc : "rgba(12,16,26,0.55)";
        ctx.lineWidth = shader === "wire" ? 1.0 : 0.65;
        ctx.stroke();
      }
    }
  }

  /* ---- 1) Standalone Cartoon Campfire Island Loop ---- */
  const mainState = { t: 0, shader: "toon", cull: true, edges: false, playing: true, rx: 0.24, ry: 0.18 };
  let dragM = false, mlx = 0, mly = 0, last = performance.now(), fpsAcc = 0, fpsCnt = 0;

  function fitCanvas(cv) {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(120, Math.round(r.width));
    const h = Math.max(80, Math.round(r.height));
    if (cv.width !== w * dpr || cv.height !== h * dpr) {
      cv.width = w * dpr; cv.height = h * dpr;
      cv.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return { w, h };
  }

  function mainLoop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (mainState.playing) {
      mainState.t += dt;
      if (!dragM) mainState.ry = Math.sin(mainState.t * 0.35) * 0.42;
    }
    fpsAcc += dt; fpsCnt++;
    if (fpsAcc >= 0.5) { fpsEl.textContent = `${Math.round(fpsCnt / fpsAcc)} fps`; fpsAcc = 0; fpsCnt = 0; }

    const { w, h } = fitCanvas(mainCanvas);
    // Warm sunset-to-twilight cartoon sky
    const g = mainCtx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1c2544");
    g.addColorStop(0.6, "#36466d");
    g.addColorStop(1, "#182034");
    mainCtx.fillStyle = g; mainCtx.fillRect(0, 0, w, h);
    mainCtx.fillStyle = "rgba(249,226,175,0.88)";
    mainCtx.beginPath(); mainCtx.arc(w * 0.8, h * 0.22, 32, 0, Math.PI * 2); mainCtx.fill();
    mainCtx.fillStyle = "rgba(249,226,175,0.16)";
    mainCtx.beginPath(); mainCtx.arc(w * 0.8, h * 0.22, 54 + Math.sin(mainState.t * 1.4) * 4, 0, Math.PI * 2); mainCtx.fill();

    const tris = buildIslandScene(mainState.t);
    renderTris(mainCtx, w, h, tris, mainState.rx, mainState.ry, 7.2, Math.min(w, h) * 1.18, mainState.shader, mainState.cull, mainState.edges);
    trisEl.textContent = `${tris.length} tris`;
    requestAnimationFrame(mainLoop);
  }

  mainCanvas.addEventListener("pointerdown", (e) => { dragM = true; mlx = e.clientX; mly = e.clientY; mainCanvas.setPointerCapture(e.pointerId); });
  mainCanvas.addEventListener("pointermove", (e) => {
    if (!dragM) return;
    mainState.ry += (e.clientX - mlx) * 0.01;
    mainState.rx = clamp(mainState.rx + (e.clientY - mly) * 0.01, -1.0, 1.0);
    mlx = e.clientX; mly = e.clientY;
  });
  mainCanvas.addEventListener("pointerup", () => { dragM = false; });
  mainCanvas.addEventListener("pointercancel", () => { dragM = false; });

  playBtn.addEventListener("click", () => { mainState.playing = !mainState.playing; playBtn.textContent = mainState.playing ? "⏸" : "▶"; });
  document.querySelectorAll("[data-shader]").forEach((b) =>
    b.addEventListener("click", () => {
      mainState.shader = b.dataset.shader;
      document.querySelectorAll("[data-shader]").forEach((x) => x.classList.toggle("active", x === b));
    })
  );
  document.getElementById("opt-cull").addEventListener("click", (e) => { mainState.cull = !mainState.cull; e.currentTarget.classList.toggle("active", mainState.cull); });
  document.getElementById("opt-wire").addEventListener("click", (e) => { mainState.edges = !mainState.edges; e.currentTarget.classList.toggle("active", mainState.edges); });

  /* ---- 2) Separate Live Mini Model Card Thumbnails ---- */
  document.querySelectorAll("[data-model-thumb]").forEach((cv) => {
    const kind = cv.dataset.modelThumb;
    const c = cv.getContext("2d");
    let mt = 0;
    function thumbTick() {
      mt += 0.025;
      c.clearRect(0, 0, cv.width, cv.height);
      const tris = buildModel(kind, mt);
      renderTris(c, cv.width, cv.height, tris, 0.25, mt * 0.9, 5.2, 108, "toon", true, false);
      requestAnimationFrame(thumbTick);
    }
    requestAnimationFrame(thumbTick);
  });

  /* ---- 3) Dedicated Standalone 3D Model Viewer Modal ---- */
  const modelModal = document.getElementById("model-modal");
  const modelCanvas = document.getElementById("model-canvas");
  const modelCtx = modelCanvas.getContext("2d");
  const modelTitle = document.getElementById("model-title");
  const spinBtn = document.getElementById("model-spin-btn");
  const mState = { kind: "mecha", shader: "toon", spin: true, rx: 0.25, ry: 0.55, t: 0, raf: null };
  const NAMES = { mecha: "Mecha Bot", invader: "3D Invader", starfighter: "Starfighter" };

  let dragV = false, vlx = 0, vly = 0;
  modelCanvas.addEventListener("pointerdown", (e) => { dragV = true; vlx = e.clientX; vly = e.clientY; modelCanvas.setPointerCapture(e.pointerId); });
  modelCanvas.addEventListener("pointermove", (e) => {
    if (!dragV) return;
    mState.ry += (e.clientX - vlx) * 0.012;
    mState.rx = clamp(mState.rx + (e.clientY - vly) * 0.012, -1.1, 1.1);
    vlx = e.clientX; vly = e.clientY;
  });
  modelCanvas.addEventListener("pointerup", () => { dragV = false; });

  function modelLoop() {
    if (modelModal.hidden) { mState.raf = null; return; }
    mState.t += 0.016;
    if (mState.spin && !dragV) mState.ry += 0.012;
    const { w, h } = fitCanvas(modelCanvas);
    modelCtx.clearRect(0, 0, w, h);
    renderTris(modelCtx, w, h, buildModel(mState.kind, mState.t), mState.rx, mState.ry, 5.2, Math.min(w, h) * 0.94, mState.shader, true, false);
    mState.raf = requestAnimationFrame(modelLoop);
  }

  function openModel(kind) {
    if (!NAMES[kind]) return;
    mState.kind = kind; mState.rx = 0.25; mState.ry = 0.55;
    modelTitle.textContent = NAMES[kind];
    modelModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (!mState.raf) mState.raf = requestAnimationFrame(modelLoop);
  }
  function closeModel() {
    modelModal.hidden = true;
    document.body.style.overflow = "";
  }

  window.OPEN_MODEL = openModel;
  window.CLOSE_MODEL = closeModel;

  document.querySelectorAll("[data-open-model]").forEach((b) => b.addEventListener("click", () => openModel(b.dataset.openModel)));
  document.querySelectorAll("[data-close-model]").forEach((el) => el.addEventListener("click", closeModel));
  document.querySelectorAll("[data-mshader]").forEach((b) =>
    b.addEventListener("click", () => {
      mState.shader = b.dataset.mshader;
      document.querySelectorAll("[data-mshader]").forEach((x) => x.classList.toggle("active", x === b));
    })
  );
  spinBtn.addEventListener("click", () => { mState.spin = !mState.spin; spinBtn.classList.toggle("active", mState.spin); });

  window.RASTER_DEMO = {
    setShader: (m) => {
      if (!["toon", "flat", "phong", "normal", "depth", "wire"].includes(m)) return false;
      mainState.shader = m;
      document.querySelectorAll("[data-shader]").forEach((x) => x.classList.toggle("active", x.dataset.shader === m));
      return true;
    },
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { mainState.playing = false; playBtn.textContent = "▶"; }
  requestAnimationFrame(mainLoop);
})();
