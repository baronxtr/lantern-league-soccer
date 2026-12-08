// pitch-art.js — the painted night pitch, marked areas, goals and ball.

import { PITCH, GOAL } from "./state.js";

export function drawPitch(ctx, time) {
  // night sky glow behind the stands
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, "#0b2233");
  sky.addColorStop(0.35, "#0d3327");
  sky.addColorStop(1, "#07231a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // mowing stripes
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? "#177a4c" : "#1b8a56";
    ctx.fillRect(PITCH.x - 34 + i * ((PITCH.w + 68) / stripes), PITCH.y - 26, (PITCH.w + 68) / stripes + 1, PITCH.h + 52);
  }
  // warm lantern light pooling on the grass
  for (const lx of [240, 640, 1040]) {
    const glow = ctx.createRadialGradient(lx, 400, 30, lx, 400, 360);
    glow.addColorStop(0, "rgba(255,205,110,.16)");
    glow.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(PITCH.x - 34, PITCH.y - 26, PITCH.w + 68, PITCH.h + 52);
  }
  drawMarkings(ctx);
  drawGoal(ctx, PITCH.x, -1);
  drawGoal(ctx, PITCH.x + PITCH.w, 1);
}

function drawMarkings(ctx) {
  const { x, y, w, h } = PITCH;
  const midX = x + w / 2, midY = y + h / 2;
  ctx.strokeStyle = "rgba(255,252,240,.92)";
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(midX, y); ctx.lineTo(midX, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(midX, midY, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#fffcf0";
  ctx.beginPath(); ctx.arc(midX, midY, 5, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    // penalty box and six-yard box
    ctx.strokeRect(side === 0 ? gx : gx - 150, midY - 138, 150, 276);
    ctx.strokeRect(side === 0 ? gx : gx - 58, midY - 74, 58, 148);
    ctx.beginPath(); ctx.arc(gx + dir * 104, midY, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 104, midY, 62, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  // corner arcs
  for (const [cx, cy, start] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, Math.PI * 1.5]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 16, start, start + Math.PI / 2); ctx.stroke();
  }
}

function drawGoal(ctx, lineX, dir) {
  const midY = PITCH.y + PITCH.h / 2;
  const backX = lineX + dir * GOAL.depth;
  // net
  ctx.fillStyle = "rgba(240,248,255,.20)";
  ctx.fillRect(Math.min(lineX, backX), midY - GOAL.half, GOAL.depth, GOAL.half * 2);
  ctx.strokeStyle = "rgba(240,248,255,.45)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const nx = lineX + dir * (GOAL.depth / 4) * i;
    ctx.beginPath(); ctx.moveTo(nx, midY - GOAL.half); ctx.lineTo(nx, midY + GOAL.half); ctx.stroke();
  }
  for (let i = 0; i <= 6; i++) {
    const ny = midY - GOAL.half + (GOAL.half * 2 / 6) * i;
    ctx.beginPath(); ctx.moveTo(lineX, ny); ctx.lineTo(backX, ny); ctx.stroke();
  }
  // posts and bar, drawn thick so the mouth reads instantly
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(lineX, midY - GOAL.half); ctx.lineTo(lineX, midY + GOAL.half);
  ctx.stroke();
  ctx.fillStyle = "#ffd75e";
  ctx.beginPath(); ctx.arc(lineX, midY - GOAL.half, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(lineX, midY + GOAL.half, 6, 0, Math.PI * 2); ctx.fill();
}

export function drawBall(ctx, ball, time) {
  const scale = 1 + ball.z / 90;
  // shadow stays on the grass while the ball rises — the shot reads in the air
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath();
  ctx.ellipse(ball.x + ball.z * 0.25, ball.y + 10, 10 * (1 - Math.min(0.4, ball.z / 300)), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x, by = ball.y - ball.z;
  const radius = 10 * scale;
  const body = ctx.createRadialGradient(bx - radius * 0.4, by - radius * 0.4, 2, bx, by, radius);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(1, "#cfd8dc");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(bx, by, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,40,.5)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = "#22303c";
  const spin = time * 3 + ball.x * 0.02;
  for (let i = 0; i < 5; i++) {
    const angle = spin + i * (Math.PI * 2 / 5);
    ctx.beginPath();
    ctx.arc(bx + Math.cos(angle) * radius * 0.55, by + Math.sin(angle) * radius * 0.55, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(bx, by, radius * 0.3, 0, Math.PI * 2); ctx.fill();
}
