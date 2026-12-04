import { chmod, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const apiOrigin = 'http://127.0.0.1:8765';
const owner = 'personal-site-owner';
const keyFile = process.env.DELTA_API_KEY_FILE || '/home/admin/.config/personal-site/delta-api-key';
const dataDir = resolve(fileURLToPath(new URL('.', import.meta.url)), 'data');
const sessionFile = resolve(dataDir, 'session.json');
let pendingSession = '';

async function call(path: string, method = 'GET', payload?: object) {
  const key = (await readFile(keyFile, 'utf8')).trim();
  if (key.length < 32) throw new Error('三角洲接口密钥未配置。');
  let response: Response;
  try {
    response = await fetch(`${apiOrigin}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        'X-User-ID': owner,
        ...(payload ? { 'Content-Type': 'application/json' } : {})
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
      signal: AbortSignal.timeout(30000)
    });
  } catch {
    throw new Error('三角洲登录服务暂不可用，请稍后重试。');
  }
  if (!response.ok) {
    if (response.status === 410) throw new Error('二维码已过期，请重新生成。');
    if (response.status === 429) throw new Error('操作过于频繁，请稍后重试。');
    throw new Error(`三角洲登录服务返回 HTTP ${response.status}。`);
  }
  return response;
}

export async function getDeltaBindingStatus() {
  try {
    const stored = JSON.parse(await readFile(sessionFile, 'utf8'));
    return { bound: typeof stored.sessionId === 'string' && stored.sessionId.length > 0,
      boundAt: typeof stored.boundAt === 'string' ? stored.boundAt : null };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { bound: false, boundAt: null };
    throw error;
  }
}

export async function startDeltaLogin() {
  const response = await call('/v1/login/sessions', 'POST', { provider: 'qq' });
  const session = await response.json() as { session_id?: unknown; expires_in?: unknown };
  if (typeof session.session_id !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(session.session_id)) {
    throw new Error('三角洲登录服务返回了无效会话。');
  }
  pendingSession = session.session_id;
  return { expiresIn: typeof session.expires_in === 'number' ? session.expires_in : 300 };
}

export async function getDeltaQr() {
  if (!pendingSession) throw new Error('请先生成二维码。');
  const response = await call(`/v1/login/sessions/${pendingSession}/qr`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > 1024 * 1024) throw new Error('二维码数据过大。');
  const contentType = response.headers.get('content-type') || '';
  if (!['image/png', 'image/jpeg', 'image/gif'].some(type => contentType.startsWith(type))) {
    throw new Error('三角洲登录服务返回了无效二维码。');
  }
  return { bytes, contentType };
}

export async function pollDeltaLogin() {
  if (!pendingSession) return { status: 'idle' };
  const response = await call(`/v1/login/sessions/${pendingSession}`);
  const result = await response.json() as { state?: unknown; retry_after?: unknown };
  const state = result.state;
  if (state === 'authenticated') {
    await mkdir(dataDir, { recursive: true, mode: 0o700 });
    const temporary = `${sessionFile}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify({ sessionId: pendingSession, boundAt: new Date().toISOString() }), { mode: 0o600 });
    await chmod(temporary, 0o600);
    await rename(temporary, sessionFile);
    pendingSession = '';
    return { status: 'success' };
  }
  if (state === 'expired' || state === 'verification_required') {
    pendingSession = '';
    return { status: state };
  }
  if (state === 'pending' || state === 'scanned' || state === 'qq_authorized') {
    return { status: state, retryAfter: typeof result.retry_after === 'number' ? result.retry_after : 2 };
  }
  throw new Error('三角洲登录服务返回了未知状态。');
}
