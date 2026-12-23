import {schedule,challenge,invitationalPlan} from './engine.js?v=5'
export const db=new Promise((resolve,reject)=>{
 if(!globalThis.indexedDB)return reject(Error('浏览器禁止保存战绩'))
 const request=indexedDB.open('twelve-circuit-2013',1)
 request.onupgradeneeded=()=>{for(const s of ['sessions','replays'])request.result.createObjectStore(s)}
 request.onsuccess=()=>resolve(request.result)
 request.onerror=()=>reject(request.error)
})
db.catch(()=>{})
async function read(tbl,id){
 const d=await db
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
 return db.then(d=>new Promise((resolve,reject)=>{
  const tx=d.transaction(['sessions','replays'],'readwrite')
  tx.objectStore('sessions').put(s,s.id)
  if(film)tx.objectStore('replays').put(film,s.id+'-'+(s.rows.length-1))
  tx.oncomplete=resolve
  tx.onabort=tx.onerror=()=>reject(Error('本机空间不足或存储不可用。已完成的比赛不受影响。'))
 }))
}
// This upgrade changed only Astra. The 1,584 school fixtures were replayed
// byte-for-byte. Resume non-exhibition runs only across this verified pair.
const beforeAstra='81b3620c943ff83845795118e7c2368d929bb78a3c23309ad889b6649ecf472e'
const afterAstra='4bebc95c449d4840cb401406b9d35e0adb05791173752cfcf12c92103d05f2ef'
export const isCurrent=(session,build)=>session.build===build||
 (!session.boss&&!session.tour&&session.build===beforeAstra&&build===afterAstra)
export let active=null
const changed=()=>window.dispatchEvent(new Event('league-progress'))
export function planFor(s){
 if(s.trial)return [s.trial]
 if(s.tour)return invitationalPlan(s.config.kind)
 return s.boss?challenge(s.config.kind):schedule(s.config.kind)
}
export async function begin({config,trial,boss=false,tour=false,previous,build,maps,dataBytes,loadAstra}){
 if(active)throw Error('已有比赛在运行，请先到「战绩」里暂停')
 const s=previous||{id:crypto.randomUUID(),created:Date.now(),config,trial,boss,tour,build,rows:[],elapsed:0}
 if(!isCurrent(s,build))throw Error('裁判版本已更新，请重新参赛。旧录像仍可观看。')
 s.build=build
 const plan=planFor(s)
 if(s.tour&&s.config.kind!==14){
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
  worker=new Worker(new URL('./worker.js?v=3',import.meta.url),{type:'module'})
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
   changed();next()
  }
  next(true)
 }catch(e){done();throw e}
 return s.id
}
export function pause(){
 if(!active)return
 active.pausing=true;changed()
}
