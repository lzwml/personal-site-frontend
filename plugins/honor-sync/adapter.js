export function convertDashboardPage(payload) {
  if (payload?.ok !== true || !payload.data || typeof payload.data !== 'object') {
    throw new Error('战绩看板返回了无效数据。');
  }
  const { player, matches } = payload.data;
  if (!player || !Array.isArray(matches)) throw new Error('战绩看板缺少玩家或对局列表。');
  return {
    player: {
      displayName: String(player.gameNickname || '玩家'),
      season: '当前赛季',
      rank: String(player.currentRank || '段位未提供')
    },
    matches: matches.map(match => ({
      id: String(match.externalId || match.id || ''),
      playedAt: String(match.playedAt || ''),
      mode: String(match.modeName || match.mode || '模式未提供'),
      hero: String(match.heroName || '英雄未提供'),
      result: match.result === 'win' ? 'win' : match.result === 'lose' ? 'loss' : 'unknown',
      kills: count(match.kills),
      deaths: count(match.deaths),
      assists: count(match.assists)
    })),
    total: Number(payload.data.total),
    pageSize: Number(payload.data.pageSize)
  };
}

function count(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export async function fetchDashboardSnapshot({ baseUrl, nickname, maxPages = 5, fetchImpl = fetch }) {
  const base = new URL(baseUrl);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if (base.protocol !== 'https:' && !(local && base.protocol === 'http:')) {
    throw new Error('看板地址须使用 HTTPS，或本机 HTTP。');
  }
  if (!nickname?.trim()) throw new Error('缺少游戏昵称。');
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 20) throw new Error('maxPages 须在 1–20 之间。');
  const seen = new Set();
  const result = { updatedAt: new Date().toISOString(), player: null, matches: [] };
  for (let page = 1; page <= maxPages; page++) {
    const url = new URL(`api/players/${encodeURIComponent(nickname.trim())}`, `${base.href.replace(/\/$/, '')}/`);
    url.search = new URLSearchParams({ range: 'all', mode: 'all', result: 'all', page: String(page) }).toString();
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(15000), headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`战绩看板请求失败：HTTP ${response.status}`);
    const current = convertDashboardPage(await response.json());
    result.player = current.player;
    for (const match of current.matches) {
      const key = match.id || `${match.playedAt}:${match.hero}:${match.result}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const { id, ...publicMatch } = match;
      result.matches.push(publicMatch);
    }
    if (!current.matches.length || (Number.isFinite(current.total) && result.matches.length >= current.total)) break;
    if (Number.isFinite(current.pageSize) && current.matches.length < current.pageSize) break;
  }
  if (!result.matches.length) throw new Error('没有可展示的对局，未覆盖原有快照。');
  return result;
}
