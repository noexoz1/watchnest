import Image from "next/image";
import { Suspense } from "react";
import type { MediaType, WatchProvider, WatchProviders } from "@/lib/tmdb/types";
import { tmdbImage } from "@/lib/tmdb/urls";
import { NotAvailable, ReleaseInfo } from "./ReleaseInfo";

const REGION_NAMES: Record<string, string> = { TR: "Turkey" };

// Streaming, rental and purchase options in one country. TMDB gets this data
// from JustWatch, and its terms require crediting JustWatch wherever it is shown.
// Titles not out yet, or just out in cinemas, get a release box first (ReleaseInfo).
export function WhereToWatch({
  providers,
  mediaType,
  releaseDate,
}: {
  providers: WatchProviders | null;
  mediaType: MediaType;
  releaseDate: string | null;
}) {
  const region = REGION_NAMES[providers?.region ?? ""] ?? providers?.region;

  return (
    <section aria-labelledby="watch-heading" className="max-w-xl">
      <h2 id="watch-heading" className="mb-3 font-semibold">
        Where to watch{region ? ` in ${region}` : ""}
      </h2>
      <Suspense fallback={providers ? null : <NotAvailable />}>
        <ReleaseInfo mediaType={mediaType} releaseDate={releaseDate} hasProviders={providers !== null} />
      </Suspense>
      {providers && (
        <>
          <div className="flex flex-col gap-3">
            <ProviderGroup label="Stream" list={providers.stream} />
            <ProviderGroup label="Rent" list={providers.rent} />
            <ProviderGroup label="Buy" list={providers.buy} />
          </div>
          <p className="mt-3 text-xs text-muted">
            <a
              href={providers.link}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              See all options on TMDB
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            {" · "}Data from{" "}
            <a
              href="https://www.justwatch.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              JustWatch
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </>
      )}
    </section>
  );
}

function ProviderGroup({ label, list }: { label: string; list: WatchProvider[] }) {
  if (list.length === 0) return null;
  return (
    <div className="flex items-center gap-3">
      <span className="w-14 shrink-0 text-sm text-muted">{label}</span>
      <ul className="flex flex-wrap gap-2" aria-label={label}>
        {list.map((provider) => {
          const logo = tmdbImage(provider.logoPath, "w92");
          return (
            <li key={provider.id} title={provider.name}>
              {logo ? (
                <Image src={logo} alt={provider.name} width={40} height={40} className="rounded-lg" />
              ) : (
                <span className="flex h-10 items-center rounded-lg bg-surface-2 px-2 text-xs">{provider.name}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
