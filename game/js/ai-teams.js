// ai-teams.js — team shape, pressing, support runs and carrier decisions.

import { PITCH, homeSpot, attackGoalX, rand } from "./state.js";
import { movePlayerToward, idlePlayer } from "./players.js";
import { clamp, dist } from "./ball-physics.js";

export function nearestOutfield(state, team, point, exclude = null) {
  return state.players
    .filter(p => p.team === team && p.role !== "GK" && p !== exclude)
    .sort((a, b) => dist(a, point) - dist(b, point))[0];
}

export function updateAiPlayer(state, player, dt, hooks) {
  const ball = state.ball;
  const pro = state.difficulty === "pro";
  const myTeamHasBall = ball.owner && ball.owner.team === player.team;
  const loose = !ball.owner;

  if (ball.owner === player) {
    carrierDecision(state, player, dt, hooks, pro);
    return;
  }
  if (ball.passTarget === player) {
    movePlayerToward(player, ball.x + ball.vx * 0.18, ball.y + ball.vy * 0.18, dt, 1.08, true);
    return;
  }
  // Loose ball: the closest outfielder from each side goes for it.
  if (loose && nearestOutfield(state, player.team, ball) === player && dist(player, ball) < 330) {
    movePlayerToward(player, ball.x + ball.vx * 0.22, ball.y + ball.vy * 0.22, dt, 1.1, true);
    return;
  }
  if (myTeamHasBall) {
    // Support: hold shape, stretch wide, forwards run beyond the ball.
    const spot = shiftedSpot(state, player, 0.42);
    const ahead = player.role === "FW" ? (player.team === 0 ? 90 : -90) : 0;
    movePlayerToward(player, clamp(spot.x + ahead, PITCH.x + 30, PITCH.x + PITCH.w - 30), spot.y, dt, 0.95, player.role === "FW");
    return;
  }
  if (ball.owner && ball.owner.team !== player.team) {
    const presser = nearestOutfield(state, player.team, ball.owner);
    const second = state.players
      .filter(p => p.team === player.team && p.role !== "GK" && p !== presser)
      .sort((a, b) => dist(a, ball.owner) - dist(b, ball.owner))[0];
    if (player === presser) {
      movePlayerToward(player, ball.owner.x, ball.owner.y, dt, pro ? 1.08 : 0.97, true);
      if (dist(player, ball.owner) < 34 && player.cooldown <= 0) hooks.tackle(state, player, ball.owner);
      return;
    }
    if (player === second && dist(player, ball.owner) < 240) {
      // Contain: goal-side of the carrier, ready to step in.
      const goalX = player.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
      movePlayerToward(player, (ball.owner.x + goalX) / 2, ball.owner.y, dt, 1.0, false);
      return;
    }
    const spot = shiftedSpot(state, player, 0.30);
    movePlayerToward(player, spot.x, spot.y, dt, 0.92, false);
    return;
  }
  const spot = shiftedSpot(state, player, 0.35);
  if (dist(player, spot) > 14) movePlayerToward(player, spot.x, spot.y, dt, 0.9, false);
  else idlePlayer(player, dt);
}

function shiftedSpot(state, player, pull) {
  const home = homeSpot(player.team, player.index);
  return {
    x: home.x + (state.ball.x - (PITCH.x + PITCH.w / 2)) * pull,
    y: home.y + (state.ball.y - (PITCH.y + PITCH.h / 2)) * pull * 0.7,
  };
}

function carrierDecision(state, player, dt, hooks, pro) {
  const goalX = attackGoalX(player.team);
  const midY = PITCH.y + PITCH.h / 2;
  const dir = player.team === 0 ? 1 : -1;
  const distGoal = Math.abs(goalX - player.x);
  const pressured = state.players.some(p => p.team !== player.team && p.role !== "GK" && dist(p, player) < 74);
  player.thinkTime = (player.thinkTime ?? 0) - dt;
  if (player.thinkTime <= 0) {
    player.thinkTime = pro ? 0.35 : 0.55;
    const shootRange = pro ? 400 : 380;
    if (distGoal < shootRange && Math.abs(player.y - midY) < 230 && rand(state) < 0.9) {
      hooks.shoot(state, player, 0.6 + rand(state) * 0.4);
      return;
    }
    if ((pressured && rand(state) < 0.45) || rand(state) < 0.06) {
      hooks.pass(state, player, null);
      return;
    }
  }
  // Dribble: toward goal, veering away from the nearest presser.
  let targetY = midY + (player.y - midY) * 0.55;
  const nearest = state.players
    .filter(p => p.team !== player.team && p.role !== "GK")
    .sort((a, b) => dist(a, player) - dist(b, player))[0];
  if (nearest && dist(nearest, player) < 110) targetY += player.y < nearest.y ? -90 : 90;
  movePlayerToward(player, player.x + dir * 160, clamp(targetY, PITCH.y + 36, PITCH.y + PITCH.h - 36), dt, 1.14, distGoal < 460);
}
