const fileInput = document.querySelector('#honor-file');
const sampleButton = document.querySelector('#load-sample');
const status = document.querySelector('#honor-status');
const dashboard = document.querySelector('#honor-dashboard');

function text(value, fallback = '—') {
  const result = String(value ?? '').trim();
  return result || fallback;
}

function stat(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
}

function normalizeResult(value) {
  const result = String(value ?? '').toLowerCase();
  if (['win', 'victory', '胜利', '赢'].includes(result)) return 'win';
  if (['loss', 'lose', 'defeat', '失败', '败'].includes(result)) return 'loss';
  return 'unknown';
}

function normalizePayload(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('文件内容不是战绩对象。');
  if (payload.code && Number(payload.code) !== 200) throw new Error(text(payload.msg, '接口未返回可用战绩。'));
  const source = payload.data ?? payload;
  const rawMatches = Array.isArray(payload.matches) ? payload.matches
    : Array.isArray(source) ? source
    : Array.isArray(source.matches) ? source.matches
    : Array.isArray(source.list) ? source.list
    : source.gametime ? [source] : [];
  if (!rawMatches.length) throw new Error('没有找到对局列表。请检查 JSON 的 matches 或 data 字段。');
  const player = payload.player ?? source.player ?? {};
  return {
    demo: payload.demo === true,
    updatedAt: text(payload.updatedAt ?? source.updatedAt, '未提供'),
    player: {
      name: text(player.displayName ?? player.name ?? source.name, '玩家'),
      season: text(player.season ?? source.season, '赛季未提供'),
      rank: text(player.rank ?? source.rank, '段位未提供')
    },
    matches: rawMatches.slice(0, 100).map(match => ({
      playedAt: text(match.playedAt ?? match.gametime, '时间未提供'),
      mode: text(match.mode ?? match.mapName, '模式未提供'),
      hero: text(match.hero ?? match.heroName, '英雄未提供'),
      result: normalizeResult(match.result),
      kills: stat(match.kills ?? match.killcnt),
      deaths: stat(match.deaths ?? match.deadcnt),
      assists: stat(match.assists ?? match.assistcnt)
    }))
  };
}

let currentData = null;
let resultFilter = 'all';
let visibleCount = 20;

function formatTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(date);
}

function percent(numerator, denominator) {
  return denominator ? `${Math.round(numerator / denominator * 100)}%` : '—';
}

function renderInsights(data) {
  const chronological = [...data.matches].sort((a, b) => Date.parse(a.playedAt) - Date.parse(b.playedAt));
  const recent = chronological.slice(-40);
  const recentDecided = recent.filter(match => match.result !== 'unknown');
  document.querySelector('#recent-winrate').textContent = `${percent(recentDecided.filter(match => match.result === 'win').length, recentDecided.length)} 近 ${recent.length} 场`;
  const bars = document.querySelector('#pulse-bars');
  bars.replaceChildren();
  recent.forEach((match, index) => {
    const bar = document.createElement('span');
    bar.className = `pulse-bar ${match.result}`;
    bar.style.setProperty('--bar-height', `${28 + Math.min(70, (match.kills + match.assists) * 4)}%`);
    bar.style.setProperty('--bar-delay', `${index * 12}ms`);
    bar.title = `${match.playedAt} · ${match.hero} · ${match.result === 'win' ? '胜利' : match.result === 'loss' ? '失败' : '未知'}`;
    bars.append(bar);
  });
  bars.setAttribute('aria-label', `最近 ${recent.length} 场，胜利 ${recent.filter(match => match.result === 'win').length} 场，失败 ${recent.filter(match => match.result === 'loss').length} 场`);
  document.querySelector('#pulse-range').textContent = `共 ${data.matches.length} 场快照`;

  const heroes = new Map();
  const modes = new Map();
  data.matches.forEach(match => {
    const hero = heroes.get(match.hero) || { name: match.hero, games: 0, wins: 0 };
    hero.games++; if (match.result === 'win') hero.wins++; heroes.set(match.hero, hero);
    modes.set(match.mode, (modes.get(match.mode) || 0) + 1);
  });
  const leaders = [...heroes.values()].sort((a, b) => b.games - a.games || b.wins - a.wins).slice(0, 5);
  const heroList = document.querySelector('#hero-leaders');
  heroList.replaceChildren();
  leaders.forEach((hero, index) => {
    const row = document.createElement('div'); row.className = 'hero-leader';
    const top = document.createElement('div'); top.className = 'hero-leader-top';
    const name = document.createElement('strong'); name.textContent = hero.name;
    const detail = document.createElement('span'); detail.textContent = `${hero.games} 场 · ${percent(hero.wins, hero.games)} 胜率`;
    top.append(name, detail);
    const track = document.createElement('div'); track.className = 'hero-track';
    const fill = document.createElement('span'); fill.style.width = `${hero.games / leaders[0].games * 100}%`; fill.style.setProperty('--hero-index', index);
    track.append(fill); row.append(top, track); heroList.append(row);
  });

  const modeRows = [...modes].sort((a, b) => b[1] - a[1]);
  const segments = document.querySelector('#mode-segments');
  const legend = document.querySelector('#mode-legend');
  segments.replaceChildren(); legend.replaceChildren();
  modeRows.forEach(([name, count], index) => {
    const segment = document.createElement('span'); segment.style.flex = String(count); segment.style.setProperty('--mode-index', index % 5); segment.title = `${name} · ${count} 场`; segments.append(segment);
    const item = document.createElement('div'); item.className = 'mode-item';
    const label = document.createElement('span'); label.textContent = name; label.style.setProperty('--mode-index', index % 5);
    const value = document.createElement('strong'); value.textContent = `${count} 场`;
    item.append(label, value); legend.append(item);
  });

  for (const [id, values] of [['#hero-filter', [...heroes.keys()]], ['#mode-filter', [...modes.keys()]]]) {
    const select = document.querySelector(id);
    select.replaceChildren(new Option(id === '#hero-filter' ? '全部英雄' : '全部模式', 'all'));
    values.sort((a, b) => a.localeCompare(b, 'zh-CN')).forEach(value => select.add(new Option(value, value)));
  }
}

