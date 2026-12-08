// crowd.js — lantern stands, a crowd that bounces, goal confetti.

import { TEAMS } from "./state.js";

const CROWD_COLORS = ["#f2762e", "#1e9db4", "#ffd75e", "#f4e8c8", "#e85d75", "#7bc47f", "#b388ff"];
let crowdDots = null;

function buildCrowd() {
  crowdDots = [];
  let seed = 987654;
  const next = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let row = 0; row < 4; row++) {
    for (let x = 70; x < 1215; x += 17) {
      crowdDots.push({ x: x + next() * 8, y: 118 + row * 13, color: CROWD_COLORS[Math.floor(next() * CROWD_COLORS.length)], phase: next() * 6.28 });
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let x = 90; x < 1200; x += 19) {
      crowdDots.push({ x: x + next() * 8, y: 700 + row * 14, color: CROWD_COLORS[Math.floor(next() * CROWD_COLORS.length)], phase: next() * 6.28 });
    }
  }
}

export function drawCrowd(ctx, state, time) {
  if (!crowdDots) buildCrowd();
  // stand bands
  ctx.fillStyle = "#10222e";
  ctx.fillRect(40, 104, 1200, 62);
  ctx.fillStyle = "#0d1c26";
  ctx.fillRect(40, 688, 1200, 44);
  const bounce = 1 + state.crowdEnergy * 5;
  for (const dot of crowdDots) {
    const jump = Math.abs(Math.sin(time * (2 + state.crowdEnergy * 5) + dot.phase)) * bounce;
    ctx.fillStyle = dot.color;
    ctx.beginPath(); ctx.arc(dot.x, dot.y - jump, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(244,232,200,.85)";
    ctx.beginPath(); ctx.arc(dot.x, dot.y - jump - 5.5, 2.7, 0, Math.PI * 2); ctx.fill();
  }
  // banners naming the two original teams
  banner(ctx, 150, 128, TEAMS[0].name.toUpperCase(), TEAMS[0].kit);
  banner(ctx, 920, 128, TEAMS[1].name.toUpperCase(), TEAMS[1].kit);
  // strings of festival lanterns over the stands
  for (let i = 0; i < 26; i++) {
    const x = 70 + i * 46;
    const y = 96 + Math.sin(i * 0.9) * 7;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 17);
    glow.addColorStop(0, "rgba(255,196,86,.85)");
    glow.addColorStop(1, "rgba(255,196,86,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 2 ? "#ffb84d" : "#ff8a5c";
    ctx.beginPath(); ctx.ellipse(x, y, 5.5, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function banner(ctx, x, y, text, color) {
  ctx.save();
  ctx.fillStyle = "rgba(6,18,26,.88)";
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, 210, 30, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#f4e8c8";
  ctx.font = "bold 16px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, x + 105, y + 16);
  ctx.restore();
}

export function spawnConfetti(state, team) {
  const colors = [TEAMS[team].kit, "#ffd75e", "#f4e8c8", TEAMS[team].trim];
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: 140 + Math.random() * 1000, y: 90 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 90, vy: 40 + Math.random() * 110,
      size: 3 + Math.random() * 5, rot: Math.random() * 6.28,
      color: colors[i % colors.length], life: 2.6,
    });
  }
}

export function updateAndDrawConfetti(ctx, state, dt) {
  state.confetti = state.confetti.filter(piece => (piece.life -= dt) > 0);
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt + Math.sin(piece.life * 7 + piece.rot) * 26 * dt;
    piece.y += piece.vy * dt;
    piece.rot += dt * 5;
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rot);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}
