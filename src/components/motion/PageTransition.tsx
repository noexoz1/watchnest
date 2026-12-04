import { ViewTransition } from "react";

// Wraps a page's content so moving to another page animates: the old page
// fades out quickly and the new one rises in (CSS: .page-exit / .page-enter in
// globals.css). Used in each page.tsx rather than the root layout, because the
// layout stays mounted across navigations, so its enter/exit would never run.
// `default="none"`: no animation for other updates, such as a list refresh.
// Navigating between two pages of the same kind (one film to another) keeps
// this component mounted; the details page fades its content itself (keyed).
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}
