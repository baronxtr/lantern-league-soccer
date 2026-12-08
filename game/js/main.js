// main.js — Lantern League: loop, human control, goals and match flow.

import { createMatch, resetKickoff, PITCH, GOAL, TEAMS, attackGoalX, rand } from "./state.js";
import { createInput, moveVector, sprintHeld, shootHeld, clearPresses } from "./input.js";
import { updateBall, kickBall, placeBallForRestart, clamp, dist, ballSpeed } from "./ball-physics.js";
import { movePlayerToward, idlePlayer, drawPlayer } from "./players.js";
import { updateAiPlayer, nearestOutfield } from "./ai-teams.js";
import { updateGoalkeeper } from "./goalkeeper.js";
import { drawPitch, drawBall } from "./pitch-art.js";
import { drawCrowd, spawnConfetti, updateAndDrawConfetti } from "./crowd.js";
import { drawScoreboard, drawHud, drawMenu, drawFulltime, MENU_BUTTONS } from "./scoreboard.js";
import { advanceClock } from "./match-clock.js";
import * as sound from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
let state = createMatch({ matchSeconds: 120, difficulty: "casual" });
let lastTime = performance.now();
let elapsed = 0;

// ---------- actions shared by human and AI ----------

function choosePassTarget(player, aimPoint) {
  const mates = state.players.filter(p => p.team === player.team && p !== player && p.role !== "GK");
  if (aimPoint) return mates.sort((a, b) => dist(a, aimPoint) - dist(b, aimPoint))[0];
  const dir = player.team === 0 ? 1 : -1;
  return mates.sort((a, b) => passScore(b) - passScore(a))[0];
  function passScore(mate) {
    const forward = (mate.x - player.x) * dir;
    const openness = Math.min(...state.players.filter(p => p.team !== player.team).map(p => dist(p, mate)));
    return forward * 0.9 + openness * 0.8 - dist(player, mate) * 0.25;
  }
}

function doPass(player, aimPoint = null) {
  if (state.ball.owner !== player) return;
  const target = choosePassTarget(player, aimPoint);
  if (!target) return;
  const lead = 0.32;
  const tx = target.x + target.vx * lead, ty = target.y + target.vy * lead;
  const distance = Math.hypot(tx - player.x, ty - player.y);
  const angle = Math.atan2(ty - player.y, tx - player.x);
  state.ball.passTarget = target;
  state.ball.shotBy = null;
  kickBall(state, player, angle, clamp(distance * 2.1, 300, 640), 0);
  state.stats[player.team].passes++;
  sound.playPass();
}

function doShoot(player, power, aimY = null) {
  if (state.ball.owner !== player) return;
  const goalX = attackGoalX(player.team);
  const midY = PITCH.y + PITCH.h / 2;
  const corner = aimY !== null
    ? clamp(aimY, midY - GOAL.half + 8, midY + GOAL.half - 8)
    : midY + (player.y < midY ? GOAL.half - 14 : -GOAL.half + 14) + (rand(state) - 0.5) * 26;
  const angle = Math.atan2(corner - player.y, goalX - player.x);
  state.ball.passTarget = null;
  state.ball.shotBy = player.team;
  kickBall(state, player, angle, 580 + power * 600, 60 + power * 190);
  state.stats[player.team].shots++;
  state.crowdEnergy = Math.min(1, state.crowdEnergy + 0.35);
  sound.playKick(power);
}

function doTackle(tackler, carrier) {
  if (tackler.cooldown > 0 || state.ball.owner !== carrier) return;
  tackler.cooldown = 0.85;
  const distance = dist(tackler, carrier);
  const humanCarrier = !state.demo && carrier.team === 0;
  let chance = clamp(0.95 - distance / 52, 0.1, 0.8);
  if (state.difficulty === "pro" && humanCarrier) chance *= 1.15;
  if (state.difficulty === "casual" && humanCarrier) chance *= 0.72;
  sound.playTackle();
  if (rand(state) < chance) {
    state.stats[tackler.team].tackles++;
    carrier.stumble = 0.55;
    state.ball.owner = tackler;
    state.ball.lastTouch = tackler.team;
    state.ball.passTarget = null; state.ball.shotBy = null;
    tackler.heading = Math.atan2(carrier.y - tackler.y, carrier.x - tackler.x);
    showMessage("Won back!", 0.8);
  } else {
    tackler.stumble = 0.7;
  }
}

function doSave(keeper, speed) {
  sound.playSave();
  state.crowdEnergy = Math.min(1, state.crowdEnergy + 0.3);
  if (speed < 640) {
    state.ball.owner = keeper;
    state.ball.lastTouch = keeper.team;
    state.ball.passTarget = null; state.ball.shotBy = null;
    showMessage("Caught by " + keeper.name + "!", 1.1);
  } else {
    const out = keeper.team === 0 ? 1 : -1;
    state.ball.vx = out * (240 + rand(state) * 160);
    state.ball.vy = (state.ball.y < PITCH.y + PITCH.h / 2 ? -1 : 1) * (160 + rand(state) * 160);
    state.ball.vz = 130;
    state.ball.lastTouch = keeper.team;
    state.ball.shotBy = null;
    keeper.dive = 1;
    showMessage("What a save!", 1.1);
  }
}

