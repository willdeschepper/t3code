import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { SidebarThreadFolder, SidebarThreadPriority } from "@t3tools/contracts/settings";

import { getClientSettings, updateClientSettings } from "../../hooks/useSettings";
import { requestThreadFolderName } from "./threadFolderNameDialogStore";
import { SIDEBAR_THREAD_PRIORITIES } from "./threadPriority";

function createSidebarThreadFolder(name: string): string {
  // Only needs to be unique among this device's folders.
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  void updateClientSettings({
    sidebarThreadFolders: [...getClientSettings().sidebarThreadFolders, { id, name }],
  });
  return id;
}

/** Asks for a name; null when the user cancels. */
export async function promptNewSidebarThreadFolder(): Promise<string | null> {
  const name = await requestThreadFolderName(null);
  return name === null ? null : createSidebarThreadFolder(name);
}

export function renameSidebarThreadFolder(id: string, name: string): void {
  void updateClientSettings({
    sidebarThreadFolders: getClientSettings().sidebarThreadFolders.map((folder) =>
      folder.id === id ? { id, name } : folder,
    ),
  });
}

/** The folder's threads go back to the loose list; the threads themselves are untouched. */
export function deleteSidebarThreadFolder(id: string): void {
  const settings = getClientSettings();
  void updateClientSettings({
    sidebarThreadFolders: settings.sidebarThreadFolders.filter((folder) => folder.id !== id),
    sidebarThreadFolderByKey: Object.fromEntries(
      Object.entries(settings.sidebarThreadFolderByKey).filter(([, folderId]) => folderId !== id),
    ),
  });
}

export function moveThreadToSidebarFolder(
  threadRef: ScopedThreadRef,
  folderId: string | null,
): void {
  const key = scopedThreadKey(threadRef);
  const current = getClientSettings().sidebarThreadFolderByKey;
  if ((current[key] ?? null) === folderId) return;
  const next = { ...current };
  if (folderId === null) delete next[key];
  else next[key] = folderId;
  void updateClientSettings({ sidebarThreadFolderByKey: next });
}

/** Archived and deleted threads leave the sidebar, so their device-local placement goes too. */
export function clearSidebarThreadPlacement(threadRef: ScopedThreadRef): void {
  const key = scopedThreadKey(threadRef);
  const settings = getClientSettings();
  if (
    settings.sidebarThreadPriorities[key] === undefined &&
    settings.sidebarThreadFolderByKey[key] === undefined
  ) {
    return;
  }
  const priorities = { ...settings.sidebarThreadPriorities };
  const folders = { ...settings.sidebarThreadFolderByKey };
  delete priorities[key];
  delete folders[key];
  void updateClientSettings({
    sidebarThreadPriorities: priorities,
    sidebarThreadFolderByKey: folders,
  });
}

/**
 * Every folder in order, empty ones included, with its threads sorted by priority and otherwise
 * in input order. Threads in no known folder are the rest.
 */
export function groupThreadsByFolder<T>(
  folders: readonly SidebarThreadFolder[],
  threads: readonly T[],
  folderIdOf: (thread: T) => string | undefined,
  priorityOf: (thread: T) => SidebarThreadPriority | undefined,
): {
  readonly groups: ReadonlyArray<{
    readonly folder: SidebarThreadFolder;
    readonly threads: readonly T[];
  }>;
  readonly rest: readonly T[];
} {
  const byFolder = new Map(folders.map((folder) => [folder.id, [] as T[]]));
  const rest: T[] = [];
  for (const thread of threads) {
    const folderId = folderIdOf(thread);
    const list = folderId === undefined ? undefined : byFolder.get(folderId);
    if (list === undefined) rest.push(thread);
    else list.push(thread);
  }
  const rank = (thread: T) => {
    const priority = priorityOf(thread);
    return priority === undefined
      ? SIDEBAR_THREAD_PRIORITIES.length
      : SIDEBAR_THREAD_PRIORITIES.indexOf(priority);
  };
  return {
    groups: folders.map((folder) => ({
      folder,
      threads: (byFolder.get(folder.id) ?? []).toSorted((a, b) => rank(a) - rank(b)),
    })),
    rest,
  };
}
