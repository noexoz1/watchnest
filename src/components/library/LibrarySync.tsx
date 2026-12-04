"use client";

import { useEffect } from "react";
import { libraryStore, useLibrary, type ListStatus } from "./library-store";

// Rendered by the header's user menu, which the server re-renders after login,
// logout and every list change, so the quick-add buttons always get the
// current list. Also holds the one live region that tells screen-reader users
// what a quick-add click did.
export function LibrarySync({ signedIn, items }: { signedIn: boolean; items: Record<string, ListStatus> }) {
  useEffect(() => {
    libraryStore.sync(signedIn, items);
  }, [signedIn, items]);

  const { announcement } = useLibrary();
  return (
    <p role="status" className="sr-only">
      {announcement}
    </p>
  );
}
