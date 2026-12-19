import { useLanguage } from "./i18n/Language";
import { createContext, useContext } from "react";
export const Lab = createContext(null);
export const useLab = () => useContext(Lab);
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export const number = (i) => String(i).padStart(2, "0");
export const Arrow = ({ dir = "ne" }) => (
  <svg
    className={"arrow " + dir}
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.55"
    aria-hidden="true"
  >
    <path d="M2 12h20M12.5 2.5 22 12l-9.5 9.5" />
  </svg>
);

export function Transport({ playing, onClick, subject }) {
  const { t } = useLanguage();
  const label = playing ? "Pause" : "Play";
  return (
    <button
      className="transport"
      aria-label={t(label + " " + subject)}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        {playing ? (
          <path fill="currentColor" d="M5 4h4v16H5zM15 4h4v16h-4z" />
        ) : (
          <path fill="currentColor" d="M5 3v18l15-9z" />
        )}
      </svg>
      {t(label)}
    </button>
  );
}

export const lower = (s) =>
  s?.replace(
    /\b(KEPLER|GALAH|LUMOS)\b/g,
    (w) => w[0] + w.slice(1).toLowerCase(),
  );
