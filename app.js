"use strict";
const $ = selector => document.querySelector(selector);
function add(parent, tag, text, cls) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  parent.append(el);
  return el;
}
function icon(parent, app) {
  const img = add(parent, "img", "", "icon");
  img.alt = "";
  img.src = "assets/" + app.icon;
}
const paths = {
  diagonal: "M5 19 19 5M6 5h13v13",
  right: "M4 12h16m-7-7 7 7-7 7",
  up: "M12 20V4m-7 7 7-7 7 7",
  down: "M12 4v16m-7-7 7 7 7-7",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"
};
function arrow(parent, direction) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("aria-hidden","true");
  svg.classList.add("glyph");
  const path = document.createElementNS(ns,"path");
  path.setAttribute("d",paths[direction]);
  svg.append(path);
  parent.append(svg);
}
document.querySelectorAll("[data-arrow]").forEach(el => arrow(el,el.dataset.arrow));
document.title = studio;
document.querySelectorAll("[data-studio]").forEach(el => el.textContent = studio);
const dialog = $("dialog");
$("#close").onclick = () => dialog.close();
dialog.onclick = e => {
  const r = dialog.getBoundingClientRect();
  if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
};
function gallery(parent, app) {
  const box = add(parent,"div","","gallery");
  const full = add(box,"a","","preview");
  full.target = "_blank";
  full.rel = "noopener noreferrer";
  const controls = add(box,"div","","switcher");
  controls.setAttribute("role","group");
  controls.setAttribute("aria-label","화면 선택");
  function display(index) {
    const [platform,file,width,height] = app.screens[index];
    full.replaceChildren();
    full.href = "assets/" + file;
    full.setAttribute("aria-label",app.name + " " + platform + " 화면 크게 보기 (새 탭)");
    const screen = add(full,"img","","screen");
    screen.width = width;
    screen.height = height;
    screen.src = full.href;
    screen.alt = app.name + " " + platform + " 시작 화면";
    const zoom = add(full,"span","","zoom");
    arrow(zoom,"diagonal");
    for (const [i,button] of Array.from(controls.children).entries()) {
      button.setAttribute("aria-pressed",i === index);
    }
  }
  if (app.screens.length > 1) {
    app.screens.forEach(([platform],i) => {
      add(controls,"button",platform).onclick = () => display(i);
    });
  } else controls.hidden = true;
  display(0);
}
function show(app) {
  const identity = $("#identity");
  const footer = $(".modal-foot");
  const panel = $("article");
  identity.replaceChildren();
  footer.replaceChildren();
  panel.replaceChildren();
  icon(identity, app);
  const title = add(identity,"div");
  const heading = add(title,"h2",app.name);
  heading.id = "app-title";
  heading.tabIndex = -1;
  heading.autofocus = true;
  if (app.version) add(heading,"span","v" + app.version);
  add(title,"span",app.category,"category");
  add(panel,"p",app.summary);
  const overview = add(panel,"div","","overview");
  if (app.screens?.length) gallery(overview,app);
  const info = add(overview,"div");
  add(info,"h3","주요 기능");
  const ul = add(info,"ul");
  app.features.forEach(text => add(ul,"li",text));
  const req = add(panel,"div","","requirements");
  add(req,"h3","지원 환경");
  add(req,"p",app.requirements);
  if (!app.downloads.length) add(footer,"p",app.status || "공개 배포 준비 중입니다.","notice");
  dialog.showModal();
  panel.scrollTop = 0;
}
const filters = ["전체", ...new Set(apps.flatMap(app => app.platforms))];
function select(platform) {
  for (const b of $(".filters").children) b.setAttribute("aria-pressed", b.textContent === platform);
  const visible = apps.filter(app => platform === "전체" || app.platforms.includes(platform));
  $("#count").textContent = visible.length;
  $(".cards").replaceChildren();
  for (const app of visible) {
    const card = add($(".cards"),"button","","card");
    card.style.setProperty("--tone",app.color);
    const top = add(card,"span","","head");
    icon(top,app);
    const title = add(top,"span");
    add(title,"span",app.category,"category");
    add(title,"strong",app.name);
    arrow(add(top,"span","","arrow"),"diagonal");
    add(card,"span",app.summary,"summary");
    const bottom = add(card,"span","","bottom");
    for (const os of app.platforms) add(bottom,"span",os,"tag");
    add(bottom,"span","자세히 보기","detail");
    card.setAttribute("aria-haspopup","dialog");
    card.onclick = () => show(app);
  }
}
for (const p of filters) add($(".filters"),"button",p).onclick = () => select(p);
select("전체");
for (const app of apps) {
  const entry = add($(".updates"),"button");
  entry.setAttribute("aria-haspopup","dialog");
  add(entry,"strong",app.name + (app.version ? "  v" + app.version : ""));
  add(entry,"span",app.update);
  arrow(add(entry,"b"),"right");
  entry.onclick = () => show(app);
}
