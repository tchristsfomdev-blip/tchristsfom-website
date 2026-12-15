import { notFound } from "next/navigation";

/** Unknown URLs only ever 404; nothing to prerender. */
export const instant = false;

/** Cache Components needs one sample param to build the route shell. */
export function generateStaticParams() {
  return [{ rest: ["404"] }];
}

/**
 * Catch-all for unknown URLs so they render the branded site 404
 * (with header, footer and links back) instead of Next's bare default page.
 */
export default async function CatchAllNotFound({
  params,
}: {
  params: Promise<{ locale: string; rest: string[] }>;
}) {
  // Reading params defers unknown paths to request time, like the [slug] routes.
  await params;
  notFound();
}
