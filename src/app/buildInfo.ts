export interface BuildInfo {
  readonly version: string;
  readonly sha: string;
  readonly date: string;
}

/** Pure: render build metadata as a single human-readable label. */
export const formatBuildInfo = ({ version, sha, date }: BuildInfo): string => {
  const day = /^\d{4}-\d{2}-\d{2}/.exec(date)?.[0] ?? date;
  return `v${version} · ${sha} · ${day}`;
};

/** Build metadata injected by Vite at build time (see vite.config.ts `define`). */
export const currentBuild: BuildInfo = {
  version: __APP_VERSION__,
  sha: __COMMIT_SHA__,
  date: __BUILD_DATE__,
};
