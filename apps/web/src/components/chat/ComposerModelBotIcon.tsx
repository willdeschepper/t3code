import { BotIcon } from "lucide-react";

import { SharedTooltipTrigger } from "../ui/shared-tooltip";

/** The composer's model trigger shows only this icon; its usual label and effort stay hidden. */
export const COMPOSER_MODEL_BOT_TRIGGER_CLASS =
  "justify-center! [&>:not([data-composer-model-bot])]:hidden!";

/** The model and effort are still one hover away, and the trigger opens the usual picker. */
export function ComposerModelBotIcon(props: { readonly label: string }) {
  return (
    <SharedTooltipTrigger
      render={<span data-composer-model-bot className="flex items-center" />}
      label={props.label}
    >
      <BotIcon data-composer-control-icon className="size-4" aria-hidden="true" />
    </SharedTooltipTrigger>
  );
}
