import type { Locale } from "./config";
import { pagesEn } from "./pages.en";
import { pagesTr } from "./pages.tr";
import { uiEn } from "./ui.en";
import { uiTr } from "./ui.tr";

// All text for server code. Client Components use useText(), which carries only
// the ui.* half, so page texts don't add to the JavaScript visitors download.
const TEXT = { en: { ...uiEn, ...pagesEn }, tr: { ...uiTr, ...pagesTr } };

export type Text = (typeof TEXT)["en"];

export function textFor(locale: Locale): Text {
  return TEXT[locale];
}
