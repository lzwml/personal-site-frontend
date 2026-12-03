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

function render(data) {
  const wins = data.matches.filter(match => match.result === 'win').length;
  const decided = data.matches.filter(match => match.result !== 'unknown').length;
  const counts = new Map();
  data.matches.forEach(match => {
    if (match.hero !== '英雄未提供') counts.set(match.hero, (counts.get(match.hero) ?? 0) + 1);
  });
  const favorite = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
  document.querySelector('#player-name').textContent = data.player.name;
  document.querySelector('#player-meta').textContent = `${data.player.season} / ${data.player.rank}`;
  document.querySelector('#data-updated').textContent = `数据时间：${data.updatedAt}`;
  document.querySelector('#stat-matches').textContent = String(data.matches.length);
  document.querySelector('#stat-winrate').textContent = decided ? `${Math.round(wins / decided * 100)}%` : '—';
  document.querySelector('#stat-hero').textContent = favorite;
  document.querySelector('#match-count').textContent = `显示 ${data.matches.length} 场`;
  const list = document.querySelector('#match-list');
  list.replaceChildren();
  data.matches.forEach(match => {
    const row = document.createElement('article');
    row.className = `match-row ${match.result}`;
    const result = document.createElement('strong');
    result.textContent = match.result === 'win' ? '胜利' : match.result === 'loss' ? '失败' : '未知';
    const details = document.createElement('div');
    const hero = document.createElement('b');
    hero.textContent = match.hero;
    const meta = document.createElement('span');
    meta.textContent = `${match.mode} / ${match.playedAt}`;
    details.append(hero, meta);
    const kda = document.createElement('span');
    kda.className = 'match-kda';
    kda.textContent = `${match.kills} / ${match.deaths} / ${match.assists}`;
    row.append(result, details, kda);
    list.append(row);
  });
  dashboard.hidden = false;
  status.textContent = data.demo ? '正在显示虚构的示例数据。' : '战绩文件已在本地浏览器中读取。';
}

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
