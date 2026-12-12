import fs from "node:fs/promises";
import { securePrivateFile } from "./platform-runtime.mjs";

export const id = "diana-porcelain";
export const isGuihang = value => value === id || value === "diana-night";

// state.json is transient. Save only a verified edition, never the manager token.
export async function rememberEdition(folder, value) {
  if (!isGuihang(value)) return;
  const file = folder + "/guihang-edition.txt";
  const tmp = file + "." + process.pid + ".tmp";
  await fs.writeFile(tmp, value + "\n", {mode:0o600});
  await fs.rename(tmp, file);
}
export const defaults = Object.freeze({
  paused:false, ceramic:true, portrait:true, accent:"cobalt", water:"light",
  caret:false, stream:false, quota:false, sidebar:false
});
const choices = {accent:["cobalt","ink"],water:["off","still","light","full"]};
function validate(input){
  if(!input || Object.keys(input).length!==Object.keys(defaults).length) throw Error("设置不完整");
  for(const k of Object.keys(defaults)){
    if(choices[k] ? !choices[k].includes(input[k]) : typeof input[k]!=="boolean") throw Error("无效设置 "+k);
  }
  return {...input};
}
export async function settings(file){
  let saved=defaults, previous=defaults, lease=null, revision=0;
  try {
    const data=JSON.parse(await fs.readFile(file,"utf8"));
    if(data.version===1){
      // Keep supported preferences from previous releases, including the undo snapshot.
      const pick=source=>validate(Object.fromEntries(Object.keys(defaults).map(k=>[k,source[k]])));
      const current=pick(data.saved), prior=pick(data.previous);
      saved=current;previous=prior;
      if([data.saved,data.previous].some(s=>Object.keys(s).length!==Object.keys(defaults).length))
        await persist(current,prior);
    }
  } catch(err){ if(err.code!=="ENOENT") console.warn("归航偏好无法读取，使用默认值"); }
  async function persist(next,prior){
    const temp=file+"."+process.pid+".tmp";
    await fs.writeFile(temp,JSON.stringify({version:1,saved:next,previous:prior}),"utf8");
    await securePrivateFile(temp);
    await fs.rename(temp,file);
  }
  async function save(next){
    await persist(next,saved);
    previous=saved; saved=next;
  }
  function cancel(){clearTimeout(lease?.timer);lease=null;revision++}
  return {get saved(){return saved},cancel,
    async handle({action,owner,values,version},apply,expire){
      const snapshot=()=>({saved,defaults,revision,trial:!!lease,mine:lease?.owner===owner});
      if(action==="status")return snapshot();
      if(typeof owner!=="string"||!/^[\w-]{8,64}$/.test(owner))throw Error("无效页面");
      if(lease&&lease.owner!==owner)throw Error("另一个面板正在试用，请先结束试用");
      if(action==="revert"&&!lease)return snapshot();
      if(action!=="revert"&&version!==revision)throw Error("配置已变化，请刷新页面");
      if(!["revert","save","preview","undo"].includes(action))throw Error("未知操作");
      const next=action==="undo"?previous:action==="revert"?saved:validate(values);
      await apply(next,action==="undo"||action==="save"?()=>save(next):null);
      cancel();
      if(action==="preview"){
        const timer=setTimeout(()=>expire({action:"revert",owner}).catch(()=>{}),60000);
        lease={timer,owner};
      }
      return snapshot();
    }
  };
}
