const $ = selector => document.querySelector(selector);
const refreshButton = $('#refresh');
let pending = false;

function size(bytes) {
  if (bytes === null || bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const unit = bytes < 1024 ** 3 ? 'MB' : 'GB';
  const divisor = unit === 'MB' ? 1024 ** 2 : 1024 ** 3;
  return `${(bytes / divisor).toFixed(1)} ${unit}`;
}

function duration(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return days ? `${days} 天 ${hours} 小时` : hours ? `${hours} 小时 ${minutes} 分` : minutes ? `${minutes} 分钟` : `${Math.floor(seconds)} 秒`;
}

function timestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('zh-CN');
}

function step(selector, done) { $(selector).classList.toggle('done', Boolean(done)); }

async function refresh() {
  if (pending) return;
  pending = true;
  refreshButton.disabled = true;
  try {
    const response = await fetch('../api/valheim/status', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const state = await response.json();
    const monitor = state.monitor || {};
    const world = monitor.world || {};
    const backup = monitor.backup || {};
    const disk = monitor.disk || {};
    const badge = $('#state-badge');
    badge.className = `badge ${state.running ? 'badge-live' : monitor.failed ? 'badge-error' : 'badge-idle'}`;
    badge.textContent = state.running ? '世界正在运行' : monitor.failed ? '服务启动失败' : state.worldReady ? '世界已就绪 · 等待启动' : '等待世界迁入';
    $('#hero-title').textContent = state.name || '英灵神殿房间';
    $('#hero-description').textContent = state.running
      ? `“${state.world}”正在服务器运行，朋友可以随时加入。`
      : state.worldReady ? `“${state.world}”已在服务器上，等待管理员核对后启动。`
      : state.configured ? '房间参数已保存。迁入现有世界后，才能启动游戏服务。'
      : '先设置房间，再迁入现有世界。游戏服务尚未启动。';
    $('#uptime').textContent = state.running ? duration(monitor.uptimeSeconds) : '未运行';
    $('#uptime-note').textContent = state.running ? `启动于 ${timestamp(monitor.activeSince)}` : '服务尚未启动';
    $('#memory').textContent = state.running ? size(monitor.memoryBytes) : '—';
    $('#cpu').textContent = state.running && monitor.cpuSeconds !== null ? duration(monitor.cpuSeconds) : '—';
    $('#world-name').textContent = state.world || '未配置';
    $('#world-ready').textContent = state.worldReady ? '存档已就绪' : '等待导入';
    $('#world-size').textContent = state.worldReady ? size(world.bytes) : '—';
    $('#world-modified').textContent = timestamp(world.modifiedAt);
    $('#disk-free').textContent = size(disk.freeBytes);
    $('#backup-count').textContent = String(backup.count ?? 0);
    $('#backup-latest').textContent = timestamp(backup.latestAt);
    $('#network-mode').textContent = !state.configured ? '未配置' : state.crossplay ? '跨平台中继' : 'Steam 直连';
    step('#step-config', state.configured);
    step('#step-world', state.worldReady);
    step('#step-service', state.running);
    $('#checked-at').textContent = `更新于 ${new Date().toLocaleTimeString('zh-CN')}`;
    $('#dashboard-error').hidden = true;
  } catch (error) {
    $('#checked-at').textContent = '状态更新失败';
    $('#dashboard-error').textContent = `无法读取服务器状态：${error.message}。请稍后刷新。`;
    $('#dashboard-error').hidden = false;
  } finally {
    pending = false;
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener('click', refresh);
refresh();
setInterval(refresh, 15000);
