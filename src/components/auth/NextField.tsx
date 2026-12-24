"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

// Sends the "?next=" address along with the form. The server action checks it
// (see safeNextPath) before redirecting there.
export function NextField() {
  // Suspense, because the URL isn't known when the page is prerendered.
  return (
    <Suspense fallback={null}>
      <Field />
    </Suspense>
  );
}

function Field() {
  const next = useSearchParams().get("next");
  return next ? <input type="hidden" name="next" value={next} /> : null;
}
