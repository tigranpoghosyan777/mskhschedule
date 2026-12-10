import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import hy from "@/locales/hy.json";
import en from "@/locales/en.json";
import ru from "@/locales/ru.json";

export const LANGS = ["hy", "en", "ru"] as const;
export type Lang = (typeof LANGS)[number];

// Always starts in Armenian (so server and browser render the same); the saved choice is applied in Shell after loading.
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: { hy: { translation: hy }, en: { translation: en }, ru: { translation: ru } },
    lng: "hy",
    fallbackLng: "hy",
    interpolation: { escapeValue: false },
  });
}

export default i18n;