const hooks = {
  pass: (s, player, aim) => doPass(player, aim),
  shoot: (s, player, power) => doShoot(player, power),
  tackle: (s, tackler, carrier) => doTackle(tackler, carrier),
  save: (s, keeper, speed) => doSave(keeper, speed),
  distribute: (s, keeper) => doPass(keeper, null),
};

function showMessage(text, seconds = 1.4) {
  state.message = text;
  state.messageTime = seconds;
}

// ---------- match flow ----------

function startMatch(demo) {
  const settings = { matchSeconds: state.matchSeconds, difficulty: state.difficulty };
  state = createMatch(settings);
  state.demo = demo;
  state.phase = "kickoff";
  state.phaseTime = 1.4;
  showMessage(demo ? "AI vs AI — enjoy!" : "Kick off!", 1.4);
  sound.ensureAudio();
  sound.playWhistle();
}

function onGoal(scoredBy) {
  state.score[scoredBy]++;
  state.phase = "goal";
  state.phaseTime = 2.8;
  state.crowdEnergy = 1;
  spawnConfetti(state, scoredBy);
  showMessage(`GOAL! ${TEAMS[scoredBy].name}!`, 2.8);
  sound.playGoalCheer();
  sound.playWhistle();
}

function onRestart(event) {
  const names = { throwin: "Throw-in", corner: "Corner!", goalkick: "Goal kick" };
  placeBallForRestart(state, event);
  showMessage(`${names[event.type]} — ${TEAMS[event.team].short}`, 1.0);
  sound.playWhistle();
}

function pickControlled() {
  if (state.demo) { state.controlled = null; return; }
  const ball = state.ball;
  if (ball.owner && ball.owner.team === 0 && ball.owner.role !== "GK") {
    state.controlled = ball.owner;
    return;
  }
  if (!state.controlled || state.controlled.team !== 0 || state.controlled.role === "GK") {
    state.controlled = nearestOutfield(state, 0, ball);
  }
  if (input.switchPressed) {
    const sorted = state.players
      .filter(p => p.team === 0 && p.role !== "GK")
      .sort((a, b) => dist(a, ball) - dist(b, ball));
    const index = sorted.indexOf(state.controlled);
    state.controlled = sorted[(index + 1) % sorted.length];
  }
}

function updateHuman(dt) {
  const player = state.controlled;
  if (!player) return;
  const move = moveVector(input);
  const ball = state.ball;
  if (move.active) {
    movePlayerToward(player, player.x + move.x * 200, player.y + move.y * 200, dt, 1.06, sprintHeld(input));
  } else {
    idlePlayer(player, dt);
  }
  if (ball.owner === player) {
    if (input.passPressed) {
      const aim = input.mouseIn && input.clicks.some(c => c.button === 0)
        ? { x: input.mouseX, y: input.mouseY } : null;
      doPass(player, aim);
    }
    if (shootHeld(input)) state.charge = Math.min(1, state.charge + dt / 0.85);
    if (input.shootReleased && state.charge > 0.03) {
      doShoot(player, 0.25 + state.charge * 0.75, input.mouseIn ? input.mouseY : null);
      state.charge = 0;
    }
  } else {
    state.charge = 0;
    if ((input.passPressed || input.shootReleased) && ball.owner && ball.owner.team === 1) {
      if (dist(player, ball.owner) < 58) doTackle(player, ball.owner);
      else showMessage("Get closer to tackle!", 0.7);
    }
  }
}

function collectLooseBall() {
  const ball = state.ball;
  if (ball.owner || ball.z > 30) return;
  for (const player of state.players) {
    if (player.cooldown > 0.18) continue;
    const reach = player.role === "GK" ? 26 : 22;
    if (dist(player, ball) < reach) {
      const speed = ballSpeed(ball);
      const isTarget = ball.passTarget === player;
      if (speed < 430 || isTarget) {
        ball.owner = player;
        ball.lastTouch = player.team;
        ball.passTarget = null; ball.shotBy = null;
        player.heading = Math.atan2(player.vy, player.vx) || (player.team === 0 ? 0 : Math.PI);
        return;
      }
      // Too hot to control: deflect it away.
      ball.vx = ball.vx * 0.35 + (ball.x - player.x) * 4;
      ball.vy = ball.vy * 0.35 + (ball.y - player.y) * 4;
      ball.lastTouch = player.team;
      ball.shotBy = null;
      player.cooldown = 0.3;
      return;
    }
  }
}

