import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { defaultLocale, locales } from "@/i18n/config";

type Messages = { [key: string]: string | Messages };

const flattenKeys = (messages: Messages, prefix = ""): string[] =>
  Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "string" ? [prefix + key] : flattenKeys(value, `${prefix}${key}.`)
  );

const readKeys = (locale: string): string[] =>
  flattenKeys(JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")));

const SOURCE_FOLDERS = ["app", "components", "context", "demo", "hooks", "services"];

const TRANSLATOR = /(\w+) = (?:await )?(?:use|get)Translations\((?:"([^"]*)")?\)/g;
const FULL_KEY = /(?:messageKey=|(?:getTranslation|showProgress|SwapFailedError)\(\s*)"([^"]+)"/g;

/** Every key written out as a literal, with the namespace of the translator that reads it. */
const findUsedKeys = (source: string): string[] => {
  const namespacedKeys = [...source.matchAll(TRANSLATOR)].flatMap(([, name, namespace]) =>
    [...source.matchAll(new RegExp(`\\b${name}\\(\\s*"([^"]+)"`, "g"))].map(([, key]) =>
      namespace ? `${namespace}.${key}` : key
    )
  );

  return [...namespacedKeys, ...[...source.matchAll(FULL_KEY)].map(([, key]) => key)];
};

describe("translation messages", () => {
  const defaultKeys = readKeys(defaultLocale);

  it.each(locales)("%s has the same keys as the default language", (locale) => {
    expect(readKeys(locale).sort()).toEqual([...defaultKeys].sort());
  });

  it("has a message for every key used in the code", () => {
    const sources = SOURCE_FOLDERS.flatMap((folder) =>
      readdirSync(folder, { recursive: true, encoding: "utf8" })
        .filter((path) => /\.tsx?$/.test(path) && !path.includes("__tests__"))
        .map((path) => readFileSync(join(folder, path), "utf8"))
    );
    const usedKeys = sources.flatMap(findUsedKeys);

    expect(usedKeys.length).toBeGreaterThan(100);
    expect(usedKeys.filter((key) => !defaultKeys.includes(key))).toEqual([]);
  });

  it("describes every page in the navigation menu", () => {
    // These keys are built at runtime, so the test above cannot see them.
    const pages = ["home", "swap", "send", "blog", "about"];

    expect(defaultKeys).toEqual(expect.arrayContaining(pages.map((page) => `nav.${page}Desc`)));
  });
});
