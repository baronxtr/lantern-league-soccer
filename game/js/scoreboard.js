// scoreboard.js — scoreboard, stamina HUD, menu and fulltime screens.

import { TEAMS } from "./state.js";
import { formatClock } from "./match-clock.js";
import { roundRect } from "./players.js";

export function drawScoreboard(ctx, state) {
  ctx.save();
  ctx.fillStyle = "rgba(5,16,24,.92)";
  ctx.strokeStyle = "rgba(255,196,86,.8)"; ctx.lineWidth = 2;
  roundRect(ctx, 390, 14, 500, 66, 14); ctx.fill(); ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.font = "bold 21px Georgia, serif"; ctx.textAlign = "right";
  ctx.fillStyle = TEAMS[0].kit;
  ctx.fillText(TEAMS[0].name, 585, 38);
  ctx.textAlign = "left";
  ctx.fillStyle = TEAMS[1].kit;
  ctx.fillText(TEAMS[1].name, 695, 38);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff8e6"; ctx.font = "bold 34px Georgia, serif";
  ctx.fillText(`${state.score[0]} – ${state.score[1]}`, 640, 40);
  ctx.font = "bold 19px Georgia, serif"; ctx.fillStyle = "#ffd75e";
  ctx.fillText(state.phase === "fulltime" ? "FULL TIME" : formatClock(state), 640, 68);
  ctx.restore();
}

