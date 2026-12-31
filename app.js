/* ==========================================================================
   App Wiring — Surprise Live Game Previews, Spacious Skills, Hidden Terminal
   ========================================================================== */

(function () {
  const DATA = window.PORTFOLIO_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) =>
    String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* ---------------------- Theme Switcher ---------------------- */
  function setTheme(t) {
    if (!["mocha", "amber", "mint", "rose"].includes(t)) return false;
    document.documentElement.setAttribute("data-theme", t);
    $$("[data-set-theme]").forEach((b) => b.classList.toggle("active", b.dataset.setTheme === t));
    try { localStorage.setItem("adi_portfolio_theme", t); } catch {}
    return true;
  }
  $$("[data-set-theme]").forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.setTheme)));
  try { const s = localStorage.getItem("adi_portfolio_theme"); if (s) setTheme(s); } catch {}

  /* ---------------------- Live Miniature Game Previews ---------------------- */
  const thumbImgs = {
    a1: Object.assign(new Image(), { src: "assets/si/alien_1.png" }),
    a2: Object.assign(new Image(), { src: "assets/si/alien_2.png" }),
    a3: Object.assign(new Image(), { src: "assets/si/alien_3.png" }),
    ship: Object.assign(new Image(), { src: "assets/si/spaceship.png" }),
    boy1: Object.assign(new Image(), { src: "assets/adv/player/boy_down_1.png" }),
    boy2: Object.assign(new Image(), { src: "assets/adv/player/boy_right_1.png" }),
    boy3: Object.assign(new Image(), { src: "assets/adv/player/boy_right_2.png" }),
    grass: Object.assign(new Image(), { src: "assets/adv/tiles/grass01.png" }),
    tree: Object.assign(new Image(), { src: "assets/adv/tiles/tree.png" }),
    key: Object.assign(new Image(), { src: "assets/adv/objects/key.png" }),
    chest: Object.assign(new Image(), { src: "assets/adv/objects/chest.png" }),
  };

  function animateThumb(canvas, kind) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    let t = 0;

    function tick() {
      t += 0.035;
      if (kind === "invader") {
        ctx.fillStyle = "rgb(29,29,27)";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "rgba(243,216,63,0.65)";
        ctx.lineWidth = 2;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        const shift = Math.sin(t * 1.4) * 20;
        for (let i = 0; i < 5; i++) {
          ctx.drawImage(i % 2 === 0 ? thumbImgs.a3 : thumbImgs.a2, 54 + i * 38 + shift, 18, 22, 16);
          ctx.drawImage(thumbImgs.a1, 54 + i * 38 + shift, 40, 22, 16);
        }
        const sx = W / 2 - 14 + Math.cos(t * 1.8) * 65;
        ctx.drawImage(thumbImgs.ship, sx, H - 28, 28, 18);
        const ly = H - 30 - ((t * 55) % 68);
        ctx.fillStyle = "rgb(243,216,63)";
        ctx.fillRect(sx + 13, ly, 3, 9);
      } else if (kind === "pong") {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.setLineDash([4, 5]);
        ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
        ctx.setLineDash([]);
        const bx = W / 2 + Math.sin(t * 2.1) * 98;
        const by = H / 2 + Math.cos(t * 2.9) * 36;
        ctx.fillStyle = "#fff";
        ctx.fillRect(14, Math.max(8, Math.min(H - 36, by - 14)), 6, 28);
        ctx.fillRect(W - 20, Math.max(8, Math.min(H - 36, by - 14)), 6, 28);
        ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
      } else if (kind === "adventure") {
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 9; c++) {
            ctx.drawImage(thumbImgs.grass, c * 32, r * 32, 32, 32);
            if (r === 0 || (r === 3 && c < 2)) ctx.drawImage(thumbImgs.tree, c * 32, r * 32, 32, 32);
          }
        }
        ctx.drawImage(thumbImgs.key, 178, 52, 26, 26);
        ctx.drawImage(thumbImgs.chest, 232, 52, 26, 26);
        const px = 42 + ((t * 26) % 130);
        const frame = Math.floor(t * 4) % 2 === 0 ? thumbImgs.boy2 : thumbImgs.boy3;
        ctx.drawImage(frame, px, 50, 28, 28);
      } else if (kind === "dungeon") {
        ctx.fillStyle = "#191e2a";
        ctx.fillRect(0, 0, W, H);
        const map = ["##########", "#@......k#", "#.##..##.#", "#...^...D#", "##########"];
        ctx.font = "13px 'JetBrains Mono', monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const walk = Math.floor(t * 1.4) % 5;
        for (let r = 0; r < map.length; r++) {
          for (let c = 0; c < 10; c++) {
            const x = 36 + c * 22, y = 14 + r * 20;
            const ch = map[r][c];
            if (ch === "#") { ctx.fillStyle = "#4b5569"; ctx.fillRect(x - 10, y - 9, 20, 18); }
            else if (r === 1 && c === 1 + walk) { ctx.fillStyle = "#46ebff"; ctx.fillText("◉", x, y); }
            else if (ch === "k") { ctx.fillStyle = "#ffd23c"; ctx.fillText("✦", x, y); }
            else if (ch === "^") { ctx.fillStyle = "#eb4646"; ctx.fillText("▲", x, y); }
            else if (ch === "D") { ctx.fillStyle = "#c878ff"; ctx.fillText("╬", x, y); }
            else { ctx.fillStyle = "#3a4256"; ctx.fillText("·", x, y); }
          }
        }
      } else if (kind === "chip8") {
        // Live monochrome 64x32 CHIP-8 framebuffer preview!
        ctx.fillStyle = "#070a0f";
        ctx.fillRect(0, 0, W, H);
        const px = 8, py = 8;
        const acc = getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#74c7ec";
        ctx.fillStyle = acc;
        const glyphs = [
          [0xF,0x9,0x9,0x9,0xF], // 0
          [0xF,0x8,0xF,0x8,0xF], // E
          [0xF,0x1,0xF,0x1,0xF], // 3
          [0xF,0x8,0xF,0x9,0xF], // 6
        ];
        const active = Math.floor(t * 1.4) % 4;
        glyphs.forEach((g, gi) => {
          const ox = 28 + gi * 62;
          const oy = 34 + (gi === active ? Math.sin(t * 8) * 3 : 0);
          ctx.globalAlpha = gi === active ? 1 : 0.35;
          for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 4; c++) {
              if (g[r] & (8 >> c)) ctx.fillRect(ox + c * px, oy + r * py, px - 1, py - 1);
            }
          }
        });
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(166,227,161,0.85)";
        ctx.font = "10px 'JetBrains Mono', monospace";
        const ops = ["0xF029 LD F,V0", "0xD125 DRW 5", "0x6008 LD V0,8", "0x1208 JP 208"];
        ctx.fillText(ops[active], 12, H - 10);
      }
      if (canvas.isConnected) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------------------- Projects Grid ---------------------- */
  let activeFilter = "all";
  function renderProjects() {
    const list = activeFilter === "all" ? DATA.projects : DATA.projects.filter((p) => p.category === activeFilter);
    const grid = $("#projects-grid");
    grid.innerHTML = list
      .map(
        (p) => `
      <article class="proj-card">
        ${
          p.playable
            ? `<button type="button" class="game-thumb" data-play="${esc(p.playable)}" aria-label="Click to jump into ${esc(p.title)}">
                 <canvas width="280" height="118" data-thumb="${esc(p.playable)}"></canvas>
                 <span class="game-thumb-veil">CLICK TO PLAY →</span>
               </button>`
            : p.vmDemo === "chip8"
            ? `<button type="button" class="game-thumb" data-open-chip8 aria-label="Open interactive CHIP-8 VM console">
                 <canvas width="280" height="118" data-thumb="chip8"></canvas>
                 <span class="game-thumb-veil">OPERATE VM →</span>
               </button>`
            : ""
        }
        <div class="proj-body">
          <div class="pc-head">
            <h3 class="pc-title">${esc(p.title)}</h3>
            <span class="pc-badge ${esc(p.statusType)}">${esc(p.status)}</span>
          </div>
          <div class="pc-sub">${esc(p.subtitle)}</div>
          <p class="pc-desc">${esc(p.summary)}</p>
          <div class="pc-tags">${p.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
          <div class="pc-foot">
            <button type="button" class="link-btn" data-detail="${esc(p.id)}">Details →</button>
            ${p.github ? `<a href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>` : `<span style="color:var(--dim);font-size:11.5px;">${esc(p.date)}</span>`}
          </div>
        </div>
      </article>`
      )
      .join("");

    $$("[data-thumb]", grid).forEach((cv) => animateThumb(cv, cv.dataset.thumb));
    $$("[data-play]", grid).forEach((b) =>
      b.addEventListener("click", () => window.PLAY_GAME(b.dataset.play))
    );
    $$("[data-open-chip8]", grid).forEach((b) =>
      b.addEventListener("click", () => window.OPEN_CHIP8())
    );
    $$("[data-detail]", grid).forEach((b) =>
      b.addEventListener("click", () => openProject(b.dataset.detail))
    );
  }
  $$("[data-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      activeFilter = b.dataset.filter;
      $$("[data-filter]").forEach((x) => x.classList.toggle("active", x === b));
      renderProjects();
    })
  );

  /* ---------------------- Spacious Skills Rows ---------------------- */
  $("#skills-list").innerHTML = DATA.skills
    .map(
      (g) => `
    <div class="skill-row">
      <div class="skill-cat">${esc(g.title)}</div>
      <div class="skill-items">${g.items.map((it) => `<span class="skill-pill">${esc(it)}</span>`).join("")}</div>
    </div>`
    )
    .join("");

  /* ---------------------- Project Detail Modal ---------------------- */
  const projModal = $("#project-modal");
  function openProject(id) {
    const p = DATA.projects.find((x) => x.id === id);
    if (!p) return;
    $("#modal-sub").textContent = `${p.lang} · ${p.date} · ${p.status}`;
    $("#modal-title").textContent = `${p.title} — ${p.subtitle}`;
    $("#modal-body").innerHTML = `
      ${p.vmNote ? `<div class="vm-note">${esc(p.vmNote)}</div>` : ""}
      <p style="margin-top:0;">${esc(p.summary)}</p>
      <ul class="modal-list">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
      <div style="font-family:var(--mono);font-size:11.5px;color:var(--dim);margin-top:14px;">
        Source: ${esc(p.sourcePath)}
      </div>
      <pre class="modal-code">${esc(p.code)}</pre>
      <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">
        ${p.playable ? `<button type="button" class="btn btn-primary" id="modal-play-now">Jump In &amp; Play</button>` : ""}
        ${p.vmDemo === "chip8" ? `<button type="button" class="btn btn-primary" id="modal-c8-now">Open VM Console</button>` : ""}
        ${p.github ? `<a class="btn btn-secondary" href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a>` : ""}
      </div>`;
    const mPlay = $("#modal-play-now");
    if (mPlay) mPlay.addEventListener("click", () => { closeProject(); window.PLAY_GAME(p.playable); });
    const mC8 = $("#modal-c8-now");
    if (mC8) mC8.addEventListener("click", () => { closeProject(); window.OPEN_CHIP8(); });
    projModal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeProject() { projModal.hidden = true; document.body.style.overflow = ""; }
  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", closeProject));

  /* ---------------------- Surprise Footer Alien ---------------------- */
  $("#surprise-game-btn").addEventListener("click", () => {
    const list = ["invader", "pong", "adventure", "dungeon"];
    window.PLAY_GAME(list[Math.floor(Math.random() * list.length)]);
  });

  /* ---------------------- Hidden Terminal Modal ---------------------- */
  const termModal = $("#term-modal");
  const termOut = $("#term-output");
  const termInput = $("#term-input");
  const termForm = $("#term-form");
  const hist = [];
  let hIdx = 0;

  function log(text, cls = "out") {
    const d = document.createElement("div");
    d.className = "t-line " + cls;
    d.textContent = text;
    termOut.appendChild(d);
    termOut.scrollTop = termOut.scrollHeight;
  }

  function openTerm() {
    termModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (!termOut.childElementCount) {
      log("Hidden terminal unlocked.", "hi");
      log("Try: help | ls | play <invader|pong|adventure|dungeon> | scene stage | theme amber | github", "out");
    }
    setTimeout(() => termInput.focus(), 50);
  }
  function closeTerm() { termModal.hidden = true; document.body.style.overflow = ""; }

  $("#open-term-btn").addEventListener("click", openTerm);
  $$("[data-close-term]").forEach((el) => el.addEventListener("click", closeTerm));

  function runCmd(raw) {
    const s = raw.trim();
    if (!s) return;
    hist.push(s); hIdx = hist.length;
    log(`~ % ${s}`, "cmd");
    const [c, ...rest] = s.split(/\s+/);
    const cmd = c.toLowerCase();
    const arg = rest.join(" ").toLowerCase();

    if (cmd === "help") {
      log("Commands: ls, chip8 [rom], model <mecha|invader|starfighter>, play <invader|pong|adventure|dungeon>, cat <id>, shader <toon|flat|phong|normal|depth|wire>, theme <mocha|amber|mint|rose>, github, linkedin, clear", "ok");
    } else if (cmd === "chip8") {
      closeTerm();
      const map = { pong: "rom:Pong", tank: "rom:Tank", airplane: "rom:Airplane", cave: "rom:Cave", puzzle: "rom:Puzzle", sf: "rom:sf" };
      window.OPEN_CHIP8(map[arg] || undefined);
    } else if (cmd === "model") {
      if (["mecha", "invader", "starfighter"].includes(arg)) { closeTerm(); window.OPEN_MODEL(arg); }
      else log("usage: model <mecha|invader|starfighter>", "err");
    } else if (cmd === "ls") {
      log(DATA.projects.map((p) => `${p.id.padEnd(18)} [${p.status}]`).join("\n"), "out");
    } else if (cmd === "play") {
      if (["invader", "pong", "adventure", "dungeon"].includes(arg)) { closeTerm(); window.PLAY_GAME(arg); }
      else log("usage: play <invader|pong|adventure|dungeon>", "err");
    } else if (cmd === "cat") {
      const p = DATA.projects.find((x) => x.id.toLowerCase() === arg || x.title.toLowerCase() === arg);
      if (p) { closeTerm(); openProject(p.id); } else log(`not found: ${arg}`, "err");
    } else if (cmd === "scene") {
      if (["mecha", "invader", "starfighter"].includes(arg)) { closeTerm(); window.OPEN_MODEL(arg); }
      else { closeTerm(); $("#demo").scrollIntoView({ behavior: "smooth" }); }
    } else if (cmd === "shader") {
      if (window.RASTER_DEMO.setShader(arg)) { closeTerm(); $("#demo").scrollIntoView({ behavior: "smooth" }); }
      else log("usage: shader <toon|flat|phong|normal|depth|wire>", "err");
    } else if (cmd === "theme") {
      if (setTheme(arg)) log(`theme -> ${arg}`, "ok");
      else log("usage: theme <mocha|amber|mint|rose>", "err");
    } else if (cmd === "github") {
      log(DATA.profile.github, "hi");
    } else if (cmd === "linkedin") {
      log(DATA.profile.linkedin, "hi");
    } else if (cmd === "clear") {
      termOut.innerHTML = "";
    } else {
      log(`command not found: ${cmd} (try 'help')`, "err");
    }
  }

  termForm.addEventListener("submit", (e) => { e.preventDefault(); runCmd(termInput.value); termInput.value = ""; });
  termInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && hIdx > 0) { hIdx--; termInput.value = hist[hIdx] || ""; e.preventDefault(); }
    else if (e.key === "ArrowDown" && hIdx < hist.length) { hIdx++; termInput.value = hist[hIdx] || ""; e.preventDefault(); }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeTerm(); closeProject(); window.CLOSE_GAME(); window.CLOSE_CHIP8(); window.CLOSE_MODEL(); return; }
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (!$("#game-modal").hidden || !$("#chip8-modal").hidden || !$("#model-modal").hidden) return;
    if (e.key === "/" || e.key === "~") {
      e.preventDefault();
      if (termModal.hidden) openTerm(); else closeTerm();
    }
  });

  renderProjects();
})();
