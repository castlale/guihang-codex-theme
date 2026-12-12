const fs=require('node:fs'), assert=require('node:assert/strict'),{chromium}=require('playwright');
const read=p=>fs.readFileSync(p,'utf8');
fs.mkdirSync('qa',{recursive:true});
const timeout=setTimeout(()=>process.exit(3),49000);
const base=read('test/shell.html');
const layout=`<style>
html,body{margin:0;color:#4C4F69}main{container:app-shell-main-content / inline-size;background:#fffcf5}
header{justify-content:space-between;padding:0 24px;border-bottom:1px solid #46547e0c;font-size:16px}
[data-request-input-activity-root]{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
[data-rail-chat-transcript],[data-composer-placement]{width:min(740px,calc(100% - 40px));margin:0 auto}
[data-rail-chat-transcript]{flex:1;line-height:1.72;font-size:16px;padding-top:30px}
[data-user-message-bubble]{margin-left:auto;max-width:86%;width:fit-content;border-radius:16px;padding:10px 16px;background:#EAE9E6A8;margin-bottom:23px}
[data-turn-disclosure-button]{color:#777B8B;margin:6px 0 10px;padding:0;border-radius:6px;font-size:15px}
[data-composer-placement]{padding:14px 0 22px}
[class^=ComposerLayoutRoot-]{padding:14px 10px 10px;font-size:16px}
[contenteditable]{min-height:48px;padding-left:6px;outline:none;color:#737A8C}
footer{justify-content:space-between;font-size:14px;height:32px;padding:0 4px}
footer button{padding:0}button[type=submit]{border-radius:50%;background:#445074;color:white;width:29px;height:29px;justify-content:center;font:20px Arial}
p{margin:10px 0}h2{font-size:22px;line-height:1.35;margin:18px 0 10px}
blockquote{border-left:3px solid #CCCED4;margin:15px 0;padding:3px 14px;color:#555F6E}blockquote p{margin:2px 0}
ul{padding-left:22px}li{margin:6px 0}table{border-spacing:0;border-collapse:separate;width:100%;text-align:left}
th,td{border-bottom:1px solid #E2E3ED;padding:7px 12px;font-size:16px}
[data-code-block]{background:#eff1f5;border-radius:14px;border:1px solid #DADFEA;overflow:hidden;margin:14px 0}
[data-code-block]>[data-markdown-copy]{padding:8px 16px;display:flex;align-items:center;justify-content:space-between;font-size:15px}
[data-code-block-source]{padding:14px 18px;white-space:pre;overflow:auto;font:15px/1.75 Consolas,monospace}
p code{padding:2px 5px;border-radius:5px;font:15px Consolas;background:#eee}
[data-shimmer-visibility-root]{display:inline-flex;align-items:center;color:#737A8C;gap:7px;font-size:15px}
@media(max-width:600px){header{font-size:13px;padding:0 10px}[data-rail-chat-transcript]{font-size:14px}th,td{font-size:13px;padding:5px}}
</style>`;
const scenes=[
['日常聊天','帮我安排一下周五的观星计划。',`<p>把最好的时间留给星空。周五可以分成三段，日落前到达，等眼睛适应黑暗再开始拍摄。</p>
<h2><span>傍晚出发</span></h2>
<ul><li><strong>出发前</strong>　检查天气和场地开放情况，提前下载离线地图。</li><li><strong>日落前</strong>　找好构图，给天空留出三分之二的画面。</li><li><strong>入夜后</strong>　先用广角镜头拍摄银河，再尝试记录星轨。</li></ul>
<blockquote><p>如果云量偏多，可以改拍蓝调时刻的城市灯光。</p></blockquote>
<p>我建议带上三脚架和一盏红光灯。你更想拍星空，还是单纯看一场日落？</p>`],
['编程任务','帮我写一个计算两点距离的函数，顺便验证结果。',`<button data-turn-disclosure-button>　已读取 2 个文件　› </button><p>用 <code>Math.hypot</code> 计算两个坐标分量的欧氏距离。</p>
<div data-code-block><div data-markdown-copy><svg width="20" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M7 7l-5 5 5 5m10-10 5 5-5 5M14 3l-4 18"/></svg><span style="flex:1;margin-left:9px">JavaScript</span> <div data-code-block-controls><button style="padding:4px 12px">复制代码</button></div></div><div data-code-block-source><code data-language="js"><span style="color:#943166">export function</span> <span style="color:#12479A">distance</span>(a, b) {
  <span style="color:#943166">return</span> Math.hypot(b.x - a.x, b.y - a.y);
}</code></div></div>
<p>用坐标 <code>(0, 0)</code> 和 <code>(3, 4)</code> 验证，预期返回值为 <strong>5</strong>。</p><div data-live-response-surface><span data-shimmer-visibility-root><span data-activity-icon-slot style="text-align:left;width:30px;height:22px;line-height:22px"> ›_</span><span data-activity-text-slot><span class="text-tertiary">正在运行单元测试</span></span></span></div>`],
['长篇技术报告','整理一下三组样机测试的数据，给我选型建议。',`<h2><span>01　样机测试对比</span></h2><p>按相同的负载与行程比较，<strong>B 组</strong>的重复定位误差最小。</p><div data-markdown-table><div data-horizontal-scroll><table><thead><tr><th>样机</th><th>定位误差</th><th>平均耗时</th><th>通过率</th></tr></thead><tbody><tr><td>A 组</td><td>0.42 mm</td><td>1.82 s</td><td>94%</td></tr><tr><td>B 组</td><td>0.18 mm</td><td>1.64 s</td><td>98%</td></tr><tr><td>C 组</td><td>0.26 mm</td><td>1.53 s</td><td>96%</td></tr></tbody></table></div></div>
<h2><span>02　选型建议</span></h2><p>优先选择 B 组。若产线对节拍要求更高，可以将 C 组纳入下一轮测试。</p><blockquote><p>以上为排版示例，数据为虚构样本。</p></blockquote>`]];
function view([title,user,answer]){return base+layout+`<main data-app-shell-main-surface="true" role="main"><header><span>　${title}　⌄</span><span>···　◫</span></header><div data-request-input-activity-root><div data-rail-chat-transcript><div data-user-message-bubble><div class="rich-text-user-turn">${user}</div></div><div data-markdown-text-style="assistant-message">${answer}</div></div><div data-composer-placement="thread"><div class="ComposerLayoutRoot-fixture"><div data-composer-rows="stacked"><div data-codex-composer contenteditable="true">继续对话…</div><footer class="row-start-2"><div data-composer-leading-controls style="display:flex;align-items:center"><button style="width:28px;height:28px;justify-content:center">＋</button><span>　帮我批准　⌄</span></div><div class="row" data-composer-trailing-controls>GPT-6.3　高　⌄　<button type="submit" class="bg-neutral-solid"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 14V2M2 8l6-6 6 6"/></svg></button></div></footer></div></div></div></div></main></body></html>`}
(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome',timeout:7000});
 try{
 const p=await b.newPage({offline:true,viewport:{width:2182,height:1360},deviceScaleFactor:1});p.setDefaultTimeout(4000);
 p.on('pageerror',e=>{console.error(e.message);process.exitCode=1});
 const clock=await p.context().newCDPSession(p);
 const folder='studio';
 await p.goto('about:blank');await p.setContent(view(scenes[2]));
 await p.addStyleTag({content:`
 @media(min-width:1420px){
 [data-rail-chat-transcript],[data-composer-placement]{width:736px!important}
 [data-rail-chat-transcript]{font-size:21px;line-height:1.7;padding-top:46px}
 h2{font-size:26px;margin:32px 0 18px}th,td{font-size:21px;padding:12px}
 p{margin:21px 0}header{font-size:20px}blockquote{padding:9px 16px}
 [class^=ComposerLayoutRoot-]{font-size:20px;padding:18px 12px 14px}
 footer{font-size:18px;height:36px}[contenteditable]{min-height:58px}
 }
 `});
 const id=process.argv.includes('--night')?'diana-night':'diana-porcelain';
 const theme=folder+'/themes/'+id+'/';const manifest=JSON.parse(read(theme+id+'.json'));
 manifest.diana={...(await import('../studio/scripts/diana-settings.mjs')).defaults};
 const renderer=read(folder+'/assets/renderer-inject.js').split('})(__CTS_CSS_JSON__')[0]+'})';
 const inject=renderer+'('+[read(theme+'theme.css'),null,manifest,null].map(x=>JSON.stringify(x)).join(',')+')';
 await p.evaluate(inject);
 await p.evaluate(()=>document.fonts.ready);
 if(process.argv.includes('--preview')){
  const name=id==='diana-night'?'night':'conversation';
  for(const [width,height,suffix] of [[1540,856,''],[830,600,'-compact']]){
   await p.setViewportSize({width,height});
   if(suffix){
    await p.goto('about:blank');
    await p.setContent(view(scenes[0]));
    await p.evaluate(inject);
   }
   await p.evaluate(async()=>{
    await document.fonts.ready;
    // Capture settled colors and the same orbit position in both editions.
    for(const a of document.getAnimations()){
     if(a instanceof CSSTransition) a.finish();
     if(a.animationName?.startsWith('lunar-')){a.pause();a.currentTime=14000}
    }
   });
   assert(await p.evaluate(()=>document.querySelector('[data-composer-placement]').getBoundingClientRect().bottom<=innerHeight && document.body.scrollWidth<=innerWidth));
   await p.screenshot({path:'docs/'+name+suffix+'.png'});
  }
  return;
 }
 for(const [w,h,expected] of [[2182,1360,515],[2120,1180,396],[1950,960,342],[1760,780,285],[1678,1408,396],[1570,700,220],[1540,1000,285],[1290,1000,0],[857,707,0],[1200,810,0],[412,840,0]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(130);
  const r=await p.evaluate(()=>{const root=document.querySelector('[data-request-input-activity-root]'),style=getComputedStyle(root),m=document.querySelector('[data-rail-chat-transcript]').getBoundingClientRect();return {ver:document.documentElement.dataset.codexThemeStudioVersion,overflow:document.body.scrollWidth>innerWidth,gap:m.left,plate:parseInt(style.getPropertyValue('--plate-size'))||0,images:style.backgroundImage.split('data:image/svg+xml').length-1}});
  console.log(w,h,r.ver,r.gap,r.plate,r.images,r.overflow);
  assert.equal(r.ver,manifest.version);assert.equal(r.overflow,false);assert.equal(r.plate,expected);assert.equal(r.images,r.plate?2:0);assert(r.plate<=r.gap);if(w===1678)assert.equal(r.gap,471);
  const name=id==='diana-night'?'night-':'conversation-';
    const info=await p.evaluate(()=>{
    const el=document.querySelector('[data-request-input-activity-root]'),width=el.clientWidth, size=parseFloat(getComputedStyle(el).getPropertyValue('--plate-size'))||0;
    const anim=document.getAnimations().filter(a=>a.animationName?.startsWith('lunar-'));
    const errors=['::before','::after'].map((pseudo,i)=>{
      let st=getComputedStyle(el,pseudo);
      if(st.content==='none')return null;
      let m=new DOMMatrix(st.transform);
      let x=m.e+(i?-16:16),y=m.f;
      return Math.abs(Math.hypot(x-(i?41:-39)*size/540,y)-(i?443:449)*size/540);
    });
    return {anims:anim.length,errors,overflow:el.scrollWidth>width}
  });
  {assert.equal(info.anims,r.plate?2:0);assert.equal(info.overflow,false);if(r.plate)assert(info.errors.every(v=>v!==null&&v<.05),JSON.stringify(info));}
  if(w===2182||w===1678||w===412){await p.screenshot({path:'qa/'+name+w+'.png'});if(w===2182)fs.writeFileSync('qa/'+name+'-sm.png',Buffer.from((await clock.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:w,height:h,scale:.56}})).data,'base64'))}
 }
 await p.setViewportSize({width:2182,height:1360});
 await p.evaluate(()=>document.querySelector('main').classList.add('codex-theme-home-shell'));
 assert(await p.evaluate(()=>!getComputedStyle(document.querySelector('[data-request-input-activity-root]')).backgroundImage.includes('data:image/svg+xml')));
 console.log('PASS');
 }finally{await b.close();clearTimeout(timeout)}
})().catch(e=>{console.error(e);process.exitCode=1});