export function drawHud(ctx, state) {
  ctx.save();
  ctx.textBaseline = "middle";
  // controlled player + stamina, bottom left
  const player = state.controlled;
  ctx.fillStyle = "rgba(5,16,24,.88)";
  ctx.strokeStyle = "rgba(255,215,94,.75)"; ctx.lineWidth = 2;
  roundRect(ctx, 44, 742, 330, 48, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff8e6"; ctx.font = "bold 17px Georgia, serif"; ctx.textAlign = "left";
  const label = state.demo ? "DEMO · AI vs AI" : player ? `You: ${player.name} (${player.role})` : "Lantern League";
  ctx.fillText(label, 62, 760);
  ctx.fillStyle = "rgba(255,255,255,.18)";
  roundRect(ctx, 62, 772, 210, 9, 4); ctx.fill();
  const stamina = player ? player.stamina : 1;
  ctx.fillStyle = stamina > 0.3 ? "#7bc47f" : "#e85d75";
  roundRect(ctx, 62, 772, 210 * stamina, 9, 4); ctx.fill();
  ctx.fillStyle = "#d9c99a"; ctx.font = "13px Georgia, serif";
  ctx.fillText("stamina", 282, 777);
  // shot charge
  if (state.charge > 0.02) {
    ctx.fillStyle = "rgba(5,16,24,.88)";
    roundRect(ctx, 520, 742, 240, 30, 10); ctx.fill();
    ctx.fillStyle = state.charge > 0.8 ? "#e85d75" : "#ffd75e";
    roundRect(ctx, 528, 751, 224 * Math.min(1, state.charge), 12, 6); ctx.fill();
    ctx.fillStyle = "#fff8e6"; ctx.font = "bold 13px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText("SHOT POWER", 640, 735);
  }
  // controls reminder, bottom right
  ctx.fillStyle = "rgba(5,16,24,.78)";
  roundRect(ctx, 836, 742, 400, 48, 12); ctx.fill();
  ctx.fillStyle = "#f4e8c8"; ctx.font = "15px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("WASD move · J pass · hold K shoot · Shift sprint", 1036, 758);
  ctx.fillStyle = "#d9c99a"; ctx.font = "13px Georgia, serif";
  ctx.fillText("mouse aims passes and shots · Tab switch · P pause", 1036, 778);
  // centre message (goal, throw-in, kickoff…)
  if (state.messageTime > 0 && state.message) {
    ctx.font = "bold 54px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.fillText(state.message, 643, 303);
    ctx.fillStyle = "#ffd75e";
    ctx.fillText(state.message, 640, 300);
  }
  ctx.restore();
}

export const MENU_BUTTONS = [
  { id: "play", x: 440, y: 468, w: 400, h: 58, label: "▶  Kick off — you are the Ember Foxes" },
  { id: "demo", x: 440, y: 540, w: 400, h: 46, label: "Watch AI vs AI demo" },
  { id: "length", x: 440, y: 598, w: 192, h: 40, label: "" },
  { id: "difficulty", x: 648, y: 598, w: 192, h: 40, label: "" },
];

export function drawMenu(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = "rgba(4,14,20,.62)";
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "bold 76px Georgia, serif";
  ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillText("Lantern League", 643, 223);
  ctx.fillStyle = "#ffd75e"; ctx.fillText("Lantern League", 640, 220);
  ctx.font = "italic 24px Georgia, serif"; ctx.fillStyle = "#f4e8c8";
  ctx.fillText("7v7 night soccer under festival lanterns", 640, 272);
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillStyle = TEAMS[0].kit; ctx.textAlign = "right";
  ctx.fillText(TEAMS[0].name, 610, 330);
  ctx.fillStyle = "#fff8e6"; ctx.textAlign = "center"; ctx.fillText("vs", 640, 330);
  ctx.fillStyle = TEAMS[1].kit; ctx.textAlign = "left";
  ctx.fillText(TEAMS[1].name, 670, 330);
  ctx.textAlign = "center";
  ctx.font = "19px Georgia, serif"; ctx.fillStyle = "#e8dcbc";
  ctx.fillText("Pass to shape the move, press to win it back, charge your shot and lift it over the keeper.", 640, 382);
  ctx.fillText("WASD move · J / click pass · hold K / right click shoot · Shift sprint (stamina) · Tab switch", 640, 414);
  for (const button of MENU_BUTTONS) {
    const label = button.id === "length" ? `Match: ${state.matchSeconds / 60} min`
      : button.id === "difficulty" ? `Level: ${state.difficulty === "pro" ? "Pro" : "Casual"}`
      : button.label;
    ctx.fillStyle = button.id === "play" ? "#f2762e" : "rgba(10,30,42,.92)";
    ctx.strokeStyle = "#ffd75e"; ctx.lineWidth = 2;
    roundRect(ctx, button.x, button.y, button.w, button.h, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = button.id === "play" ? "#fff8e6" : "#f4e8c8";
    ctx.font = button.id === "play" ? "bold 21px Georgia, serif" : "bold 17px Georgia, serif";
    ctx.fillText(label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  }
  ctx.restore();
}

export function drawFulltime(ctx, state) {
  ctx.save();
  ctx.fillStyle = "rgba(4,14,20,.68)";
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "bold 64px Georgia, serif"; ctx.fillStyle = "#ffd75e";
  ctx.fillText("Full Time", 640, 230);
  ctx.font = "bold 44px Georgia, serif"; ctx.fillStyle = "#fff8e6";
  ctx.fillText(`${TEAMS[0].name}  ${state.score[0]} – ${state.score[1]}  ${TEAMS[1].name}`, 640, 310);
  const winner = state.score[0] === state.score[1] ? "Honours even under the lanterns."
    : `${TEAMS[state.score[0] > state.score[1] ? 0 : 1].name} take the lantern trophy!`;
  ctx.font = "italic 25px Georgia, serif"; ctx.fillStyle = "#f4e8c8";
  ctx.fillText(winner, 640, 362);
  const totalPossession = Math.max(1, state.stats[0].possession + state.stats[1].possession);
  const rows = [
    ["Shots", state.stats[0].shots, state.stats[1].shots],
    ["Passes", state.stats[0].passes, state.stats[1].passes],
    ["Tackles won", state.stats[0].tackles, state.stats[1].tackles],
    ["Possession", `${Math.round(state.stats[0].possession / totalPossession * 100)}%`, `${Math.round(state.stats[1].possession / totalPossession * 100)}%`],
  ];
  ctx.font = "21px Georgia, serif";
  rows.forEach((row, i) => {
    const y = 430 + i * 38;
    ctx.fillStyle = TEAMS[0].kit; ctx.textAlign = "right"; ctx.fillText(String(row[1]), 560, y);
    ctx.fillStyle = "#e8dcbc"; ctx.textAlign = "center"; ctx.fillText(row[0], 640, y);
    ctx.fillStyle = TEAMS[1].kit; ctx.textAlign = "left"; ctx.fillText(String(row[2]), 720, y);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = "#f2762e"; ctx.strokeStyle = "#ffd75e"; ctx.lineWidth = 2;
  roundRect(ctx, 490, 610, 300, 54, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff8e6"; ctx.font = "bold 21px Georgia, serif";
  ctx.fillText("↻  Play again (Enter)", 640, 638);
  ctx.restore();
}
