import { useEffect, useRef, useState } from "react";
import { LanguagePicker, useLanguage } from "./i18n/Language";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/** The blue sheet leads the paper into view. Both leave together. */

type Item = { id: string; label: string; to: string };

const spring = { type: "spring" as const, stiffness: 380, damping: 40 };

export function StaggeredMenu({
  items,
  linkTo,
  active,
}: {
  items: readonly Item[];
  linkTo: (item: Item) => string;
  active: string | null;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = toggle.current;
    const page = document.getElementById("lab");
    if (page) page.inert = true;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() =>
      panel.current
        ?.querySelector<HTMLAnchorElement>("a")
        ?.focus({ preventScroll: true }),
    );
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
      if (event.key !== "Tab") return;
      /* The overlay portals above the page, so the trap cycles inside it. */
      const stops = Array.from(
        panel.current?.querySelectorAll<HTMLElement>("a, button") ?? [],
      );
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previous;
      if (page) page.inert = false;
      opener?.focus({ preventScroll: true });
      document.removeEventListener("keydown", keydown);
    };
  }, [open]);
  const slide = {
    hidden: { x: "100%" },
    visible: { x: 0 },
  };
  return (
    <>
      <button
        ref={toggle}
        type="button"
        className="sm-toggle"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="staggered-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span>{t(open ? "Close" : "Menu")}</span>
        <span className="sm-mark" aria-hidden="true">
          <i />
          <i />
        </span>
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              className="sm-root"
              role="dialog"
              aria-modal="true"
              aria-label={t("Site menu")}
              initial="hidden"
              animate="visible"
              exit="hidden"
            >
              <motion.button
                type="button"
                className="sm-scrim"
                tabIndex={-1}
                aria-label={t("Close menu")}
                onClick={() => setOpen(false)}
                variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
                transition={{ duration: reduced ? 0 : 0.25 }}
              />
              <motion.div
                className="sm-prelayer"
                aria-hidden="true"
                variants={slide}
                transition={reduced ? { duration: 0 } : spring}
              />
              <motion.nav
                id="staggered-menu"
                ref={panel}
                className="sm-panel"
                aria-label={t("Site menu")}
                variants={{
                  ...slide,
                  visible: {
                    ...slide.visible,
                    transition: reduced
                      ? { duration: 0 }
                      : { ...spring, delay: 0.07 },
                  },
                }}
                transition={reduced ? { duration: 0 } : spring}
              >
                <button
                  type="button"
                  className="sm-close"
                  onClick={() => setOpen(false)}
                >
                  <span>{t("Close")}</span>
                  <span className="sm-mark sm-mark--open" aria-hidden="true">
                    <i />
                    <i />
                  </span>
                </button>
                <motion.ol
                  initial="hidden"
                  animate="visible"
                  variants={{
                    visible: {
                      transition: reduced
                        ? undefined
                        : { staggerChildren: 0.055, delayChildren: 0.18 },
                    },
                  }}
                >
                  {items.map((item, index) => (
                    <motion.li
                      key={item.id}
                      variants={{
                        hidden: {
                          y: reduced ? 0 : 30,
                          opacity: reduced ? 1 : 0,
                        },
                        visible: {
                          y: 0,
                          opacity: 1,
                          transition: reduced ? { duration: 0 } : spring,
                        },
                      }}
                    >
                      <a
                        href={linkTo(item)}
                        aria-current={active === item.id ? "page" : undefined}
                        onClick={() => setOpen(false)}
                      >
                        <span className="sm-index" aria-hidden="true">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {t(item.label)}
                      </a>
                    </motion.li>
                  ))}
                </motion.ol>
                <LanguagePicker onSelect={() => setOpen(false)} />
              </motion.nav>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
