import { Suspense } from "react";
import { PosterWall } from "@/components/home/PosterWall";
import { PageTransition } from "@/components/motion/PageTransition";
import { getText } from "@/lib/i18n/server";

// The frame around logging in, signing up and choosing a nick: a wall of this
// week's posters on one side, the form on the other. On phones and tablets the
// wall lies darkened behind the form instead.
export async function AuthShell({
  step,
  heading,
  text,
  children,
}: {
  step?: React.ReactNode;
  heading: string;
  text: string;
  children: React.ReactNode;
}) {
  const { authArt } = await getText();
  return (
    <PageTransition>
      <div className="auth-shell relative isolate grid flex-1 lg:grid-cols-[1.15fr_1fr]">
        <div className="auth-art absolute inset-0 -z-10 overflow-hidden lg:relative lg:z-0">
          {/* Decorative, so it's hidden from screen readers. */}
          <div aria-hidden className="absolute inset-0">
            <Suspense fallback={null}>
              <PosterWall />
            </Suspense>
          </div>
          <div aria-hidden className="auth-shade absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 hidden p-10 lg:block xl:p-14">
            <p className="font-display text-6xl leading-[0.95] tracking-wide xl:text-7xl">
              {authArt.title} <span className="block text-accent-text">{authArt.accent}</span>
            </p>
            <p className="mt-4 max-w-md text-subtle">{authArt.text}</p>
          </div>
        </div>

        <div className="flex items-center justify-center px-4 py-10 sm:py-16 lg:px-10">
          <div className="w-full max-w-md rounded-2xl border border-line bg-background/90 p-6 backdrop-blur-sm sm:p-8 lg:border-transparent lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            {step && <div className="mb-3 text-sm font-medium text-accent-text">{step}</div>}
            <h1 className="font-display text-5xl leading-none tracking-wide">{heading}</h1>
            <p className="mb-8 mt-3 text-sm text-muted">{text}</p>
            {children}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
