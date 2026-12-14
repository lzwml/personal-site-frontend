const account = document.querySelector('#account');
const start = document.querySelector('#start');
const startQq = document.querySelector('#start-qq');
const qr = document.querySelector('#qr');
const message = document.querySelector('#message');
const sync = document.querySelector('#sync');
const syncMessage = document.querySelector('#sync-message');
const snapshotStatus = document.querySelector('#snapshot-status');
let timer;

async function api(path, data) {
  const response = await fetch(path, data === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
  return result;
}

async function status() {
  const result = await api('api/status');
  account.textContent = result.accounts?.length
    ? `已绑定：${result.accounts.map(item => `${item.loginPlatform === 'qq' ? 'QQ' : '微信'} ${item.nickname || '营地账号'}（${item.userId}）`).join('；')}`
    : '尚未绑定王者营地账号。';
  if (result.accounts?.length) account.textContent += '。登录凭证已保存在服务器，更新战绩无需再次扫码。';
}

async function updateSnapshotStatus() {
  const result = await api('api/snapshot/status');
  snapshotStatus.textContent = result.exists
    ? `最近更新：${new Date(result.updatedAt).toLocaleString('zh-CN')} · ${result.count} 场对局（已公开）`
    : '尚无服务器战绩快照。';
}

async function beginLogin(platform) {
  clearTimeout(timer);
  start.disabled = true;
  startQq.disabled = true;
  message.textContent = '正在生成二维码…';
  try {
    const session = await api(platform === 'qq' ? 'api/qq/start' : 'api/login/start', {});
    qr.src = session.qr.startsWith('data:') ? session.qr : `data:image/png;base64,${session.qr}`;
    qr.hidden = false;
    message.textContent = `请用${platform === 'qq' ? '手机 QQ' : '微信'}扫码，并在手机上确认。`;
    async function poll() {
      try {
        const result = await api(platform === 'qq' ? 'api/qq/poll' : 'api/login/poll', { taskId: session.taskId });
        if (result.status === 'scanned') message.textContent = '已扫码，请在手机上确认。';
        if (result.message && !['error', 'expired', 'canceled'].includes(result.status)) message.textContent = result.message;
        if (result.status === 'success') {
          qr.hidden = true; start.disabled = false; startQq.disabled = false;
          if (result.campId) document.querySelector('#camp-id').value = result.campId;
          message.textContent = `绑定成功，已选中${platform === 'qq' ? ' QQ' : '微信'}账号。`; await status();
          return;
        }
        if (['expired', 'canceled', 'error'].includes(result.status)) {
          qr.hidden = true; start.disabled = false; startQq.disabled = false;
          message.textContent = result.message || '二维码已失效，请重新生成。';
          return;
        }
        timer = setTimeout(poll, 2500);
      } catch (error) { start.disabled = false; startQq.disabled = false; message.textContent = error.message; }
    }
    timer = setTimeout(poll, 2500);
  } catch (error) { start.disabled = false; startQq.disabled = false; message.textContent = error.message; }
}

start.addEventListener('click', () => beginLogin('wechat'));
startQq.addEventListener('click', () => beginLogin('qq'));

sync.addEventListener('click', async () => {
  sync.disabled = true;
  syncMessage.textContent = '正在同步战绩…';
  try {
    const result = await api('api/sync', { campId: document.querySelector('#camp-id').value.trim() });
    syncMessage.textContent = `更新完成：${result.count} 场对局已发布到王者战绩页。`;
    await updateSnapshotStatus();
  } catch (error) { syncMessage.textContent = `同步失败：${error.message}`; }
  finally { sync.disabled = false; }
});

status().catch(error => { account.textContent = error.message; });
updateSnapshotStatus().catch(error => { snapshotStatus.textContent = `无法读取最近更新：${error.message}`; });

const deltaAccount = document.querySelector('#delta-account');
const deltaStart = document.querySelector('#delta-start');
const deltaQr = document.querySelector('#delta-qr');
const deltaMessage = document.querySelector('#delta-message');
const deltaSync = document.querySelector('#delta-sync');
const deltaSyncMessage = document.querySelector('#delta-sync-message');
const deltaSnapshotStatus = document.querySelector('#delta-snapshot-status');
let deltaTimer;

async function deltaStatus() {
  const result = await api('api/delta/status');
  deltaAccount.textContent = result.bound
    ? `已保存 QQ 绑定会话（${new Date(result.boundAt).toLocaleString('zh-CN')}）。登录有效性将在读取战绩时检查。`
    : '尚未绑定三角洲行动账号。';
  deltaSync.disabled = !result.bound;
}

async function updateDeltaSnapshotStatus() {
  const result = await api('api/delta/snapshot/status');
  deltaSnapshotStatus.textContent = result.exists
    ? `第 ${result.season} 赛季 · ${result.count} 场近期对局 · ${result.published ? '已公开' : '私有预览'} · 更新于 ${new Date(result.updatedAt).toLocaleString('zh-CN')}`
    : '尚无三角洲战绩快照。';
}

deltaStart.addEventListener('click', async () => {
  clearTimeout(deltaTimer);
  deltaStart.disabled = true;
  deltaQr.hidden = true;
  deltaMessage.textContent = '正在生成三角洲登录二维码…';
  try {
    const session = await api('api/delta/start', {});
    deltaQr.src = `api/delta/qr?t=${Date.now()}`;
    deltaQr.hidden = false;
    deltaMessage.textContent = '请用手机 QQ 扫码，并在手机上确认。';
    const deadline = Date.now() + Math.min(session.expiresIn || 300, 300) * 1000;
    async function poll() {
      if (Date.now() > deadline) {
        deltaQr.hidden = true;
        deltaStart.disabled = false;
        deltaMessage.textContent = '二维码已过期，请重新生成。';
        return;
      }
      try {
        const result = await api('api/delta/poll', {});
        if (result.status === 'success') {
          deltaQr.hidden = true;
          deltaStart.disabled = false;
          deltaMessage.textContent = 'QQ 账号绑定成功。';
          await deltaStatus();
          return;
        }
        if (result.status === 'expired' || result.status === 'verification_required' || result.status === 'idle') {
          deltaQr.hidden = true;
          deltaStart.disabled = false;
          deltaMessage.textContent = result.status === 'verification_required'
            ? 'QQ 要求额外验证，请在手机上完成后重新扫码。' : '二维码已失效，请重新生成。';
          return;
        }
        if (result.status === 'scanned') deltaMessage.textContent = '已扫码，请在手机 QQ 上确认。';
        if (result.status === 'qq_authorized') deltaMessage.textContent = 'QQ 已授权，正在完成游戏登录…';
        deltaTimer = setTimeout(poll, Math.max(2, result.retryAfter || 2) * 1000);
      } catch (error) {
        deltaStart.disabled = false;
        deltaQr.hidden = true;
        deltaMessage.textContent = `绑定失败：${error.message}`;
      }
    }
    deltaTimer = setTimeout(poll, 2500);
  } catch (error) {
    deltaStart.disabled = false;
    deltaMessage.textContent = `无法开始绑定：${error.message}`;
  }
});

deltaStatus().catch(error => { deltaAccount.textContent = `无法检查三角洲绑定：${error.message}`; });
updateDeltaSnapshotStatus().catch(error => { deltaSnapshotStatus.textContent = `无法检查三角洲快照：${error.message}`; });

deltaSync.addEventListener('click', async () => {
  const season = document.querySelector('#delta-season').valueAsNumber;
  if (!Number.isInteger(season) || season < 1 || season > 9999) {
    deltaSyncMessage.textContent = '请输入有效的赛季编号。';
    return;
  }
  deltaSync.disabled = true;
  deltaSyncMessage.textContent = '正在同步三角洲战绩…';
  try {
    const result = await api('api/delta/sync', { season });
    deltaSyncMessage.textContent = `更新完成：第 ${result.season} 赛季，${result.count} 场近期对局已发布。`;
    await updateDeltaSnapshotStatus();
  } catch (error) { deltaSyncMessage.textContent = `同步失败：${error.message}`; }
  finally { deltaSync.disabled = false; }
});

const valheimForm = document.querySelector('#valheim-form');
const valheimStatus = document.querySelector('#valheim-status');
const valheimMessage = document.querySelector('#valheim-message');
const valheimSave = document.querySelector('#valheim-save');

async function updateValheimStatus() {
  const state = await api('api/valheim/status');
  valheimStatus.textContent = state.running ? '游戏服务正在运行。' : state.configured
    ? '配置已保存，游戏服务尚未启动。' : '尚未配置房间。';
  if (state.configured) {
    document.querySelector('#valheim-name').value = state.name || '';
    document.querySelector('#valheim-world').value = state.world || '';
    document.querySelector('#valheim-crossplay').checked = Boolean(state.crossplay);
    document.querySelector('#valheim-public').checked = Boolean(state.public);
  }
}

valheimForm.addEventListener('submit', async event => {
  event.preventDefault();
  valheimSave.disabled = true;
  valheimMessage.textContent = '正在保存房间配置…';
  try {
    await api('api/valheim/config', {
      name: document.querySelector('#valheim-name').value.trim(),
      world: document.querySelector('#valheim-world').value.trim(),
      password: document.querySelector('#valheim-password').value,
      crossplay: document.querySelector('#valheim-crossplay').checked,
      public: document.querySelector('#valheim-public').checked
    });
    document.querySelector('#valheim-password').value = '';
    valheimMessage.textContent = '房间配置已保存。迁入现有世界后才能启动。';
    await updateValheimStatus();
  } catch (error) { valheimMessage.textContent = error.message; }
  finally { valheimSave.disabled = false; }
});

updateValheimStatus().catch(error => { valheimStatus.textContent = `无法读取游戏状态：${error.message}`; });

const valheimZip = document.querySelector('#valheim-zip');
const valheimUpload = document.querySelector('#valheim-upload');
const valheimImportPreview = document.querySelector('#valheim-import-preview');
const valheimImportConfirm = document.querySelector('#valheim-import-confirm');
const valheimImportMessage = document.querySelector('#valheim-import-message');
let stagedValheimId = '';

valheimUpload.addEventListener('click', async () => {
  const file = valheimZip.files?.[0];
  if (!file) { valheimImportMessage.textContent = '请先选择世界存档 ZIP。'; return; }
  if (file.size > 512 * 1024 * 1024) { valheimImportMessage.textContent = 'ZIP 不能超过 512 MB。'; return; }
  stagedValheimId = '';
  valheimImportConfirm.hidden = true;
  valheimUpload.disabled = true;
  valheimImportMessage.textContent = '正在上传并检查存档，请保持页面打开…';
  try {
    const response = await fetch('api/valheim/upload', {
      method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: file
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
    stagedValheimId = result.id;
    const kind = result.format === 'modern' ? '1.0 世界文件夹' : '旧版 .fwl/.db 文件';
    valheimImportPreview.textContent = `检查通过：${kind}“${result.sourceWorld}”，${result.files} 个文件，解压后约 ${(result.bytes / 1048576).toFixed(1)} MB。导入后将使用上方配置的世界名。`;
    valheimImportConfirm.hidden = false;
    valheimImportMessage.textContent = '请确认预览信息，再导入。';
  } catch (error) {
    valheimImportPreview.textContent = '';
    valheimImportMessage.textContent = `上传失败：${error.message}`;
  } finally { valheimUpload.disabled = false; }
});

valheimImportConfirm.addEventListener('click', async () => {
  if (!stagedValheimId) return;
  valheimImportConfirm.disabled = true;
  valheimImportMessage.textContent = '正在迁入世界并保留旧存档，请保持页面打开…';
  try {
    const result = await api('api/valheim/import', { id: stagedValheimId });
    valheimImportMessage.textContent = result.backup
      ? '世界已迁入，原有世界已备份。游戏服务尚未启动。'
      : '世界已迁入。游戏服务尚未启动。';
    stagedValheimId = '';
    valheimImportConfirm.hidden = true;
    valheimZip.value = '';
    await updateValheimStatus();
  } catch (error) { valheimImportMessage.textContent = `导入失败：${error.message}`; }
  finally { valheimImportConfirm.disabled = false; }
});
