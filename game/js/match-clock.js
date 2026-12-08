// match-clock.js — real seconds shown as a ninety-minute match clock.

export function formatClock(state) {
  const fraction = Math.min(1, state.clock / state.matchSeconds);
  const totalSeconds = Math.floor(fraction * 90 * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function advanceClock(state, dt) {
  state.clock += dt;
  return state.clock >= state.matchSeconds;
}
