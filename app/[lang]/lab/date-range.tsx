// Keep numeric ranges chronological in RTL while reading “until today” in Hebrew.
export function DateRange({ start, end, he }: { start: string; end: string; he: boolean }) {
  if (he && end === "Present") return <><bdi dir="ltr">{start}</bdi> עד היום</>;
  return <bdi dir="ltr">{start} – {end}</bdi>;
}
