import Form from "next/form";
import { localePath } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";

// A plain GET form to /search: works without JavaScript, and Next's <Form>
// turns it into a client-side navigation when JavaScript is available.
export async function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  const [locale, t] = await Promise.all([getLocale(), getText()]);
  return (
    <Form action={localePath("/search", locale)} role="search" className="w-full">
      <label htmlFor="site-search" className="sr-only">
        {t.nav.searchLabel}
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={t.nav.searchPlaceholder}
        autoComplete="off"
        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus/40"
      />
    </Form>
  );
}
