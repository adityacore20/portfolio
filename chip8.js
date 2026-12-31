/* ==========================================================================
   FULL 35-Opcode CHIP-8 Virtual Machine (matching learning/Mchip8VM/src/chip8.cpp)
   Supports all 6 real .ch8 ROMs from your system + custom .ch8 file drop
   + 3 built-in opcode demos + live register/opcode inspector + PC keypad!
   ========================================================================== */

(function () {
  const modal = document.getElementById("chip8-modal");
  const canvas = document.getElementById("chip8-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const regsEl = document.getElementById("c8-regs");
  const decodedEl = document.getElementById("c8-decoded");
  const keypadEl = document.getElementById("c8-keypad");
  const romSelect = document.getElementById("c8-rom-select");
  const fileInput = document.getElementById("c8-file");
  const stepBtn = document.getElementById("c8-step");
  const runBtn = document.getElementById("c8-run");
  const resetBtn = document.getElementById("c8-reset");

  // Exact 80-byte fontset from learning/Mchip8VM/src/chip8.h
  const FONTSET = [
    0xF0,0x90,0x90,0x90,0xF0, 0x20,0x60,0x20,0x20,0x70, 0xF0,0x10,0xF0,0x80,0xF0, 0xF0,0x10,0xF0,0x10,0xF0,
    0x90,0x90,0xF0,0x10,0x10, 0xF0,0x80,0xF0,0x10,0xF0, 0xF0,0x80,0xF0,0x90,0xF0, 0xF0,0x10,0x20,0x40,0x40,
    0xF0,0x90,0xF0,0x90,0xF0, 0xF0,0x90,0xF0,0x10,0xF0, 0xF0,0x90,0xF0,0x90,0x90, 0xE0,0x90,0xE0,0x90,0xE0,
    0xF0,0x80,0x80,0x80,0xF0, 0xE0,0x90,0x90,0x90,0xE0, 0xF0,0x80,0xF0,0x80,0xF0, 0xF0,0x80,0xF0,0x80,0x80,
  ];

  // Keypad layout & keyboard bindings matching Mchip8VM/README.md
  const KEY_LAYOUT = [
    [0x1,"1"],[0x2,"2"],[0x3,"3"],[0xC,"C"],
    [0x4,"4"],[0x5,"5"],[0x6,"6"],[0xD,"D"],
    [0x7,"7"],[0x8,"8"],[0x9,"9"],[0xE,"E"],
    [0xA,"A"],[0x0,"0"],[0xB,"B"],[0xF,"F"],
  ];
  const PC_TO_CHIP8 = {
    "1":0x1, "2":0x2, "3":0x3, "4":0xC,
    "q":0x4, "w":0x5, "e":0x6, "r":0xD,
    "a":0x7, "s":0x8, "d":0x9, "f":0xE,
    "z":0xA, "x":0x0, "c":0xB, "v":0xF,
  };

  function asm(words) {
    const out = [];
    for (const w of words) out.push((w >> 8) & 0xFF, w & 0xFF);
    return out;
  }

  const DEMOS = {
    font: asm([
      0x00E0, 0x6000, 0x6104, 0x6208, 0xF029, 0xD125, 0x7001, 0x7107,
      0x3008, 0x1218, 0x6104, 0x6212, 0x3010, 0x1208, 0x121C,
    ]),
    bounce: [
      ...asm([
        0x00E0, 0x6006, 0x6106, 0x6201, 0x6301, 0xA238, 0xD016,
        0xD016, 0x8024, 0x8134, 0x4038, 0x62FF, 0x4001, 0x6201,
        0x4119, 0x63FF, 0x4101, 0x6301, 0xD016, 0x120E,
      ]),
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
      0b01000010, 0b00111100, 0b01111110, 0b11011011, 0b11111111, 0b01000010,
    ],
    paint: asm([
      0x00E0, 0x6104, 0x6204, 0xF00A, 0xF029, 0xD125,
      0x7106, 0x413A, 0x6104, 0x4104, 0x7207, 0x4219, 0x6204, 0x1206,
    ]),
  };

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  // Machine state
  let mem = new Uint8Array(4096);
  let V = new Uint8Array(16);
  let stack = new Uint16Array(16);
  let keypad = new Uint8Array(16);
  let display = new Uint8Array(64 * 32);
  let I = 0, PC = 0x200, SP = 0, DT = 0, ST = 0;
  let lastOp = 0, lastPC = 0x200, lastDesc = "Ready";
  let currentBytes = new Uint8Array(DEMOS.font);
  let currentLabel = "Fontset Viewer";
  let isRomMode = false;
  let running = true;
  let rafId = null;

  function bootBytes(bytes, label, romMode = false) {
    currentBytes = bytes;
    currentLabel = label;
    isRomMode = romMode;
    mem.fill(0); V.fill(0); stack.fill(0); display.fill(0);
    I = 0; PC = 0x200; SP = 0; DT = 0; ST = 0;
    FONTSET.forEach((b, i) => { mem[0x050 + i] = b; });
    for (let i = 0; i < bytes.length && 0x200 + i < 4096; i++) mem[0x200 + i] = bytes[i];
    lastOp = (mem[PC] << 8) | mem[PC + 1];
    lastPC = PC;
    lastDesc = `Loaded ${label} (${bytes.length}B @ 0x200)`;
    drawScreen();
    renderRegs();
    decodedEl.textContent = lastDesc;
  }

  function loadSelection(val) {
    if (val.startsWith("rom:")) {
      const key = val.slice(4);
      const entry = window.CHIP8_ROMS && window.CHIP8_ROMS[key];
      if (!entry) return;
      bootBytes(b64ToBytes(entry.b64), entry.file, true);
    } else if (val.startsWith("demo:")) {
      const key = val.slice(5);
      const bytes = new Uint8Array(DEMOS[key] || DEMOS.font);
      bootBytes(bytes, key, false);
    }
    running = true;
    runBtn.textContent = "Pause";
    runBtn.classList.add("active");
  }

  // Exact 35-opcode interpreter matching Mchip8VM/src/chip8.cpp
  function cycle() {
    lastPC = PC;
    const op = (mem[PC] << 8) | mem[PC + 1];
    lastOp = op;
    PC = (PC + 2) & 0xFFF;

    const nnn = op & 0x0FFF;
    const kk = op & 0x00FF;
    const x = (op >> 8) & 0x0F;
    const y = (op >> 4) & 0x0F;
    const n = op & 0x0F;

    switch (op & 0xF000) {
      case 0x0000:
        if (op === 0x00E0) { display.fill(0); lastDesc = "CLS"; }
        else if (op === 0x00EE) { SP = Math.max(0, SP - 1); PC = stack[SP]; lastDesc = "RET"; }
        else { lastDesc = `SYS 0x${nnn.toString(16)}`; }
        break;
      case 0x1000: PC = nnn; lastDesc = `JP 0x${nnn.toString(16).toUpperCase()}`; break;
      case 0x2000: stack[SP] = PC; SP = (SP + 1) & 0xF; PC = nnn; lastDesc = `CALL 0x${nnn.toString(16).toUpperCase()}`; break;
      case 0x3000: if (V[x] === kk) PC += 2; lastDesc = `SE V${x.toString(16)}, 0x${kk.toString(16)}`; break;
      case 0x4000: if (V[x] !== kk) PC += 2; lastDesc = `SNE V${x.toString(16)}, 0x${kk.toString(16)}`; break;
      case 0x5000: if (V[x] === V[y]) PC += 2; lastDesc = `SE V${x.toString(16)}, V${y.toString(16)}`; break;
      case 0x6000: V[x] = kk; lastDesc = `LD V${x.toString(16)}, 0x${kk.toString(16)}`; break;
      case 0x7000: V[x] = (V[x] + kk) & 0xFF; lastDesc = `ADD V${x.toString(16)}, ${kk}`; break;
      case 0x8000:
        switch (n) {
          case 0x0: V[x] = V[y]; break;
          case 0x1: V[x] |= V[y]; break;
          case 0x2: V[x] &= V[y]; break;
          case 0x3: V[x] ^= V[y]; break;
          case 0x4: { const s = V[x] + V[y]; V[0xF] = s > 0xFF ? 1 : 0; V[x] = s & 0xFF; break; }
          case 0x5: V[0xF] = V[x] > V[y] ? 1 : 0; V[x] = (V[x] - V[y]) & 0xFF; break;
          case 0x6: V[0xF] = V[x] & 1; V[x] >>= 1; break;
          case 0x7: V[0xF] = V[y] > V[x] ? 1 : 0; V[x] = (V[y] - V[x]) & 0xFF; break;
          case 0xE: V[0xF] = (V[x] >> 7) & 1; V[x] = (V[x] << 1) & 0xFF; break;
        }
        lastDesc = `ALU 8${x.toString(16)}${y.toString(16)}${n.toString(16)}`;
        break;
      case 0x9000: if (V[x] !== V[y]) PC += 2; lastDesc = `SNE V${x.toString(16)}, V${y.toString(16)}`; break;
      case 0xA000: I = nnn; lastDesc = `LD I, 0x${nnn.toString(16).toUpperCase()}`; break;
      case 0xB000: PC = (nnn + V[0]) & 0xFFF; lastDesc = `JP V0, 0x${nnn.toString(16)}`; break;
      case 0xC000: V[x] = Math.floor(Math.random() * 256) & kk; lastDesc = `RND V${x.toString(16)}, 0x${kk.toString(16)}`; break;
      case 0xD000: {
        const xp = V[x] % 64, yp = V[y] % 32;
        V[0xF] = 0;
        for (let row = 0; row < n; row++) {
          const byte = mem[(I + row) & 0xFFF];
          for (let col = 0; col < 8; col++) {
            if (byte & (0x80 >> col)) {
              const idx = ((yp + row) % 32) * 64 + ((xp + col) % 64);
              if (display[idx]) V[0xF] = 1;
              display[idx] ^= 1;
            }
          }
        }
        lastDesc = `DRW V${x.toString(16)}, V${y.toString(16)}, ${n}`;
        break;
      }
      case 0xE000:
        if (kk === 0x9E) { if (keypad[V[x] & 0xF]) PC += 2; lastDesc = `SKP V${x.toString(16)}`; }
        else if (kk === 0xA1) { if (!keypad[V[x] & 0xF]) PC += 2; lastDesc = `SKNP V${x.toString(16)}`; }
        break;
      case 0xF000:
        switch (kk) {
          case 0x07: V[x] = DT; lastDesc = `LD V${x.toString(16)}, DT`; break;
          case 0x0A: {
            let found = false;
            for (let i = 0; i < 16; i++) {
              if (keypad[i]) { V[x] = i; found = true; break; }
            }
            if (!found) PC = (PC - 2) & 0xFFF;
            lastDesc = `LD V${x.toString(16)}, K`;
            break;
          }
          case 0x15: DT = V[x]; lastDesc = `LD DT, V${x.toString(16)}`; break;
          case 0x18: ST = V[x]; lastDesc = `LD ST, V${x.toString(16)}`; break;
          case 0x1E: I = (I + V[x]) & 0xFFF; lastDesc = `ADD I, V${x.toString(16)}`; break;
          case 0x29: I = 0x050 + (V[x] & 0xF) * 5; lastDesc = `LD F, V${x.toString(16)}`; break;
          case 0x33:
            mem[I] = Math.floor(V[x] / 100);
            mem[I + 1] = Math.floor(V[x] / 10) % 10;
            mem[I + 2] = V[x] % 10;
            lastDesc = `LD B, V${x.toString(16)}`;
            break;
          case 0x55: for (let i = 0; i <= x; i++) mem[I + i] = V[i]; lastDesc = `LD [I], V${x.toString(16)}`; break;
          case 0x65: for (let i = 0; i <= x; i++) V[i] = mem[I + i]; lastDesc = `LD V${x.toString(16)}, [I]`; break;
        }
        break;
    }
  }

  function drawScreen() {
    const pw = canvas.width / 64, ph = canvas.height / 32;
    const acc = getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#74c7ec";
    ctx.fillStyle = "#070a0f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = acc;
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 64; x++) {
        if (display[y * 64 + x]) ctx.fillRect(x * pw + 0.5, y * ph + 0.5, pw - 1, ph - 1);
      }
    }
  }

  function renderRegs() {
    const out = [];
    for (let i = 0; i < 16; i++) {
      out.push(`<div class="c8-reg"><span>V${i.toString(16).toUpperCase()}</span><strong>${V[i].toString(16).toUpperCase().padStart(2, "0")}</strong></div>`);
    }
    out.push(`<div class="c8-reg"><span>I</span><strong>${I.toString(16).toUpperCase().padStart(3, "0")}</strong></div>`);
    out.push(`<div class="c8-reg"><span>PC</span><strong>${PC.toString(16).toUpperCase().padStart(3, "0")}</strong></div>`);
    out.push(`<div class="c8-reg"><span>DT</span><strong>${DT.toString().padStart(2, "0")}</strong></div>`);
    out.push(`<div class="c8-reg"><span>OP</span><strong>${lastOp.toString(16).toUpperCase().padStart(4, "0")}</strong></div>`);
    regsEl.innerHTML = out.join("");
    decodedEl.textContent = `PC 0x${lastPC.toString(16).toUpperCase()} · 0x${lastOp.toString(16).toUpperCase().padStart(4, "0")} · ${lastDesc}`;
  }

  // Keypad UI
  keypadEl.innerHTML = KEY_LAYOUT.map(
    ([val, lbl]) => `<button type="button" class="c8-key" data-hkey="${val}">${lbl}</button>`
  ).join("");
  const keyBtns = {};
  keypadEl.querySelectorAll("[data-hkey]").forEach((btn) => {
    const k = Number(btn.dataset.hkey);
    keyBtns[k] = btn;
    const down = (e) => { e.preventDefault(); keypad[k] = 1; btn.classList.add("down"); };
    const up = () => { keypad[k] = 0; btn.classList.remove("down"); };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointerleave", up);
    btn.addEventListener("pointercancel", up);
  });

  window.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    const mapped = PC_TO_CHIP8[e.key.toLowerCase()];
    if (mapped !== undefined) {
      keypad[mapped] = 1;
      keyBtns[mapped]?.classList.add("down");
    }
  });
  window.addEventListener("keyup", (e) => {
    const mapped = PC_TO_CHIP8[e.key.toLowerCase()];
    if (mapped !== undefined) {
      keypad[mapped] = 0;
      keyBtns[mapped]?.classList.remove("down");
    }
  });

  // Main 60Hz loop
  let tick = 0;
  function loop() {
    if (modal.hidden) { rafId = null; return; }
    tick++;
    if (running) {
      const cpf = isRomMode ? 9 : (currentLabel === "bounce" ? 1 : 1);
      for (let i = 0; i < cpf; i++) cycle();
      if (DT > 0) DT--;
      if (ST > 0) ST--;
      drawScreen();
      if (tick % 4 === 0 || !isRomMode) renderRegs();
    }
    rafId = requestAnimationFrame(loop);
  }

  function openChip8(selection) {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    if (selection) romSelect.value = selection;
    loadSelection(romSelect.value);
    if (!rafId) rafId = requestAnimationFrame(loop);
  }
  function closeChip8() {
    modal.hidden = true;
    document.body.style.overflow = "";
    keypad.fill(0);
    Object.values(keyBtns).forEach((b) => b.classList.remove("down"));
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  window.OPEN_CHIP8 = openChip8;
  window.CLOSE_CHIP8 = closeChip8;

  romSelect.addEventListener("change", () => loadSelection(romSelect.value));
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      bootBytes(new Uint8Array(reader.result), file.name, true);
      running = true; runBtn.textContent = "Pause"; runBtn.classList.add("active");
    };
    reader.readAsArrayBuffer(file);
  });

  document.querySelectorAll("[data-close-chip8]").forEach((el) => el.addEventListener("click", closeChip8));
  stepBtn.addEventListener("click", () => {
    running = false; runBtn.textContent = "Run"; runBtn.classList.remove("active");
    cycle(); drawScreen(); renderRegs();
  });
  runBtn.addEventListener("click", () => {
    running = !running;
    runBtn.textContent = running ? "Pause" : "Run";
    runBtn.classList.toggle("active", running);
  });
  resetBtn.addEventListener("click", () => bootBytes(currentBytes, currentLabel, isRomMode));
})();
