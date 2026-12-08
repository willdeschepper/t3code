import type { ContextMenuItem } from "@t3tools/contracts/ipc";
import type { SidebarThreadFolder, SidebarThreadPriority } from "@t3tools/contracts/settings";
import { msg } from "gt-react";

import type { MessageResolver } from "../../i18n/messages";
import {
  SIDEBAR_NO_PRIORITY_LABEL,
  SIDEBAR_THREAD_PRIORITIES,
  SIDEBAR_THREAD_PRIORITY_LABELS,
} from "./threadPriority";

export type SidebarPlacementMenuId =
  | "priority"
  | `priority:${SidebarThreadPriority | "none"}`
  | "folder"
  | `folder:${string}`;

/** A thread's device-local sidebar placement; the menus are hidden when it is undefined. */
export interface SidebarPlacementMenuState {
  readonly priority: SidebarThreadPriority | null;
  readonly folders: ReadonlyArray<SidebarThreadFolder>;
  readonly currentFolderId: string | null;
}

/** Device-local, so read-only clients may use it too. */
export function isSidebarPlacementMenuId(id: string): id is SidebarPlacementMenuId {
  return id.startsWith("priority") || id.startsWith("folder");
}

export function buildSidebarPlacementMenuItems(
  state: SidebarPlacementMenuState | undefined,
  resolve: MessageResolver,
): Array<ContextMenuItem<SidebarPlacementMenuId>> {
  if (state === undefined) return [];
  return [
    {
      id: "priority",
      label: resolve(msg({ context: "submenu to set a thread's priority" })`Priority`),
      icon: "flag",
      children: [
        ...SIDEBAR_THREAD_PRIORITIES.map((priority) => ({
          id: `priority:${priority}` as const,
          label: resolve(SIDEBAR_THREAD_PRIORITY_LABELS[priority]),
          checked: state.priority === priority,
        })),
        {
          id: "priority:none",
          label: resolve(SIDEBAR_NO_PRIORITY_LABEL),
          checked: state.priority === null,
          separatorBefore: true,
        },
      ],
    },
    {
      id: "folder",
      label: resolve(
        msg({ context: "submenu to put a thread in a sidebar folder" })`Move to folder`,
      ),
      icon: "folder",
      children: [
        ...state.folders.map((folder) => ({
          id: `folder:${folder.id}` as const,
          label: folder.name,
          checked: state.currentFolderId === folder.id,
        })),
        {
          id: "folder:new",
          label: resolve(msg("New folder…")),
          separatorBefore: state.folders.length > 0,
        },
        ...(state.currentFolderId === null
          ? []
          : [{ id: "folder:none" as const, label: resolve(msg("Remove from folder")) }]),
      ],
    },
  ];
}