function updatePlay(dt) {
  pickControlled();
  for (const player of state.players) {
    player.cooldown = Math.max(0, player.cooldown - dt);
    player.stumble = Math.max(0, player.stumble - dt);
    player.kickAnim = Math.max(0, player.kickAnim - dt);
  }
  if (state.ball.owner) state.stats[state.ball.owner.team].possession += dt;
  for (const player of state.players) {
    if (player.role === "GK") updateGoalkeeper(state, player, dt, hooks);
    else if (!state.demo && player === state.controlled) updateHuman(dt);
    else updateAiPlayer(state, player, dt, hooks);
  }
  const event = updateBall(state, dt);
  collectLooseBall();
  if (event) {
    if (event.type === "goal") onGoal(event.scoredBy);
    else if (event.type === "post") { sound.playPost(); showMessage("Off the post!", 1.1); }
    else onRestart(event);
  }
  const nearGoal = Math.min(Math.abs(state.ball.x - PITCH.x), Math.abs(state.ball.x - PITCH.x - PITCH.w));
  const excitement = clamp(1 - nearGoal / 420, 0, 1) * 0.55 + 0.18;
  state.crowdEnergy += (excitement - state.crowdEnergy) * dt * 0.8;
  sound.setCrowdEnergy(state.crowdEnergy);
  if (advanceClock(state, dt) && state.phase === "play") {
    state.phase = "fulltime";
    showMessage("", 0);
    sound.playWhistle(true);
  }
}

function handleMenuInput() {
  for (const click of input.clicks) {
    if (click.key === "enter") startMatch(false);
    if (click.key === "m") startMatch(true);
    if (click.key === "1") state.matchSeconds = 60;
    if (click.key === "2") state.matchSeconds = 120;
    if (click.key === "3") state.matchSeconds = 180;
    if (click.key === "c") state.difficulty = state.difficulty === "pro" ? "casual" : "pro";
    if (click.x !== undefined) {
      for (const button of MENU_BUTTONS) {
        if (click.x >= button.x && click.x <= button.x + button.w && click.y >= button.y && click.y <= button.y + button.h) {
          sound.ensureAudio();
          if (button.id === "play") startMatch(false);
          if (button.id === "demo") startMatch(true);
          if (button.id === "length") state.matchSeconds = state.matchSeconds >= 180 ? 60 : state.matchSeconds + 60;
          if (button.id === "difficulty") state.difficulty = state.difficulty === "pro" ? "casual" : "pro";
        }
      }
    }
  }
}

function update(dt) {
  elapsed += dt;
  state.messageTime = Math.max(0, state.messageTime - dt);
  if (input.anyPressed) sound.ensureAudio();
  if (state.phase === "menu") {
    handleMenuInput();
    state.crowdEnergy = 0.3 + Math.sin(elapsed * 1.4) * 0.08;
  } else if (state.phase === "kickoff") {
    state.phaseTime -= dt;
    if (state.phaseTime <= 0) { state.phase = "play"; sound.playWhistle(); }
  } else if (state.phase === "play") {
    if (input.pausePressed && !state.demo) state.phase = "paused";
    else updatePlay(dt);
  } else if (state.phase === "paused") {
    if (input.pausePressed || input.anyPressed) state.phase = "play";
  } else if (state.phase === "goal") {
    state.phaseTime -= dt;
    for (const player of state.players) idlePlayer(player, dt);
    updateBall(state, dt);
    if (state.phaseTime <= 0) {
      // The team that conceded kicks off (lastTouch is the scoring team).
      resetKickoff(state, state.ball.lastTouch === 0 ? 1 : 0);
      state.phase = "kickoff";
      state.phaseTime = 1.1;
      showMessage("Kick off", 1.1);
    }
  } else if (state.phase === "fulltime") {
    state.crowdEnergy = Math.max(0.35, state.crowdEnergy - dt * 0.1);
    for (const click of input.clicks) {
      if (click.key === "enter" || (click.x >= 490 && click.x <= 790 && click.y >= 610 && click.y <= 664)) {
        startMatch(state.demo);
      }
    }
  }
  clearPresses(input);
}

function draw(dt) {
  drawPitch(ctx, elapsed);
  drawCrowd(ctx, state, elapsed);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) {
    if (player.y <= state.ball.y) drawPlayer(ctx, player, player === state.controlled && !state.demo, elapsed);
  }
  drawBall(ctx, state.ball, elapsed);
  for (const player of sorted) {
    if (player.y > state.ball.y) drawPlayer(ctx, player, player === state.controlled && !state.demo, elapsed);
  }
  updateAndDrawConfetti(ctx, state, dt);
  drawScoreboard(ctx, state);
  if (state.phase === "menu") drawMenu(ctx, state, elapsed);
  else if (state.phase === "fulltime") drawFulltime(ctx, state);
  else drawHud(ctx, state);
  if (state.phase === "paused") {
    ctx.fillStyle = "rgba(4,14,20,.6)"; ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = "#ffd75e"; ctx.font = "bold 52px Georgia, serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Paused — press P to play on", 640, 400);
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Read-only handle so playtest scripts can report the score and phase.
window.__lantern = () => ({
  phase: state.phase, score: [...state.score], clock: state.clock,
  demo: state.demo, stats: state.stats,
});
