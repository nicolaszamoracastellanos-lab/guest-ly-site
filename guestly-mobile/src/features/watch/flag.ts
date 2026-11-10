// Release gate for the Apple Watch app. Pure, so the rule is tested under node.
// Off by default for everyone; `MW_WATCH` (portal release flag, same delivery as
// MW_LIVE_DAY) turns it on per wedding; Nicolas's own wedding is always on (WATCH_ALWAYS).

import { WATCH_ALWAYS } from "./snapshot";

/** The release flag every watch surface waits for. */
export const WATCH_FLAG = "MW_WATCH";

export function watchEnabled(a: { flagOn: boolean; slug: string | null; force: boolean }): boolean {
  if (a.slug && WATCH_ALWAYS.includes(a.slug)) return true;
  return a.flagOn || a.force;
}
