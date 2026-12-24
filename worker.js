import {engine} from './engine.js?v=3'
let play,config,maps,js,bytes
async function init(data){
 config=data.config
 maps=data.maps
 const wasm=await fetch('./league.wasm?v='+data.build,{cache:'no-cache'})
 if(!wasm.ok)throw Error('本地引擎加载失败，刷新后重试')
 const binary=await wasm.arrayBuffer()
 const payload=new Uint8Array(binary.byteLength+data.dataBytes.byteLength)
 payload.set(new Uint8Array(binary))
 payload.set(new Uint8Array(data.dataBytes),binary.byteLength)
 const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',payload)),x=>x.toString(16).padStart(2,'0')).join('')
 if(data.build!==sum)throw Error('比赛版本已更新，请刷新后再试')
 play=engine(await WebAssembly.compile(binary))
 if(config.kind===13){
  js=await import('./guest.js')
  // Pin the interpreter independently of the simulated league's engine and maps.
  const r=await fetch('./player.wasm',{integrity:'sha384-uARTYSAcK1aeDq4J5xPesAk6+FvQUbqNe4pHDprqwAv/Kd2EnnY4LNSg4iDhZwF8'})
  if(!r.ok)throw Error('选手运行环境加载失败')
  bytes=await r.arrayBuffer()
 }
}
self.onmessage=async ({data})=>{
 try{
  if(data.init)await init(data)
  const m=maps[data.game.map]
  const guest=js?await js.fromSource(config.code,m.rows,m.cols,bytes):null
  try{
   const r=play(m,{...data.game,tune:config.tune},true,guest,t=>postMessage({turn:t}))
   postMessage({result:r})
  }finally{js?.dispose()}
 }catch(e){postMessage({error:String(e.message||e).slice(0,440)})}
}
