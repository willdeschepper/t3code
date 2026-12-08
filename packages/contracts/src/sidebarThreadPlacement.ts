import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

export const SidebarThreadPriority = Schema.Literals(["high", "medium", "waiting", "low"]);
export type SidebarThreadPriority = typeof SidebarThreadPriority.Type;

export const SidebarThreadFolder = Schema.Struct({ id: Schema.String, name: Schema.String });
export type SidebarThreadFolder = typeof SidebarThreadFolder.Type;

/** Device-local sidebar placement, spread into `ClientSettingsSchema`. */
export const SidebarThreadPlacementSettingsFields = {
  // Device-local priority per scoped thread key (environmentId:threadId).
  sidebarThreadPriorities: Schema.Record(Schema.String, SidebarThreadPriority).pipe(
    Schema.withDecodingDefault(Effect.succeed({})),
  ),
  // Device-local folders, in sidebar order, and each scoped thread key's folder id.
  sidebarThreadFolders: Schema.Array(SidebarThreadFolder).pipe(
    Schema.withDecodingDefault(Effect.succeed([])),
  ),
  sidebarThreadFolderByKey: Schema.Record(Schema.String, Schema.String).pipe(
    Schema.withDecodingDefault(Effect.succeed({})),
  ),
};

/** Spread into `ClientSettingsPatch`. */
export const SidebarThreadPlacementSettingsPatchFields = {
  sidebarThreadPriorities: Schema.optionalKey(Schema.Record(Schema.String, SidebarThreadPriority)),
  sidebarThreadFolders: Schema.optionalKey(Schema.Array(SidebarThreadFolder)),
  sidebarThreadFolderByKey: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)),
};
