// Renders schema.org structured data so search engines understand the page
// (e.g. that it describes a movie with a director and cast).
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Escaping "<" stops text from TMDB (titles, overviews) from closing the
      // script tag early and injecting HTML (XSS).
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
