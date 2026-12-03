const state = document.querySelector("#data-state"),
  dashboard = document.querySelector("#dashboard");
let data = [],
  result = "all",
  shown = 20;
const $ = (s) => document.querySelector(s);
const text = (v, f = "—") => String(v ?? "").trim() || f;
const status = (v) =>
  ["win", "victory", "胜利", "赢"].includes(String(v).toLowerCase())
    ? "win"
    : ["loss", "lose", "defeat", "失败", "败"].includes(String(v).toLowerCase())
      ? "loss"
      : "unknown";
const date = (v) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? text(v)
    : new Intl.DateTimeFormat("zh-CN", {
        timeZone: "Asia/Shanghai",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);
};
function render() {
  const hero = $("#hero-filter").value,
    mode = $("#mode-filter").value;
  const rows = data.filter(
    (m) =>
      (result === "all" || m.result === result) &&
      (hero === "all" || m.hero === hero) &&
      (mode === "all" || m.mode === mode),
  );
  $("#match-count").textContent = "筛选出 " + rows.length + " 场";
  $("#match-list").replaceChildren(
    ...rows.slice(0, shown).map((m) => {
      const row = document.createElement("article");
      row.className = "match-row " + m.result;
      const badge = document.createElement("strong");
      badge.textContent =
        m.result === "win" ? "胜利" : m.result === "loss" ? "失败" : "未知";
      const desc = document.createElement("div");
      const hero = document.createElement("b");
      hero.textContent = m.hero;
      const detail = document.createElement("small");
      detail.textContent = m.mode + " / " + date(m.playedAt);
      desc.append(hero, detail);
      const kda = document.createElement("span");
      kda.textContent = m.kills + " / " + m.deaths + " / " + m.assists;
      row.append(badge, desc, kda);
      return row;
    }),
  );
  if (!rows.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "没有符合筛选条件的对局。请调整筛选条件。";
    $("#match-list").append(p);
  }
  $("#more").hidden = shown >= rows.length;
}
function init(payload) {
  const source = payload.data ?? payload,
    raw = Array.isArray(payload.matches)
      ? payload.matches
      : Array.isArray(source.matches)
        ? source.matches
        : Array.isArray(source.list)
          ? source.list
          : [];
  if (!raw.length) throw Error("公开快照中没有对局。");
  data = raw
    .slice(0, 100)
    .map((m) => ({
      hero: text(m.hero ?? m.heroName, "英雄未提供"),
      mode: text(m.mode ?? m.mapName, "模式未提供"),
      result: status(m.result),
      playedAt: m.playedAt ?? m.gametime,
      kills: Number(m.kills ?? m.killcnt ?? 0),
      deaths: Number(m.deaths ?? m.deadcnt ?? 0),
      assists: Number(m.assists ?? m.assistcnt ?? 0),
    }));
  const player = payload.player ?? source.player ?? {};
  $("#player-name").textContent = text(
    player.displayName ?? player.name ?? source.name,
    "玩家",
  );
  $("#player-meta").textContent =
    [player.season, player.rank].filter(Boolean).join(" / ") ||
    "赛季与段位未提供";
  $("#updated").textContent =
    "更新于 " + date(payload.updatedAt ?? source.updatedAt);
  $("#matches").textContent = data.length;
  const decided = data.filter((m) => m.result !== "unknown");
  $("#winrate").textContent = decided.length
    ? Math.round(
        (decided.filter((m) => m.result === "win").length / decided.length) *
          100,
      ) + "%"
    : "—";
  const pulse = data.slice(0, 40);
  $("#pulse-caption").textContent =
    "最近 " + pulse.length + " 场 · 每一道竖线是一场对局";
  $("#pulse-bars").replaceChildren(
    ...pulse.map((m, i) => {
      const bar = document.createElement("span");
      bar.className = m.result;
      bar.style.height = 30 + Math.min(65, (m.kills + m.assists) * 4) + "%";
      bar.title = date(m.playedAt) + " " + m.hero;
      return bar;
    }),
  );
  $("#pulse-bars").setAttribute(
    "aria-label",
    pulse.length +
      " 场对局：" +
      pulse.filter((m) => m.result === "win").length +
      " 胜，" +
      pulse.filter((m) => m.result === "loss").length +
      " 败",
  );
  for (const [sel, values] of [
    ["#hero-filter", new Set(data.map((m) => m.hero))],
    ["#mode-filter", new Set(data.map((m) => m.mode))],
  ]) {
    const el = $(sel);
    for (const v of [...values].sort((a, b) => a.localeCompare(b, "zh-CN"))) {
      el.add(new Option(v, v));
    }
  }
  state.hidden = true;
  dashboard.hidden = false;
  render();
}
document.querySelectorAll("[data-result]").forEach((b) =>
  b.addEventListener("click", () => {
    result = b.dataset.result;
    shown = 20;
    document
      .querySelectorAll("[data-result]")
      .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  }),
);
for (const s of ["#hero-filter", "#mode-filter"])
  $(s).addEventListener("change", () => {
    shown = 20;
    render();
  });
$("#more").addEventListener("click", () => {
  shown += 20;
  render();
});
fetch("../honor.data.json", { cache: "no-store" })
  .then(async (r) => {
    if (!r.ok) throw Error("公开快照暂不可用（HTTP " + r.status + "）。");
    return r.json();
  })
  .then(init)
  .catch((e) => {
    state.textContent = e.message + " 请稍后重试，或查看当前王者页面。";
  });
