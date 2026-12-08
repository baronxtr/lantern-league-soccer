// players.js — movement, stamina and drawing readable little footballers.

import { TEAMS, PITCH } from "./state.js";
import { clamp } from "./ball-physics.js";

export function movePlayerToward(player, tx, ty, dt, speedScale = 1, sprint = false) {
  const dx = tx - player.x, dy = ty - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 4) { player.vx *= 0.8; player.vy *= 0.8; return distance; }
  let speed = 168 * speedScale;
  if (sprint && player.stamina > 0.04) {
    speed *= 1.42;
    player.stamina = clamp(player.stamina - dt * 0.30, 0, 1);
  } else {
    player.stamina = clamp(player.stamina + dt * 0.10, 0, 1);
  }
  speed *= 0.72 + player.stamina * 0.28;
  if (player.stumble > 0) speed *= 0.35;
  const desiredVx = dx / distance * speed;
  const desiredVy = dy / distance * speed;
  const blend = 1 - Math.exp(-8 * dt);
  player.vx += (desiredVx - player.vx) * blend;
  player.vy += (desiredVy - player.vy) * blend;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = clamp(player.x, PITCH.x - 16, PITCH.x + PITCH.w + 16);
  player.y = clamp(player.y, PITCH.y + 14, PITCH.y + PITCH.h - 6);
  player.heading = Math.atan2(player.vy, player.vx);
  player.face = player.vx >= 0 ? 1 : -1;
  player.runPhase += dt * (6 + Math.hypot(player.vx, player.vy) / 16);
  return distance;
}

export function idlePlayer(player, dt) {
  player.vx *= Math.exp(-6 * dt);
  player.vy *= Math.exp(-6 * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.stamina = clamp(player.stamina + dt * 0.13, 0, 1);
}

export function drawPlayer(ctx, player, isControlled, time) {
  const kit = TEAMS[player.team];
  const bob = Math.abs(Math.sin(player.runPhase)) * 2.2;
  const diveLean = player.dive > 0 ? Math.sin(player.dive * Math.PI) * 16 * player.face : 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.30)";
  ctx.beginPath(); ctx.ellipse(0, 16, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = "#ffd75e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 16, 21 + Math.sin(time * 6) * 2, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd75e";
    ctx.beginPath();
    ctx.moveTo(0, -46); ctx.lineTo(-7, -58); ctx.lineTo(7, -58); ctx.closePath(); ctx.fill();
  }
  ctx.translate(diveLean, -bob);
  const stride = Math.sin(player.runPhase) * 8;
  const moving = Math.hypot(player.vx, player.vy) > 18;
  // legs
  ctx.strokeStyle = kit.shorts; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, 6); ctx.lineTo(-4 + (moving ? stride : 0), 16);
  ctx.moveTo(5, 6); ctx.lineTo(5 - (moving ? stride : 0), 16);
  ctx.stroke();
  // boots
  ctx.fillStyle = "#201409";
  ctx.fillRect(-8 + (moving ? stride : 0), 15, 8, 4);
  ctx.fillRect(2 - (moving ? stride : 0), 15, 8, 4);
  // body / kit with a bright chest band so teams read at a glance
  ctx.fillStyle = kit.kit;
  roundRect(ctx, -11, -16, 22, 24, 7); ctx.fill();
  ctx.fillStyle = kit.trim;
  ctx.fillRect(-11, -7, 22, 5);
  ctx.fillStyle = "rgba(0,0,0,.18)";
  ctx.fillRect(-11, 3, 22, 5);
  // arms
  ctx.strokeStyle = kit.kit; ctx.lineWidth = 6;
  const armSwing = moving ? Math.sin(player.runPhase) * 6 : 0;
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.lineTo(-16, 0 + armSwing * 0.5);
  ctx.moveTo(10, -12); ctx.lineTo(16, 0 - armSwing * 0.5);
  ctx.stroke();
  ctx.fillStyle = kit.skin;
  ctx.beginPath(); ctx.arc(-16, 1 + armSwing * 0.5, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, 1 - armSwing * 0.5, 3.4, 0, Math.PI * 2); ctx.fill();
  // head, hair, fox ears / otter cap as the original team marks
  ctx.fillStyle = kit.skin;
  ctx.beginPath(); ctx.arc(0, -25, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = kit.hair;
  ctx.beginPath(); ctx.arc(0, -28, 9.5, Math.PI, Math.PI * 2); ctx.fill();
  if (player.team === 0) {
    ctx.fillStyle = "#f2762e";
    ctx.beginPath();
    ctx.moveTo(-9, -32); ctx.lineTo(-11, -44); ctx.lineTo(-2, -35); ctx.closePath();
    ctx.moveTo(9, -32); ctx.lineTo(11, -44); ctx.lineTo(2, -35); ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#0d3d5c";
    ctx.beginPath(); ctx.arc(0, -31, 10, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-10, -32, 20, 3.5);
  }
  if (player.role === "GK") {
    ctx.fillStyle = "#ffd75e";
    ctx.beginPath(); ctx.arc(-16, 1, 5, 0, Math.PI * 2); ctx.arc(16, 1, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
