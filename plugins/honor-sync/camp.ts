import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { CampWzryApiClient } from './vendor/camp/camp-client';
import type { FetchResult } from './vendor/wzry-api';

export function toCampSnapshot(data: FetchResult) {
  const matches = data.matches.map(match => ({
    playedAt: match.playedAt.toISOString(),
    mode: match.modeName || match.mode,
    hero: match.heroName,
    result: match.result === 'win' ? 'win' : 'loss',
    kills: match.kills,
    deaths: match.deaths,
    assists: match.assists
  }));
  if (!matches.length) throw new Error('没有可展示的对局，未覆盖原有快照。');
  return {
    updatedAt: new Date().toISOString(),
    player: { displayName: data.profile.gameNickname, season: '当前赛季', rank: data.profile.currentRank },
    matches
  };
}

export async function syncCampMatches(campId: string, output: string) {
  if (!/^\d{5,15}$/.test(campId)) throw new Error('请输入 5–15 位数字营地 ID。');
  const client = new CampWzryApiClient();
  const snapshot = toCampSnapshot(await client.fetchBattles(campId, { enrichDetails: false }));
  const target = resolve(output);
  await mkdir(dirname(target), { recursive: true });
  const temporary = `${target}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(snapshot, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  await rename(temporary, target);
  return { count: snapshot.matches.length, target };
}
