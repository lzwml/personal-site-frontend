import test from 'node:test';
import assert from 'node:assert/strict';
import { toCampSnapshot } from './camp';
import type { FetchResult } from './vendor/wzry-api';

test('camp snapshot contains display fields without login or camp identifiers', () => {
  const data = {
    profile: { campId: '123456789', gameNickname: '玩家', currentRank: '王者', currentStars: 12 },
    matches: [{ externalId: 'private-id', playedAt: new Date('2026-12-01T12:00:00Z'), mode: 'ranked', modeName: '排位赛', heroName: '英雄', result: 'win', kills: 8, deaths: 2, assists: 9, rawJson: 'sensitive' }]
  } as FetchResult;
  const snapshot = toCampSnapshot(data);
  assert.equal(snapshot.matches[0].hero, '英雄');
  assert.doesNotMatch(JSON.stringify(snapshot), /123456789|private-id|sensitive/);
});
