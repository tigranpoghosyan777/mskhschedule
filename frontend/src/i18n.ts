import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import hy from "./locales/hy.json";
import en from "./locales/en.json";
import ru from "./locales/ru.json";

export const LANGS = ["hy", "en", "ru"] as const;
export type Lang = (typeof LANGS)[number];

const saved = localStorage.getItem("lang");
const initial: Lang = LANGS.includes(saved as Lang) ? (saved as Lang) : "hy"; // Armenian by default

i18n.use(initReactI18next).init({
  resources: { hy: { translation: hy }, en: { translation: en }, ru: { translation: ru } },
  lng: initial,
  fallbackLng: "hy",
  interpolation: { escapeValue: false },
});

document.documentElement.lang = initial;
i18n.on("languageChanged", (l) => {
  localStorage.setItem("lang", l);
  document.documentElement.lang = l;
});

export default i18n;
