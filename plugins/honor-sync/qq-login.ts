import crypto from 'node:crypto';
import { existsSync } from 'node:fs';
import puppeteer, { type Browser, type Page } from 'puppeteer-core';
import { buildSpecialEncodeParam, decodeEncodeRes } from './vendor/camp/wechat-login';
import { writeCampAuth } from './vendor/camp/auth-store';

// QQ flow adapted from GloryOfKings-Plugin/utils/qqLogin.js (MIT); see vendor/QQ-NOTICE.md.
const APP_ID = '1105200115';
const LOGIN_URL = `https://openmobile.qq.com/oauth2.0/m_authorize?client_id=${APP_ID}&scope=all&redirect_uri=auth://tauth.qq.com/&style=qr&response_type=code`;
const QR_UA = 'Mozilla/5.0 (Linux; Android 15; V2366GA Build/V417IR; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/110.0.5481.154 Safari/537.36 tencent_game_emulator';
const SIGNING_KEY = 'yyb@cloud_game:CQ8FA#';
const sessions = new Map<string, QqSession>();

function browserPath() {
  const candidates = [process.env.HONOR_BROWSER_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  const found = candidates.find(path => path && existsSync(path));
  if (!found) throw new Error('未找到 Chrome 或 Edge，请设置 HONOR_BROWSER_PATH。');
  return found;
}

type QqSession = { browser: Browser; page: Page; status: 'waiting' | 'scanned' | 'success' | 'error' | 'expired'; message?: string; campId?: string; phase?: string; events: string[]; expiresAt: number };

export function captureCode(url: string): string | null {
  if (!url.startsWith('auth://') && !url.includes('tauth.qq.com')) return null;
  return /[?&]code=([0-9A-Za-z]+)/.exec(url)?.[1] || null;
}

async function exchangeCode(code: string) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ appID: APP_ID, loginCode: code });
  const sign = `POST\n/cmd/QQCodeLogin\njson\nysdk\n${timestamp}\n${body}`;
  const digest = crypto.createHmac('sha256', SIGNING_KEY).update(sign).digest('base64');
  const response = await fetch('https://ysdk.qq.com/cmd/QQCodeLogin?', {
    method: 'POST',
    headers: { 'Content-Type': 'json', 'Auth-Secret-ID': 'ysdk', 'Auth-Secret-Digest': digest, 'Auth-Request-Time': timestamp },
    body,
    signal: AbortSignal.timeout(15000)
  });
  const result = await response.json();
  if (!response.ok || result?.code !== 0 || result?.data?.ret !== 0) throw new Error(result?.errmsg || result?.data?.errmsg || 'QQ 授权换票失败。');
  return {
    accessToken: String(result.data.accessToken || ''),
    openId: String(result.data.openID || ''),
    payToken: String(result.data.payToken || ''),
    refreshToken: String(result.data.refreshToken || '')
  };
}

async function loginCamp(tokens: Awaited<ReturnType<typeof exchangeCode>>) {
  const form = new URLSearchParams({
    delOldUser: '0', key1: crypto.randomUUID().replace(/-/g, ''), lastLoginTime: '0', lastGetRemarkTime: '0',
    cChannelId: '10003391', cClientVersionCode: '2057971306', cClientVersionName: '10.114.0826',
    cCurrentGameId: '20001', cGameId: '20001', cGzip: '1', cIsArm64: 'true', cRand: String(Date.now()),
    cSupportArm64: 'true', cSystem: 'android', cSystemVersionCode: '35', cSystemVersionName: '15',
    cpuHardware: 'qcom', gameId: '20001', tinkerId: '2057971306_64_0', specialEncodeParam: buildSpecialEncodeParam(),
    loginType: 'openSdk', accessToken: tokens.accessToken, openId: tokens.openId, payToken: tokens.payToken
  });
  const response = await fetch('https://ssl.kohsocialapp.qq.com:10001/user/login', {
    method: 'POST',
    headers: {
      'Content-Encrypt': '', 'Accept-Encrypt': '', NOENCRYPT: '1', 'X-Client-Proto': 'https',
      'User-Agent': 'okhttp/4.9.1', 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'x-log-uid': crypto.randomUUID().toUpperCase()
    },
    body: form,
    signal: AbortSignal.timeout(15000)
  });
  const result = await response.json();
  const data = result?.data;
  if (!response.ok || result?.returnCode !== 0 || !data?.userId || !data?.token) throw new Error(result?.returnMsg || '王者营地 QQ 登录失败。');
  const decoded = decodeEncodeRes(String(data.encodeRes || ''));
  return {
    userId: String(data.userId), token: String(data.token), userKey: String(decoded?.userKey || ''),
    encodeRes: String(data.encodeRes || ''), accessToken: tokens.accessToken, refreshToken: tokens.refreshToken,
    appOpenid: String(data.appOpenid || ''), openId: tokens.openId,
    avatar: String(data.avatar || ''), nickname: String(data.nickname || ''), snsnickname: String(data.snsnickname || ''),
    expires: String(data.expires || ''), loginPlatform: 'qq', lastLoginAt: new Date().toISOString()
  };
}

