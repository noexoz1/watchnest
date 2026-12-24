import { notFound } from "next/navigation";

// Any address that no other page matches: shows not-found.tsx in the right language.
export default function UnknownPage() {
  notFound();
}
