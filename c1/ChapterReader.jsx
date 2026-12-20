import {
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  motion,
  LayoutGroup,
  MotionConfig,
  AnimatePresence,
  useIsPresent,
} from "framer-motion";
import { useLanguage } from "./i18n/Language";
import { Arrow, number, reduced } from "./shared";

export function markTransition() {
  return {
    layout: { duration: reduced.matches ? 0 : 0.48, ease: [0.16, 1, 0.3, 1] },
  };
}

function subscribe(listener) {
  // Going back across language URLs can fire popstate without hashchange.
  // Let pinOrigin and the browser restore the scroll position first.
  let frame;
  function onHistory() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(listener);
  }
  window.addEventListener("popstate", onHistory);
  window.addEventListener("hashchange", listener);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("popstate", onHistory);
    window.removeEventListener("hashchange", listener);
  };
}
const currentHash = () => location.hash;
function chapterY(root) {
  return Math.round(
    window.scrollY +
      root.getBoundingClientRect().top -
      (document.getElementById("bulletin") ?? document.querySelector("#home > header")).getBoundingClientRect().bottom,
  );
}

// A detail is a full-width page within its chapter. Hash links also work
// from the other chapter and in the self-contained file preview.
export function ChapterReader({
  id,
  className,
  items,
  itemLabel,
  backLabel,
  overview,
  title,
  tone,
  artwork,
  titleActions,
  children,
}) {
  const { t, language } = useLanguage();
  const hash = useSyncExternalStore(subscribe, currentHash);
  const picked = items.findIndex((item) => hash === "#" + id + "/" + item.id);
  const region = useRef(),
    back = useRef(),
    saved = useRef();
  const open = picked !== -1;
  const path = (i) => "#" + id + "/" + items[i].id;
  function show(i) {
    if (i === -1) {
      if (saved.current) history.back();
      else location.replace("#" + id);
    } else if (open) {
      // Previous and Next stay in the same visit to this chapter.
      location.replace(path(i));
    } else {
      saved.current = { y: window.scrollY, i, hash: location.hash, language };
      location.hash = path(i);
    }
  }
  // The shared layout is measured in page coordinates. Offset the departing
  // spread by the scroll change before Motion measures the departing mark.
  useEffect(() => {
    function pinOrigin() {
      const origin = saved.current;
      if (!origin || reduced.matches) return;
      if (location.hash !== (open ? origin.hash : path(origin.i))) return;
      const root = region.current;
      const y =
        open && origin.language === language ? origin.y : chapterY(root);
      const page = root.querySelector(
        open ? ".reading-area > div" : ".overview > div",
      );
      page.style.position = "relative";
      page.style.top = y - window.scrollY + "px";
      window.scrollTo({ top: y, behavior: "instant" });
    }
    window.addEventListener("popstate", pinOrigin);
    return () => window.removeEventListener("popstate", pinOrigin);
  }, [open, id, items, language]);
  useLayoutEffect(() => {
    if (open) {
      const root = region.current;
      window.scrollTo({ top: chapterY(root), behavior: "instant" });
      if (
        !root.querySelector(".reading-area")?.contains(document.activeElement)
      )
        back.current?.focus({ preventScroll: true });
    } else if (saved.current) {
      const origin = saved.current;
      saved.current = null;
      if (origin.hash !== location.hash) return;
      window.scrollTo({
        top: language === origin.language ? origin.y : chapterY(region.current),
        behavior: "instant",
      });
      region.current
        .querySelector('.overview [data-entry="' + origin.i + '"]')
        ?.focus({ preventScroll: true });
    }
  }, [picked]);
  useEffect(() => {
    if (!open) return;
    function key(e) {
      if (
        document.querySelector("dialog[open],.sm-root") ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.defaultPrevented
      )
        return;
      const r = region.current.getBoundingClientRect();
      if (r.bottom < 100 || r.top > innerHeight * 0.45) return;
      if (e.key === "Escape") {
        e.preventDefault();
        show(-1);
      }
      if (
        items.length > 1 &&
        (e.key === "ArrowRight" || e.key === "ArrowLeft")
      ) {
        e.preventDefault();
        show(
          (picked + (e.key === "ArrowRight" ? 1 : items.length - 1)) %
            items.length,
        );
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, picked]);
  // An illustration can travel between layouts. For text-only pages, clear
  // the old lines first so they never compete with the newly wrapped title.
  const fade = reduced.matches ? 0 : 0.22;
  const stagger = !artwork && !reduced.matches;
  const transition = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0, transition: { duration: stagger ? 0.14 : fade } },
    transition: { duration: fade, delay: stagger ? 0.12 : 0 },
  };
  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id={id}>
        <section
          ref={region}
          className={className}
          id={id}
          aria-labelledby={open ? id + "-detail-title" : id + "-title"}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {!open ? (
              <motion.div key="index" className="overview" {...transition}>
                <LivePage>{overview(show)}</LivePage>
              </motion.div>
            ) : (
              <motion.div
                key="reader"
                className="reading-area"
                {...transition}
                style={{ "--tone": tone?.(items[picked]) }}
              >
                <LivePage>
                  <div className="rbar">
                    <button
                      className="textlink"
                      ref={back}
                      onClick={() => show(-1)}
                    >
                      <Arrow dir="left" /> {t(backLabel)}
                    </button>
                    {items.length > 1 && (
                      <div>
                        <button
                          aria-label={t("Previous " + itemLabel)}
                          onClick={() =>
                            show((picked + items.length - 1) % items.length)
                          }
                        >
                          <Arrow dir="left" />
                        </button>
                        <span>
                          {number(picked + 1)} / {number(items.length)}
                        </span>
                        <button
                          aria-label={t("Next " + itemLabel)}
                          onClick={() => show((picked + 1) % items.length)}
                        >
                          <Arrow dir="right" />
                        </button>
                      </div>
                    )}
                  </div>
                  <article key={picked} className="article-grid">
                    <div className={artwork ? "article-art" : "article-art appear"}>
                      <h2 aria-live="polite" id={id + "-detail-title"}>
                        {title(items[picked])}
                      </h2>
                      {artwork?.(items[picked], picked)}
                      {titleActions?.(items[picked])}
                    </div>
                    <div className="area-text appear">
                      {children(items[picked])}
                    </div>
                  </article>
                </LivePage>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </LayoutGroup>
    </MotionConfig>
  );
}
function LivePage({ children }) {
  const present = useIsPresent();
  return (
    <div
      aria-hidden={!present || undefined}
      ref={(el) => {
        if (el) el.inert = !present;
      }}
    >
      {children}
    </div>
  );
}