export async function createQqLoginSession() {
  const browser = await puppeteer.launch({ headless: true, executablePath: browserPath() });
  const page = await browser.newPage();
  await page.setUserAgent(QR_UA);
  await page.setViewport({ width: 420, height: 760, isMobile: true, deviceScaleFactor: 1 });
  const taskId = crypto.randomUUID();
  const session: QqSession = { browser, page, status: 'waiting', events: [], expiresAt: Date.now() + 180000 };
  sessions.set(taskId, session);
  const expiryTimer = setTimeout(() => {
    if (sessions.get(taskId) === session) {
      sessions.delete(taskId);
      void browser.close().catch(() => {});
    }
  }, 180000);
  expiryTimer.unref();
  let usedCode = false;
  const onUrl = (url: string, event = 'navigation') => {
    try {
      const parsed = new URL(url);
      if (['openmobile.qq.com', 'tauth.qq.com', 'ssl.ptlogin2.qq.com'].includes(parsed.hostname)) {
        session.events.push(`${event} ${parsed.protocol}//${parsed.hostname}${parsed.pathname} keys=${[...parsed.searchParams.keys()].join(',')}`);
        if (session.events.length > 20) session.events.shift();
      }
    } catch { /* ignore unparseable browser URLs */ }
    const code = captureCode(url);
    if (!code || usedCode) return;
    usedCode = true;
    session.phase = '已收到 QQ 授权，正在换取营地登录态';
    void (async () => {
      try {
        const tokens = await exchangeCode(code);
        session.phase = 'QQ 授权成功，正在登录王者营地';
        const account = await loginCamp(tokens);
        writeCampAuth(account);
        session.campId = account.userId;
        session.status = 'success';
      } catch (error) {
        session.status = 'error';
        session.message = error instanceof Error ? error.message : 'QQ 登录失败。';
      } finally { await browser.close().catch(() => {}); }
    })();
  };
  page.on('request', request => onUrl(request.url(), 'request'));
  page.on('requestfailed', request => onUrl(request.url(), 'failed'));
  page.on('response', response => {
    onUrl(response.url(), 'response');
    const location = response.headers()['location'];
    if (location) onUrl(location, 'redirect-location');
    if (response.url().includes('/oauth2.0/m_authlist')) {
      void response.text().then(body => {
        session.events.push(`authlist-body bytes=${body.length} tauth=${body.includes('tauth.qq.com')} code=${body.includes('code=')}`);
        if (session.events.length > 20) session.events.shift();
        const match = body.match(/auth:\/\/tauth\.qq\.com\/\?code=[0-9A-Za-z]+/);
        if (match) onUrl(match[0], 'response-body');
      }).catch(() => {});
    }
  });
  page.on('framenavigated', frame => onUrl(frame.url(), 'frame'));
  page.on('popup', popup => {
    popup.on('request', request => onUrl(request.url(), 'popup-request'));
    popup.on('framenavigated', frame => onUrl(frame.url(), 'popup-frame'));
  });
  try {
    const cdp = await page.createCDPSession();
    await cdp.send('Page.enable');
    await cdp.send('Network.enable');
    cdp.on('Page.frameRequestedNavigation', event => onUrl(event.url, 'cdp-frame'));
    cdp.on('Page.frameStartedNavigating', event => onUrl(event.url, 'cdp-start'));
    cdp.on('Page.frameScheduledNavigation', event => onUrl(event.url, 'cdp-scheduled'));
    cdp.on('Page.frameNavigated', event => {
      onUrl(event.frame.url, 'cdp-navigated');
      if (event.frame.unreachableUrl) onUrl(event.frame.unreachableUrl, 'cdp-unreachable');
    });
    cdp.on('Page.windowOpen', event => onUrl(event.url, 'cdp-window'));
    cdp.on('Network.requestWillBeSent', event => onUrl(event.request.url, 'cdp-request'));
    await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const selector = '#qrlogin_img, .qrlogin_img, img[src*="ptqrshow"], img[src*="qrcode"], canvas#qrlogin_canvas, .qrlogin canvas';
    const qr = await page.waitForSelector(selector, { visible: true, timeout: 60000 });
    if (!qr) throw new Error('QQ 登录页未出现二维码。');
    let image: Buffer | null = null;
    for (let attempt = 0; attempt < 20; attempt++) {
      image = Buffer.from(await qr.screenshot({ type: 'png' }));
      if (image.length > 1000) break;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    if (!image || image.length <= 1000) throw new Error('QQ 二维码尚未载入，请重试。');
    return { taskId, qr: image.toString('base64'), expiresAt: new Date(session.expiresAt).toISOString() };
  } catch (error) {
    clearTimeout(expiryTimer);
    sessions.delete(taskId);
    await browser.close().catch(() => {});
    throw error;
  }
}

export async function pollQqLogin(taskId: string) {
  const session = sessions.get(taskId);
  if (!session) return { status: 'expired' };
  if (Date.now() > session.expiresAt && session.status !== 'success') {
    sessions.delete(taskId);
    await session.browser.close().catch(() => {});
    return { status: 'expired' };
  }
  if (session.status === 'waiting') {
    const scanned = await session.page.evaluate(() => /扫码成功|请在手机上确认|已扫码|确认登录/.test(document.body?.innerText || '')).catch(() => false);
    if (scanned) session.status = 'scanned';
  }
  if (session.status === 'success' || session.status === 'error') sessions.delete(taskId);
  return { status: session.status, message: session.message || session.phase, campId: session.status === 'success' ? session.campId : undefined };
}

export async function getQqSessionSummaries() {
  return Promise.all([...sessions].map(async ([taskId, session]) => ({
    taskId,
    status: session.status,
    phase: session.phase,
    events: session.events.slice(-12),
    pageClosed: session.page.isClosed(),
    pageHost: (() => { try { return new URL(session.page.url()).hostname; } catch { return ''; } })(),
    scannedText: await session.page.evaluate(() => /扫码成功|请在手机上确认|已扫码|确认登录/.test(document.body?.innerText || '')).catch(() => false),
    secondsRemaining: Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000))
  })));
}
