import { settlePromise } from "@t3tools/client-runtime/state/runtime";
import type { SidebarThreadFolder } from "@t3tools/contracts/settings";
import { useGT } from "gt-react";
import { FolderIcon, FolderOpenIcon } from "lucide-react";

import { contextMenuSourceOf } from "../../contextMenuSource";
import { readLocalApi } from "../../localApi";
import { CollapsibleSectionHeader } from "../ui/collapsible-section-header";
import { SidebarHiddenWorkIndicator } from "./SidebarPriority";
import { requestThreadFolderName } from "./threadFolderNameDialogStore";
import { deleteSidebarThreadFolder, renameSidebarThreadFolder } from "./threadFolders";

export function SidebarThreadFolderHeader(props: {
  folder: SidebarThreadFolder;
  count: number;
  collapsed: boolean;
  hiddenNeedsInput: boolean;
  hiddenWorking: boolean;
  onToggle: (folderId: string) => void;
  onDeleted: (folderId: string) => void;
}) {
  const gt = useGT();
  const Icon = props.collapsed ? FolderIcon : FolderOpenIcon;
  const { folder, onDeleted } = props;
  return (
    <li className="mx-0.5 list-none" data-testid={`sidebar-thread-folder-${folder.id}`}>
      <CollapsibleSectionHeader
        data-sidebar-row={`thread-folder:${folder.id}`}
        onClick={() => props.onToggle(folder.id)}
        onContextMenu={(event) => {
          event.preventDefault();
          const api = readLocalApi();
          if (!api) return;
          const position = { x: event.clientX, y: event.clientY };
          const source = contextMenuSourceOf(event);
          void (async () => {
            const clicked = await settlePromise(() =>
              api.contextMenu.show(
                [
                  { id: "rename", label: gt`Rename folder`, icon: "pencil" },
                  { id: "delete", label: gt`Delete folder`, icon: "trash", destructive: true },
                ],
                position,
                source,
              ),
            );
            if (clicked._tag === "Failure") return;
            if (clicked.value === "rename") {
              const name = await requestThreadFolderName(folder.name);
              if (name !== null) renameSidebarThreadFolder(folder.id, name);
            } else if (clicked.value === "delete") {
              deleteSidebarThreadFolder(folder.id);
              onDeleted(folder.id);
            }
          })();
        }}
        expanded={!props.collapsed}
        accessory={
          <span className="flex items-center gap-1.5">
            <SidebarHiddenWorkIndicator
              hiddenNeedsInput={props.hiddenNeedsInput}
              hiddenWorking={props.hiddenWorking}
            />
            <span className="font-normal tabular-nums">{props.count}</span>
          </span>
        }
      >
        <span className="flex min-w-0 items-center gap-2">
          <Icon aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0 truncate">{folder.name}</span>
        </span>
      </CollapsibleSectionHeader>
    </li>
  );
}
