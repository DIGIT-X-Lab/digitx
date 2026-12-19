import { projectMotions } from "../projectMotions";

const main = document.querySelector("main");
const toggle = document.querySelector("#pause");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let playing = !reduced.matches;
const arrow =
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12h20M12.5 2.5 22 12l-9.5 9.5" stroke="currentColor" fill="none" stroke-width="1.45"/></svg>';
const players = Object.values(projectMotions).map(({ name, viewBox, acts }) => {
  const card = document.createElement("article");
  card.innerHTML =
    "<h2>" +
    name +
    '</h2><svg class="actor" aria-hidden="true" viewBox="' +
    viewBox +
    '"></svg><div class="picker"><button aria-label="Previous ' +
    name +
    ' movement">' +
    arrow +
    '</button><select aria-label="' +
    name +
    ' movement"></select><button aria-label="Next ' +
    name +
    ' movement">' +
    arrow +
    "</button></div>";
  main.append(card);
  const svg = card.querySelector(".actor");
  const select = card.querySelector("select");
  for (const [i, act] of acts.entries()) select.add(new Option(act.label, i));
  let elapsed = 0;
  function paint(dt) {
    const act = acts[select.selectedIndex];
    elapsed = (elapsed + dt) % act.duration;
    svg.innerHTML = act.frame(elapsed);
  }
  function choose(i) {
    select.selectedIndex = (i + acts.length) % acts.length;
    elapsed = playing ? 0 : acts[select.selectedIndex].poster;
    paint(0);
  }
  card.querySelectorAll("button").forEach((button, i) => {
    button.onclick = () => choose(select.selectedIndex + (i ? 1 : -1));
  });
  select.onchange = () => choose(select.selectedIndex);
  choose(0);
  return { paint, choose, replay: () => choose(select.selectedIndex) };
});
let raf, previous;
function tick(now) {
  if (previous == null) previous = now;
  if (now - previous >= 32) {
    for (const player of players)
      player.paint(Math.min(0.08, (now - previous) / 1000));
    previous = now;
  }
  raf = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(raf);
  previous = null;
  toggle.textContent = playing ? "Pause" : "Play";
  if (playing && !document.hidden) raf = requestAnimationFrame(tick);
}
toggle.onclick = () => {
  playing = !playing;
  sync();
};
document.querySelector("#replay").onclick = () => {
  playing = true;
  players.forEach((p) => p.replay());
  sync();
};
document.querySelector("#reset").onclick = () =>
  players.forEach((p) => p.choose(0));
document.addEventListener("visibilitychange", sync);
reduced.addEventListener("change", () => {
  playing = !reduced.matches;
  sync();
});
sync();
