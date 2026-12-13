import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('请使用 Windows x64 和 64 位 Node.js。');
const cwd = fileURLToPath(new URL('.', import.meta.url));
const system = process.env.SystemRoot;
const compiler = path.join(system, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
const ps = path.join(system, 'System32/WindowsPowerShell/v1.0/powershell.exe');
const node = path.join(process.env.ProgramFiles, 'nodejs/node.exe');
if (!existsSync(compiler) || !existsSync(node)) throw Error('请检查 .NET Framework 4.x 和默认位置的 Node.js 安装。');

function run(file, args, env = process.env) {
  const r = spawnSync(file, args, { cwd, env, windowsHide:true, stdio:'inherit', timeout:45000 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw Error(path.basename(file) + ' 执行失败。');
}

// Read the installed app icon locally so no third-party executable or icon is bundled.
const temp = mkdtempSync(path.join(tmpdir(), 'guihang-icon-'));
const icon = path.join(temp, 'client.ico');
try {
  run(ps, ['-NoProfile','-NonInteractive','-Command',String.raw`
    $ErrorActionPreference='Stop'
    $app=Join-Path (Get-AppxPackage OpenAI.Codex).InstallLocation 'app\ChatGPT.exe'
    $sig=Get-AuthenticodeSignature -LiteralPath $app
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'OpenAI') { exit 1 }
    Add-Type -AssemblyName System.Drawing
    $icon=[System.Drawing.Icon]::ExtractAssociatedIcon($app)
    $file=[IO.File]::Create($env:GUIHANG_ICON)
    try { $icon.Save($file) } finally { $file.Dispose(); $icon.Dispose() }
  `], {...process.env, GUIHANG_ICON:icon, PSModulePath:path.join(path.dirname(ps),'Modules')});
  run(compiler, ['/nologo','/target:winexe','/platform:x64','/codepage:65001',
    '/win32icon:'+icon, '/out:ChatGPT · 归航.exe','Guihang.cs']);
  console.log('启动器已生成在 windows/ChatGPT · 归航.exe');
} finally {
  rmSync(icon, {force:true});
  rmdirSync(temp);
}
