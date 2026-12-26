"use strict";

const home = document.querySelector("#home");
const main = document.querySelector("main");
const panels = [...main.querySelectorAll(".panel")];
const siteTitle = document.title;
const closeLink = "#home";
let opener = null;
document.querySelector("#year").textContent = new Date().getFullYear();

// Keep the publication entries in the HTML so bookmarked papers have stable URLs.
const publications = document.querySelector("#publications");
const list = publications.querySelector("#pubList");
const records = [...list.children];
const fields = [...publications.querySelectorAll(".filters > *")];
const switches = [...publications.querySelectorAll(".switch button")];
const selectedCount = records.filter(paper => paper.dataset.pick).length;
const searchable = new Map(records.map(paper => [
  paper, [paper.textContent, ...[...paper.querySelectorAll("a:not(.plate)")].map(link => link.href)].join(" ").toLowerCase()
]));
let selected = true;

function filterPapers() {
  const [query, area, role, type, year, order] = fields.map(field => field.value.trim().toLowerCase());
  let count = 0;
  for (const paper of records) {
    const data = paper.dataset;
    const show = (!selected || data.pick)
      && (!area || data.area.split(" ").includes(area))
      && (!role || data.role.split(" ").includes(role))
      && (!type || data.kind === type)
      && (!year || data.year === year)
      && searchable.get(paper).includes(query);
    paper.hidden = !show;
    if (show) count++;
  }

  if (list.dataset.order !== order) {
    const sign = order === "asc" ? 1 : -1;
    const sorted = records.slice().sort((a, b) => sign * (a.dataset.year - b.dataset.year));
    list.append(...sorted);
    list.dataset.order = order;
  }
  publications.querySelector("#count").textContent = count + " / " + (selected ? selectedCount : records.length);
  publications.querySelector("#noResults").hidden = count !== 0;
  switches.forEach((button, i) => button.setAttribute("aria-pressed", String(selected === (i === 0))));
}

function resetPapers(picks) {
  selected = picks;
  fields.forEach(field => {
    if (field.tagName === "SELECT") field.selectedIndex = 0;
    else field.value = "";
  });
  filterPapers();
}

switches.forEach((button, i) => button.addEventListener("click", () => resetPapers(i === 0)));
publications.querySelector("#reset").addEventListener("click", () => resetPapers(selected));
fields.forEach(field => field.addEventListener("input", filterPapers));
filterPapers();

// The diagram links also work on their own, without a dialog or JavaScript.
const viewer = document.querySelector("#figureViewer");
list.addEventListener("click", event => {
  const plate = event.target.closest(".plate");
  if (!plate || !viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const note = plate.closest(".note");
  const diagram = plate.querySelector("img").cloneNode();
  diagram.loading = "eager";
  viewer.querySelector("h2").textContent = note.querySelector("h3").textContent;
  viewer.querySelector(".enlarged").replaceChildren(diagram, note.querySelector("p").cloneNode(true));
  viewer.showModal();
  viewer.scrollTop = 0;
});
viewer.addEventListener("click", event => {
  if (event.target === viewer || event.target.closest(".close")) viewer.close();
});

document.querySelector("#contact .addr").addEventListener("click", event => {
  location.href = "mailto:" + event.currentTarget.textContent.trim().replace("[@]", "@");
});

// The URL selects one reading panel. The cover and its links leave the tab
// order while reading, and the original link gets focus on return.
function route() {
  if (viewer.open) viewer.close();
  const target = document.getElementById(location.hash.slice(1));
  const panel = target?.closest(".panel");
  panels.forEach(section => { section.hidden = section !== panel; });
  home.hidden = Boolean(panel);
  main.hidden = !panel;
  document.body.classList.toggle("reading", Boolean(panel));

  if (!panel) {
    document.title = siteTitle;
    window.scrollTo(0, 0);
    opener?.focus({preventScroll: true});
    return;
  }

  document.title = panel.querySelector("h2").textContent + " | Seonghan Jang";
  if (target.classList.contains("pub")) resetPapers(false);
  const article = target.closest("article");
  if (article) {
    article.tabIndex = -1;
    article.focus({preventScroll: true});
    article.scrollIntoView({block: "start"});
  } else {
    window.scrollTo(0, 0);
    panel.focus({preventScroll: true});
  }
}

home.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (link) opener = link;
});
window.addEventListener("hashchange", route);
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || event.defaultPrevented || main.hidden || viewer.open) return;
  if (event.target.matches("input, select") && event.target.value) return;
  location.hash = closeLink;
});
main.addEventListener("click", event => {
  if (event.target === main && !window.getSelection()?.toString()) location.hash = closeLink;
});
route();
