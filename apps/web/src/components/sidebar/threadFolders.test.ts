import type { SidebarThreadPriority } from "@t3tools/contracts/settings";
import { describe, expect, it } from "vite-plus/test";

import { groupThreadsByFolder } from "./threadFolders";
import { groupThreadsByPriority } from "./threadPriority";

type Row = { id: string; folder?: string; priority?: SidebarThreadPriority };

const folderOf = (row: Row) => row.folder;
const priorityOf = (row: Row) => row.priority;
const ids = (rows: readonly Row[]) => rows.map((row) => row.id);

describe("groupThreadsByFolder", () => {
  it("takes threads out of priority sections and orders them by priority, ties in input order", () => {
    const rows: Row[] = [
      { id: "low", folder: "a", priority: "low" },
      { id: "none-1", folder: "a" },
      { id: "high-1", folder: "a", priority: "high" },
      { id: "loose-high", priority: "high" },
      { id: "waiting", folder: "a", priority: "waiting" },
      { id: "high-2", folder: "a", priority: "high" },
      { id: "medium", folder: "a", priority: "medium" },
      { id: "none-2", folder: "a" },
    ];
    const { groups, rest } = groupThreadsByFolder(
      [{ id: "a", name: "A" }],
      rows,
      folderOf,
      priorityOf,
    );
    expect(ids(groups[0]!.threads)).toEqual([
      "high-1",
      "high-2",
      "medium",
      "waiting",
      "low",
      "none-1",
      "none-2",
    ]);
    expect(ids(rest)).toEqual(["loose-high"]);
  });

  it("keeps empty folders in order and sends threads of a deleted folder to the rest", () => {
    const { groups, rest } = groupThreadsByFolder(
      [
        { id: "empty", name: "Empty" },
        { id: "full", name: "Full" },
      ],
      [{ id: "in-full", folder: "full" }, { id: "orphan", folder: "deleted" }, { id: "loose" }],
      folderOf,
      priorityOf,
    );
    expect(groups.map((group) => [group.folder.id, ids(group.threads)])).toEqual([
      ["empty", []],
      ["full", ["in-full"]],
    ]);
    expect(ids(rest)).toEqual(["orphan", "loose"]);
  });
});

describe("groupThreadsByPriority", () => {
  it("lists only non-empty sections in priority order, keeping input order inside each", () => {
    const { groups, rest } = groupThreadsByPriority(
      [
        { id: "low-1", priority: "low" },
        { id: "none" },
        { id: "high-1", priority: "high" },
        { id: "low-2", priority: "low" },
        { id: "high-2", priority: "high" },
      ] satisfies Row[],
      priorityOf,
    );
    expect(groups.map((group) => [group.priority, ids(group.threads)])).toEqual([
      ["high", ["high-1", "high-2"]],
      ["low", ["low-1", "low-2"]],
    ]);
    expect(ids(rest)).toEqual(["none"]);
  });
});
