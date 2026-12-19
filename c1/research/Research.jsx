import { useLanguage } from "../i18n/Language";
import { research } from "@/content/research";
import { home } from "@/content/home";
import { Arrow, useLab } from "../shared";
import { Lens } from "./Lens";
import { marks } from "./marks";
import { motion } from "framer-motion";
import { ChapterReader, markTransition } from "../ChapterReader";

const areas = research.areas;
function Watch() {
  const { t } = useLanguage();
  const { open } = useLab();
  return (
    <button className="textlink watch" onClick={() => open("film")}>
      <svg viewBox="0 0 24 24" className="play" aria-hidden="true">
        <path d="M4 1.75v20.5L22 12Z" fill="currentColor" />
      </svg>
      <span className="watch-label">{t("Watch our approach")}</span>
      <span className="watch-duration">0:48</span>
    </button>
  );
}
function Emblem({ i, interactive = false }) {
  return (
    <motion.span
      layoutId={"area-mark-" + i}
      transition={markTransition()}
      className={"emblem em" + i}
      data-emblem={i}
      style={{ "--sign": 'url("' + marks[areas[i].id].image + '")' }}
      aria-hidden="true"
    >
      <i />
      {interactive && <Lens id={areas[i].id} />}
    </motion.span>
  );
}
// Break the three titles deliberately on wide layouts. Phones wrap to the
// space between the mark and the link arrow.
function Caption({ area }) {
  const { t } = useLanguage();
  const words = t(area.title).split(" ");
  const split = area.id === "physiology" ? 1 : 2;
  return (
    <span className="rname">
      {words.slice(0, split).join(" ")}{" "}
      <span className="last">
        {words.slice(split).join(" ")}
        <Arrow />
      </span>
    </span>
  );
}
function ResearchOverview({ show }) {
  const { t } = useLanguage();
  return (
    <>
      <div className="rtop">
        <h2 id="research-title">{t(research.title)}</h2>
        <div>
          <p className="big-question">
            {t(home.opening.title, "research.question")}
          </p>
          <Watch />
        </div>
      </div>
      <div
        className="areas"
        onPointerMove={(e) => {
          if (e.pointerType !== "touch")
            e.currentTarget.toggleAttribute("data-pointing", true);
        }}
        onPointerLeave={(e) => e.currentTarget.removeAttribute("data-pointing")}
        onFocusCapture={(e) => e.currentTarget.removeAttribute("data-pointing")}
        onKeyDownCapture={(e) =>
          e.currentTarget.removeAttribute("data-pointing")
        }
      >
        {areas.map((a, i) => (
          <button
            type="button"
            key={a.id}
            onClick={() => show(i)}
            data-entry={i}
            className="route"
            style={{ "--tone": marks[a.id].tone }}
          >
            <Emblem i={i} interactive />
            <Caption area={a} />
          </button>
        ))}
      </div>
    </>
  );
}
export function Research({ AreaInfo }) {
  const { t } = useLanguage();
  return (
    <ChapterReader
      id="research"
      className="rd pad"
      itemLabel="research area"
      backLabel="All research"
      items={areas}
      overview={(show) => <ResearchOverview show={show} />}
      title={(area) => t(area.title)}
      tone={(area) => marks[area.id].tone}
      artwork={(_, i) => <Emblem i={i} />}
    >
      {(area) => <AreaInfo a={area} />}
    </ChapterReader>
  );
}
