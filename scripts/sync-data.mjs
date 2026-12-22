import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
const sources = [
 {id:"techpowerup-gpu",url:"https://www.techpowerup.com/gpu-specs/api/v1/cards",file:"data/raw/techpowerup-gpu.json",kind:"hardware"},
 {id:"techpowerup-cpu",url:"https://www.techpowerup.com/cpu-specs/api/v1/processors",file:"data/raw/techpowerup-cpu.json",kind:"hardware"},
 {id:"steam-featured",url:"https://store.steampowered.com/api/featuredcategories/?cc=us&l=en",file:"data/raw/steam-featured.json",kind:"games"}
];
function rows(value,depth=0){
 if(Array.isArray(value))return value.filter(x=>x&&typeof x==="object"&&!Array.isArray(x));
 if(!value||typeof value!=="object"||depth>6)return [];
 for(const key of ["data","results","items","cards","processors","products","records"]){const found=rows(value[key],depth+1);if(found.length)return found;}
 for(const child of Object.values(value)){const found=rows(child,depth+1);if(found.length)return found;}
 return [];
}
function get(row,keys){for(const key of keys){const found=Object.entries(row).find(([k])=>k.toLowerCase().replace(/[^a-z0-9]/g,"")===key);if(found&&found[1]!=null&&found[1]!=="")return found[1];}return null;}
function normalize(list,type,url){return list.map((r,i)=>{const name=get(r,["name","model","productname","cardname","processorname","gpuname","title"]);if(!name)return null;return {id:type.toLowerCase()+"-"+String(get(r,["id","slug"])??i).replace(/[^a-z0-9_-]/gi,"-"),name:String(name),type,vendor:get(r,["manufacturer","vendor","brand"]),architecture:get(r,["architecture","codename","chip"]),memory:get(r,["memorysize","memory","vram","memorytype"]),socket:get(r,["socket","cpusocket","package"]),power:get(r,["tdp","power","boardpower","thermaldesignpower"]),cores:get(r,["cores","corecount","shaders","cudacores"]),threads:get(r,["threads","threadcount"]),releaseDate:get(r,["releasedate","launchdate","date"]),source:"TechPowerUp",sourceUrl:url,lastVerified:new Date().toISOString()};}).filter(Boolean);}
async function readExisting(path,fallback){try{return JSON.parse(await readFile(path,"utf8"));}catch{return fallback;}}
const manifest={generatedAt:new Date().toISOString(),mode:"downloaded-snapshot",sources:[]};
const catalogue=[],steamGames=new Map();
await mkdir("data/raw",{recursive:true});
for(const source of sources){
 try{
  const response=await fetch(source.url,{headers:{"User-Agent":"GeminiPC-DataSync/1.0","Accept":"application/json"},signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const payload=await response.json(),serialized=JSON.stringify(payload,null,2)+"\n";
  await mkdir(dirname(source.file),{recursive:true});await writeFile(source.file,serialized);
  if(source.id==="techpowerup-gpu"||source.id==="techpowerup-cpu")catalogue.push(...normalize(rows(payload),source.id.endsWith("gpu")?"GPU":"CPU",source.url));
  if(source.id==="steam-featured"){
   const walk=value=>{if(Array.isArray(value)){for(const item of value){if(item&&typeof item==="object"){const id=item.id||item.appid;if(item.name&&id)steamGames.set(String(id),{appid:String(id),name:String(item.name),source:"Steam featured categories",sourceUrl:source.url,lastVerified:new Date().toISOString()});walk(item);}}}else if(value&&typeof value==="object")Object.values(value).forEach(walk);};
   walk(payload);
  }
  manifest.sources.push({id:source.id,url:source.url,file:source.file,kind:source.kind,fetchedAt:new Date().toISOString(),bytes:Buffer.byteLength(serialized),status:"updated"});
 }catch(error){manifest.sources.push({id:source.id,url:source.url,file:source.file,kind:source.kind,status:"failed",error:error.message});console.error("Failed "+source.id+": "+error.message);}
}
const oldCatalogue=await readExisting("data/catalogue.json",{records:[]});
const oldGames=await readExisting("data/games-live.json",{records:[]});
const failedGpu=manifest.sources.some(x=>x.id==="techpowerup-gpu"&&x.status!=="updated");
const failedCpu=manifest.sources.some(x=>x.id==="techpowerup-cpu"&&x.status!=="updated");
const failedSteam=manifest.sources.some(x=>x.id==="steam-featured"&&x.status!=="updated");
const retained=(oldCatalogue.records||[]).filter(x=>(x.type==="GPU"&&failedGpu)||(x.type==="CPU"&&failedCpu));
const byId=new Map([...retained,...catalogue].map(x=>[x.id,x]));
const gameRecords=failedSteam?(oldGames.records||[]):[...steamGames.values()];
await writeFile("data/catalogue.json",JSON.stringify({schemaVersion:1,generatedAt:new Date().toISOString(),source:"TechPowerUp public curated API snapshots",records:[...byId.values()]},null,2)+"\n");
await writeFile("data/games-live.json",JSON.stringify({schemaVersion:1,generatedAt:new Date().toISOString(),source:"Steam featured categories",records:gameRecords},null,2)+"\n");
await writeFile("data/manifest.json",JSON.stringify(manifest,null,2)+"\n");
if(manifest.sources.every(x=>x.status!=="updated"))throw new Error("All sources failed; previous catalogue snapshots were preserved.");
if(manifest.sources.some(x=>x.status!=="updated"))console.warn("Some sources failed; previous snapshots were preserved for those sources.");
