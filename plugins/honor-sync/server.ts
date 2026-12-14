import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { getValheimStatus, saveValheimConfig } from './valheim';
import { stageValheimWorld, importValheimWorld } from './valheim-import';
import { execFile } from 'node:child_process';
import { chmod, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createWechatLoginSession, pollWechatLoginOnce } from './vendor/camp/wechat-login';
import { getCampAuthStatus, readCampAuth, writeCampAuth } from './vendor/camp/auth-store';
import { syncCampMatches } from './camp';
import { createQqLoginSession, getQqSessionSummaries, pollQqLogin } from './qq-login';
import { getDeltaBindingStatus, getDeltaQr, pollDeltaLogin, startDeltaLogin } from '../delta-sync/binding';

const here = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.HONOR_CAMP_PORT || 4175);
const output = process.env.HONOR_OUTPUT || resolve(here, '../../honor.data.json');
const publicOutput = process.env.HONOR_PUBLIC_OUTPUT || '';
const allowedHost = `127.0.0.1:${port}`;
const publicOrigin = process.env.HONOR_PUBLIC_ORIGIN || '';
const publicHost = publicOrigin ? new URL(publicOrigin).host : '';
let busy = false;
let deltaBusy = false;
let valheimImportBusy = false;
const runFile = promisify(execFile);
const deltaPrivateSnapshot = resolve(here, '../../delta.data.json');
const deltaPublicSnapshot = '/var/www/personal-data/delta.data.json';

async function publishSnapshot() {
  const snapshot = await readFile(output);
  const temporary = `${publicOutput}.${process.pid}.tmp`;
  await writeFile(temporary, snapshot, { mode: 0o640 });
  await chmod(temporary, 0o640);
  await rename(temporary, publicOutput);
}


function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(data));
}

async function body(req: IncomingMessage) {
  let raw = '';
  for await (const part of req) {
    raw += part.toString();
    if (raw.length > 1024) throw new Error('请求过大。');
  }
  return JSON.parse(raw || '{}') as Record<string, unknown>;
}

