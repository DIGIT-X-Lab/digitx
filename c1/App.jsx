import { useLanguage } from "./i18n/Language";
import { useEffect, useLayoutEffect, useRef, useState, useId } from "react";
import { ProjectMascot } from "./ProjectMascot";
import {
  Lab,
  useLab,
  number,
  Arrow,
  Transport,
  reduced,
  lower,
} from "./shared";
import { Research } from "./research/Research";
import { ChapterReader, markTransition } from "./ChapterReader";
import { motion, useIsPresent } from "framer-motion";
import { Film } from "./i18n/Film";
import { identity } from "./assets";
import { MemberPortrait } from "./people/MemberPortrait";
import { arc, bird } from "./home/actors";
import { lumosMascotPaths as hood } from "@/site/illustrations/lumos-mascot-paths";
import { research } from "@/content/research";
import { tools } from "@/content/tools";
import { Resources, resourceName, destination } from "./resources/Resources";
import { projects, projectsPage } from "@/content/projects";
import { publications } from "@/data/publications";
import { publicationsPage } from "@/content/publications";
import { cleanVenueName } from "@/site/redesign/venue";
import { filterPublications } from "@/site/pages/publication-archive";
import { peoplePage } from "@/content/people";
import { researchers } from "@/content/researchers";
import { jobs } from "@/data/jobs";
import { endingPreviewCopy } from "@/content/ending-preview";
import { contactPage } from "@/content/contact";
import { navRedesign, contactEmail, legal, profiles } from "@/content/site";
import { CollabMap } from "@/site/redesign/CollabMap";
import { Home } from "./home/Home";
import { useDesk } from "./desk";
import { useChapterMotion } from "./chapterMotion";
import { StaggeredMenu } from "./Drawer";
import news from "@/data/news.json";

const nav = navRedesign.map((entry) =>
  entry.id === "tools" ? { ...entry, label: resourceName } : entry,
);

const names = ["Kepler", "Galah", "Lumos"],
  colours = ["#ffca62", "#ffa499", "#a6c4fc"];
const order = ["kepler", "brezn", "arche"].map((id) =>
  projects.find((p) => p.id === id),
);
const bySlug = (s) => tools.find((t) => t.slug === s);
const featured = names.map((name, i) => ({
  name,
  i,
  colour: colours[i],
  project: order[i],
  id: order[i].id,
  tool: i ? bySlug(name.toLowerCase()) : null,
}));
function LabIdentity() {
  const { t } = useLanguage();
  return (
    <div className="lab-identity">
      <a className="word" href="#home" aria-label={t("DIGITX home")}>
        DIGIT
        <svg viewBox="3 1.7 182 166.6" aria-hidden="true">
          <path
            d="M4 1.7H65L94 46L123 1.7H184L125 82L185 168.3H123L94 122L64 168.3H3L62 84Z"
            fill="#fff"
          />
        </svg>
      </a>
      <div className="institution">
        {t("Department of Radiology")}
        <br />
        {t("LMU University Hospital")}
      </div>
    </div>
  );
}
const Out = ({ href, children }) => (
  <a
    className="textlink"
    href={href}
    target={href?.startsWith("mailto:") ? undefined : "_blank"}
    rel="noreferrer"
  >
    {children}
    <Arrow />
  </a>
);

