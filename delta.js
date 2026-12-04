const statusNode = document.querySelector('#delta-status');
const board = document.querySelector('#delta-board');
const metricLabels = {matches: '赛季对局', extractions: '撤离', extractionRate: '撤离率', kills: '击杀'};
const queueLabels = {sol: '烽火地带', tdm: '全面战场'};
const safeText = (value, fallback = '—') => typeof value === 'string' && value.trim() ? value.trim() : fallback;
const safeNumber = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value.toLocaleString('zh-CN') : '—';
const safeProfit = value => typeof value === 'number' && Number.isFinite(value) ? `损益 ${value > 0 ? '+' : ''}${value.toLocaleString('zh-CN')}` : '损益未知';

function setStatus(message, kind = '') {
  statusNode.textContent = message;
  statusNode.dataset.kind = kind;
}

function validate(data) {
  if (!data || data.schemaVersion !== 1 || !['sol', 'tdm'].includes(data.queue) ||
      !Number.isInteger(data.season) || data.season < 1 ||
      !data.player || typeof data.player !== 'object' ||
      !data.summary || typeof data.summary !== 'object' || !Array.isArray(data.matches)) {
    throw new Error('文件不是本站支持的三角洲快照。');
  }
  if (data.matches.length > 1000 || data.matches.some(row => !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('对局列表格式不正确。');
  }
  return data;
}

function render(data, origin = 'published') {
  validate(data);
  document.querySelector('#delta-player').textContent = safeText(data.player.nickname, 'PC 国服干员');
  document.querySelector('#delta-meta').textContent = `${queueLabels[data.queue]} · 第 ${data.season} 赛季`;
  const date = new Date(data.updatedAt);
  document.querySelector('#delta-updated').textContent = Number.isNaN(date.getTime()) ? '更新时间未知' : `更新于 ${date.toLocaleString('zh-CN')}`;
  const metrics = document.querySelector('#delta-metrics');
  metrics.replaceChildren();
  for (const [key, label] of Object.entries(metricLabels)) {
    const cell = document.createElement('div');
    const title = document.createElement('span'); title.textContent = label;
    const value = document.createElement('strong'); value.textContent = key === 'extractionRate' && typeof data.summary[key] === 'number'
      ? `${safeNumber(data.summary[key])}%` : safeNumber(data.summary[key]);
    cell.append(title, value); metrics.append(cell);
  }
  document.querySelector('#delta-count').textContent = `${data.matches.length} 场已同步`;
  const records = document.querySelector('#delta-records');
  records.replaceChildren();
  if (!data.matches.length) {
    const empty = document.createElement('p'); empty.className = 'delta-empty';
    empty.textContent = '这份快照暂时没有逐场记录。'; records.append(empty);
  }
  for (const row of data.matches) {
    const item = document.createElement('article'); item.className = 'delta-record';
    const main = document.createElement('div');
    const heading = document.createElement('h3'); heading.textContent = safeText(row.map, '未提供地图');
    const meta = document.createElement('p'); meta.textContent = safeText(row.time, '对局时间未知');
    main.append(heading, meta);
    const numbers = document.createElement('span'); numbers.className = 'numbers';
    numbers.textContent = `击杀 ${safeNumber(row.kills)} · 击杀干员 ${safeNumber(row.operatorKills)} · 助攻 ${safeNumber(row.assists)}`;
    const result = document.createElement('span'); result.className = row.profitLoss < 0 ? 'outcome loss' : 'outcome'; result.textContent = safeProfit(row.profitLoss);
    item.append(main, numbers, result); records.append(item);
  }
  board.hidden = false;
  const sample = origin === 'sample';
  setStatus(sample ? '正在展示虚构样本，所有数值仅用于体验页面。' : origin === 'local' ? '正在展示本机导入的快照，仅当前浏览器可见。' : '正在展示已发布的战绩快照。', sample ? 'sample' : '');
  document.querySelector('#delta-footnote').textContent = origin === 'published'
    ? '页面只读取已发布的脱敏快照；游戏登录凭证不会发送到浏览器。'
    : '当前三角洲数据接入仍在验证，尚未发布真实账号战绩。公开前会核对字段与数据范围。';
}

async function load(url, sample = false) {
  setStatus(sample ? '正在读取虚构样本…' : '正在读取战绩快照…');
  try {
    const response = await fetch(url, {cache: 'no-store'});
    if (response.status === 404 && !sample) { board.hidden = true; setStatus('尚未发布真实战绩。可以查看虚构样本或导入本机快照。'); return; }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    render(await response.json(), sample ? 'sample' : 'published');
  } catch (error) {
    board.hidden = true;
    setStatus('战绩读取失败。请稍后重试，或查看虚构样本。', 'error');
  }
}

document.querySelector('#delta-sample').addEventListener('click', () => load('delta.sample.json', true));
document.querySelector('#delta-file').addEventListener('change', async event => {
  const file = event.target.files?.[0]; if (!file) return;
  try { render(JSON.parse(await file.text()), 'local'); }
  catch (error) { board.hidden = true; setStatus(error instanceof SyntaxError ? '文件不是有效的 JSON。' : error.message, 'error'); }
  event.target.value = '';
});
load('delta.data.json');
