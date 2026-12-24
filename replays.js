// Both archives are immutable for a given engine + maps build. The tour table
// follows schedule(14). Display and share the same game numbers as challenge(i).
import {fixtures,schedule,challenge} from './engine.js?v=5'

export const games=fixtures()
const tour=schedule(14)
const schools=Array.from({length:12},(_,i)=>i)
const id=g=>[...g.teams,g.map,g.seed].join('/')
const bySeat=new Map(tour.map((g,i)=>[id(g),i]))
const key=(a,b)=>[Math.min(a,b),Math.max(a,b)].map(n=>String(n).padStart(2,'0')).join('-')+'.json'
export const invitation=schools.map(i=>challenge(i).map((g,slot)=>({
 ...g,school:i,slot,index:bySeat.get(id(g)),key:key(i,14),path:'star/'+i+'/'+(slot+1)
})))
export function fixture(route,args){
 if(route==='star'){
  const [team,no]=args.map(Number)
  if(!/^\d+$/.test(args[0])||!/^\d+$/.test(args[1]))return
  return invitation[team]?.[no-1]
 }
 const i=Number(args[0]),g=games[i]
 if(!g||!/^\d+$/.test(args[0]))return
 return {...g,index:i,key:key(...g.teams),slot:i%24,path:'film/'+i}
}
export function tourRows(stats,order=schools){
 return order.flatMap(i=>invitation[i].map(g=>{
  const [a,b,turn]=stats[g.index]
  return {...g,score:[a,b],turn,outcome:Math.sign((g.teams[0]===14?1:-1)*(a-b))}
 }))
}

const digestPattern=/^[0-9a-f]{64}$/
// The season generator updates this stamp and the two preload links together.
const archiveVersion=globalThis.document?.documentElement?.dataset.archive
const archiveURL=name=>name+'.json'+(archiveVersion?'?v='+archiveVersion:'')
const asJSON=bytes=>JSON.parse(new TextDecoder().decode(bytes))
async function sha(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
}
async function load(path,refresh=false){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000)
 try{
  const r=await fetch('./'+path,{signal:controller.signal,cache:refresh?'reload':'default'})
  if(!r.ok)throw Error('HTTP '+r.status)
  return await r.arrayBuffer()
 }catch{
  throw Error(controller.signal.aborted?'连接超时，请重试':'资源载入失败，请检查网络后重试')
 }finally{clearTimeout(timeout)}
}
function once(create){
 let pending
 return (...args)=>pending??=create(...args).catch(e=>{pending=null;throw e})
}
function scores(rows,count){
 return Array.isArray(rows)&&rows.length===count&&rows.every(r=>Array.isArray(r)&&r.length===3&&
  r.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=(i===2?600:15))&&r[2]>0)
}
async function verified(path,digest){
 if(!digestPattern.test(digest))throw Error('未找到这组录像')
 for(const reload of [false,true]){
  const bytes=await load(path+'?v='+digest,reload)
  if(await sha(bytes)===digest)return asJSON(bytes)
 }
 throw Error('录像版本不一致，请刷新重试')
}

// Preload these two small files concurrently from index.html. The home and
// match lists never need the field, the game engine binary or map grids.
export const league=once(async()=>{
 for(const refresh of [false,true]){
  const [manifest,season]=await Promise.all([load(archiveURL('cup'),refresh),load(archiveURL('season'),refresh)])
  const meta=asJSON(manifest)
  if(!digestPattern.test(meta.build)||await sha(season)!==meta.season)continue
  const cup=asJSON(season)
  if(!scores(cup,games.length))throw Error('校际赛程数据不完整')
  return {cup,build:meta.build,digests:meta.digests,loadAstra:async()=>(await astra()).stats}
 }
 throw Error('联赛正在更新，请刷新重试')
})
export const maps=once(async()=>{
 const dataBytes=await load(archiveURL('maps'))
 return {dataBytes,maps:asJSON(dataBytes)}
})
export const kit=once(async()=>asJSON(await load('kit.json?v=3')))
export const astra=once(async()=>{
 const [d,bytes]=await Promise.all([league(),load(archiveURL('astra'))])
 let data=asJSON(bytes)
 if(data.build!==d.build)data=asJSON(await load(archiveURL('astra'),true))
 if(data.build!==d.build||!scores(data.stats,tour.length)||!data.digests)throw Error('邀请赛数据正在更新，请刷新重试')
 return data
})

// Cache a few verified opponent pairs, including pending requests. Quickly
// switching seats or following a deep link never forces a second parse.
const packets=new Map()
export async function recording(g){
 if(!g)throw Error('场次不存在')
 const archive=g.school==null?await league():await astra()
 const digest=archive.digests[g.key]
 let result=packets.get(digest)
 if(result)packets.delete(digest)
 else result=verified('films/'+g.key,digest).catch(e=>{
  if(packets.get(digest)===result)packets.delete(digest)
  throw e
 })
 packets.set(digest,result)
 if(packets.size>4)packets.delete(packets.keys().next().value)
 const group=await result,film=group[g.slot]
 const [a,b,t]=(archive.cup||archive.stats)[g.index]
 if(!Array.isArray(group)||group.length!==24||film?.t!==t||film.s?.[0]!==a||film.s?.[1]!==b)
  throw Error('录像和赛果不一致，请刷新重试')
 return film
}
