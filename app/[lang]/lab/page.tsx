import { permanentRedirect } from "next/navigation";

// Browsers carry the old fragment through this redirect. The homepage
// upgrades recognized bookmarks to their canonical paths after hydration.
export default async function LegacyLab({ params }: PageProps<"/[lang]/lab">) {
  const { lang } = await params;
  permanentRedirect(`/${lang}`);
}
