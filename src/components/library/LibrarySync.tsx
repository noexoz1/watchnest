"use client";

import { useEffect } from "react";
import { libraryStore, useLibrary, type ListStatus, type Mark } from "./library-store";

// Rendered by the header's user menu, which the server re-renders after login,
// logout and every change, so the posters and quick-add buttons always get the
// current list, ratings and likes. Also holds the one live region that tells screen-reader users
// what a quick-add click did.
export function LibrarySync({
  signedIn,
  items,
  marks,
}: {
  signedIn: boolean;
  items: Record<string, ListStatus>;
  marks: Record<string, Mark>;
}) {
  useEffect(() => {
    libraryStore.sync(signedIn, items, marks);
  }, [signedIn, items, marks]);

  const { announcement } = useLibrary();
  return (
    <p role="status" className="sr-only">
      {announcement}
    </p>
  );
}
