import { spawn } from 'node:child_process';

type Config = { name?: unknown; world?: unknown; password?: unknown; crossplay?: unknown; public?: unknown };

function control(action: 'status' | 'save', input?: Config): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const child = spawn('/usr/bin/sudo', ['-n', '/usr/local/sbin/valheim-control', action], {
      stdio: ['pipe', 'pipe', 'pipe']
    });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk.toString(); if (output.length > 4096) child.kill(); });
    child.on('error', () => reject(new Error('无法连接游戏管理程序。')));
    child.on('close', code => {
      try {
        const result = JSON.parse(output) as Record<string, unknown>;
        if (code === 0) resolve(result);
        else reject(new Error(typeof result.error === 'string' ? result.error : '游戏配置操作失败。'));
      } catch { reject(new Error('游戏管理程序没有返回有效结果。')); }
    });
    child.stdin.end(input === undefined ? '' : JSON.stringify(input));
  });
}

export const getValheimStatus = () => control('status');
export const saveValheimConfig = (input: Config) => control('save', input);
