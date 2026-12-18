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
const closeButton = $("#close");
// 첫 클릭의 포커스는 유지하고, 조작부 연속 클릭이 옆 문단을 선택하는 것만 막는다.
document.addEventListener("mousedown", event => {
  if (event.button === 0 && event.detail > 1 &&
      event.target.closest("button, a[href], summary, .pager")) event.preventDefault();
});
function dismiss() {
  if (dialog.classList.contains("expanded")) dialog.querySelector(".preview").click();
  else dialog.close();
}
closeButton.onclick = dismiss;
dialog.oncancel = event => {
  if (dialog.classList.contains("expanded")) {
    event.preventDefault();
    dismiss();
  }
};
dialog.onclick = e => {
  const r = dialog.getBoundingClientRect();
  if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dismiss();
};
function gallery(parent, app) {
  const box = add(parent,"div","","gallery");
  box.setAttribute("role","group");
  box.setAttribute("aria-label",app.name + " 화면 모음");
  const full = add(box,"button","","preview");
  const controls = add(box,"div","","pager");
  const prev = add(controls,"button","","prev");
  const middle = add(controls,"div","","middle");
  const caption = add(middle,"span","","caption");
  caption.setAttribute("aria-live","polite");
  caption.setAttribute("aria-atomic","true");
  const dots = add(middle,"div","","dots");
  const next = add(controls,"button","","next");
  const count = app.screens.length;
  let current = 0, scroll = 0, dialogScroll = 0, revision = 0;
  // 한 앱의 이미지만 미리 불러온다. 첫 장을 기준으로 버튼 위치를 고정한다.
  const images = app.screens.map(([label,file,width,height]) => {
    const img = new Image(width,height);
    img.className = "screen";
    img.draggable = false;
    img.alt = app.name + " " + label;
    img.style.setProperty("--ratio",width / height);
    img.src = "assets/" + file;
    return img;
  });
  full.style.setProperty("--frame",app.screens[0][2] / app.screens[0][3]);
  prev.setAttribute("aria-label","이전 이미지");
  next.setAttribute("aria-label","다음 이미지");
  arrow(prev,"right");
  arrow(next,"right");
  controls.hidden = count < 2;
  const message = document.createElement("span");
  message.className = "preview-message";
  message.setAttribute("role","status");
  let failed = false;
  async function display(index) {
    const target = (index + count) % count;
    const request = ++revision;
    current = target;
    const screen = images[target];
    const [label] = app.screens[target];
    const title = label + "  ·  " + (target+1) + " / " + count;
    const mark = () => Array.from(dots.children).forEach((b,i) => b.setAttribute("aria-current",i===target));
    if (screen.complete && !screen.naturalWidth) screen.src = screen.src;
    if (!full.firstChild || failed) {
      failed = false;
      caption.textContent = title;
      mark();
      message.textContent = "이미지를 불러오는 중";
      screen.style.display = "none";
      full.replaceChildren(message,screen);
      updateLabel();
    }
    if (full.firstChild !== screen) {
      full.setAttribute("aria-busy","true");
      try {
        await screen.decode();
      } catch {
        if (request !== revision || !full.isConnected) return;
        failed = true;
        full.removeAttribute("aria-busy");
        full.replaceChildren(message);
        caption.textContent = title;
        mark();
        updateLabel();
        return;
      }
      if (request !== revision || !full.isConnected) return;
    }
    full.removeAttribute("aria-busy");
    screen.style.removeProperty("display");
    // 준비된 그림과 설명을 같은 렌더링 프레임에서 한 번에 바꾼다.
    if (full.firstChild !== screen) full.replaceChildren(screen);
    caption.textContent = title;
    mark();
    updateLabel();
  }
  function updateLabel() {
    const expanded = dialog.classList.contains("expanded");
    full.setAttribute("aria-expanded",expanded);
    if (failed) message.textContent = "이미지를 불러오지 못했어요 · " + (expanded ? "원래 크기로" : "다시 시도");
    full.setAttribute("aria-label",full.firstChild === message ? message.textContent :
      full.firstChild.alt + (expanded ? " 원래 크기로" : " 크게 보기"));
    closeButton.setAttribute("aria-label",expanded ? "확대 화면 닫기" : "닫기");
    closeButton.title = closeButton.getAttribute("aria-label") + " (Esc)";
  }
  app.screens.forEach(([label],i) => {
    const b = add(dots,"button","","dot");
    b.setAttribute("aria-label",(i+1) + " / " + count + " " + label + " 보기");
    b.title = label;
    b.onclick = () => display(i);
  });
  prev.onclick = () => display(current-1);
  next.onclick = () => display(current+1);
  dialog.onkeydown = e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    display(current + (e.key==="ArrowLeft" ? -1 : 1));
  };
  let start, suppress = false;
  full.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) { start = null; return; }
    start = { x:e.clientX, y:e.clientY, id:e.pointerId };
    suppress = false;
    full.setPointerCapture(e.pointerId);
  };
  full.onpointercancel = () => { start = null; };
  full.onpointerup = e => {
    if (start?.id !== e.pointerId) return;
    const dx = e.clientX-start.x, dy = e.clientY-start.y;
    start = null;
    suppress = Math.hypot(dx,dy) > 12;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)*1.4) display(current+(dx<0?1:-1));
  };
  full.onclick = e => {
    if (e.detail && suppress) { suppress = false; return; }
    const article = $("article");
    const was = dialog.classList.contains("expanded");
    if (!was && full.firstChild === message) {
      if (failed) display(current);
      return;
    }
    if (!was) {
      scroll = article.scrollTop;
      dialogScroll = dialog.scrollTop;
    }
    dialog.classList.toggle("expanded",!was);
    article.scrollTop = was ? scroll : 0;
    dialog.scrollTop = was ? dialogScroll : 0;
    full.focus({preventScroll:true});
    updateLabel();
  };
  display(0);
}
function show(app) {
  dialog.style.setProperty("--tallest",Math.max(...(app.screens || []).map(([, ,w,h]) => h/w),0));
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
  dialog.scrollTop = 0;
  panel.scrollTop = 0;
}
const filters = ["전체", ...new Set(apps.flatMap(app => app.platforms))];
function select(platform) {
  if ($(".filters [aria-pressed=true]")?.textContent === platform) return;
  for (const b of $(".filters").children) b.setAttribute("aria-pressed", b.textContent === platform);
  const visible = apps.filter(app => platform === "전체" || app.platforms.includes(platform));
  $("#count").textContent = visible.length;
  $("#filter-result").textContent = platform + " 프로그램 " + visible.length + "개";
  $(".cards").replaceChildren();
  for (const app of visible) {
    const card = add($(".cards"),"button","","card");
    card.style.setProperty("--tone",app.color);
    const top = add(card,"span","","head");
    icon(top,app);
    const title = add(top,"span");
    add(title,"span",app.category,"category");
    const name = add(title,"strong",app.name);
    if (app.availability) add(name,"small",app.availability,"availability");
    arrow(add(top,"span","","arrow"),"diagonal");
    add(card,"span",app.summary,"summary");
    const bottom = add(card,"span","","bottom");
    for (const os of app.platforms) add(bottom,"span",os,"tag");
    add(bottom,"span","자세히 보기","detail");
    card.setAttribute("aria-haspopup","dialog");
    card.onclick = () => show(app);
  }
}
for (const p of filters) {
  const filter = add($(".filters"),"button",p);
  filter.setAttribute("aria-controls","program-list");
  filter.onclick = () => select(p);
}
select("전체");
for (const app of apps) {
  const entry = add($(".updates"),"button");
  entry.setAttribute("aria-haspopup","dialog");
  const name = add(entry,"strong",app.name);
  if (app.version) add(name,"small","v" + app.version);
  add(entry,"span",app.update);
  arrow(add(entry,"b"),"right");
  entry.onclick = () => show(app);
}