function playOnView(el, callback) {
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        io.disconnect();
        callback();
      }
    },
    { threshold: 0.35 },
  );
  io.observe(el);
  return () => io.disconnect();
}
// Keep each mascot's own clock and SVG scope. Poster frames are also the reduced-motion treatment.
function Mascot({ i, pose, animate = false, serial = 0 }) {
  const ref = useRef(),
    uid = "actor" + useId().replace(/\W/g, ""),
    actor = [arc, bird][i];
  const id = pose || ["think", "ready", "blink"][i];
  useLayoutEffect(() => {
    const el = ref.current,
      clip = actor?.clips.find((c) => c.id === id) || {
        duration: 1.75,
        poster: 0,
      };
    const paint = (t) => {
      if (actor) el.innerHTML = actor.frame(id, t, uid);
      else {
        const close = 1 - 0.96 * Math.max(0, 1 - Math.abs(t - 0.7) / 0.105);
        el.innerHTML =
          '<path d="' +
          hood[0] +
          '"/><g style="transform-box:fill-box;transform-origin:center;transform:scaleY(' +
          close +
          ')"><path d="' +
          hood[1] +
          '"/><path d="' +
          hood[2] +
          '"/></g>';
      }
    };
    let raf,
      stop,
      started,
      last = -100;
    const still = () => {
      cancelAnimationFrame(raf);
      paint(clip.poster);
    };
    const tick = (now) => {
      if (document.hidden || reduced.matches) {
        still();
        return;
      }
      if (!started) started = now;
      const t = (now - started) / 1000;
      if (t >= clip.duration) {
        still();
        return;
      }
      if (now - last > 26) {
        paint(t);
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    still();
    if (animate && !reduced.matches)
      stop = playOnView(el, () => {
        raf = requestAnimationFrame(tick);
      });
    return () => {
      stop?.();
      cancelAnimationFrame(raf);
    };
  }, [i, id, animate, serial]);
  return (
    <svg
      className={"mascot m" + i}
      aria-hidden="true"
      ref={ref}
      viewBox={actor ? actor.viewBox : "-125 -125 1274 1274"}
    />
  );
}
// A single item lives in the masthead. The current headline stays in place
// when the reader closes it. Nothing rotates on a timer.
const briefs = {
  "2026-07-02": "Two doctoral researchers join DIGITX",
  "2026-07-01": "BZKF funds BREZN",
  "2026-03-05": "ICPO Foundation funds ARCHE",
};
function Bulletin() {
  const { t, locale } = useLanguage();
  const [expanded, expand] = useState(() => location.hash === "#news"),
    [index, setIndex] = useState(0);
  const root = useRef(),
    page = useRef(),
    trigger = useRef();
  const story = news[index];
  // Automated paper and release headlines can share a date with a lab story.
  const curated = story?.type === "team" || story?.type === "grant";
  const advance = (n) => setIndex((i) => (i + news.length + n) % news.length);
  // Measure the content, independent of the animated window that reveals it.
  // Fonts, the next article and viewport changes can all change this height.
  useLayoutEffect(() => {
    if (!expanded) return;
    const sheet = page.current;
    const home = root.current.closest("#home");
    const measure = () => {
      const height = sheet.getBoundingClientRect().height;
      home.style.setProperty("--news-depth", height + "px");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sheet, { box: "border-box" });
    return () => {
      observer.disconnect();
      home.style.removeProperty("--news-depth");
    };
  }, [expanded]);
  useLayoutEffect(() => {
    if (expanded) page.current.scrollTop = 0;
  }, [expanded, index]);
  function dismiss(restore) {
    expand(false);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!expanded) return;
    const start = scrollY;
    const leave = (e) => {
      if (!root.current?.contains(e.target)) dismiss(false);
    };
    const scroll = () => {
      if (Math.abs(scrollY - start) > 60) dismiss(false);
    };
    const keys = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss(true);
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        advance(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    document.addEventListener("keydown", keys, true);
    document.addEventListener("pointerdown", leave);
    document.addEventListener("focusin", leave);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      document.removeEventListener("keydown", keys, true);
      document.removeEventListener("pointerdown", leave);
      document.removeEventListener("focusin", leave);
      window.removeEventListener("scroll", scroll);
    };
  }, [expanded]);
  if (!story) return null;
  return (
    <div className="press" ref={root}>
      <button
        className="press-open"
        ref={trigger}
        aria-expanded={expanded}
        aria-controls="bulletin"
        onClick={() => expand((e) => !e)}
      >
        <span>{t("News")}</span>
        <span className="press-short">
          {curated
            ? t(briefs[story.date] || lower(story.title), "brief." + story.date)
            : story.title}
        </span>
        <svg
          aria-hidden="true"
          width="13"
          height="9"
          viewBox="0 0 14 9"
          stroke="currentColor"
          strokeWidth="1.5"
          fill="none"
        >
          <path d="m1 1 6 6 6-6" />
        </svg>
      </button>
      <div
        id="bulletin"
        role="region"
        aria-label={t("Lab news")}
        aria-hidden={!expanded}
        ref={(el) => {
          if (el) el.inert = !expanded;
        }}
      >
        <div className="press-clip">
          <div className="press-page pad" ref={page}>
            <div className="edition-nav">
              <time dateTime={story.date}>
                {new Date(story.date + "T12:00:00").toLocaleDateString(locale, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </time>
              <div>
                <button
                  onClick={() => advance(-1)}
                  aria-label={t("Previous news")}
                >
                  <Arrow dir="left" />
                </button>
                <span>
                  {number(index + 1)} / {number(news.length)}
                </span>
                <button onClick={() => advance(1)} aria-label={t("Next news")}>
                  <Arrow dir="right" />
                </button>
              </div>
            </div>
            <article key={index} aria-live="polite">
              <h2>{curated ? t(lower(story.title), "news." + story.date) : story.title}</h2>
              <div>
                <p>{curated ? t(lower(story.description), "story." + story.date) : story.description}</p>
                {story.link && (
                  <Out href={story.link}>
                    {story.type === "publication" ? t("Read paper")
                      : story.type === "release" ? "GitHub" : t("Visit the funder")}
                  </Out>
                )}
                {story.type === "team" && (
                  <a
                    href="#people"
                    onClick={() => dismiss(false)}
                    className="textlink"
                  >
                    {t("Meet the team")}
                    <Arrow dir="down" />
                  </a>
                )}
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}

function Head() {
  const { current } = useLab();
  return (
    <header className="pad">
      <LabIdentity />
      <div className="head-actions">
        <Bulletin />
        <StaggeredMenu
          items={nav}
          active={current}
          linkTo={(item) => "#" + item.id}
        />
      </div>
    </header>
  );
}
function Title({ id, children, intro }) {
  return (
    <div className="lead">
      <h2 id={id + "-title"}>{children}</h2>
      {intro && <p>{intro}</p>}
    </div>
  );
}
function Mark({ tool }) {
  const i = names.indexOf(lower(tool.name));
  return i >= 0 ? <Mascot i={i} /> : <img src={identity(tool.slug)} alt="" />;
}
function ProjectPortrait({ item, playing, still, elapsed }) {
  const present = useIsPresent();
  return (
    <motion.div
      className="project-portrait"
      layoutId={"project-" + item.id}
      transition={markTransition()}
    >
      <ProjectMascot
        project={item.id}
        playing={playing && present}
        still={still}
        elapsed={elapsed}
      />
    </motion.div>
  );
}

function ProjectPanel({ item, show, children }) {
  const { t } = useLanguage();
  const p = item.project;
  const funding = p.fields.find((f) => f.label === "Funding")?.value;
  const start = p.fields.find((f) => f.label === "Starts")?.value;
  return (
    <button
      className="project"
      data-entry={item.i}
      style={{ "--tone": item.colour }}
      onClick={() => show(item.i)}
    >
      <span className="project-name">
        {lower(p.name)}
        <Arrow />
      </span>
      {children}
      <div className="project-caption">
        <small>
          {funding}
          {item.tool && (
            <>
              {" "}
              · {t("Software")} / {item.name}
            </>
          )}
          {start && (
            <span className="project-start">
              {t("Starts {date}").replace("{date}", t(start))}
            </span>
          )}
        </small>
        <p>{t(p.descriptor, "project." + p.id)}</p>
      </div>
    </button>
  );
}
function Projects({ covered }) {
  const { t } = useLanguage();
  const [mode, setMode] = useState(reduced.matches ? "still" : "playing");
  // Each performance keeps its place while the portrait moves between layouts.
  const clocks = useRef(featured.map(() => ({ current: 0 })));
  const playing = mode === "playing";
  useEffect(() => {
    const sync = () => setMode(reduced.matches ? "still" : "playing");
    reduced.addEventListener("change", sync);
    return () => reduced.removeEventListener("change", sync);
  }, []);
  const control = (
    <Transport
      subject="project animations"
      playing={playing}
      onClick={() => setMode(playing ? "paused" : "playing")}
    />
  );
  const portrait = (item) => (
    <ProjectPortrait
      item={item}
      elapsed={clocks.current[item.i]}
      playing={playing && !covered}
      still={mode === "still"}
    />
  );
  return (
    <ChapterReader
      id="projects"
      className="chapter"
      itemLabel="project"
      backLabel="All projects"
      items={featured}
      overview={(show) => (
        <div id="project-cards">
          <div className="pad project-head">
            <Title
              id="projects"
              intro={t(projectsPage.intro, "projects.intro")}
            >
              {t(projectsPage.title)}
            </Title>
            {control}
          </div>
          <div className="projects">
            {featured.map((item) => (
              <ProjectPanel key={item.id} item={item} show={show}>
                {portrait(item)}
              </ProjectPanel>
            ))}
          </div>
        </div>
      )}
      title={(item) => lower(item.project.name)}
      tone={(item) => item.colour}
      artwork={(item) => (
        <div className="project-art">
          {portrait(item)}
          {control}
        </div>
      )}
    >
      {(item) => <ProjectInfo item={item} />}
    </ChapterReader>
  );
}
const papers = publications.map((p) => ({
  ...p,
  id: p.pubmedId || encodeURIComponent(p.paperId),
}));
const years = Array.from(new Set(papers.map((p) => p.year)));

function Publications() {
  const { t } = useLanguage();
  const [query, search] = useState(""),
    [year, filter] = useState("all"),
    [limit, setLimit] = useState(5);
  const matches = filterPublications(papers, { query, year });
  return (
    <ChapterReader
      className="chapter pad"
      id="publications"
      itemLabel="publication"
      backLabel={query || year !== "all" ? "Publications" : "All publications"}
      items={matches}
      title={(p) => <span lang="en">{lower(p.title)}</span>}
      titleActions={(p) => <PaperLinks p={p} />}
      overview={(show) => (
        <>
          <Title
            id="publications"
            intro={t(publicationsPage.intro, "publications.intro")}
          >
            {t("Publications")}
          </Title>
          <div className="archive-bar">
            <label className="search">
              <svg
                width="26"
                height="26"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="M15 15l7 7" />
              </svg>
              <input
                type="search"
                aria-label={t("Search publications")}
                placeholder={t("Search publications")}
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  setLimit(5);
                }}
              />
            </label>
            <div
              className="filters"
              role="group"
              aria-label={t("Publication year")}
            >
              {["all", ...years].map((y) => (
                <button
                  key={y}
                  aria-pressed={year == y}
                  onClick={() => {
                    filter(String(y));
                    setLimit(5);
                  }}
                >
                  {y === "all" ? t("All years") : y}
                </button>
              ))}
            </div>
          </div>
          {matches.slice(0, limit).map((p, i) => (
            <button
              className="row paper"
              key={p.paperId}
              data-entry={i}
              onClick={() => show(i)}
            >
              <small>{p.year}</small>
              <span lang="en">{lower(p.title)}</span>
              <small>{cleanVenueName(p.venue)}</small>
              <Arrow />
            </button>
          ))}
          {!matches.length && (
            <p className="empty">
              {t(publicationsPage.empty)}{" "}
              <button
                className="textlink"
                onClick={() => {
                  search("");
                  filter("all");
                }}
              >
                {t("Clear search")}
              </button>
            </p>
          )}
          <div className="archive-end">
            <small role="status">
              {t("{n} of {total} publications")
                .replace("{n}", String(Math.min(matches.length, limit)))
                .replace("{total}", String(matches.length))}
            </small>
            {limit < matches.length ? (
              <button className="textlink" onClick={() => setLimit((n) => n + 6)}>
                {t("Show more")}
                <span className="plus" />
              </button>
            ) : limit > 5 ? (
              <button
                className="textlink"
                onClick={() => {
                  setLimit(5);
                  document.querySelector("#publications").scrollIntoView();
                }}
              >
                {t("Show fewer")}
                <Arrow dir="up" />
              </button>
            ) : null}
          </div>
        </>
      )}
    >
      {(p) => <PaperInfo p={p} />}
    </ChapterReader>
  );
}
const team = researchers.filter((r) => r.portrait?.status === "approved");
function Portrait({ r, expanded }) {
  return (
    <motion.div
      className="member-art"
      layoutId={"portrait-" + r.id}
      transition={markTransition()}
    >
      <MemberPortrait r={r} expanded={expanded} />
    </motion.div>
  );
}

function Person({ r, show }) {
  const { t } = useLanguage();
  const index = team.indexOf(r);
  return (
    <button className="person" data-entry={index} onClick={() => show(index)}>
      <Portrait r={r} />
      <div className="who">
        <span>{r.name}</span>
        <Arrow />
        <small>
          {t(
            r.roleLabel || r.role,
            r.id === "maissa-monsour" ? "doctoral.f" : r.roleLabel || r.role,
          )}
        </small>
      </div>
    </button>
  );
}
function People() {
  const { t } = useLanguage();
  return (
    <ChapterReader
      id="people"
      className="chapter pad"
      itemLabel="person"
      backLabel="All people"
      items={team}
      overview={(show) => (
        <>
          <Title id="people" intro={t(peoplePage.intro, "people.intro")}>
            {t(peoplePage.title)}
          </Title>
          {["core", "associated"].map((type) => (
            <div key={type} className="group">
              <h3>{t(peoplePage.roster[type])}</h3>
              <div className="people-set">
                {team
                  .filter((r) => r.membership === type)
                  .map((r) => (
                    <Person key={r.id} r={r} show={show} />
                  ))}
              </div>
            </div>
          ))}
        </>
      )}
      title={(r) =>
        r.greeting
          ? t("Hi, I’m {name}.").replace(
              "{name}",
              r.greeting.replace(/^Hi, I’m |[.]$/g, ""),
            )
          : r.name
      }
      artwork={(r) => <Portrait r={r} expanded />}
    >
      {(r) => <PersonInfo r={r} />}
    </ChapterReader>
  );
}
function Opportunities() {
  const { t } = useLanguage();
  const { open } = useLab(),
    copy = peoplePage.opportunities;
  return (
    <section
      className="chapter pad"
      id="opportunities"
      aria-labelledby="opportunities-title"
    >
      <Title id="opportunities">{t(copy.title)}</Title>
      <div className="openings">
        <p>{t(endingPreviewCopy.cultureStatement, "culture")}</p>
        <div>
          {jobs.map((j) => (
            <button key={j.id} className="job" onClick={() => open("job", j)}>
              <small>{t(copy.open)}</small>
              <h3>{j.title}</h3>
              <p>{j.shortDescription}</p>
              <span className="textlink">
                {t(endingPreviewCopy.openingAction)}
                <Arrow />
              </span>
            </button>
          ))}
          {copy.categories
            .filter((c) => !jobs.some((j) => j.category === c.id))
            .map((c) => (
              <div className="closed" key={c.id}>
                <span>{t(c.title)}</span>
                <small>{t(copy.closed)}</small>
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}
function Contact() {
  const { t } = useLanguage();
  return (
    <section
      className="chapter pad dark"
      id="contact"
      aria-labelledby="contact-title"
    >
      <Title id="contact">{t(contactPage.title)}</Title>
      <div className="closing">
        <div>
          <p>{t(contactPage.body, "contact.body")}</p>
          <Out href={"mailto:" + contactEmail}>{t(contactPage.cta)}</Out>
          <small>{contactEmail}</small>
        </div>
        <div className="world">
          <CollabMap
            keyboardZoom
            labels={{
              zoom: t("Zoom collaboration map centred on Munich"),
              description: t(
                "World map: our collaborators, from Germany across Europe to North America, Asia and Australia, each connected to Munich.",
                "map.alt",
              ),
              caption: t(
                "Our collaborators come from all over the world. There’s always room for one more.",
                "map.caption",
              ),
            }}
          />
        </div>
      </div>
      <footer>
        <LabIdentity />
        <div className="footer-links">
          <Out href={profiles.github}>GitHub</Out>
          <button
            onClick={() => {
              const b = document.querySelector(".press-open");
              b?.focus({ preventScroll: true });
              b?.click();
            }}
          >
            {t("News")}
          </button>
          {legal.map((a) => (
            <Out key={a.label} href={a.href}>
              {t(a.label)}
            </Out>
          ))}
        </div>
        <a className="textlink" href="#home">
          {t("Back to top")}
          <Arrow dir="up" />
        </a>
      </footer>
    </section>
  );
}
function Facts({ pairs }) {
  return (
    <dl>
      {pairs
        .filter((a) => !!a[1])
        .map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  );
}
function ProjectInfo({ item: a }) {
  const { t } = useLanguage();
  const p = a.project;
  return (
    <>
      <p>{t(lower(p.body), "detail." + p.id)}</p>
      <Facts
        pairs={p.fields
          .filter((f) => f.value)
          .map((f) => [
            t(f.label),
            ["Starts", "Status"].includes(f.label)
              ? t(lower(f.value))
              : lower(f.value),
          ])}
      />
      {a.tool && (
        <Out href={destination(a.tool)}>
          {t("Help us validate {tool}").replace("{tool}", a.name)}
        </Out>
      )}
      <RelatedAreas item={p} />
    </>
  );
}
function RelatedAreas({ item }) {
  const { t } = useLanguage();
  return (
    <>
      <h3>{t("Research")}</h3>
      {item.areas
        .map((id) => research.areas.find((a) => a.id === id))
        .map((a) => (
          <a key={a.id} className="rel" href={"#research/" + a.id}>
            {t(a.title)}
            <Arrow />
          </a>
        ))}
    </>
  );
}
function AreaInfo({ a }) {
  const { t } = useLanguage();

  const related = tools.filter((t) => t.areas.includes(a.id)),
    grants = projects.filter((p) => p.areas.includes(a.id));
  return (
    <>
      {a.intro.map((p, i) => (
        <p key={i}>{t(lower(p), "area." + a.id + "." + i)}</p>
      ))}
      {a.id === "physiology" && (
        <Out href="https://enhance.pet">ENHANCE.PET</Out>
      )}
      {!!related.length && (
        <>
          <h3>{t("Relevant tools")}</h3>
          {related.map((tool) => (
            <a
              key={tool.slug}
              className="rel"
              href={destination(tool)}
              target={tool.repo ? "_blank" : undefined}
              rel="noreferrer"
            >
              {tool.repo
                ? lower(tool.name)
                : t("Help us validate {tool}").replace(
                    "{tool}",
                    lower(tool.name),
                  )}
              <Arrow />
            </a>
          ))}
        </>
      )}
      {!!grants.length && (
        <>
          <h3>{t("Funded projects")}</h3>
          {grants.map((p) => (
            <a className="rel" key={p.id} href={"#projects/" + p.id}>
              {lower(p.name)}
              <Arrow />
            </a>
          ))}
        </>
      )}
    </>
  );
}
function PersonInfo({ r }) {
  const { t } = useLanguage();
  return (
    <>
      <div className="member-intro">
        {r.greeting && <h3>{r.name}</h3>}
        <p>{t(r.role, r.id === "maissa-monsour" ? "doctoral.f" : r.role)}</p>
        <p>
          {r.affiliation
            .split(", ")
            .map((s) => t(s))
            .join("\n")}
        </p>
      </div>
      <div className="links">
        {r.profiles.map((l) => (
          <Out key={l.platform} href={l.href}>
            {l.platform === "email" ? t(l.label) : l.label}
          </Out>
        ))}
      </div>
      {r.responses
        .filter((q) => q.status === "approved")
        .map((q) => (
          <div key={q.id}>
            <h3>{t(q.question)}</h3>
            <p>{t(lower(q.answer), r.id + "." + q.id)}</p>
          </div>
        ))}
    </>
  );
}
function PaperLinks({ p }) {
  const { t } = useLanguage();
  const doi = p.note?.doi || p.doi;
  return (
    <div className="links">
      {doi && <Out href={"https://doi.org/" + doi}>{t("Read paper")}</Out>}
      {p.pubmedId && (
        <Out href={"https://pubmed.ncbi.nlm.nih.gov/" + p.pubmedId + "/"}>
          PubMed
        </Out>
      )}
    </div>
  );
}
function PaperInfo({ p }) {
  const { t } = useLanguage();
  return (
    <>
      {p.note?.summary && <p>{t(lower(p.note.summary), p.paperId)}</p>}
      <Facts
        pairs={[
          [t("Journal"), cleanVenueName(p.venue)],
          [t("Issue year"), p.year],
          ["DOI", p.note?.doi || p.doi],
        ]}
      />
      <h3>{t("Authors")}</h3>
      <p className="authors">{(p.note?.authors || p.authors).join(", ")}</p>
    </>
  );
}
function JobInfo({ j }) {
  const { t } = useLanguage();
  return (
    <>
      <small>
        {t("Open")} · {j.type}
      </small>
      <h2 className="long">{j.title}</h2>
      {j.fullDescription.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      {[
        [t("Requirements"), j.requirements],
        [t("Nice to have"), j.niceToHave],
      ].map(([k, v]) =>
        v?.length ? (
          <div key={k}>
            <h3>{k}</h3>
            <ul>
              {v.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
      <h3>{t("How to apply")}</h3>
      <p>{j.applicationInstructions}</p>
      <Out
        href={
          "mailto:" + contactEmail + "?subject=" + encodeURIComponent(j.title)
        }
      >
        {t("Apply by email")}
      </Out>
    </>
  );
}
function Panel({ stack, close, back }) {
  const { t } = useLanguage();
  const ref = useRef(),
    closeRef = useRef(),
    { open } = useLab(),
    [type, data] = stack.at(-1);
  useLayoutEffect(() => {
    const el = ref.current,
      origin = document.activeElement;
    document.documentElement.classList.add("locked");
    el.showModal();
    return () => {
      el.close();
      document.documentElement.classList.remove("locked");
      origin?.focus({ preventScroll: true });
    };
  }, []);
  useLayoutEffect(() => {
    ref.current.scrollTop = 0;
    closeRef.current.focus({ preventScroll: true });
  }, [stack]);
  return (
    <dialog
      className={"panel " + (type === "film" ? type : "detail-" + type)}
      ref={ref}
      aria-label={t(type === "film" ? "Our approach" : type + " details")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (
          e.target === ref.current &&
          e.clientX < ref.current.getBoundingClientRect().left
        )
          close();
      }}
    >
      <div className="panel-bar">
        {stack.length > 1 ? (
          <button onClick={back}>
            <Arrow dir="left" />
            {t("Back")}
          </button>
        ) : (
          <span>{type === "film" ? t("Our approach") : "DIGITX"}</span>
        )}
        <button ref={closeRef} onClick={close}>
          {t("Close")} <span className="plus" />
        </button>
      </div>
      <div key={stack.length} className="panel-content appear">
        {type === "film" && <Film />}
        {type === "job" && <JobInfo j={data} />}
      </div>
    </dialog>
  );
}
export function App() {
  const { t } = useLanguage();
  useDesk();
  useChapterMotion();
  useLayoutEffect(() => {
    if (!location.hash) return;
    const initialHash = location.hash;
    const section = initialHash.slice(1).split("/")[0];
    let active = true;
    document.fonts
      .load("500 16px Inter")
      .then(() => document.fonts.ready)
      .then(() => {
        if (active && location.hash === initialHash)
          requestAnimationFrame(() => {
            if (!active || location.hash !== initialHash) return;
            const target = document.getElementById(initialHash.slice(1));
            if (section === "tools" && target) {
              target.scrollIntoView({ block: "center", behavior: "instant" });
            } else {
              document.getElementById(section)?.scrollIntoView({ behavior: "instant" });
            }
          });
      });
    return () => {
      active = false;
    };
  }, []);
  const [current, setCurrent] = useState("home"),
    [stack, setStack] = useState([]);
  const open = (type, data) => setStack((s) => [...s, [type, data]]);
  useEffect(() => {
    const chapters = nav.map((n) => document.getElementById(n.id));
    const masthead = document.querySelector("#home > header");
    const bulletin = document.getElementById("bulletin");
    let raf;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const depth = bulletin?.getBoundingClientRect().height ?? 0;
        const seen = chapters.filter(
          (c) =>
            c.getBoundingClientRect().top - depth <=
            masthead.offsetHeight + 1,
        );
        setCurrent(seen.at(-1)?.id || "home");
      });
    };
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <Lab.Provider value={{ open, current }}>
      <div
        id="home"
        data-current={current}
        className="version v1"
        style={{ "--feature": colours[0] }}
      >
        <a className="skip" href="#research">
          {t("Skip to research")}
        </a>
        <Head />
        <main>
          <Home />
          <Research AreaInfo={AreaInfo} />
          <Resources Title={Title} Mark={Mark} />
          <Projects covered={stack.length > 0} />
          <Publications />
          <People />
          <Opportunities />
          <Contact />
        </main>

        {stack.length > 0 && (
          <Panel
            stack={stack}
            close={() => setStack([])}
            back={() => setStack((s) => s.slice(0, -1))}
          />
        )}
      </div>
    </Lab.Provider>
  );
}
