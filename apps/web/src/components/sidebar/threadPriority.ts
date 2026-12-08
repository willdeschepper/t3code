import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { SidebarThreadPriority } from "@t3tools/contracts/settings";
import { msg } from "gt-react";

import { getClientSettings, updateClientSettings } from "../../hooks/useSettings";

export const SIDEBAR_THREAD_PRIORITIES = [
  "high",
  "medium",
  "waiting",
  "low",
] as const satisfies readonly SidebarThreadPriority[];

export const SIDEBAR_THREAD_PRIORITY_LABELS = {
  high: msg({ context: "thread priority" })`High`,
  medium: msg({ context: "thread priority" })`Medium`,
  waiting: msg({ context: "thread priority, blocked on a PR or a reply" })`Waiting`,
  low: msg({ context: "thread priority" })`Low`,
} satisfies Record<SidebarThreadPriority, unknown>;

export const SIDEBAR_NO_PRIORITY_LABEL = msg({ context: "thread has no priority" })`No priority`;

export const SIDEBAR_THREAD_PRIORITY_DOT_CLASS_NAMES = {
  high: "bg-destructive",
  medium: "bg-warning",
  waiting: "bg-info",
  low: "bg-muted-foreground/50",
} satisfies Record<SidebarThreadPriority, string>;

export function setSidebarThreadPriority(
  threadRef: ScopedThreadRef,
  priority: SidebarThreadPriority | null,
): void {
  const key = scopedThreadKey(threadRef);
  const current = getClientSettings().sidebarThreadPriorities;
  if ((current[key] ?? null) === priority) return;
  const next = { ...current };
  if (priority === null) delete next[key];
  else next[key] = priority;
  void updateClientSettings({ sidebarThreadPriorities: next });
}

/** Splits threads into priority groups, in priority order, keeping each group's input order. */
export function groupThreadsByPriority<T>(
  threads: readonly T[],
  priorityOf: (thread: T) => SidebarThreadPriority | undefined,
): {
  readonly groups: ReadonlyArray<{
    readonly priority: SidebarThreadPriority;
    readonly threads: readonly T[];
  }>;
  readonly rest: readonly T[];
} {
  const byPriority = new Map<SidebarThreadPriority, T[]>();
  const rest: T[] = [];
  for (const thread of threads) {
    const priority = priorityOf(thread);
    if (priority === undefined) {
      rest.push(thread);
      continue;
    }
    const list = byPriority.get(priority);
    if (list === undefined) byPriority.set(priority, [thread]);
    else list.push(thread);
  }
  return {
    groups: SIDEBAR_THREAD_PRIORITIES.flatMap((priority) => {
      const list = byPriority.get(priority);
      return list === undefined ? [] : [{ priority, threads: list }];
    }),
    rest,
  };
}
