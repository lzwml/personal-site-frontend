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
    ? `最近更新：${new Date(result.updatedAt).toLocaleString('zh-CN')} · ${result.count} 场对局（仅服务器私有）`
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
    syncMessage.textContent = `更新完成：${result.count} 场对局已保存在服务器，尚未公开。`;
    await updateSnapshotStatus();
  } catch (error) { syncMessage.textContent = `同步失败：${error.message}`; }
  finally { sync.disabled = false; }
});

status().catch(error => { account.textContent = error.message; });
updateSnapshotStatus().catch(error => { snapshotStatus.textContent = `无法读取最近更新：${error.message}`; });