const server = createServer(async (req, res) => {
  const origin = `http://${allowedHost}`;
  const requestOrigin = req.headers.host === allowedHost ? origin : req.headers.host === publicHost ? publicOrigin : '';
  if (!requestOrigin || (req.method === 'POST' && req.headers.origin !== requestOrigin)) {
    return json(res, 403, { error: '仅允许本机管理页面访问。' });
  }
  try {
    const path = new URL(req.url || '/', origin).pathname;
    if (req.method === 'GET' && path === '/') {
      const html = await readFile(resolve(here, 'admin.html'));
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'",
        'X-Content-Type-Options': 'nosniff'
      });
      return res.end(html);
    }
    if (req.method === 'GET' && path === '/admin.css') {
      const css = await readFile(resolve(here, 'admin.css'));
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(css);
    }
    if (req.method === 'GET' && path === '/admin.js') {
      const js = await readFile(resolve(here, 'admin.js'));
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(js);
    }
    if (req.method === 'GET' && path === '/valheim/') {
      const html = await readFile(resolve(here, 'valheim-dashboard.html'));
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'",
        'X-Content-Type-Options': 'nosniff'
      });
      return res.end(html);
    }
    if (req.method === 'GET' && path === '/valheim/valheim-dashboard.css') {
      const css = await readFile(resolve(here, 'valheim-dashboard.css'));
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(css);
    }
    if (req.method === 'GET' && path === '/valheim/valheim-dashboard.js') {
      const js = await readFile(resolve(here, 'valheim-dashboard.js'));
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(js);
    }
    if (req.method === 'GET' && path === '/preview/') {
      const html = (await readFile(resolve(here, '../../honor.html'), 'utf8'))
        .replace('<head>', '<head><base href="/personal/"><meta name="honor-data-url" content="/personal/settings/preview/honor.data.json">')
        .replace('王者战绩 · 个人站预览', '王者战绩 · 私有预览')
        .replace('<span class="preview-label">设计预览</span>', '<span class="preview-label">私有预览</span>');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; base-uri 'self'",
        'X-Content-Type-Options': 'nosniff'
      });
      return res.end(html);
    }
    if (req.method === 'GET' && path === '/preview/honor.data.json') {
      try {
        const snapshot = await readFile(output);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        return res.end(snapshot);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return json(res, 404, { error: '尚无战绩快照。' });
        throw error;
      }
    }
    if (req.method === 'POST' && path === '/api/valheim/upload') {
      return json(res, 200, await stageValheimWorld(req));
    }
    if (req.method === 'POST' && path === '/api/valheim/import') {
      if (valheimImportBusy) return json(res, 409, { error: '正在导入世界，请稍候。' });
      const { id } = await body(req);
      if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) return json(res, 400, { error: '上传编号无效。' });
      valheimImportBusy = true;
      try { return json(res, 200, await importValheimWorld(id)); }
      finally { valheimImportBusy = false; }
    }
    if (req.method === 'GET' && path === '/api/valheim/status') return json(res, 200, await getValheimStatus());
    if (req.method === 'POST' && path === '/api/valheim/config') return json(res, 200, await saveValheimConfig(await body(req)));
    if (req.method === 'GET' && path === '/api/status') return json(res, 200, getCampAuthStatus());
    if (req.method === 'GET' && path === '/api/delta/status') return json(res, 200, await getDeltaBindingStatus());
    if (req.method === 'GET' && path === '/api/delta/snapshot/status') {
      try {
        const snapshot = JSON.parse(await readFile(deltaPrivateSnapshot, 'utf8'));
        let published = false;
        try { await readFile(deltaPublicSnapshot); published = true; } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
        }
        return json(res, 200, { exists: true, published, count: Array.isArray(snapshot.matches) ? snapshot.matches.length : 0,
          season: snapshot.season, updatedAt: snapshot.updatedAt });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return json(res, 200, { exists: false });
        throw error;
      }
    }
    if (req.method === 'POST' && path === '/api/delta/start') return json(res, 200, await startDeltaLogin());
    if (req.method === 'POST' && path === '/api/delta/poll') return json(res, 200, await pollDeltaLogin());
    if (req.method === 'POST' && path === '/api/delta/sync') {
      if (deltaBusy) return json(res, 409, { error: '三角洲同步正在进行。' });
      const { season } = await body(req);
      if (typeof season !== 'number' || !Number.isInteger(season) || season < 1 || season > 9999) {
        return json(res, 400, { error: '请输入有效的赛季编号。' });
      }
      deltaBusy = true;
      try {
        const { stdout } = await runFile('/usr/bin/python3',
          [resolve(here, '../delta-sync/sync_live.py'), '--season', String(season), '--publish'],
          { timeout: 120000, maxBuffer: 2048 });
        const result = JSON.parse(stdout);
        return json(res, 200, { count: result.matches, season: result.season, published: result.published });
      } catch {
        throw new Error('三角洲同步失败，请检查绑定状态或上游服务。');
      } finally { deltaBusy = false; }
    }
    if (req.method === 'GET' && path === '/api/delta/qr') {
      const qr = await getDeltaQr();
      res.writeHead(200, { 'Content-Type': qr.contentType, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(qr.bytes);
    }
    if (req.method === 'GET' && path === '/api/snapshot/status') {
      try {
        const snapshot = JSON.parse(await readFile(output, 'utf8'));
        return json(res, 200, { exists: true, count: Array.isArray(snapshot.matches) ? snapshot.matches.length : 0, updatedAt: snapshot.updatedAt || null });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return json(res, 200, { exists: false });
        throw error;
      }
    }
    if (req.method === 'GET' && path === '/api/qq/sessions') return json(res, 200, await getQqSessionSummaries());
    if (req.method === 'POST' && path === '/api/login/start') {
      const session = await createWechatLoginSession();
      return json(res, 200, { taskId: session.taskId, qr: session.qrcodeBase64, expiresAt: session.expiresAt });
    }
    if (req.method === 'POST' && path === '/api/qq/start') {
      return json(res, 200, await createQqLoginSession());
    }
    if (req.method === 'POST' && path === '/api/qq/poll') {
      const { taskId } = await body(req);
      if (typeof taskId !== 'string' || !/^[0-9a-f-]{36}$/i.test(taskId)) return json(res, 400, { error: '扫码会话无效。' });
      const result = await pollQqLogin(taskId);
      return json(res, 200, result.status === 'success' ? { status: 'success', account: getCampAuthStatus(), campId: result.campId } : result);
    }
    if (req.method === 'POST' && path === '/api/login/poll') {
      const { taskId } = await body(req);
      if (typeof taskId !== 'string' || !/^[0-9a-f-]{36}$/i.test(taskId)) return json(res, 400, { error: '扫码会话无效。' });
      const result = await pollWechatLoginOnce(taskId);
      if (result.status === 'success') {
        writeCampAuth(result.account);
        return json(res, 200, { status: 'success', account: getCampAuthStatus(), campId: result.account.userId });
      }
      return json(res, 200, result);
    }
    if (req.method === 'POST' && path === '/api/sync') {
      if (busy) return json(res, 409, { error: '同步正在进行。' });
      const { campId } = await body(req);
      const id = String(campId || readCampAuth()?.userId || '').trim();
      busy = true;
      try {
        const result = await syncCampMatches(id, output);
        if (publicOutput) await publishSnapshot();
        return json(res, 200, { count: result.count, published: Boolean(publicOutput) });
      }
      finally { busy = false; }
    }
    json(res, 404, { error: '页面不存在。' });
  } catch (error) {
    json(res, 500, { error: error instanceof Error ? error.message : '操作失败。' });
  }
});

server.requestTimeout = 30 * 60 * 1000;
server.listen(port, '127.0.0.1', () => {
  console.log(`王者营地插件管理页：http://127.0.0.1:${port}/`);
});
