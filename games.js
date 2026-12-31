/* ==========================================================================
   Faithful Browser Ports of Aditya's ACTUAL Games (using his real assets,
   fonts, sprites, sounds, 50x50 map, constants, colors, and exact rules!)
   ========================================================================== */

(function () {
  const modal = document.getElementById("game-modal");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const titleEl = document.getElementById("game-title");
  const hintEl = document.getElementById("game-controls-hint");
  const hudEl = document.getElementById("game-hud");
  const restartBtn = document.getElementById("game-restart-btn");
  const muteBtn = document.getElementById("game-mute-btn");

  let rafId = null;
  let activeGame = null;
  let muted = false;
  const keys = new Set();

  function loadImg(src) {
    const img = new Image();
    img.src = src;
    return img;
  }
  function loadAudio(src, vol = 0.45) {
    const a = new Audio(src);
    a.volume = vol;
    return a;
  }
  function playSfx(audio) {
    if (muted || !audio) return;
    try {
      audio.currentTime = 0;
      const p = audio.play();
      if (p && p.catch) p.catch(() => {});
    } catch {}
  }

  // Preload Aditya's real Space-Invader assets
  const SI_IMG = {
    a1: loadImg("assets/si/alien_1.png"),
    a2: loadImg("assets/si/alien_2.png"),
    a3: loadImg("assets/si/alien_3.png"),
    mystery: loadImg("assets/si/mystery.png"),
    ship: loadImg("assets/si/spaceship.png"),
  };
  const SI_SFX = {
    laser: loadAudio("assets/si/laser.ogg", 0.35),
    explosion: loadAudio("assets/si/explosion.ogg", 0.4),
    cleared: loadAudio("assets/si/level_cleared.ogg", 0.45),
    gameover: loadAudio("assets/si/game_over.ogg", 0.4),
  };

  // Preload Aditya's real Adventure-Game assets
  const ADV_TILES = {
    0: loadImg("assets/adv/tiles/grass01.png"),
    1: loadImg("assets/adv/tiles/wall.png"),
    2: loadImg("assets/adv/tiles/water00.png"),
    3: loadImg("assets/adv/tiles/earth.png"),
    4: loadImg("assets/adv/tiles/tree.png"),
    5: loadImg("assets/adv/tiles/sand.png"),
  };
  const ADV_PLAYER = {
    up: [loadImg("assets/adv/player/boy_up_1.png"), loadImg("assets/adv/player/boy_up_2.png")],
    down: [loadImg("assets/adv/player/boy_down_1.png"), loadImg("assets/adv/player/boy_down_2.png")],
    left: [loadImg("assets/adv/player/boy_left_1.png"), loadImg("assets/adv/player/boy_left_2.png")],
    right: [loadImg("assets/adv/player/boy_right_1.png"), loadImg("assets/adv/player/boy_right_2.png")],
  };
  const ADV_OBJ = {
    key: loadImg("assets/adv/objects/key.png"),
    door: loadImg("assets/adv/objects/door.png"),
    boots: loadImg("assets/adv/objects/boots.png"),
    chest: loadImg("assets/adv/objects/chest.png"),
  };
  const ADV_SFX = {
    coin: loadAudio("assets/adv/sound/coin.wav", 0.45),
    unlock: loadAudio("assets/adv/sound/unlock.wav", 0.45),
    fanfare: loadAudio("assets/adv/sound/fanfare.wav", 0.5),
  };

  function padZero(n, w) {
    return String(Math.max(0, n)).padStart(w, "0");
  }

  /* =====================================================================
     1) Space-Invader (exact 800x800 Raylib layout, sprites, bunkers, font)
     ===================================================================== */
  function createSpaceInvader() {
    const W = 800, H = 800;
    canvas.width = W;
    canvas.height = H;

    const GREY = "rgb(29,29,27)";
    const YELLOW = "rgb(243,216,63)";
    // Exact Obstacle::grid from learning/SI/src/obstacle.cpp
    const OBS_GRID = [
      [0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0],
      [0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0],
      [0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
      [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1],
      [1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1],
      [1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1],
    ];

    let state = "PLAYING"; // PLAYING | LEVEL_CLEARED | GAME_OVER
    let shipX = W / 2 - 25, shipY = H - 105;
    let lives = 3, score = 0, wave = 1;
    let high = Math.max(Number(localStorage.getItem("adi_si_hi") || 0), 57200);
    let alienSpeed = 1.0, alienDir = 1;
    let lastFire = 0, lastAlienFire = 0, lastMystery = 0, mysteryInterval = 10 + Math.random() * 10;
    let clearedAt = 0;
    let shipLasers = [], alienLasers = [], aliens = [], blocks = [];
    let mystery = { active: false, x: 0, y: 90, speed: 3 };

    function createObstacles() {
      blocks = [];
      const obsW = OBS_GRID[0].length * 3;
      const gap = (W - 4 * obsW) / 5;
      for (let i = 0; i < 4; i++) {
        const ox = (i + 1) * gap + i * obsW;
        const oy = H - 200;
        for (let r = 0; r < OBS_GRID.length; r++) {
          for (let c = 0; c < OBS_GRID[0].length; c++) {
            if (OBS_GRID[r][c] === 1) blocks.push({ x: ox + c * 3, y: oy + r * 3, alive: true });
          }
        }
      }
    }

    function createAliens() {
      aliens = [];
      // Exact 5x11 grid from learning/SI/src/game.cpp
      for (let row = 0; row < 5; row++) {
        const type = row === 0 ? 3 : row <= 2 ? 2 : 1;
        for (let col = 0; col < 11; col++) {
          aliens.push({ type, x: 75 + col * 55, y: 110 + row * 55, w: 38, h: 28, alive: true });
        }
      }
    }

    createObstacles();
    createAliens();

    return {
      title: "Space-Invader — Your Real Sprites, Font & Audio",
      hint: "←/→ or A/D to move · Space to fire · Enter/R to restart",
      keydown(k) {
        if (state === "GAME_OVER" && (k === "Enter" || k === "r" || k === " ")) startGame("invader");
      },
      step(dt, nowSec) {
        if (state === "LEVEL_CLEARED") {
          if (nowSec - clearedAt >= 1.8) {
            wave++; alienDir = 1; alienSpeed += 0.5;
            shipLasers = []; alienLasers = []; mystery.active = false;
            createObstacles(); createAliens();
            state = "PLAYING";
          }
          draw(); return;
        }
        if (state === "GAME_OVER") { draw(); return; }

        const step60 = dt * 60;
        if (keys.has("ArrowLeft") || keys.has("a")) shipX = Math.max(25, shipX - 7 * step60);
        if (keys.has("ArrowRight") || keys.has("d")) shipX = Math.min(W - 75, shipX + 7 * step60);

        if (keys.has(" ") && nowSec - lastFire >= 0.35) {
          shipLasers.push({ x: shipX + 23, y: shipY - 12 });
          lastFire = nowSec;
          playSfx(SI_SFX.laser);
        }

        // Mystery ship
        if (!mystery.active && nowSec - lastMystery > mysteryInterval) {
          mystery.active = true;
          const fromLeft = Math.random() < 0.5;
          mystery.x = fromLeft ? 25 : W - 90;
          mystery.speed = fromLeft ? 3 : -3;
          lastMystery = nowSec;
          mysteryInterval = 10 + Math.random() * 10;
        }
        if (mystery.active) {
          mystery.x += mystery.speed * step60;
          if (mystery.x < 10 || mystery.x > W - 50) mystery.active = false;
        }

        // Move aliens
        let hitEdge = false;
        for (const a of aliens) {
          if (!a.alive) continue;
          if ((alienDir > 0 && a.x + a.w > W - 25) || (alienDir < 0 && a.x < 25)) hitEdge = true;
        }
        if (hitEdge) {
          alienDir *= -1;
          for (const a of aliens) if (a.alive) a.y += 8;
        }
        for (const a of aliens) {
          if (!a.alive) continue;
          a.x += alienDir * alienSpeed * step60;
          if (a.y + a.h >= shipY) { state = "GAME_OVER"; playSfx(SI_SFX.gameover); }
        }

        // Alien laser
        if (nowSec - lastAlienFire >= 0.35) {
          const alive = aliens.filter((a) => a.alive);
          if (alive.length) {
            const pick = alive[Math.floor(Math.random() * alive.length)];
            alienLasers.push({ x: pick.x + pick.w / 2, y: pick.y + pick.h });
          }
          lastAlienFire = nowSec;
        }

        for (const l of shipLasers) l.y -= 6 * step60;
        for (const l of alienLasers) l.y += 6 * step60;
        shipLasers = shipLasers.filter((l) => l.y > 70);
        alienLasers = alienLasers.filter((l) => l.y < 725);

        // Collisions
        for (const l of shipLasers) {
          for (const a of aliens) {
            if (a.alive && l.x >= a.x && l.x <= a.x + a.w && l.y >= a.y && l.y <= a.y + a.h) {
              a.alive = false; l.y = -50;
              score += a.type === 1 ? 100 : a.type === 2 ? 200 : 300;
              if (score > high) { high = score; localStorage.setItem("adi_si_hi", String(high)); }
              playSfx(SI_SFX.explosion);
            }
          }
          if (mystery.active && l.x >= mystery.x && l.x <= mystery.x + 50 && l.y >= mystery.y && l.y <= mystery.y + 28) {
            mystery.active = false; l.y = -50;
            score += 500;
            if (score > high) { high = score; localStorage.setItem("adi_si_hi", String(high)); }
            playSfx(SI_SFX.explosion);
          }
          for (const b of blocks) {
            if (b.alive && l.x + 4 >= b.x && l.x <= b.x + 3 && l.y + 15 >= b.y && l.y <= b.y + 3) {
              b.alive = false; l.y = -50;
            }
          }
        }
        for (const l of alienLasers) {
          for (const b of blocks) {
            if (b.alive && l.x + 4 >= b.x && l.x <= b.x + 3 && l.y + 15 >= b.y && l.y <= b.y + 3) {
              b.alive = false; l.y = 999;
            }
          }
          if (l.x + 4 >= shipX && l.x <= shipX + 48 && l.y + 15 >= shipY && l.y <= shipY + 30) {
            l.y = 999; lives--;
            playSfx(SI_SFX.explosion);
            if (lives <= 0) { state = "GAME_OVER"; playSfx(SI_SFX.gameover); }
          }
        }

        if (aliens.every((a) => !a.alive)) {
          state = "LEVEL_CLEARED"; clearedAt = nowSec;
          playSfx(SI_SFX.cleared);
        }
        draw();
      },
    };

    function drawRoundedBorder() {
      ctx.strokeStyle = YELLOW;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(10, 10, 780, 780, 60);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(25, 730); ctx.lineTo(775, 730); ctx.stroke();
    }

    function draw() {
      ctx.fillStyle = GREY;
      ctx.fillRect(0, 0, W, H);
      drawRoundedBorder();

      ctx.font = "34px 'Monogram', 'JetBrains Mono', monospace";
      ctx.fillStyle = YELLOW;
      ctx.fillText("SCORE", 50, 42);
      ctx.fillText(padZero(score, 5), 50, 70);
      ctx.fillText("HIGH-SCORE", 570, 42);
      ctx.fillText(padZero(high, 5), 655, 70);
      ctx.fillText("LEVEL " + padZero(wave, 2), 570, 766);

      for (let i = 0; i < lives; i++) {
        ctx.drawImage(SI_IMG.ship, 50 + i * 50, 745);
      }

      // Bunkers (exact Obstacle color {243,216,63})
      ctx.fillStyle = YELLOW;
      for (const b of blocks) if (b.alive) ctx.fillRect(b.x, b.y, 3, 3);

      // Aliens (exact sprites!)
      for (const a of aliens) {
        if (!a.alive) continue;
        const img = a.type === 1 ? SI_IMG.a1 : a.type === 2 ? SI_IMG.a2 : SI_IMG.a3;
        ctx.drawImage(img, a.x, a.y);
      }
      if (mystery.active) ctx.drawImage(SI_IMG.mystery, mystery.x, mystery.y);
      ctx.drawImage(SI_IMG.ship, shipX, shipY);

      ctx.fillStyle = YELLOW;
      for (const l of shipLasers) ctx.fillRect(l.x, l.y, 4, 15);
      for (const l of alienLasers) ctx.fillRect(l.x, l.y, 4, 15);

      if (state === "LEVEL_CLEARED") {
        ctx.fillStyle = YELLOW; ctx.font = "44px 'Monogram', monospace"; ctx.textAlign = "center";
        ctx.fillText("LEVEL CLEARED", W / 2, H / 2); ctx.textAlign = "left";
      }
      if (state === "GAME_OVER") {
        ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = "center";
        ctx.fillStyle = "#ff4444"; ctx.font = "68px 'Monogram', monospace";
        ctx.fillText("GAME OVER", W / 2, H / 2 - 20);
        ctx.fillStyle = YELLOW; ctx.font = "34px 'Monogram', monospace";
        ctx.fillText("Press Enter / R to Play Again", W / 2, H / 2 + 40);
        ctx.textAlign = "left";
      }
      hudEl.textContent = `Source: learning/SI/src/ · High-Score from highscore.txt: 57200 · Wave ${wave} · Lives ${lives}`;
    }
  }

  /* =====================================================================
     2) Multiplayer-Game (exact 1280x800 constants from common.hpp & server.cpp)
     ===================================================================== */
  function createPong() {
    const W = 1280, H = 800;
    canvas.width = W;
    canvas.height = H;

    let ball = { x: W / 2, y: H / 2, sx: 5, sy: 5, radius: 20 };
    let left = { x: 10, y: H / 2 - 60, w: 25, h: 120, speed: 6 };
    let right = { x: W - 35, y: H / 2 - 60, w: 25, h: 120, speed: 6 };
    let s1 = 0, s2 = 0, gameOver = false, winner = 0;
    const WIN_SCORE = 5;

    function resetBall(dir) {
      ball.x = W / 2; ball.y = H / 2;
      ball.sx = dir * 5;
      ball.sy = (Math.random() < 0.5 ? 1 : -1) * 5;
    }

    return {
      title: "Multiplayer-Game (Pong) — Exact common.hpp Physics",
      hint: "W/S or ↑/↓ (left paddle) · Right paddle: AI · Press R after match",
      keydown(k) {
        if (gameOver && (k === "r" || k === " ")) startGame("pong");
      },
      step(dt) {
        if (gameOver) { draw(); return; }
        const step60 = dt * 60;
        if (keys.has("w") || keys.has("ArrowUp")) left.y -= left.speed * step60;
        if (keys.has("s") || keys.has("ArrowDown")) left.y += left.speed * step60;
        left.y = Math.max(0, Math.min(H - left.h, left.y));

        const target = ball.y - right.h / 2;
        right.y += Math.max(-right.speed * 0.86 * step60, Math.min(right.speed * 0.86 * step60, target - right.y));
        right.y = Math.max(0, Math.min(H - right.h, right.y));

        ball.x += ball.sx * step60;
        ball.y += ball.sy * step60;
        if (ball.y + ball.radius >= H || ball.y - ball.radius <= 0) ball.sy *= -1;

        if (ball.x - ball.radius <= left.x + left.w && ball.x >= left.x && ball.y >= left.y && ball.y <= left.y + left.h && ball.sx < 0) {
          ball.sx = Math.abs(ball.sx) * 1.06;
        }
        if (ball.x + ball.radius >= right.x && ball.x <= right.x + right.w && ball.y >= right.y && ball.y <= right.y + right.h && ball.sx > 0) {
          ball.sx = -Math.abs(ball.sx) * 1.06;
        }

        if (ball.x < 0) {
          s2++;
          if (s2 >= WIN_SCORE) { gameOver = true; winner = 2; } else resetBall(1);
        }
        if (ball.x > W) {
          s1++;
          if (s1 >= WIN_SCORE) { gameOver = true; winner = 1; } else resetBall(-1);
        }
        draw();
      },
    };

    function draw() {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(left.x, left.y, left.w, left.h);
      ctx.fillRect(right.x, right.y, right.w, right.h);
      ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); ctx.fill();

      ctx.font = "bold 72px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(String(s1), W / 4, 92);
      ctx.fillText(String(s2), (W * 3) / 4, 92);

      if (gameOver) {
        ctx.fillStyle = "rgba(0,0,0,0.72)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 62px 'Space Grotesk', sans-serif";
        ctx.fillText(winner === 1 ? "LEFT PLAYER WINS!" : "RIGHT PLAYER WINS!", W / 2, H / 2 - 20);
        ctx.font = "28px 'JetBrains Mono', monospace";
        ctx.fillText("Press R to restart", W / 2, H / 2 + 40);
      }
      ctx.textAlign = "left";
      hudEl.textContent = `Source: learning/multiplayergame/common.hpp · 1280×800 · First to 5`;
    }
  }

  /* =====================================================================
     3) Adventure-Game (EXACT 50x50 worldmap01.txt, real sprites & audio!)
     ===================================================================== */
  function createAdventure() {
    const TILE = 48;
    const SCREEN_COLS = 16, SCREEN_ROWS = 12;
    const W = TILE * SCREEN_COLS, H = TILE * SCREEN_ROWS; // 768x576 exact!
    canvas.width = W;
    canvas.height = H;

    const map = window.ADV_WORLD_MAP;
    const SOLID_TILES = new Set([1, 2, 4]); // wall, water, tree (from TileManager.java)

    // Exact Player spawn from Player.java
    let worldX = TILE * 23, worldY = TILE * 21;
    let speed = 4, dir = "down", spriteNum = 0, spriteCnt = 0;
    let hasKey = 0, won = false, msg = "Explore! Find keys, unlock doors & reach the chest.", msgTimer = 0;

    // Exact AssetSetter.java object positions
    const objs = [
      { kind: "key", x: 23 * TILE, y: 7 * TILE, alive: true },
      { kind: "key", x: 23 * TILE, y: 40 * TILE, alive: true },
      { kind: "key", x: 38 * TILE, y: 7 * TILE, alive: true },
      { kind: "door", x: 10 * TILE, y: 11 * TILE, alive: true },
      { kind: "door", x: 8 * TILE, y: 28 * TILE, alive: true },
      { kind: "door", x: 12 * TILE, y: 22 * TILE, alive: true },
      { kind: "chest", x: 10 * TILE, y: 7 * TILE, alive: true },
      { kind: "boots", x: 37 * TILE, y: 42 * TILE, alive: true },
    ];

    function solidAt(wx, wy) {
      const col = Math.floor(wx / TILE);
      const row = Math.floor(wy / TILE);
      if (row < 0 || col < 0 || row >= map.length || col >= map[0].length) return true;
      return SOLID_TILES.has(map[row][col]);
    }
    function canStep(nx, ny) {
      // Exact Player solidArea (x:8, y:16, w:32, h:32)
      return (
        !solidAt(nx + 8, ny + 16) &&
        !solidAt(nx + 40, ny + 16) &&
        !solidAt(nx + 8, ny + 46) &&
        !solidAt(nx + 40, ny + 46)
      );
    }

    return {
      title: "Adventure-Game — Real 50×50 Map, Sprites & WAV Audio",
      hint: "Move: WASD, Arrows, or Vim HJKL (just like your Java game!)",
      keydown(k) {
        if (won && (k === "r" || k === " ")) startGame("adventure");
      },
      step(dt) {
        const step60 = dt * 60;
        if (msgTimer > 0) msgTimer -= dt;
        let dx = 0, dy = 0;
        if (!won) {
          if (keys.has("w") || keys.has("ArrowUp") || keys.has("k")) { dy = -speed * step60; dir = "up"; }
          else if (keys.has("s") || keys.has("ArrowDown") || keys.has("j")) { dy = speed * step60; dir = "down"; }
          else if (keys.has("a") || keys.has("ArrowLeft") || keys.has("h")) { dx = -speed * step60; dir = "left"; }
          else if (keys.has("d") || keys.has("ArrowRight") || keys.has("l")) { dx = speed * step60; dir = "right"; }
        }

        if (dx || dy) {
          const nx = worldX + dx, ny = worldY + dy;
          let blockedDoor = false;
          for (const o of objs) {
            if (!o.alive) continue;
            const hit = nx + 8 < o.x + TILE - 4 && nx + 40 > o.x + 4 && ny + 16 < o.y + TILE - 4 && ny + 46 > o.y + 4;
            if (!hit) continue;
            if (o.kind === "key") {
              o.alive = false; hasKey++; msg = "You got a key!"; msgTimer = 2.4;
              playSfx(ADV_SFX.coin);
            } else if (o.kind === "boots") {
              o.alive = false; speed += 2; msg = "Speed up!"; msgTimer = 2.4;
              playSfx(ADV_SFX.coin);
            } else if (o.kind === "door") {
              if (hasKey > 0) {
                o.alive = false; hasKey--; msg = "You opened a door!"; msgTimer = 2.4;
                playSfx(ADV_SFX.unlock);
              } else {
                blockedDoor = true; msg = "You need a key!"; msgTimer = 1.6;
              }
            } else if (o.kind === "chest") {
              won = true; msg = "You found the treasure!"; playSfx(ADV_SFX.fanfare);
            }
          }
          if (!blockedDoor && canStep(nx, ny)) {
            worldX = nx; worldY = ny;
          }
          spriteCnt += step60;
          if (spriteCnt > 12) { spriteNum = 1 - spriteNum; spriteCnt = 0; }
        }
        draw();
      },
    };

    function draw() {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      const sxPlayer = W / 2 - TILE / 2;
      const syPlayer = H / 2 - TILE / 2;

      for (let r = 0; r < map.length; r++) {
        for (let c = 0; c < map[0].length; c++) {
          const sx = c * TILE - worldX + sxPlayer;
          const sy = r * TILE - worldY + syPlayer;
          if (sx + TILE < 0 || sx > W || sy + TILE < 0 || sy > H) continue;
          const img = ADV_TILES[map[r][c]] || ADV_TILES[0];
          ctx.drawImage(img, Math.floor(sx), Math.floor(sy), TILE, TILE);
        }
      }
      for (const o of objs) {
        if (!o.alive) continue;
        const sx = o.x - worldX + sxPlayer;
        const sy = o.y - worldY + syPlayer;
        if (sx + TILE < 0 || sx > W || sy + TILE < 0 || sy > H) continue;
        ctx.drawImage(ADV_OBJ[o.kind], Math.floor(sx), Math.floor(sy), TILE, TILE);
      }
      ctx.drawImage(ADV_PLAYER[dir][spriteNum], sxPlayer, syPlayer, TILE, TILE);

      // Java UI overlay style
      ctx.drawImage(ADV_OBJ.key, 18, 18, 36, 36);
      ctx.font = "bold 28px 'Space Grotesk', sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("x " + hasKey, 60, 46);

      if (msgTimer > 0 && !won) {
        ctx.font = "bold 24px 'Space Grotesk', sans-serif";
        ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(16, H - 56, 360, 40);
        ctx.fillStyle = "#f9e2af"; ctx.fillText(msg, 28, H - 28);
      }
      if (won) {
        ctx.fillStyle = "rgba(0,0,0,0.68)"; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = "center";
        ctx.fillStyle = "#f9e2af"; ctx.font = "bold 44px 'Space Grotesk', sans-serif";
        ctx.fillText("You found the treasure!", W / 2, H / 2 - 12);
        ctx.fillStyle = "#ffffff"; ctx.font = "18px 'JetBrains Mono', monospace";
        ctx.fillText("Press R or Space to replay", W / 2, H / 2 + 28);
        ctx.textAlign = "left";
      }
      hudEl.textContent = `Source: learning/MyGame/2DGame · Keys: ${hasKey} · Pos: (${Math.round(worldX / TILE)}, ${Math.round(worldY / TILE)})`;
    }
  }

  /* =====================================================================
     4) dungeon_escape (EXACT dungeon_tui.cpp levels, RGB colors & 1d6 trap!)
     ===================================================================== */
  function createDungeon() {
    const W = 680, H = 440;
    canvas.width = W;
    canvas.height = H;

    const LEVELS = [
      ["##########", "#@......k#", "#.##..##.#", "#........#", "#..####..#", "#....^..D#", "##########"],
      ["##########", "#@.#....k#", "#..#.###.#", "#..^...#.#", "####.#.#.#", "#D...#..^#", "##########"],
      ["##########", "#@..^...##", "###.###..#", "#k..^..#.#", "#.#.##.#.#", "#...^..#D#", "##########"],
    ];
    let lvl = 0, lives = 3, moves = 0, hasKey = false, won = false;
    let grid = [], pr = 1, pc = 1, status = "Find the key (✦) and reach the door.";

    function loadLevel(idx) {
      lvl = idx; hasKey = false;
      grid = LEVELS[idx].map((r) => r.split(""));
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] === "@") { pr = r; pc = c; grid[r][c] = "."; }
        }
      }
      status = "Find the key (✦) and reach the door.";
    }
    loadLevel(0);

    function stepMove(dr, dc) {
      if (lives <= 0 || won) return;
      const nr = pr + dr, nc = pc + dc;
      const cell = grid[nr]?.[nc];
      if (!cell) return;
      if (cell === "#") { status = "Bump! Hit a wall."; return; }
      if (cell === "D" && !hasKey) { status = "Door is locked! Grab the key (✦) first."; return; }
      pr = nr; pc = nc; moves++; status = "Moved.";
      if (cell === "k") {
        hasKey = true; grid[pr][pc] = ".";
        status = "Picked up the key! The door is unlocked.";
      } else if (cell === "^") {
        const roll = Math.floor(Math.random() * 6) + 1;
        grid[pr][pc] = ".";
        if (roll <= 4) {
          lives--;
          status = `Snap! Trap rolled ${roll} — lost a life!`;
          if (lives <= 0) status = "GAME OVER! Press R to restart.";
        } else {
          status = `Lucky! Trap jammed (rolled ${roll}).`;
        }
      } else if (cell === "D" && hasKey) {
        if (lvl + 1 < LEVELS.length) loadLevel(lvl + 1);
        else { won = true; status = `YOU BEAT ALL LEVELS in ${moves} moves! Press R to replay.`; }
      }
    }

    return {
      title: "dungeon_escape — Exact dungeon_tui.cpp Port",
      hint: "[WASD / Arrows] Move  ·  [R] Restart  ·  1d6 trap roll (≤4 hurts)",
      keydown(k) {
        if (k === "r") { startGame("dungeon"); return; }
        if (k === "w" || k === "ArrowUp") stepMove(-1, 0);
        else if (k === "s" || k === "ArrowDown") stepMove(1, 0);
        else if (k === "a" || k === "ArrowLeft") stepMove(0, -1);
        else if (k === "d" || k === "ArrowRight") stepMove(0, 1);
      },
      step() {
        ctx.fillStyle = "#0a0d14";
        ctx.fillRect(0, 0, W, H);
        ctx.font = "18px 'JetBrains Mono', monospace";
        ctx.fillStyle = "rgb(80,220,255)";
        ctx.fillText("╔══════════════════════════════╗", 34, 42);
        ctx.fillText("║        DUNGEON ESCAPE        ║", 34, 66);
        ctx.fillText("╚══════════════════════════════╝", 34, 90);

        // Lives/Level/Key/Moves bar
        let hx = 34;
        ctx.fillStyle = "#dce3ee"; ctx.font = "15px 'JetBrains Mono', monospace";
        ctx.fillText("Lives: ", hx, 126); hx += 64;
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i < lives ? "rgb(240,70,80)" : "rgb(70,70,85)";
          ctx.fillText(i < lives ? "♥" : "♡", hx, 126); hx += 20;
        }
        ctx.fillStyle = "rgb(80,220,255)"; ctx.fillText(`Level: ${lvl + 1}/3`, 200, 126);
        ctx.fillStyle = hasKey ? "rgb(255,210,60)" : "rgb(90,90,105)";
        ctx.fillText(`Key: ${hasKey ? "✦ YES" : "· NO"}`, 320, 126);
        ctx.fillStyle = "rgb(220,220,230)"; ctx.fillText(`Moves: ${moves}`, 445, 126);

        // Exact cell colors from dungeon_tui.cpp
        const tw = 36, th = 32, ox = 150, oy = 152;
        ctx.font = "20px 'JetBrains Mono', monospace";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (let r = 0; r < grid.length; r++) {
          for (let c = 0; c < grid[r].length; c++) {
            const x = ox + c * tw, y = oy + r * th;
            const cell = grid[r][c];
            if (r === pr && c === pc) {
              ctx.fillStyle = "rgb(25,30,42)"; ctx.fillRect(x, y, tw, th);
              ctx.fillStyle = "rgb(70,235,255)"; ctx.fillText("◉", x + tw / 2, y + th / 2);
            } else if (cell === "#") {
              ctx.fillStyle = "rgb(75,85,105)"; ctx.fillRect(x, y, tw, th);
            } else if (cell === "k") {
              ctx.fillStyle = "rgb(25,30,42)"; ctx.fillRect(x, y, tw, th);
              ctx.fillStyle = "rgb(255,210,60)"; ctx.fillText("✦", x + tw / 2, y + th / 2);
            } else if (cell === "^") {
              ctx.fillStyle = "rgb(25,30,42)"; ctx.fillRect(x, y, tw, th);
              ctx.fillStyle = "rgb(235,70,70)"; ctx.fillText("▲", x + tw / 2, y + th / 2);
            } else if (cell === "D") {
              ctx.fillStyle = hasKey ? "rgb(30,110,60)" : "rgb(80,35,110)";
              ctx.fillRect(x, y, tw, th);
              ctx.fillStyle = hasKey ? "rgb(110,255,150)" : "rgb(200,120,255)";
              ctx.fillText(hasKey ? "▓▓" : "╬╬", x + tw / 2, y + th / 2);
            } else {
              ctx.fillStyle = "rgb(25,30,42)"; ctx.fillRect(x, y, tw, th);
              ctx.fillStyle = "rgb(55,62,80)"; ctx.fillText("·", x + tw / 2, y + th / 2);
            }
          }
        }
        ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
        ctx.font = "15px 'JetBrains Mono', monospace";
        ctx.fillStyle = "rgb(200,205,220)";
        ctx.fillText("> " + status, 34, 412);
        hudEl.textContent = "Source: learning/dungeon_escape/dungeon_tui.cpp (exact levels, RGB & 1d6 trap logic)";
      },
    };
  }

  const FACTORIES = {
    invader: createSpaceInvader,
    pong: createPong,
    adventure: createAdventure,
    dungeon: createDungeon,
  };

  let lastTs = 0;
  function loop(now) {
    if (!activeGame) return;
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    activeGame.step(dt, now / 1000);
    rafId = requestAnimationFrame(loop);
  }

  function startGame(key) {
    const fn = FACTORIES[key];
    if (!fn) return;
    if (rafId) cancelAnimationFrame(rafId);
    keys.clear();
    activeGame = fn();
    activeGame.key = key;
    titleEl.textContent = activeGame.title;
    hintEl.textContent = activeGame.hint;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function closeGame() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null; activeGame = null;
    keys.clear();
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  window.PLAY_GAME = startGame;
  window.CLOSE_GAME = closeGame;

  restartBtn.addEventListener("click", () => { if (activeGame) startGame(activeGame.key); });
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
    muteBtn.classList.toggle("active", !muted);
  });
  document.querySelectorAll("[data-close-game]").forEach((el) => el.addEventListener("click", closeGame));

  window.addEventListener("keydown", (e) => {
    if (!activeGame) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys.add(k);
    if (activeGame.keydown) activeGame.keydown(k);
  });
  window.addEventListener("keyup", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys.delete(k);
  });
  document.querySelectorAll("[data-gkey]").forEach((btn) => {
    const gk = btn.dataset.gkey;
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault(); keys.add(gk);
      if (activeGame?.keydown) activeGame.keydown(gk);
    });
    const rel = () => keys.delete(gk);
    btn.addEventListener("pointerup", rel);
    btn.addEventListener("pointerleave", rel);
    btn.addEventListener("pointercancel", rel);
  });
})();
