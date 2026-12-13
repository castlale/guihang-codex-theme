// Windows launcher. Never close an existing Codex session or change system startup.
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { stateRootFor } from '../studio/scripts/platform-runtime.mjs';

if (process.platform !== 'win32') throw Error('此启动器仅适用于 Windows。');
const studio = fileURLToPath(new URL('../studio/', import.meta.url));
const state = stateRootFor();
mkdirSync(state, {recursive:true});
const log = path.join(state, 'launch-guihang.log');
const record = message => appendFileSync(log, new Date().toISOString() + ' ' + message + '\n');
const checkOnly = process.argv.includes('--check');
function lastEdition() {
  try {
    const id = readFileSync(path.join(state, 'guihang-edition.txt'), 'utf8').trim();
    if (id === 'diana-night') return id;
  } catch (err) { if (err.code !== 'ENOENT') throw err; }
  return 'diana-porcelain';
}
const theme = lastEdition();
const system = path.join(process.env.SystemRoot, 'System32');
const ps = path.join(system, 'WindowsPowerShell/v1.0/powershell.exe');
process.env.PSModulePath = [path.join(path.dirname(ps), 'Modules'),
  path.join(process.env.ProgramFiles, 'WindowsPowerShell/Modules')].join(';');

function run(file, args, timeout = 30000) {
  const r = spawnSync(file, args, { windowsHide: true, encoding: 'utf8', timeout });
  if (r.error || r.status !== 0) {
    const step = file === ps ? '检查 Codex 进程和签名' : file === process.execPath
      ? (args[1] === 'use' ? '加载归航' : args[1] === '--verify' ? '验证主题' : '读取主题状态') : '检查本机主题端口';
    // Child output may contain local control URLs. Only log a fixed category.
    const reason = r.error?.code || [
      [/already in use|EADDRINUSE/, '端口暂时不可用'],
      [/live verification failed|CDP|timed out|fetch failed/i, '窗口还未就绪'],
      [/ENOENT|MODULE_NOT_FOUND/, '缺少主题文件'],
      [/EACCES|EPERM|Unable to secure/, '文件权限错误'],
      [/ENOBUFS/, '进程列表过大'],
      [/signature|not signed/i, '签名验证失败']
    ].find(([re])=>re.test(r.stderr))?.[1] || '退出码 ' + r.status;
    const error = Error(step + '失败，' + reason + '。');
    error.fatal = /文件权限|缺少主题|签名验证|ENOENT|EACCES/.test(reason);
    throw error;
  }
  return r.stdout.trim();
}
function query(script) {
  for (let attempt=0; ; attempt++) {
    try { return run(ps, ['-NoProfile','-NonInteractive','-Command',script], 45000); }
    catch (error) {
      if (attempt || !error.message.includes('ETIMEDOUT')) throw error;
      record('检查超时，重新核对官方签名。');
    }
  }
}
const cli = (...args) => run(process.execPath, [path.join(studio, 'scripts/theme.mjs'), ...args], 90000);
function owner() {
  const rows = run(path.join(system, 'netstat.exe'), ['-ano', '-p', 'TCP']).split(/\r?\n/)
    .map(line => line.trim().split(/\s+/)).filter(r => r[1]?.endsWith(':9335') && r[3] === 'LISTENING');
  if (!rows.length) return null;
  if (rows.length !== 1 || rows[0][1] !== '127.0.0.1:9335') throw Error('主题端口冲突。');
  return Number(rows[0][4]);
}
function waitForExit(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) throw Error('无法识别当前 Codex 进程。');
  // Keep the existing session intact. Only wait for the user to quit it.
  const answer = run(ps, ['-NoProfile', '-NonInteractive', '-Command', `
    $p = Get-Process -Id ${pid} -ErrorAction SilentlyContinue
    $text = '当前 Codex 已经打开，启动时没有加载归航。' + [Environment]::NewLine +
      '是否等待你退出后自动打开归航？' + [Environment]::NewLine + [Environment]::NewLine +
      '是：请在两分钟内保存工作，右键任务栏托盘里的 Codex 图标并选择退出。无需再次双击。' +
      [Environment]::NewLine + '否：继续使用当前窗口。'
    $choice = (New-Object -ComObject WScript.Shell).Popup($text,60,'Codex · 归航',292)
    if ($choice -ne 6) { 'cancelled' }
    elseif (!$p -or $p.WaitForExit(120000)) { 'exited' }
    else { 'expired' }
  `], 195000);
  return answer;
}
function mainPage(item) {
  if (item.type !== 'page' || !item.url?.startsWith('app://')) return false;
  const url = new URL(item.url);
  const route = url.searchParams.get('initialRoute') || '';
  return !/^\/(hotkey-window|avatar-overlay|overlay|diagnostic)/.test(route) &&
    !(route === '/detached-window' && url.pathname === '/detached-window.html');
}
async function waitForWindow(pid) {
  const deadline = Date.now() + 60000;
  let stable = 0;
  while (Date.now() < deadline) {
    const current = owner();
    if (current && current !== pid) throw Error('主题端口已被其他进程占用。');
    let ready = false;
    if (current) {
      try {
        const res = await fetch('http://127.0.0.1:9335/json/list', {signal: AbortSignal.timeout(1500),redirect:'error'});
        ready = res.ok && (await res.json()).some(mainPage);
      } catch { /* The first renderer may disappear during startup. */ }
    }
    stable = ready ? stable + 1 : 0;
    if (stable >= 2) return;
    await wait(600);
  }
  throw Error('等待 Codex 主窗口超时。');
}
function verifyTheme() {
  const output = run(process.execPath, [path.join(studio,'scripts/runtime.mjs'),
    '--verify','--theme',theme,'--timeout-ms','5000'], 15000);
  const result = JSON.parse(output);
  return result.passed && result.targets.some(t => mainPage({...t,type:'page'}) &&
    t.result?.pass && t.result.themeId === theme);
}
async function connectTheme(pid, app) {
  const delays = [0, 3000, 8000];
  for (const [attempt, delay] of delays.entries()) {
    if (delay) await wait(delay);
    await waitForWindow(pid);
    try {
      const state = JSON.parse(cli('status'));
      if (!state.managerRunning || !state.runtimeReady || state.activeTheme !== theme || attempt === 2) {
        if (owner() !== pid) throw Error('主题端口的进程已改变，已停止加载。');
        cli('use', theme, '--app-path', app);
      }
      const current = JSON.parse(cli('status'));
      if (current.managerRunning && current.runtimeReady && current.activeTheme === theme &&
          owner() === pid && verifyTheme()) return;
      throw Error('主题尚未在主窗口显示。');
    } catch (error) {
      if (error.fatal || attempt === delays.length - 1) throw error;
      record('attempt ' + (attempt+1) + ' ' + (error instanceof SyntaxError ? '状态响应无效' : error.message) + ' 将重试。');
    }
  }
}
async function launch(retry = false) {
  const info = JSON.parse(query(String.raw`
    $ErrorActionPreference='Stop'
    [Console]::OutputEncoding=[Text.Encoding]::UTF8
    $app=Join-Path (Get-AppxPackage OpenAI.Codex).InstallLocation 'app\ChatGPT.exe'
    $sig=Get-AuthenticodeSignature -LiteralPath $app
    if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'OpenAI'){exit 1}
    $main=@(Get-CimInstance Win32_Process -Filter "Name='ChatGPT.exe'" | Where-Object {
      $_.ExecutablePath -eq $app -and $_.CommandLine -notmatch '--type=|--user-data-dir'
    })
    @{app=$app; ids=@($main | ForEach-Object {[int]$_.ProcessId})} | ConvertTo-Json -Compress
  `));
  const listener = owner();
  if (info.ids.length > 1 || (listener && !info.ids.includes(listener))) throw Error('实例或端口冲突，已保留现有窗口。');
  if (info.ids.length && !listener) {
    if (checkOnly || retry) return 'normal window still open';
    record('normal window detected, offering to wait for exit');
    const result = waitForExit(info.ids[0]);
    if (result !== 'exited') return 'kept existing window: ' + result;
    await wait(1500);
    return launch(true);
  }
  if (checkOnly) return 'ready';
  const app = spawn(info.app, listener ? [] : ['--remote-debugging-address=127.0.0.1','--remote-debugging-port=9335'],
    { detached: true, stdio: 'ignore' });
  await new Promise((resolve,reject)=>{
    app.once('spawn', resolve);
    app.once('error', ()=>reject(Error('无法启动官方客户端。')));
  });
  app.unref();
  const pid = listener || app.pid;
  if (!pid) throw Error('未能启动 Codex。');
  await connectTheme(pid, info.app);
  return 'active ' + theme + ' pid=' + pid;
}

const lock = createServer();
lock.on('error', err => { if (err.code !== 'EADDRINUSE') throw err; });
lock.listen('\\\\.\\pipe\\GuihangCodexLaunch-' + process.env.USERNAME, async () => {
  try {
    record(checkOnly ? 'check' : 'starting');
    record(await launch());
  } catch (err) {
    record(err instanceof SyntaxError ? '状态响应无效' : err.message);
    process.exitCode = 1;
    if (!checkOnly) {
      process.env.GUIHANG_NOTICE = err.message;
      spawnSync(ps, ['-NoProfile', '-NonInteractive', '-Command',
        "(New-Object -ComObject WScript.Shell).Popup($env:GUIHANG_NOTICE,20,'Codex · 归航',48)"],
        { windowsHide: true, timeout: 25000 });
    }
  } finally { lock.close(); }
});
