import Form from "next/form";

// A plain GET form to /search: works without JavaScript, and Next's <Form>
// turns it into a client-side navigation when JavaScript is available.
export function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <Form action="/search" role="search" className="w-full">
      <label htmlFor="site-search" className="sr-only">
        Search movies and series
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Search movies and series…"
        autoComplete="off"
        className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus/40"
      />
    </Form>
  );
}
