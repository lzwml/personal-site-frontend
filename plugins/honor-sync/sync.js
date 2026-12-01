import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchDashboardSnapshot } from './adapter.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const baseUrl = process.env.HONOR_DASHBOARD_URL;
const nickname = process.env.HONOR_NICKNAME;
const output = resolve(process.env.HONOR_OUTPUT || resolve(root, 'honor.data.json'));

if (!baseUrl || !nickname) {
  console.error('请先设置 HONOR_DASHBOARD_URL 和 HONOR_NICKNAME。');
  process.exitCode = 1;
} else {
  try {
    const snapshot = await fetchDashboardSnapshot({ baseUrl, nickname });
    await mkdir(dirname(output), { recursive: true });
    const temporary = `${output}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(snapshot, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
    await rename(temporary, output);
    console.log(`已同步 ${snapshot.matches.length} 场对局：${output}`);
  } catch (error) {
    console.error(`同步失败：${error.message}`);
    process.exitCode = 1;
  }
}
