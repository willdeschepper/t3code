import { BotIcon } from "lucide-react";

import { SharedTooltipTrigger } from "../ui/shared-tooltip";

/** In a side chat pane the model trigger shows only this icon; the main chat keeps its label. */
export const COMPOSER_MODEL_BOT_TRIGGER_CLASS =
  "in-data-side-chat-pane:justify-center! in-data-side-chat-pane:[&>:not([data-composer-model-bot])]:hidden!";

/** The model and effort are still one hover away, and the trigger opens the usual picker. */
export function ComposerModelBotIcon(props: { readonly label: string }) {
  return (
    <SharedTooltipTrigger
      render={
        <span data-composer-model-bot className="hidden items-center in-data-side-chat-pane:flex" />
      }
      label={props.label}
    >
      <BotIcon data-composer-control-icon className="size-4" aria-hidden="true" />
    </SharedTooltipTrigger>
  );
}
