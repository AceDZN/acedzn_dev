import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { getDictionary } from "@/lib/dictionary";
import { createTranslator } from "@/lib/i18n";

export default async function ClassicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang as "en" | "he");
  const t = createTranslator(dict);

  return (
    <>
      <Header
        lang={lang}
        wordmark={t("hero.wordmark")}
        translations={{
          about: t("nav.about"),
          work: t("nav.work"),
          ideas: t("nav.ideas"),
          cv: t("nav.cv"),
          contact: t("nav.contact"),
        }}
      />
      <main className="flex-grow">{children}</main>
      <Footer
        lang={lang}
        translations={{
          profileBlurb: t("footer.profileBlurb"),
          getInTouch: t("footer.getInTouch"),
          elsewhere: t("footer.elsewhere"),
          tagline: t("footer.tagline"),
          rights: t("footer.rights"),
          contactEmail: t("contact.email"),
          contactCity: t("contact.city"),
          linkedin: "LinkedIn",
        }}
      />
    </>
  );
}
