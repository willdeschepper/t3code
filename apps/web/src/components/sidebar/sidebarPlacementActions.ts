import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { getMessages, msg } from "gt-react";

import type { useThreadActions } from "../../hooks/useThreadActions";
import { getClientSettings, useClientSettings } from "../../hooks/useSettings";
import { stackedThreadToast, toastManager } from "../ui/toast";
import type { SidebarPlacementMenuState } from "./sidebarPlacementMenu";
import { moveThreadToSidebarFolder, promptNewSidebarThreadFolder } from "./threadFolders";
import { SIDEBAR_THREAD_PRIORITIES, setSidebarThreadPriority } from "./threadPriority";

type PlacementSettings = Pick<
  ReturnType<typeof getClientSettings>,
  | "boringSidebarEnabled"
  | "sidebarThreadPriorities"
  | "sidebarThreadFolders"
  | "sidebarThreadFolderByKey"
>;

function placementMenuState(
  settings: PlacementSettings,
  threadRef: ScopedThreadRef,
): SidebarPlacementMenuState | undefined {
  if (settings.boringSidebarEnabled) return undefined;
  const key = scopedThreadKey(threadRef);
  return {
    priority: settings.sidebarThreadPriorities[key] ?? null,
    folders: settings.sidebarThreadFolders,
    currentFolderId: settings.sidebarThreadFolderByKey[key] ?? null,
  };
}

/** For menus built when they open. */
export function readSidebarPlacementMenuState(threadRef: ScopedThreadRef) {
  return placementMenuState(getClientSettings(), threadRef);
}

/** Subscribed, for menus built while rendering (the command palette). */
export function useSidebarPlacementMenuState() {
  const boringSidebarEnabled = useClientSettings((s) => s.boringSidebarEnabled);
  const sidebarThreadPriorities = useClientSettings((s) => s.sidebarThreadPriorities);
  const sidebarThreadFolders = useClientSettings((s) => s.sidebarThreadFolders);
  const sidebarThreadFolderByKey = useClientSettings((s) => s.sidebarThreadFolderByKey);
  return (threadRef: ScopedThreadRef) =>
    placementMenuState(
      {
        boringSidebarEnabled,
        sidebarThreadPriorities,
        sidebarThreadFolders,
        sidebarThreadFolderByKey,
      },
      threadRef,
    );
}

/** Runs a priority or folder menu action; false when the action is someone else's. */
export async function runSidebarPlacementAction(
  action: string,
  input: {
    readonly threadRef: ScopedThreadRef;
    readonly pinned: boolean;
    /** Whether this client may unpin the thread. */
    readonly canUnpin: boolean;
    readonly unpinThread: ReturnType<typeof useThreadActions>["unpinThread"];
  },
): Promise<boolean> {
  const { threadRef } = input;
  if (action.startsWith("priority:")) {
    const priority = action.slice("priority:".length);
    setSidebarThreadPriority(
      threadRef,
      SIDEBAR_THREAD_PRIORITIES.find((candidate) => candidate === priority) ?? null,
    );
    return true;
  }
  if (!action.startsWith("folder:")) return false;
  const target = action.slice("folder:".length);
  const folderId =
    target === "none" ? null : target === "new" ? await promptNewSidebarThreadFolder() : target;
  if (target === "new" && folderId === null) return true;
  moveThreadToSidebarFolder(threadRef, folderId);
  // A folder replaces the pin, so the thread lands in the folder it was moved to.
  if (folderId !== null && input.pinned && input.canUnpin) {
    const result = await input.unpinThread(threadRef);
    if (result._tag === "Failure" && !isAtomCommandInterrupted(result)) {
      const m = await getMessages();
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: m(msg("Failed to unpin thread")),
          description:
            thrownErrorMessage(squashAtomCommandFailure(result), m) ?? m(msg("An error occurred.")),
        }),
      );
    }
  }
  return true;
}
