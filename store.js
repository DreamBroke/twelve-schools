import {schedule,challenge,invitationalPlan} from './engine.js?v=5'
let db
function open(){return db??=new Promise((resolve,reject)=>{
 if(!globalThis.indexedDB)return reject(Error('浏览器禁止保存战绩'))
 const request=indexedDB.open('twelve-circuit-2013',1)
 request.onupgradeneeded=()=>{for(const s of ['sessions','replays'])request.result.createObjectStore(s)}
 request.onsuccess=()=>resolve(request.result)
 request.onerror=()=>reject(request.error)
}).catch(e=>{db=null;throw e})}
async function read(tbl,id){
 const d=await open()
 return new Promise((resolve,reject)=>{
  const store=d.transaction(tbl).objectStore(tbl)
  const r=id?store.get(id):store.getAll()
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(Error('无法读取本机记录'))
 })
}
export const sessions=async()=> (await read('sessions')).sort((a,b)=>b.created-a.created)
export const getSession=id=>read('sessions',id)
export const getFilm=id=>read('replays',id)
function write(s,film){
 return open().then(d=>new Promise((resolve,reject)=>{
  const tx=d.transaction(['sessions','replays'],'readwrite')
  tx.objectStore('sessions').put(s,s.id)
  if(film)tx.objectStore('replays').put(film,s.id+'-'+(s.rows.length-1))
  tx.oncomplete=resolve
  tx.onabort=tx.onerror=()=>reject(Error('本机空间不足或存储不可用。已完成的比赛不受影响。'))
 }))
}
// Resume only when these opponents and the referee match the saved session.
// Completed replays remain available on this device.
export const isCurrent=(session,build)=>!!build&&session.build===build
export let active=null
const changed=()=>window.dispatchEvent(new CustomEvent('league-progress',{detail:!!active}))
export function planFor(s){
 if(s.trial)return [s.trial]
 if(s.tour){
  if(![12,13,14].includes(s.config.kind))throw Error('战绩数据格式不正确')
  return invitationalPlan(s.config.kind)
 }
 return s.boss?challenge(s.config.kind):schedule(s.config.kind)
}
export async function begin({config,trial,boss=false,tour=false,previous,build,maps,dataBytes,loadAstra}){
 if(active)throw Error('已有比赛在运行，请先到「战绩」里暂停')
 const s=previous||{id:crypto.randomUUID(),created:Date.now(),config,trial,boss,tour,build,rows:[],elapsed:0}
 if(s.config.kind===12)throw Error('旧战队仅支持查看战绩和回放，请使用程序参赛。')
 if(s.config.kind!==13)throw Error('校队与 Astra 的录像已在邀请赛开放')
 if(!isCurrent(s,build))throw Error('联赛已更新，请重新参赛。已保存的录像仍可观看。')
 s.build=build
 const plan=planFor(s)
 if(s.tour){
  await loadAstra()
  if(active)throw Error('已有比赛在运行，请先到「战绩」里暂停')
 }
 if(s.rows.length>=plan.length)return s.id
 const run=active={s,turn:0,pausing:false,started:Date.now()}
 let worker,timer
 const done=()=>{
  clearTimeout(timer);worker?.terminate()
  if(active===run)active=null
  changed()
 }
 async function fail(msg){
  if(run.ending)return
  run.ending=true;s.error=msg
  try{await write(s)}catch{}
  finally{done()}
 }
 function next(init=false){
  run.turn=0
  const data={game:plan[s.rows.length]}
  if(init)Object.assign(data,{init:true,config:s.config,build,maps,dataBytes})
  clearTimeout(timer);timer=setTimeout(()=>fail('等待裁判超时，请在前台重试。'),90000)
  worker.postMessage(data)
 }
 try{
  s.error=''
  await write(s)
  worker=new Worker(new URL('./worker.js?v=10',import.meta.url),{type:'module'})
  worker.onerror=e=>fail(e.message||'计算线程未能启动，刷新后重试。')
  worker.onmessage=async({data})=>{
   if(run.ending)return
   if(data.error){await fail(data.error);return}
   if(!data.result){run.turn=data.turn;changed();return}
   clearTimeout(timer)
   const {film,...summary}=data.result
   const now=Date.now()
   const updated={...s,elapsed:s.elapsed+now-run.started,rows:[...s.rows,{...plan[s.rows.length],...summary}]}
   try{await write(updated,film)}
   catch(e){await fail(e.message);return}
   Object.assign(s,updated)
   if(run.pausing||s.rows.length===plan.length){done();return}
   run.started=Date.now()
   next();changed()
  }
  next(true);changed()
 }catch(e){done();throw e}
 return s.id
}
export function pause(){
 if(!active)return
 active.pausing=true;changed()
}