function renderMatches() {
  if (!currentData) return;
  const heroFilter = document.querySelector('#hero-filter').value;
  const modeFilter = document.querySelector('#mode-filter').value;
  const filtered = currentData.matches.filter(match =>
    (resultFilter === 'all' || match.result === resultFilter) &&
    (heroFilter === 'all' || match.hero === heroFilter) &&
    (modeFilter === 'all' || match.mode === modeFilter));
  document.querySelector('#match-count').textContent = `筛选出 ${filtered.length} 场`;
  const list = document.querySelector('#match-list'); list.replaceChildren();
  filtered.slice(0, visibleCount).forEach(match => {
    const row = document.createElement('article'); row.className = `match-row ${match.result}`;
    const result = document.createElement('strong'); result.textContent = match.result === 'win' ? '胜利' : match.result === 'loss' ? '失败' : '未知';
    const details = document.createElement('div');
    const hero = document.createElement('b'); hero.textContent = match.hero;
    const meta = document.createElement('span'); meta.textContent = `${match.mode} / ${formatTime(match.playedAt)}`;
    details.append(hero, meta);
    const kda = document.createElement('span'); kda.className = 'match-kda'; kda.textContent = `${match.kills} / ${match.deaths} / ${match.assists}`;
    row.append(result, details, kda); list.append(row);
  });
  if (!filtered.length) {
    const empty = document.createElement('p'); empty.className = 'match-empty'; empty.textContent = '没有符合筛选条件的对局。'; list.append(empty);
  }
  document.querySelector('#show-more').hidden = filtered.length <= visibleCount;
}

function render(data) {
  currentData = data;
  resultFilter = 'all'; visibleCount = 20;
  document.querySelectorAll('[data-result]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.result === 'all')));
  const wins = data.matches.filter(match => match.result === 'win').length;
  const decided = data.matches.filter(match => match.result !== 'unknown').length;
  const counts = new Map();
  data.matches.forEach(match => { if (match.hero !== '英雄未提供') counts.set(match.hero, (counts.get(match.hero) ?? 0) + 1); });
  const favorite = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
  let streak = 0;
  for (const match of [...data.matches].sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt))) {
    if (match.result !== 'win') break;
    streak++;
  }
  document.querySelector('#player-name').textContent = data.player.name;
  document.querySelector('#player-meta').textContent = `${data.player.season} / ${data.player.rank}`;
  document.querySelector('#data-updated').textContent = `更新于 ${formatTime(data.updatedAt)}`;
  document.querySelector('#stat-matches').textContent = String(data.matches.length);
  document.querySelector('#stat-winrate').textContent = percent(wins, decided);
  document.querySelector('#stat-hero').textContent = favorite;
  document.querySelector('#stat-streak').textContent = String(streak);
  renderInsights(data); renderMatches();
  dashboard.hidden = false;
  status.textContent = data.demo ? '正在显示虚构的示例数据。' : '正在显示已同步的战绩快照。';
}

document.querySelectorAll('[data-result]').forEach(button => button.addEventListener('click', () => {
  resultFilter = button.dataset.result; visibleCount = 20;
  document.querySelectorAll('[data-result]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  renderMatches();
}));
document.querySelector('#hero-filter').addEventListener('change', () => { visibleCount = 20; renderMatches(); });
document.querySelector('#mode-filter').addEventListener('change', () => { visibleCount = 20; renderMatches(); });
document.querySelector('#show-more').addEventListener('click', () => { visibleCount += 20; renderMatches(); });

async function loadJson(raw) {
  try { render(normalizePayload(JSON.parse(raw))); }
  catch (error) { dashboard.hidden = true; status.textContent = `无法导入：${error.message}`; }
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (file) await loadJson(await file.text());
});

sampleButton.addEventListener('click', async () => {
  try {
    const response = await fetch('honor.sample.json');
    if (!response.ok) throw new Error('示例文件不可用。');
    await loadJson(await response.text());
  } catch (error) { status.textContent = `无法加载示例：${error.message}`; }
});

async function loadSyncedData() {
  try {
    const dataUrl = document.querySelector('meta[name="honor-data-url"]')?.content || 'honor.data.json';
    const response = await fetch(dataUrl, { cache: 'no-store' });
    if (response.status === 404) { status.textContent = '尚未发布真实战绩。你可以导入 JSON 或查看示例。'; return; }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    await loadJson(await response.text());
    if (!dashboard.hidden) status.textContent = '正在显示已同步的战绩快照。';
  } catch (error) {
    status.textContent = `同步快照暂不可用：${error.message}。仍可手动导入。`;
  }
}

loadSyncedData();
