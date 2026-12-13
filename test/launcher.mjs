import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
const source=readFileSync(new URL('../windows/launch-guihang.mjs',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function run('),source.indexOf('async function launch('));
const page={type:'page',url:'app://test/index.html'};
const aux={type:'page',url:'app://test/index.html?initialRoute=/hotkey-window'};
async function scenario({theme='diana-night',ready=false,failures=0,wrongPort=false,stale=false,permanent=false,delayed=false,auxOnly=false}={}){
  let uses=0, checks=0, samples=0, now=0;
  const log=[];
  const context={
    process:{execPath:'node'},system:'system',studio:'studio',ps:'ps',theme,path,URL,AbortSignal,
    Date:{now:()=>now},wait:async ms=>{now+=ms},record:s=>log.push(s),
    fetch:async()=>({ok:true,json:async()=>++samples===1?[aux]:[page]}),
    spawnSync:(file,args)=>{
      const ok=data=>({stdout:JSON.stringify(data),status:0});
      if(file.endsWith('netstat.exe'))return {status:0,stdout:'TCP 127.0.0.1:9335 0.0.0.0:0 LISTENING '+(wrongPort?8:7)};
      if(args[1]==='status')return ok({managerRunning:ready,runtimeReady:ready,activeTheme:theme});
      if(args[1]==='use'){
        uses++;
        assert.equal(args[2],theme);
        assert(!args.includes('--restart-existing'));
        if(delayed)ready=true;
        if(uses<=failures)return {status:1,stderr:permanent?'MODULE_NOT_FOUND':'startup failed secret-never-log'};
        ready=true;stale=false;return ok({});
      }
      assert.equal(args[1],'--verify');
      checks++;
      return ok({passed:!stale,targets:[{url:auxOnly?aux.url:page.url,result:{pass:true,themeId:theme}}]});
    }
  };
  let error;
  try{await vm.runInNewContext(code+';connectTheme(7,"app")',context)}catch(e){error=e.message}
  assert(!log.join('').includes('secret-never-log'));
  return {uses,checks,samples,error};
}
let r=await scenario({failures:1});
assert(!r.error && r.uses===2 && r.samples>=3 && r.checks===1,JSON.stringify(r));
r=await scenario({ready:true,theme:'diana-porcelain'});
assert(!r.error && !r.uses && r.checks===1);
r=await scenario({failures:1,delayed:true});
assert(!r.error && r.uses===1);
r=await scenario({ready:true,stale:true});
assert(!r.error && r.uses===1 && r.checks===3);
r=await scenario({wrongPort:true});
assert(r.error && !r.uses);
r=await scenario({failures:5,permanent:true});
assert(r.error && r.uses===1);
r=await scenario({failures:5});
assert(r.error && r.uses===3);
r=await scenario({auxOnly:true});
assert(r.error && r.checks===3);
// Run the outer launch path with a simulated signed client, without touching Windows.
const launch=source.slice(source.indexOf('async function launch('),source.indexOf('const lock ='));
let child=null,connected=false;
const ctx={
  query:()=>JSON.stringify({app:'test-client',ids:[]}),
  owner:()=>null,checkOnly:false,theme:'diana-night',
  spawn:(exe,args)=>{
    child={exe,args};
    return {pid:7,unref(){},once(event,cb){if(event==='spawn')cb()}};
  },
  connectTheme:async pid=>{connected=pid===7}
};
assert.equal(await vm.runInNewContext(launch+';launch()',ctx),'active diana-night pid=7');
assert(connected && child.exe==='test-client');
assert.deepEqual([...child.args],['--remote-debugging-address=127.0.0.1','--remote-debugging-port=9335']);
child=null;
ctx.query=()=>JSON.stringify({app:'test-client',ids:[7]});
ctx.waitForExit=()=> 'cancelled';
ctx.record=()=>{};
assert.equal(await vm.runInNewContext(launch+';launch()',ctx),'kept existing window: cancelled');
assert.equal(child,null);
console.log('PASS 10 launcher scenarios');
