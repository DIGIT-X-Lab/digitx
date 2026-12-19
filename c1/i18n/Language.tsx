import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import de from "./de.json";
import fr from "./fr.json";
import ta from "./ta.json";

const languages = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  ta: "தமிழ்",
} as const;
type Code = keyof typeof languages;
const catalogues: Record<Code, Record<string, string>> = { en: {}, de, fr, ta };
const dateFormats = { en: "en-GB", de: "de-DE", fr: "fr-FR", ta: "ta-IN" };
const storageKey = "digitx.c1.language";
const query = new URLSearchParams(location.search).get("lang");
const supported = (code: string | null): code is Code =>
  !!code && Object.prototype.hasOwnProperty.call(languages, code);
const publicSite = document.documentElement.hasAttribute("data-site");
const enabled = publicSite || import.meta.env.VITE_C1_LANGUAGES === "1" || supported(query);

function initialLanguage(): Code {
  if (supported(query)) return query;
  if (enabled) {
    try {
      const last = localStorage.getItem(storageKey);
      if (supported(last)) return last;
    } catch {
      /* Local previews can run without storage access. */
    }
  }
  return "en";
}

const Context = createContext<{
  language: Code;
  locale: string;
  enabled: boolean;
  change: (code: Code) => void;
  t: (original: string, key?: string) => string;
}>({
  language: "en",
  locale: "en-GB",
  enabled: false,
  change: () => {},
  t: (s) => s,
});
export const useLanguage = () => useContext(Context);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Reflow above the reader can move a profile by an entire viewport.
  // Capture an element, not a document scroll offset, before changing copy.
  const anchor = useRef<{ node: Element; top: number } | null>(null);
  const [language, setLanguage] = useState(initialLanguage);
  const t = (original: string, key = original) => {
    if (language === "en" || !original) return original;
    const translation = catalogues[language][key];
    if (!translation) console.warn("Missing translation", language, key);
    return translation ?? original;
  };
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    if (!enabled) return;
    document.documentElement.dataset.multilingual = "";
    if (!publicSite) {
      const title = "DIGITX Lab · C1 Preview";
      document.title = catalogues[language][title] ?? title;
    }
    // A detail page can point back to a history entry in the old language.
    // Keep the new choice on the URL when reading previous chapters.
    function syncAddress() {
      const url = new URL(location.href);
      if (url.searchParams.get("lang") === language) return;
      if (publicSite && language === "en" && !url.searchParams.has("lang")) return;
      url.searchParams.set("lang", language);
      try {
        history.replaceState(history.state, "", url);
      } catch {
        // File URLs can disallow changes to the query string.
      }
    }
    syncAddress();
    window.addEventListener("popstate", syncAddress);
    const previous = anchor.current;
    anchor.current = null;
    if (previous?.node.isConnected) {
      const shift = previous.node.getBoundingClientRect().top - previous.top;
      if (Math.abs(shift) > 1)
        window.scrollBy({ top: shift, behavior: "instant" });
    }
    return () => window.removeEventListener("popstate", syncAddress);
  }, [language]);
  function change(next: Code) {
    if (!enabled || next === language) return;
    const header =
      document.querySelector("#home > header")?.getBoundingClientRect()
        .bottom ?? 0;
    const anchors = document.querySelectorAll(
      "main > section,.rbar,.area-text > div,.stacked .profile-card,.tool.row,.paper,.person,.project,.group,.closing,.openings",
    );
    for (const node of anchors) {
      const rect = node.getBoundingClientRect();
      if (rect.height && rect.top <= header + 28 && rect.bottom > header) {
        anchor.current = { node, top: rect.top };
      }
    }
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* Storage is optional. */
    }
    setLanguage(next);
  }
  return (
    <Context.Provider
      value={{ language, locale: dateFormats[language], enabled, change, t }}
    >
      {children}
    </Context.Provider>
  );
}

export function LanguagePicker({ onSelect }: { onSelect: () => void }) {
  const { language, enabled, change, t } = useLanguage();
  if (!enabled) return null;
  return (
    <div className="language-picker" role="group" aria-label={t("Language")}>
      {(Object.keys(languages) as Code[]).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={language === code}
          onClick={() => {
            change(code);
            onSelect();
          }}
        >
          {languages[code]}
        </button>
      ))}
    </div>
  );
}
