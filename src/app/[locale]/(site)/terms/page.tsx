import { getLocalizedContent } from "@/i18n/content";
import { ShellPage } from "@/components/layout/ShellPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { site } = getLocalizedContent(locale);
  return pageMetadata({
    locale,
    path: "/terms",
    title: site.pages.terms.title,
    description: site.pages.terms.description,
  });
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { site } = getLocalizedContent(locale);

  return (
    <ShellPage title={site.pages.terms.title} description={site.pages.terms.description}>
      <p className="shell-note">{site.pages.terms.note}</p>
    </ShellPage>
  );
}
