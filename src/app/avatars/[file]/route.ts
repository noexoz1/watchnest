import { connection } from "next/server";
import { db } from "@/lib/db";

// Serves profile photos: /avatars/<photo id>.webp. Public, because photos are
// shown next to public reviews.
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  await connection();
  const id = /^([\w-]{22})\.webp$/.exec((await params).file)?.[1];
  const photo = id ? await db.profilePhoto.findUnique({ where: { id }, select: { data: true } }) : null;
  if (!photo) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  return new Response(photo.data, {
    headers: {
      "Content-Type": "image/webp",
      // A new photo gets a new address, so browsers can keep this one. "private":
      // servers in between don't, so a removed photo is really gone from the site.
      "Cache-Control": "private, max-age=604800, immutable",
    },
  });
}
