// goalkeeper.js — keepers who track the ball, rush loose balls and dive.

import { PITCH, GOAL } from "./state.js";
import { movePlayerToward } from "./players.js";
import { clamp, dist } from "./ball-physics.js";

export function updateGoalkeeper(state, keeper, dt, hooks) {
  const ball = state.ball;
  const midY = PITCH.y + PITCH.h / 2;
  const goalX = keeper.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const out = keeper.team === 0 ? 1 : -1;
  if (ball.owner === keeper) {
    // Punt it upfield to a midfielder after a short hold.
    keeper.holdTime = (keeper.holdTime ?? 0) + dt;
    if (keeper.holdTime > 0.8) {
      keeper.holdTime = 0;
      hooks.distribute(state, keeper);
    }
    return;
  }
  keeper.holdTime = 0;
  const ballDist = dist(keeper, ball);
  const shotComing = !ball.owner && ball.shotBy !== null && ball.shotBy !== keeper.team &&
    Math.sign(ball.vx) === -out && ballDist < 260;
  if (shotComing) {
    // Dive toward where the shot will cross the keeper's line.
    const timeToLine = Math.max(0.05, Math.abs(ball.x - keeper.x) / Math.max(60, Math.abs(ball.vx)));
    const targetY = clamp(ball.y + ball.vy * timeToLine, midY - GOAL.half - 16, midY + GOAL.half + 16);
    keeper.dive = Math.min(1, keeper.dive + dt * 3.2);
    movePlayerToward(keeper, goalX + out * 20, targetY, dt, 1.28, true);
  } else if (!ball.owner && ballDist < 120 && Math.abs(ball.x - goalX) < 190) {
    keeper.dive = Math.max(0, keeper.dive - dt * 2);
    movePlayerToward(keeper, ball.x, ball.y, dt, 1.18, true); // rush the loose ball
  } else {
    keeper.dive = Math.max(0, keeper.dive - dt * 2);
    const depth = clamp(46 - Math.abs(ball.x - goalX) / 22, 14, 46);
    const targetY = clamp(midY + (ball.y - midY) * 0.55, midY - GOAL.half, midY + GOAL.half);
    movePlayerToward(keeper, goalX + out * depth, targetY, dt, 0.92, false);
  }
  // Save: a strong shot within reach is parried, a weak one is caught.
  if (!ball.owner && ball.shotBy !== null && ball.shotBy !== keeper.team && ballDist < 30 && ball.z < 46) {
    const speed = Math.hypot(ball.vx, ball.vy);
    const reach = state.difficulty === "pro" ? 32 : 24;
    if (ballDist < reach) hooks.save(state, keeper, speed);
  }
}
