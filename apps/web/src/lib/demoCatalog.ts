import catalog from "./open-source-demos.json";

// Public repository snapshots, never escrow fixtures or chain state.
export const demoProjects = catalog.projects;
export const demoSnapshotDate = catalog.snapshotDate;
export function findDemoProject(slug: string) {
  return demoProjects.find((project) => project.id === slug);
}

export function demoDate(value: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(value));
}

export function demoStars(value: number) {
  return new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}
