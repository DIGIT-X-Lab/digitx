import { useRef, useEffect } from "react";
import { useLanguage } from "./Language";
import { approachFilm } from "../assets";
import styles from "./subtitles.css?inline";

// Both the hosted film and the offline srcdoc expose the active chapter.
// Follow its timing, including seeks and reduced motion. Leave the original
// scientific graphics, illustrative records and measurements intact.
export function Film() {
  const { language, t } = useLanguage();
  const watcher = useRef();
  useEffect(() => () => watcher.current?.disconnect(), []);
  function localize(event) {
    if (language === "en") return;
    const doc = event.currentTarget.contentDocument;
    if (!doc?.querySelector("#chapters")) return;
    watcher.current?.disconnect();
    const get = (selector) => doc.querySelector(selector);
    doc.documentElement.lang = language;
    doc.title = t("From observations to understanding");
    const style = doc.createElement("style");
    style.textContent = styles;
    doc.head.append(style);
    get("#scene").lang = "en";
    get(".film").setAttribute("aria-label", doc.title);
    get(".playback").setAttribute("aria-label", t("Animation controls"));
    get("#chapters").setAttribute(
      "aria-label",
      t("Explore the animation stages"),
    );
    get("#replay span").textContent = t("Replay");
    get(".scrubber span").textContent = t("Animation position in seconds");
    get(".footnote > span").textContent = t(
      "Illustrative anatomy and fictional patient records.",
    );
    get("summary").textContent = t("About this study");
    get("details p").textContent = t(get("details p").textContent, "film.note");
    const buttons = Array.from(doc.querySelectorAll("[data-chapter]"));
    for (const button of buttons) {
      const text = button.lastChild;
      text.textContent = t(
        text.textContent,
        "film." + button.dataset.chapter + ".name",
      );
      button.setAttribute("aria-label", text.textContent);
    }
    function sync() {
      const active = buttons.findIndex((button) =>
        button.hasAttribute("aria-current"),
      );
      if (active >= 0) {
        const key = "film." + active;
        const title = get("#mobile-title"),
          description = get("#mobile-description");
        title.textContent = t(title.textContent, key + ".title");
        description.textContent = t(description.textContent, key + ".body");
        get("#stage-status").textContent =
          title.textContent + " " + description.textContent;
      }
    }
    function syncTransport() {
      const label = get("#play-label");
      const action = label.textContent;
      if (!["Pause", "Play", "Resume motion"].includes(action)) return;
      const translated = t(action);
      if (translated !== action) label.textContent = translated;
      get("#play").setAttribute("aria-label", translated);
    }
    const observer = new MutationObserver(sync);
    observer.observe(get("#chapters"), {
      attributes: true,
      subtree: true,
      attributeFilter: ["aria-current"],
    });
    const playback = new MutationObserver(syncTransport);
    playback.observe(get("#play-label"), { childList: true });
    watcher.current = {
      disconnect() {
        observer.disconnect();
        playback.disconnect();
      },
    };
    syncTransport();
    sync();
  }
  return (
    <iframe
      title={t("From observations to understanding")}
      onLoad={localize}
      {...approachFilm}
    />
  );
}
