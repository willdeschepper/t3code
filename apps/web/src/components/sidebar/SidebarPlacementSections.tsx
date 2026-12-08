import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import type { ReactNode } from "react";

import { SidebarPriorityHeader } from "./SidebarPriority";
import { SidebarThreadFolderHeader } from "./SidebarThreadFolderHeader";
import type { SidebarPlacementSections } from "./sidebarThreadPlacement";

/**
 * The priority sections and folders, then the "No priority" header over the loose Active rows.
 * They go outside the sortable items, so drops and reorders never index them.
 */
export function renderSidebarPlacementSections(
  sections: SidebarPlacementSections,
  looseThreadCount: number,
  renderRow: (thread: EnvironmentThreadShell, sectionRow: string) => ReactNode,
): ReactNode[] {
  const items: ReactNode[] = [];
  for (const group of sections.priorityGroups) {
    items.push(
      <SidebarPriorityHeader
        key={`priority-header:${group.priority}`}
        priority={group.priority}
        count={group.count}
        toggle={{
          expanded: !group.collapsed,
          onToggle: () => sections.togglePriority(group.priority),
        }}
        hiddenNeedsInput={group.hiddenNeedsInput}
        hiddenWorking={group.hiddenWorking}
      />,
    );
    for (const thread of group.threads) {
      items.push(renderRow(thread, `priority:${group.priority}`));
    }
  }
  for (const group of sections.folderGroups) {
    items.push(
      <SidebarThreadFolderHeader
        key={`thread-folder:${group.folder.id}`}
        folder={group.folder}
        count={group.count}
        collapsed={group.collapsed}
        hiddenNeedsInput={group.hiddenNeedsInput}
        hiddenWorking={group.hiddenWorking}
        onToggle={sections.toggleFolder}
        onDeleted={sections.forgetFolder}
      />,
    );
    for (const thread of group.threads) {
      items.push(renderRow(thread, `thread-folder:${group.folder.id}`));
    }
  }
  if (sections.priorityGroups.length + sections.folderGroups.length > 0 && looseThreadCount > 0) {
    items.push(
      <SidebarPriorityHeader key="priority-header:none" priority={null} count={looseThreadCount} />,
    );
  }
  return items;
}
