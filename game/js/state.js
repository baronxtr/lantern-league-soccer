// state.js — match state, teams, formations and kickoff resets.

export const PITCH = { x: 96, y: 168, w: 1088, h: 512 };
export const GOAL = { half: 52, depth: 34, bar: 34 };

export const TEAMS = [
  { name: "Ember Foxes", short: "FOX", kit: "#f2762e", trim: "#fff3d6", shorts: "#7a2d12", skin: "#f2c79b", hair: "#40220f" },
  { name: "Tide Otters", short: "OTT", kit: "#1e9db4", trim: "#e8fbff", shorts: "#0d3d5c", skin: "#c98a5e", hair: "#101820" },
];

// Home spots as fractions of the pitch, team 0 attacks right.
const FORMATION = [
  { role: "GK", fx: 0.035, fy: 0.50, name: "Wick" },
  { role: "DF", fx: 0.20, fy: 0.24, name: "Bramble" },
  { role: "DF", fx: 0.20, fy: 0.76, name: "Cinder" },
  { role: "MF", fx: 0.38, fy: 0.38, name: "Sorrel" },
  { role: "MF", fx: 0.38, fy: 0.64, name: "Tansy" },
  { role: "FW", fx: 0.46, fy: 0.50, name: "Juniper" },
  { role: "FW", fx: 0.34, fy: 0.12, name: "Marigold" },
];
const NAMES_B = ["Puddle", "Reed", "Coral", "Minnow", "Lagoon", "Drift", "Pearl"];

export function homeSpot(team, index) {
  const f = FORMATION[index];
  const fx = team === 0 ? f.fx : 1 - f.fx;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + f.fy * PITCH.h };
}

export function createMatch(options = {}) {
  const state = {
    phase: "menu", // menu | kickoff | play | goal | fulltime | paused
    phaseTime: 0,
    demo: false,
    difficulty: options.difficulty ?? "casual",
    matchSeconds: options.matchSeconds ?? 120,
    clock: 0,
    score: [0, 0],
    stats: [
      { shots: 0, passes: 0, possession: 0, tackles: 0 },
      { shots: 0, passes: 0, possession: 0, tackles: 0 },
    ],
    players: [],
    ball: { x: 640, y: 424, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 0, passTarget: null, shotBy: null },
    controlled: null,
    charge: 0,
    message: "",
    messageTime: 0,
    confetti: [],
    crowdEnergy: 0.25,
    kickoffTeam: 0,
    rng: 1234567,
  };
  for (let team = 0; team < 2; team++) {
    FORMATION.forEach((f, i) => {
      const spot = homeSpot(team, i);
      state.players.push({
        team, index: i, role: f.role,
        name: team === 0 ? f.name : NAMES_B[i],
        x: spot.x, y: spot.y, vx: 0, vy: 0, face: team === 0 ? 1 : -1,
        stamina: 1, cooldown: 0, stumble: 0, dive: 0, kickAnim: 0, runPhase: i * 1.7,
        targetX: spot.x, targetY: spot.y,
      });
    });
  }
  resetKickoff(state, 0);
  return state;
}

export function resetKickoff(state, teamWithBall) {
  state.kickoffTeam = teamWithBall;
  for (const p of state.players) {
    const spot = homeSpot(p.team, p.index);
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0; p.stumble = 0; p.dive = 0;
    p.face = p.team === 0 ? 1 : -1;
  }
  const taker = state.players.find(p => p.team === teamWithBall && p.index === 5);
  taker.x = PITCH.x + PITCH.w / 2 - (teamWithBall === 0 ? 26 : -26);
  taker.y = PITCH.y + PITCH.h / 2;
  state.ball.x = PITCH.x + PITCH.w / 2;
  state.ball.y = PITCH.y + PITCH.h / 2;
  state.ball.z = 0; state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.owner = taker; state.ball.lastTouch = teamWithBall;
  state.ball.passTarget = null; state.ball.shotBy = null;
  state.charge = 0;
}

export function attackGoalX(team) {
  return team === 0 ? PITCH.x + PITCH.w : PITCH.x;
}

export function rand(state) {
  state.rng = (state.rng * 1103515245 + 12345) % 2147483648;
  return state.rng / 2147483648;
}
