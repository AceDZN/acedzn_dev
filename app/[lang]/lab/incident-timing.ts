// Milliseconds until the last repaired key has left the desk.
export function duration(team: boolean) {
  return team ? 4000 : 6000;
}
