"use client";

import Link from "next/link";
import { useState } from "react";

// A Link that fetches the full page (including its cached TMDB data) as soon as
// the user shows intent: hovering, focusing with the keyboard or touching it.
//
// Why: the poster morph only plays if the details page can render in the same
// step as the click; if it shows its loading skeleton first, there is nothing
// to morph into. Prefetching every card with prefetch={true} would make one
// server request per card (54 on the home page), so it waits for intent, as
// the Next.js prefetching guide recommends for grids. Before that, 'auto'
// keeps the shared page shell prefetched. Prefetching only runs in production.
export function IntentLink(props: React.ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  const show = () => setIntent(true);

  return (
    <Link
      {...props}
      prefetch={intent ? true : "auto"}
      onMouseEnter={show}
      onFocus={show}
      onTouchStart={show}
    />
  );
}
