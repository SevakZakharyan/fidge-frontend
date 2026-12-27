// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";

import LanguageSettings from "@/app/_settings/LanguageSettings";
import englishMessages from "@/messages/en.json";

const renderWithLocale = (locale: string) =>
  render(
    <NextIntlClientProvider locale={locale} messages={englishMessages}>
      <LanguageSettings onSelectLanguage={() => {}} />
    </NextIntlClientProvider>
  );

describe("LanguageSettings", () => {
  it.each([
    ["fr", "Français"],
    ["pt", "English"],
  ])("for locale %s shows %s", (locale, languageName) => {
    renderWithLocale(locale);

    expect(screen.getByText(languageName)).toBeInTheDocument();
    expect(screen.getByAltText(`language ${languageName}`)).toBeInTheDocument();
  });
});
