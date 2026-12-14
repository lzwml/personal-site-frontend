import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { chmod, mkdir, readdir, stat, unlink } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';

const uploadDir = '/home/admin/.config/personal-site/valheim-uploads';
const maxZipBytes = 512 * 1024 * 1024;
const idPattern = /^[0-9a-f]{32}$/;

async function control(action: 'preview' | 'import', id: string): Promise<Record<string, unknown>> {
  if (!idPattern.test(id)) throw new Error('上传编号无效。');
  return new Promise((resolve, reject) => {
    const child = spawn('/usr/bin/sudo', ['-n', '/usr/local/sbin/valheim-import', action, id], {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk.toString(); if (output.length > 8192) child.kill(); });
    child.on('error', () => reject(new Error('无法连接存档管理程序。')));
    child.on('close', code => {
      try {
        const result = JSON.parse(output) as Record<string, unknown>;
        if (code === 0) resolve(result);
        else reject(new Error(typeof result.error === 'string' ? result.error : '存档处理失败。'));
      } catch { reject(new Error('存档管理程序没有返回有效结果。')); }
    });
  });
}

async function cleanOldUploads() {
  const entries = await readdir(uploadDir);
  for (const name of entries) {
    if (!/^[0-9a-f]{32}\.zip$/.test(name)) continue;
    const path = `${uploadDir}/${name}`;
    const info = await stat(path);
    if (Date.now() - info.mtimeMs > 24 * 60 * 60 * 1000) await unlink(path);
  }
}

export async function stageValheimWorld(req: IncomingMessage) {
  if (req.headers['content-type'] !== 'application/zip') throw new Error('请选择 ZIP 格式的世界存档。');
  const length = Number(req.headers['content-length']);
  if (!Number.isFinite(length) || length < 1 || length > maxZipBytes) throw new Error('ZIP 不能超过 512 MB。');
  await mkdir(uploadDir, { recursive: true, mode: 0o700 });
  await chmod(uploadDir, 0o700);
  await cleanOldUploads();
  const id = randomBytes(16).toString('hex');
  const path = `${uploadDir}/${id}.zip`;
  let received = 0;
  try {
    await pipeline(req, new Transform({
      transform(chunk, _encoding, callback) {
        received += chunk.length;
        if (received > maxZipBytes) callback(new Error('ZIP 不能超过 512 MB。'));
        else callback(null, chunk);
      }
    }), createWriteStream(path, { flags: 'wx', mode: 0o600 }));
    if (received !== length) throw new Error('上传大小不一致，请重新选择文件。');
    const preview = await control('preview', id);
    return { id, ...preview };
  } catch (error) {
    await unlink(path).catch(() => {});
    throw error;
  }
}

export const importValheimWorld = (id: string) => control('import', id);
