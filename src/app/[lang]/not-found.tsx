import Link from "@/components/i18n/Link";
import { PageTransition } from "@/components/motion/PageTransition";
import { getText } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getText();
  return (
    <PageTransition>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <p className="text-sm font-medium text-accent-text">404</p>
        <h1 className="mt-2 text-3xl font-semibold">{t.notFound.title}</h1>
        <p className="mt-3 text-muted">
          {t.notFound.text}
        </p>
        <Link
          href="/"
          className="mt-8 rounded-md bg-accent px-5 py-3 font-medium text-on-accent hover:bg-accent-hover"
        >
          {t.notFound.home}
        </Link>
      </div>
    </PageTransition>
  );
}
