import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { isThreadWorking } from "@t3tools/client-runtime/state/thread-inbox";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { type SidebarThreadFolder, SidebarThreadPriority } from "@t3tools/contracts/settings";
import * as Schema from "effect/Schema";

import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useClientSettings } from "../../hooks/useSettings";
import { groupThreadsByFolder } from "./threadFolders";
import { groupThreadsByPriority } from "./threadPriority";

// Fork-only: device-local priorities and folders. Sidebar.tsx reaches this through a few
// one-line hooks, so upstream changes to the sidebar rarely conflict with it.

export interface SidebarThreadPlacement {
  readonly priorityByKey: Readonly<Record<string, SidebarThreadPriority>>;
  readonly folders: readonly SidebarThreadFolder[];
  readonly folderByKey: Readonly<Record<string, string>>;
}

type ThreadKeyFields = { readonly environmentId: EnvironmentId; readonly id: ThreadId };

const EMPTY_THREADS: readonly EnvironmentThreadShell[] = [];
const PRIORITY_COLLAPSED_KEY = "t3code:sidebar:priority-collapsed";
const NO_COLLAPSED_PRIORITIES: readonly SidebarThreadPriority[] = [];
const CollapsedPrioritiesSchema = Schema.Array(SidebarThreadPriority);
const FOLDER_COLLAPSED_KEY = "t3code:sidebar:thread-folder-collapsed";
const NO_COLLAPSED_FOLDERS: readonly string[] = [];
const CollapsedFoldersSchema = Schema.Array(Schema.String);

function threadKeyOf(thread: ThreadKeyFields): string {
  return scopedThreadKey(scopeThreadRef(thread.environmentId, thread.id));
}

/** Null in boring mode, where project folders already place every thread. */
export function useSidebarThreadPlacement(enabled: boolean): SidebarThreadPlacement | null {
  const priorityByKey = useClientSettings((s) => s.sidebarThreadPriorities);
  const folders = useClientSettings((s) => s.sidebarThreadFolders);
  const folderByKey = useClientSettings((s) => s.sidebarThreadFolderByKey);
  return enabled ? { priorityByKey, folders, folderByKey } : null;
}

/** A placed thread stays in its section while it runs instead of moving to the Working shelf. */
export function placementAwareIsWorking<T extends ThreadKeyFields>(
  placement: SidebarThreadPlacement | null,
  isWorking: (thread: T) => boolean,
): (thread: T) => boolean {
  if (placement === null) return isWorking;
  return (thread) => {
    const key = threadKeyOf(thread);
    return (
      placement.priorityByKey[key] === undefined &&
      !placement.folders.some((folder) => folder.id === placement.folderByKey[key]) &&
      isWorking(thread)
    );
  };
}

/**
 * Placed rows own their place, so they leave the reorderable Active list. A folder outranks a
 * priority; inside a folder, priority orders the threads.
 */
export function placeSidebarThreads<
  P extends {
    readonly activeThreads: readonly EnvironmentThreadShell[];
    readonly draggableThreadKeys: ReadonlySet<string>;
  },
>(partition: P, placement: SidebarThreadPlacement | null) {
  const priorityOf = (thread: EnvironmentThreadShell) =>
    placement?.priorityByKey[threadKeyOf(thread)];
  const { groups: folderGroups, rest: unfolderedThreads } = groupThreadsByFolder(
    placement?.folders ?? [],
    partition.activeThreads,
    (thread) => placement?.folderByKey[threadKeyOf(thread)],
    priorityOf,
  );
  const { groups: priorityGroups, rest: activeThreads } =
    placement === null
      ? { groups: [], rest: unfolderedThreads }
      : groupThreadsByPriority(unfolderedThreads, priorityOf);
  const allPlacedThreads = [
    ...priorityGroups.flatMap((group) => group.threads),
    ...folderGroups.flatMap((group) => group.threads),
  ];
  const placedKeys = new Set(allPlacedThreads.map(threadKeyOf));
  return {
    ...partition,
    activeThreads,
    draggableThreadKeys:
      placedKeys.size === 0
        ? partition.draggableThreadKeys
        : new Set([...partition.draggableThreadKeys].filter((key) => !placedKeys.has(key))),
    placedGroups: { priorityGroups, folderGroups },
    /** Every placed thread, closed sections included: they keep their section and stay searchable. */
    allPlacedThreads,
  };
}

/**
 * Unlike the shelves, a closed priority section or folder hides every row, the open thread too:
 * closing it is the user's explicit ask. Its header flags the hidden work instead.
 */
function collapsibleSidebarSection(threads: readonly EnvironmentThreadShell[], collapsed: boolean) {
  const hidden = collapsed ? threads : [];
  return {
    count: threads.length,
    collapsed,
    threads: collapsed ? EMPTY_THREADS : threads,
    hiddenNeedsInput: hidden.some(
      (thread) => thread.hasPendingApprovals || thread.hasPendingUserInput,
    ),
    hiddenWorking: hidden.some(isThreadWorking),
  };
}

function toggled<T>(current: readonly T[], value: T): readonly T[] {
  return current.includes(value)
    ? current.filter((candidate) => candidate !== value)
    : [...current, value];
}

export function useSidebarPlacementSections(
  groups: ReturnType<typeof placeSidebarThreads>["placedGroups"],
) {
  const [collapsedPriorities, setCollapsedPriorities] = useLocalStorage(
    PRIORITY_COLLAPSED_KEY,
    NO_COLLAPSED_PRIORITIES,
    CollapsedPrioritiesSchema,
  );
  const [collapsedFolders, setCollapsedFolders] = useLocalStorage(
    FOLDER_COLLAPSED_KEY,
    NO_COLLAPSED_FOLDERS,
    CollapsedFoldersSchema,
  );
  const priorityGroups = groups.priorityGroups.map((group) => ({
    priority: group.priority,
    ...collapsibleSidebarSection(group.threads, collapsedPriorities.includes(group.priority)),
  }));
  const folderGroups = groups.folderGroups.map((group) => ({
    folder: group.folder,
    ...collapsibleSidebarSection(group.threads, collapsedFolders.includes(group.folder.id)),
  }));
  return {
    priorityGroups,
    folderGroups,
    /** The rows these sections show, in order. */
    threads: [
      ...priorityGroups.flatMap((group) => group.threads),
      ...folderGroups.flatMap((group) => group.threads),
    ],
    // Folders show even when empty, until the user deletes them.
    count: priorityGroups.reduce((count, group) => count + group.count, 0) + folderGroups.length,
    togglePriority: (priority: SidebarThreadPriority) =>
      setCollapsedPriorities((current) => toggled(current, priority)),
    toggleFolder: (folderId: string) =>
      setCollapsedFolders((current) => toggled(current, folderId)),
    forgetFolder: (folderId: string) =>
      setCollapsedFolders((current) =>
        current.includes(folderId)
          ? current.filter((candidate) => candidate !== folderId)
          : current,
      ),
  };
}

export type SidebarPlacementSections = ReturnType<typeof useSidebarPlacementSections>;
