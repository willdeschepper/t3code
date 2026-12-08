import { create } from "zustand";

type Request = {
  /** Remounts the dialog per request, so a new request never inherits a typed name. */
  readonly id: number;
  /** Null names a new folder; otherwise the name being renamed. */
  readonly currentName: string | null;
  readonly resolve: (name: string | null) => void;
};

export const useThreadFolderNameRequest = create<{ request: Request | null }>(() => ({
  request: null,
}));

let nextRequestId = 0;

export function requestThreadFolderName(currentName: string | null): Promise<string | null> {
  useThreadFolderNameRequest.getState().request?.resolve(null);
  nextRequestId += 1;
  const id = nextRequestId;
  return new Promise((resolve) =>
    useThreadFolderNameRequest.setState({ request: { id, currentName, resolve } }),
  );
}

export function finishThreadFolderName(name: string | null) {
  const request = useThreadFolderNameRequest.getState().request;
  useThreadFolderNameRequest.setState({ request: null });
  request?.resolve(name);
}
