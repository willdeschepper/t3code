import { T, useGT } from "gt-react";
import { useEffect, useState } from "react";

import { Button } from "../ui/button";
import {
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { finishThreadFolderName, useThreadFolderNameRequest } from "./threadFolderNameDialogStore";

function ThreadFolderNameDialog(props: { currentName: string | null }) {
  const gt = useGT();
  const [name, setName] = useState(props.currentName ?? "");
  const trimmed = name.trim();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) finishThreadFolderName(null);
      }}
    >
      <DialogPopup className="sm:max-w-sm">
        <form
          className="flex min-h-0 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            if (trimmed !== "") finishThreadFolderName(trimmed);
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {props.currentName === null ? <T>New folder</T> : <T>Rename folder</T>}
            </DialogTitle>
          </DialogHeader>
          <DialogPanel>
            <Input
              autoFocus
              aria-label={gt`Folder name`}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </DialogPanel>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => finishThreadFolderName(null)}>
              <T>Cancel</T>
            </Button>
            <Button type="submit" disabled={trimmed === ""}>
              {props.currentName === null ? gt`Create` : gt`Rename`}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}

export function ThreadFolderNameDialogHost() {
  const request = useThreadFolderNameRequest((state) => state.request);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- resolves any pending folder name request with null when the host unmounts
  useEffect(() => () => finishThreadFolderName(null), []);
  if (!request) return null;
  return <ThreadFolderNameDialog key={request.id} currentName={request.currentName} />;
}
