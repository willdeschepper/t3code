import type { SidebarThreadPriority } from "@t3tools/contracts/settings";
import { msg, useMessages } from "gt-react";
import { CircleAlertIcon, LoaderCircleIcon } from "lucide-react";

import { useClientSettings } from "../../hooks/useSettings";
import { cn } from "../../lib/utils";
import { CollapsibleSectionHeader } from "../ui/collapsible-section-header";
import {
  SIDEBAR_NO_PRIORITY_LABEL,
  SIDEBAR_THREAD_PRIORITY_DOT_CLASS_NAMES,
  SIDEBAR_THREAD_PRIORITY_LABELS,
} from "./threadPriority";

const NEEDS_ATTENTION_LABEL = msg("Needs attention");
const WORKING_LABEL = msg("Working");

/** Flags work in a closed section: attention outranks running. */
export function SidebarHiddenWorkIndicator(props: {
  hiddenNeedsInput: boolean;
  hiddenWorking: boolean;
}) {
  const messages = useMessages();
  if (props.hiddenNeedsInput) {
    return (
      <CircleAlertIcon
        role="img"
        aria-label={messages(NEEDS_ATTENTION_LABEL)}
        className="size-3 shrink-0 text-warning"
      />
    );
  }
  if (props.hiddenWorking) {
    return (
      <LoaderCircleIcon
        role="img"
        aria-label={messages(WORKING_LABEL)}
        className="size-3 shrink-0 text-info"
      />
    );
  }
  return null;
}

/** "No priority" heads the reorderable Active list, so only priority sections close. */
export function SidebarPriorityHeader(
  props:
    | { priority: null; count: number }
    | {
        priority: SidebarThreadPriority;
        count: number;
        toggle: { expanded: boolean; onToggle: () => void };
        hiddenNeedsInput: boolean;
        hiddenWorking: boolean;
      },
) {
  const messages = useMessages();
  if (props.priority === null) {
    return (
      <li
        className="mx-0.5 flex h-8 list-none items-center gap-2 px-2 text-xs font-medium text-sidebar-muted-foreground"
        data-testid="sidebar-priority-header-none"
      >
        <span className="min-w-0 flex-1 truncate">{messages(SIDEBAR_NO_PRIORITY_LABEL)}</span>
        <span className="font-normal tabular-nums">{props.count}</span>
      </li>
    );
  }
  return (
    <li className="mx-0.5 list-none" data-testid={`sidebar-priority-header-${props.priority}`}>
      <CollapsibleSectionHeader
        data-sidebar-row={`priority:${props.priority}`}
        onClick={props.toggle.onToggle}
        expanded={props.toggle.expanded}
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
          <span
            aria-hidden
            className={cn(
              "size-2 shrink-0 rounded-full",
              SIDEBAR_THREAD_PRIORITY_DOT_CLASS_NAMES[props.priority],
            )}
          />
          <span className="min-w-0 truncate">
            {messages(SIDEBAR_THREAD_PRIORITY_LABELS[props.priority])}
          </span>
        </span>
      </CollapsibleSectionHeader>
    </li>
  );
}

/** Rows in a device-local folder sit indented behind a guide line. */
export function sidebarPlacementRowClassName(navigationParent: string | undefined) {
  return navigationParent?.startsWith("thread-folder:") === true
    ? "ml-2.5 border-l border-sidebar-border pl-1.5"
    : undefined;
}

/** Reads its own setting so a priority change re-renders only this row. */
export function SidebarThreadPriorityDot(props: { threadKey: string }) {
  const messages = useMessages();
  const priority = useClientSettings((settings) =>
    settings.boringSidebarEnabled ? undefined : settings.sidebarThreadPriorities[props.threadKey],
  );
  if (priority === undefined) return null;
  return (
    <span
      role="img"
      aria-label={messages(SIDEBAR_THREAD_PRIORITY_LABELS[priority])}
      className={cn(
        "size-2 shrink-0 rounded-full",
        SIDEBAR_THREAD_PRIORITY_DOT_CLASS_NAMES[priority],
      )}
    />
  );
}
