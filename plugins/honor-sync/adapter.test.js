import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchDashboardSnapshot } from './adapter.js';

test('converts paginated dashboard data without leaking camp IDs or auth fields', async () => {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(String(url));
    const page = Number(url.searchParams.get('page'));
    return {
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          player: { gameNickname: '玩家', campId: '123456', currentRank: '王者', token: 'secret' },
          total: 2,
          pageSize: 1,
          matches: [{ externalId: String(page), playedAt: `2026-12-0${page}`, modeName: '排位赛', heroName: '英雄', result: page === 1 ? 'win' : 'lose', kills: 3, deaths: 1, assists: 4 }]
        }
      })
    };
  };
  const result = await fetchDashboardSnapshot({ baseUrl: 'http://127.0.0.1:3000/wzry/', nickname: '玩家', fetchImpl });
  assert.equal(calls.length, 2);
  assert.match(calls[0], /\/wzry\/api\/players\/.*page=1/);
  assert.deepEqual(result.matches.map(match => match.result), ['win', 'loss']);
  assert.equal(result.player.rank, '王者');
  assert.doesNotMatch(JSON.stringify(result), /123456|secret|externalId/);
});

test('rejects insecure remote dashboard URLs', async () => {
  await assert.rejects(fetchDashboardSnapshot({ baseUrl: 'http://example.com', nickname: '玩家' }), /HTTPS/);
});
