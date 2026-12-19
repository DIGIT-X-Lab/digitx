import { useLanguage } from "../i18n/Language";
import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { Arrow, lower } from "../shared";
import { tools, toolsPage } from "@/content/tools";
import { toolGuides } from "@/content/tool-guides";
import {
  toolValidation,
  validationContactHref,
} from "@/content/tool-validation";
import { datasets } from "./datasets";
import { Portrait } from "./Portrait";
import coronal from "./coronal.svg";
import glucoseMark from "./fdg.svg";
import bindingMark from "./psma.svg";

export const resourceName = "Open Source";
const intro =
  "We build tools to solve the problems we encounter in studying how the body works. Where we can, we share both our tools and datasets so others can use them, adapt them and take the work further.";
const artwork = { enhance: coronal, fdg: glucoseMark, psma: bindingMark };
const dataFirst =
  new URLSearchParams(location.search).get("view") === "datasets";
const compact = matchMedia(
  "(max-width:760px), (hover:none) and (pointer:coarse)",
);
function subscribe(callback) {
  compact.addEventListener("change", callback);
  return () => compact.removeEventListener("change", callback);
}
export const destination = (item) =>
  item.href || item.repo || validationContactHref(lower(item.name));
const links = (url) => ({
  href: url,
  target: url.startsWith("mailto:") ? undefined : "_blank",
  rel: "noreferrer",
});

function Card({ item, Mark }) {
  const { t, locale } = useLanguage();
  const guide = toolGuides[item.slug];
  const data = Boolean(item.studies);
  const title = lower(item.name);
  const meta = data
    ? [
        t("{count} studies").replace(
          "{count}",
          item.studies.toLocaleString(locale),
        ),
        item.format,
      ]
    : [
        t(item.interface),
        item.repo ? item.licence : t(toolValidation.availability),
      ];
  const actions = data
    ? [
        [item.access, item.href],
        ["Paper", item.paper],
        ["Terms", item.terms],
      ]
    : item.repo
      ? [
          ["GitHub", item.repo],
          ["Docs", guide?.docs],
          [
            guide?.citation?.kind === "Paper" ? "Paper" : "Record",
            guide?.citation?.href,
          ],
        ]
      : [[toolValidation.action, destination(item)]];
  return (
    <article
      className="profile-card"
      data-kind={item.slug}
      style={{ backgroundColor: item.colour }}
      aria-label={title}
    >
      <Portrait key={item.slug} slug={item.slug}>
        {data ? <img src={artwork[item.slug]} alt="" /> : <Mark tool={item} />}
      </Portrait>
      <div className="card-copy">
        <h3>{title}</h3>
        <p>{t(item.summary || item.function, "tool." + item.slug)}</p>
      </div>
      <div className="card-meta">
        {meta.map((value) => (
          <span key={value}>{value}</span>
        ))}
      </div>
      <div className="card-actions">
        {actions
          .filter(([, url]) => url)
          .map(([label, url]) => (
            <a key={label} {...links(url)}>
              {label === "GitHub" || label === item.access ? label : t(label)}{" "}
              <Arrow />
            </a>
          ))}
      </div>
    </article>
  );
}

function Catalogue({ isData, Mark }) {
  const { t, locale } = useLanguage();
  const stacked = useSyncExternalStore(subscribe, () => compact.matches);
  const [filter, setFilter] = useState("All");
  const [point, setPoint] = useState(() =>
    location.hash === "#collaborate"
      ? tools.find((t) => t.status === "validation")?.slug
      : location.hash.split("/")[1] || "",
  );
  const pool = isData
    ? datasets
    : tools.filter((t) => filter === "All" || t.data.includes(filter));
  const groups = isData
    ? [["Available datasets", pool]]
    : [
        [toolsPage.released, pool.filter((t) => t.status === "released")],
        ["Collaborate with us", pool.filter((t) => t.status === "validation")],
      ];
  const active = pool.find((t) => t.slug === point) || pool[0];
  const pending = useRef(null);
  function clear() {
    clearTimeout(pending.current);
    pending.current = null;
  }
  useEffect(() => clear, []);
  function select(slug) {
    clear();
    setPoint(slug);
  }
  // Avoid changing a chosen card while the pointer crosses other rows on
  // its way to the links on the left.
  function preview(e, item) {
    if (e.pointerType === "touch" || active === item) return;
    if (e.movementX < 0 && Math.abs(e.movementX) >= Math.abs(e.movementY)) {
      if (!pending.current)
        pending.current = setTimeout(() => select(item.slug), 160);
    } else select(item.slug);
  }
  return (
    <div
      className={
        "catalog" + (isData ? " datasets" : "") + (stacked ? " stacked" : "")
      }
    >
      {!stacked && (
        <div className="catalog-art">
          <Card item={active} Mark={Mark} />
        </div>
      )}
      <div className="list">
        {!isData && (
          <div
            className="filters"
            role="group"
            aria-label={t(toolsPage.filterLabel)}
          >
            {toolsPage.filters.map((k) => (
              <button
                key={k}
                aria-pressed={filter === k}
                onClick={() => {
                  setFilter(k);
                  select("");
                }}
              >
                {t(k)}
              </button>
            ))}
          </div>
        )}
        {groups.map(
          ([label, group]) =>
            group.length > 0 && (
              <div
                key={label}
                id={
                  group[0].status === "validation" ? "collaborate" : undefined
                }
                className="tool-group"
              >
                <h3>{t(label)}</h3>
                <div className="tools-list">
                  {group.map((resource) =>
                    stacked ? (
                      <div key={resource.slug} id={"tools/" + resource.slug} className="catalog-art">
                        <Card item={resource} Mark={Mark} />
                      </div>
                    ) : (
                      <a
                        key={resource.slug}
                        id={"tools/" + resource.slug}
                        data-item={resource.slug}
                        {...links(destination(resource))}
                        className={
                          "tool row" + (active === resource ? " chosen" : "")
                        }
                        onPointerMove={(e) => preview(e, resource)}
                        onPointerLeave={clear}
                        onFocus={() => select(resource.slug)}
                      >
                        <span>{lower(resource.name)}</span>
                        <small>
                          {t(
                            resource.summary || resource.function,
                            "tool." + resource.slug,
                          )}
                        </small>
                        {isData && (
                          <small className="source-line">
                            {t("{count} studies").replace(
                              "{count}",
                              resource.studies.toLocaleString(locale),
                            )}{" "}
                            · {resource.format} · {resource.access}
                          </small>
                        )}
                        {resource.status === "validation" ? (
                          <span className="invite">
                            {t("Email us")} <Arrow />
                          </span>
                        ) : (
                          <Arrow />
                        )}
                      </a>
                    ),
                  )}
                </div>
              </div>
            ),
        )}
      </div>
    </div>
  );
}

export function Resources({ Title, Mark }) {
  const { t } = useLanguage();
  const [data, showData] = useState(dataFirst);
  return (
    <section id="tools" className="chapter pad" aria-labelledby="tools-title">
      <Title id="tools" intro={t(intro, "tools.intro")}>
        {t(resourceName)}
      </Title>
      <div
        id="catalogue"
        className="resource-options"
        role="group"
        aria-label={t("Browse resources")}
      >
        {["Software", "Datasets"].map((label, i) => (
          <button
            key={label}
            aria-pressed={data === !!i}
            onClick={() => showData(!!i)}
          >
            {t(label)}
          </button>
        ))}
      </div>
      <Catalogue
        key={data ? "datasets" : "software"}
        isData={data}
        Mark={Mark}
      />
    </section>
  );
}
