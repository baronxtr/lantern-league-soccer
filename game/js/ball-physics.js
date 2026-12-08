// ball-physics.js — a ball that travels on passes and rises on shots.

import { PITCH, GOAL } from "./state.js";

export function kickBall(state, from, angle, speed, lift = 0) {
  const ball = state.ball;
  ball.owner = null;
  ball.x = from.x + Math.cos(angle) * 18;
  ball.y = from.y + Math.sin(angle) * 18;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.vz = lift;
  ball.lastTouch = from.team;
  from.kickAnim = 0.28;
  from.cooldown = 0.35;
}

export function updateBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    const owner = ball.owner;
    const ahead = 17;
    ball.x = owner.x + Math.cos(owner.heading ?? (owner.face > 0 ? 0 : Math.PI)) * ahead;
    ball.y = owner.y + Math.sin(owner.heading ?? 0) * ahead + 8;
    ball.z = 0; ball.vx = owner.vx; ball.vy = owner.vy; ball.vz = 0;
    return null;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 620 * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -130) ball.vz = -ball.vz * 0.45; else ball.vz = 0;
  }
  const friction = ball.z > 2 ? 0.12 : 0.85;
  const damp = Math.exp(-friction * dt);
  ball.vx *= damp; ball.vy *= damp;
  return checkBoundaries(state);
}

function checkBoundaries(state) {
  const ball = state.ball;
  const midY = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - midY) < GOAL.half;
  // Goal lines: in the mouth and under the bar is a goal; posts bounce.
  for (const side of [0, 1]) {
    const lineX = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const crossed = side === 0 ? ball.x < lineX - 6 : ball.x > lineX + 6;
    if (crossed && inMouth && ball.z < GOAL.bar) return { type: "goal", scoredBy: side === 0 ? 1 : 0 };
    const nearPost = Math.abs(ball.x - lineX) < 9 && Math.abs(Math.abs(ball.y - midY) - GOAL.half) < 9 && ball.z < GOAL.bar;
    if (nearPost && Math.abs(ball.vx) > 60) {
      ball.vx = -ball.vx * 0.55; ball.vy += (ball.y < midY ? -70 : 70);
      return { type: "post" };
    }
  }
  if (ball.y < PITCH.y - 14 || ball.y > PITCH.y + PITCH.h + 14) {
    return { type: "throwin", team: 1 - ball.lastTouch, x: clamp(ball.x, PITCH.x + 30, PITCH.x + PITCH.w - 30), y: ball.y < PITCH.y ? PITCH.y + 16 : PITCH.y + PITCH.h - 16 };
  }
  if (ball.x < PITCH.x - 26 || ball.x > PITCH.x + PITCH.w + 26) {
    const defending = ball.x < PITCH.x ? 0 : 1;
    if (ball.lastTouch === defending) {
      return { type: "corner", team: 1 - defending, x: ball.x < PITCH.x ? PITCH.x + 18 : PITCH.x + PITCH.w - 18, y: ball.y < midY ? PITCH.y + 18 : PITCH.y + PITCH.h - 18 };
    }
    return { type: "goalkick", team: defending, x: defending === 0 ? PITCH.x + 90 : PITCH.x + PITCH.w - 90, y: midY };
  }
  return null;
}

export function placeBallForRestart(state, event) {
  const ball = state.ball;
  const taker = state.players
    .filter(p => p.team === event.team && p.role !== "GK")
    .sort((a, b) => dist(a, event) - dist(b, event))[0];
  taker.x = event.x; taker.y = event.y;
  ball.x = event.x; ball.y = event.y; ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.owner = taker; ball.lastTouch = event.team;
  ball.passTarget = null; ball.shotBy = null;
  return taker;
}

export function ballSpeed(ball) { return Math.hypot(ball.vx, ball.vy); }
export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
