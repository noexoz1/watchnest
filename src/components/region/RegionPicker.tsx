import { INTL_LOCALE } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { getVisitorRegion, regionName } from "@/lib/region";
import { getWatchRegions } from "@/lib/tmdb/tmdb";
import { RegionSelect } from "./RegionSelect";

/** The country selector with its data. Reads the request: render inside <Suspense>. */
export async function RegionPicker() {
  const [{ region, detected, chosen }, regions, locale] = await Promise.all([
    getVisitorRegion(),
    getWatchRegions(),
    getLocale(),
  ]);
  const countries = regions
    .map((code) => ({ code, name: regionName(code, locale) }))
    .sort((a, b) => a.name.localeCompare(b.name, INTL_LOCALE[locale]));
  return (
    <RegionSelect
      current={!chosen && detected ? "" : region}
      detectedName={detected && regionName(detected, locale)}
      countries={countries}
    />
  );
}
