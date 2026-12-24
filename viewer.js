import {decode,boardFor} from './engine.js?v=5'

const paths={
  cinema:'M3 5h18v14H3zM3 9h18M3 15h18M7 5v4M12 5v4M17 5v4M7 15v4M12 15v4M17 15v4',
  layers:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
  land:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15',
  vision:'M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  share:'M9 15l6-6M8 11l-2 2a4 4 0 0 0 6 6l2-2M16 13l2-2a4 4 0 0 0-6-6l-2 2',
  prev:'M14 6l-6 6 6 6',next:'M10 6l6 6-6 6',advance:'M5 5l10 7-10 7zM19 5v14',
  back:'M20 12H4M11 5l-7 7 7 7',full:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  exit:'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  play:'M6 4l14 8-14 8Z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',
  replay:'M4 10A8 8 0 1 1 6 18M4 4v6h6',
  first:'M5 5v14M19 5L9 12l10 7z',last:'M19 5v14M5 5l10 7-10 7z',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  reset:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v5M12 18v5M1 12h5M18 12h5M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  more:'M4 12h16M12 4v16',less:'M4 12h16',close:'M6 6l12 12M18 6L6 18',
  follow:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  flag:'M5 21V4q3-2 7 0t7 0v10q-3 2-7 0t-7 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.3l-2 1.6v1M12 17v.1'
}
function svg(k){
  return '<svg class="vIcon" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
}
const btn=(key,label,text='')=>'<button type="button" data-v="'+key+'" aria-label="'+label+'" title="'+label+'">'+svg(key)+text+'</button>'
const ending=['对局结束','一方失去了全部基地','仅剩一方存活，敌方剩余基地一并结算','双方机甲全灭','兵力长期占优','矿点长期积压','到达回合上限']
const codes={'rank stabilized':1,'lone survivor':2,'extermination':3,'ants not razing hills':4,'food not being gathered':5,'turn limit reached':6}

// Highlights are calculated from recorded loss times. Camera targets are
// selected at the lead-in turn so the camera never starts on an empty tile.
export function captures(film,frames){
  // A lone-survivor settlement also removes bases. Only a live intruder
  // actually standing on the cell qualifies for the capture camera.
  return film.b.filter(b=>b[2]<=film.t).sort((a,b)=>a[2]-b[2]).flatMap(([cell,side,at])=>{
    const id=frames[at].units.find(([p,k])=>cell===p&&k!==side)?.[2]
    return id==null?[]:[{at,t:Math.max(film.u?.[id]?.[1]??0,at-13),label:'破城',id,cell}]
  })
}
// Derive the live scoreboard and jump points from the same trajectory.
// Deaths and razed bases are distinct. End-of-match settlements are not raids.
export function report(film,frames){
 const casualties=frames.map(()=>[0,0]),ids=new Map(),events=captures(film,frames)
 for(const [id,[,born,end,side]] of film.u.entries()){
  if(end>film.t)continue
  casualties[end][side]++
  if(!ids.has(end)||born<=end-13)ids.set(end,id)
 }
 const clashes=[...ids].map(([at,id])=>{
  const t=Math.max(0,at-13)
  return {at,t,id:film.u[id][1]<=t?id:undefined,label:'交锋',sum:casualties[at][0]+casualties[at][1]}
 })
 if(clashes.length){
  const first=clashes.reduce((x,y)=>x.at<=y.at?x:y)
  const peak=clashes.reduce((x,y)=>x.sum>=y.sum?x:y)
  if(first!==peak&&peak.at-first.at>=18)events.push({...first,label:'首次战损'})
  events.push(peak)
 }
 const rows=frames.map(({bases,turn})=>{
  const alive=[0,0]
  for(const [,side] of bases)alive[side]++
  for(const i of [0,1])if(turn)casualties[turn][i]+=casualties[turn-1][i]
  return {alive,lost:casualties[turn]}
 })
 return {rows,events:events.sort((a,b)=>a.at-b.at)}
}

// A peak-loss turn can contain several unrelated engagements. Choose the
// largest local group, then frame a real pair from opposite teams. Do this
// only for a requested highlight, never in a restricted camera.
export function clashFocus(film,frames,board,event){
 const {at,t}=event,{cols:W,rows:H}=board
 const before=frames[at-1]?.units??[]
 const fallen=before.filter(([,,id])=>film.u[id][2]===at)
 if(!fallen.length)return event
 function distance(a,b){
   const x=Math.abs(a%W-b%W),z=Math.abs(Math.floor(a/W)-Math.floor(b/W))
   return Math.min(x,W-x)**2+Math.min(z,H-z)**2
 }
 let best=-1,shot
 for(const [cell,side,id] of fallen){
   let rank=0,opponent,nearest=26
   for(const [p] of fallen)if(distance(p,cell)<=25)rank+=10
   for(const [p,team,other] of before)if(team!==side){
     const d=distance(p,cell)
     if(d<nearest){opponent=other;nearest=d}
   }
   if(opponent!=null)rank+=5-nearest*.1
   if(film.u[id][1]<=t)rank++
   if(rank>best){
     best=rank
     shot={...event,id,t:Math.max(t,film.u[id][1]),cell:{opponent,cell,at}}
   }
 }
 return shot
}

// Pick one local formation on request. The two integral images are built
// once per click, never during playback. The camera plane has no wrap seam.
export function frontFocus({units},{cols:W,rows:H}){
 if(units.length<14)return null
 const stride=W+1,n=stride*(H+1),blue=new Int32Array(n),red=new Int32Array(n)
 for(const [p,s] of units)(s?red:blue)[(1+Math.floor(p/W))*stride+1+p%W]++
 for(let j=stride;j<n;j+=stride)for(let k=j+1;k<j+stride;k++){
   blue[k]+=blue[k-1]+blue[k-stride]-blue[k-stride-1]
   red[k]+=red[k-1]+red[k-stride]-red[k-stride-1]
 }
 let best=0,x0,z0
 for(let z=0;z<H;z++){
   const top=Math.max(0,z-7)*stride,bottom=Math.min(H,z+8)*stride
   for(let x=0;x<W;x++){
     const l=Math.max(0,x-7),r=Math.min(W,x+8)
     const a=blue[bottom+r]-blue[bottom+l]-blue[top+r]+blue[top+l]
     const b=red[bottom+r]-red[bottom+l]-red[top+r]+red[top+l]
     const m=Math.min(a,b),score=3*m+Math.min(a+b,3*m)
     if(m>=4&&a+b>=14&&score>best){x0=x;z0=z;best=score}
   }
 }
 if(!best)return null
 const sides=[{x:0,z:0,n:0},{x:0,z:0,n:0}],group=[]
 let left=W,right=0,top=H,bottom=0
 for(const [p,s,id] of units){
   const x=p%W,z=Math.floor(p/W)
   if(Math.abs(x-x0)>7||Math.abs(z-z0)>7)continue
   const side=sides[s]
   side.x+=x;side.z+=z;side.n++
   left=Math.min(left,x);right=Math.max(right,x)
   top=Math.min(top,z);bottom=Math.max(bottom,z)
   group.push({x,z,id})
 }
 const [a,b]=sides
 for(const side of sides){side.x/=side.n;side.z/=side.n}
 const x=(a.x+b.x)/2,z=(a.z+b.z)/2
 const distance=p=>(x-p.x)**2+(z-p.z)**2
 const lead=group.reduce((u,v)=>distance(v)<distance(u)?v:u)
 // Aim across the battle line and leave the heading fixed as units move.
 const yaw=Math.atan2(a.z-b.z,b.x-a.x)-.14
 let across=0,depth=0
 for(const p of group){
   const dx=p.x-x,dz=p.z-z
   across=Math.max(across,Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw)))
   depth=Math.max(depth,Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw)))
 }
 return {id:lead.id,goal:{front:true,x,z,yaw,across,depth,width:right-left+1,height:bottom-top+1}}
}
const clock=n=>String(n).padStart(2,'0')
const metrics=[['count','机甲'],['alive','基地'],['lost','战损']]
const layers=[
 [1,'land','势力范围','势力估算','底色 · 不计分',['蓝优','争夺','红优'],'按机甲沿地面抵达的步数估算陆地占比，不参与计分'],
 [2,'vision','视野覆盖','视野覆盖','全图 · 斜纹',['仅蓝','重叠','仅红'],'双方机甲在当前回合能看见的格子，包含水面']
]
function layerControls(){
 return `<div class="vLayers">
 <button type="button" data-v="layers" aria-expanded="false" aria-controls="vChoices" aria-label="观赛图层">${svg('layers')}图层<i></i></button>
 <div class="vChoices" id="vChoices" role="group" aria-label="观赛图层">
  ${layers.map(([bit,key,name,,,,hint])=>`<button type="button" data-layer="${bit}" aria-pressed="false" title="${hint}">${svg(key)}${name}<i></i></button>`).join('')}
  <small>底色表示势力估算，不计分。斜纹表示视野。紫色表示争夺或视野重叠。</small>
 </div></div>`
}
function layerLegend(){
 return `<section class="vLegend" aria-label="图层统计" hidden>
 ${layers.map(([bit,key,,title,caption,labels,hint])=>`<div data-legend="${bit}" title="${hint}" hidden>
  <h3>${svg(key)}${title}<span>${caption}</span></h3>
  <div class="vFractions">${labels.map((name,i)=>`<span>${name}<b data-ratio="${bit}-${i}"></b></span>`).join('')}</div>
 </div>`).join('')}</section>`
}
function insight(events){
 const matrix=metrics.map(([key,label])=>`<div class="vMetric" data-metric="${key}"><div><b></b><span>${label}</span><b></b></div><div class="vMeter"><i></i></div></div>`).join('')
 return `<aside class="vReport" aria-label="实时战况">
  <section class="vFacts"><h3><i></i>战况对比</h3>${matrix}</section>
  ${layerLegend()}
  <section class="vTrend"><h3>兵力走势<span>最近 160 回合</span></h3><canvas width="520" height="138" role="img" aria-label="双方机甲数随回合变化"></canvas></section>
  <section class="vMoments"><h3>关键回合<span>点击回看</span></h3><div>${events.map((e,i)=>`<button data-jump="${i}" title="从第 ${e.t} 回合开始看"><b>${clock(e.at)}</b><i></i><span>${e.label}${e.label==='破城'?' · '+e.id+' 号':' · '+e.sum+' 台'}</span>${svg('play')}</button>`).join('')||'<small>本局没有交锋或破城</small>'}</div></section>
  <div class="vFog" hidden>单方视野已开启<br>切回全图查看双方数据</div>
 </aside>`
}
function plot(g,frames,n){
 const {width:w,height:h}=g.canvas
 g.clearRect(0,0,w,h)
 const start=Math.max(0,n-160),span=Math.max(30,n-start)
 let max=10
 for(let j=start;j<=n;j++)max=Math.max(max,...frames[j].count)
 for(const i of [0,1]){
  g.beginPath();g.strokeStyle=i?'#ff8b81':'#59cdff';g.lineWidth=3.5;g.lineJoin='round'
  let x,y
  for(let j=start;j<=n;j++){
   x=7+(w-14)*(j-start)/span;y=h-9-(h-19)*frames[j].count[i]/max
   if(j===start)g.moveTo(x,y);else g.lineTo(x,y)
  }
  g.stroke();g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fillStyle=g.strokeStyle;g.fill()
 }
}

const layerFlags=['','influence','vision','both']
const shotFlag=event=>(event.label==='破城'?'raid-':'clash-')+event.at
// Exact time mapping for cinema highlights, in milliseconds relative to
// contact. A slow frame cannot skip a gear change, even on the last turn.
export const shotLength=e=>e.label==='破城'?2.9375:1.375
export const shotSpeed=r=>r< -1?.5:r< -.5||r>=.5?.25:.125
export const shotTime=r=>r< -1?(r+1)*320-960:r< -.5?(r+.5)*640-640:r<.5?r*1280:(r-.5)*640+640
export const shotTurn=ms=>ms< -960?(ms+960)/320-1:ms< -640?(ms+640)/640-.5:ms<640?ms/1280:(ms-640)/640+.5
export const loadCamera=()=>import('./field.js?v=8')
export function viewer({root,film,map,mapId,teams,title,back,turn=0,viewFlags=[],team,names,goTo,number,series,share,createRadar,createLayers,venue,loadField=loadCamera}){
 const frames=decode(film,map),board=boardFor(map),T=film.t,{events,rows}=report(film,frames)
 board.mapId=mapId
 const $=s=>root.querySelector(s)
 const limit=t=>Math.max(0,Math.min(T,t))
 const [a,b]=film.s
 const winner=a===b?'双方战平':names[teams[a>b?0:1]]+'获胜'
 const squad=i=>`<div class="vSide vS${i}"><div class="vName">${team(teams[i])}</div><small></small></div>`
 const zoomButtons=btn('more','放大')+btn('less','缩小')+btn('reset','全局复位')
 const adjacent=series>1?`<div class="vSeries">${btn('prev','上一局')}<span>第 ${clock(number)} 局</span>${btn('next','下一局')}</div>`:''
 const shortcuts=['交锋','破城'].map(label=>events.find(e=>e.label===label)).filter(Boolean)
 root.innerHTML=`<div class="vTop"><div class="vTitle">${btn('back','返回')}<span></span></div>
 <div class="vMatch">${squad(0)}<div class="vScore" title="保有基地各 1 分，拆除敌方基地各 2 分"><b></b><span>:</span><b></b></div>${squad(1)}</div>
 <div class="vTools">${btn('cinema','电影模式','<span>电影模式</span>')}${share?btn('share','复制当前回合链接'):''}${btn('help','回放说明')}${btn('full','全屏')}</div></div>
 <div class="vBody${board.cols>board.rows*2?' longMap':''}">
 <div class="vBattle">
  <div class="vStrip">${adjacent}<span class="vKey"><i></i>机甲<i></i>基地</span>
   <button class="vMine" data-v="mine" type="button" aria-label="定位金矿"><i></i><span>金矿</span><b>0</b></button>
   ${layerControls()}<div class="vTabs vStyle" role="group" aria-label="画面模式"><button data-mode="map" aria-pressed="true">战术图</button><button data-mode="3d" aria-pressed="false">3D</button></div></div>
  <div class="vStage"><canvas role="img" aria-label="机甲对战地图，点选机甲跟拍，点金矿放大，拖动平移，双指或滚轮缩放"></canvas>
   <div class="vZoom">${zoomButtons}</div>
   <button type="button" class="vCue" data-v="stopCue" aria-label="退出特写" title="退出特写，恢复原倍速" hidden>${svg('follow')}<b></b><span></span>${svg('close')}</button>
   <div class="vImpact" hidden></div>
   <div class="vTakeEnd" hidden><span></span>${btn('again','重看特写','重看特写')}<button type="button" data-v="resume">继续观赛</button></div>
   <div class="vNotice" role="status" hidden></div></div>
 </div>
 ${insight(events)}
 <div class="vFinish" hidden><button type="button" data-v="close" aria-label="收起结算">${svg('close')}</button><div class="vEyebrow">第 ${T} 回合 · 终局</div>
 <div class="vFinal"><b>${a}</b> <strong>${winner}</strong> <b>${b}</b></div>
 <div class="vReason">${ending[codes[film.why]??(typeof film.why==='number'?film.why:0)]||ending[0]}。</div>
 <div class="vFinalTools">${btn('replay','重新播放','重看')}${number<series?btn('advance','播放下一局','下一局'):'<button type="button" data-v="return">返回列表</button>'}</div></div>
 <div class="vHelp" hidden><button type="button" aria-label="关闭说明" data-v="hide">${svg('close')}</button>
 <strong>怎么看这场比赛</strong><p>蓝红两队争夺金色矿点。保有一座基地得 1 分，拆掉敌方一座得 2 分。机甲战损不直接计分。</p>
 <p>点机甲可单独跟拍。全知视角下点「跟拍」会优先取景双方主力交汇处。点金色菱形放大金矿，再点一次回全景。上方金矿按钮可逐个查看。拖动平移，双指或滚轮缩放，双击复位。3D 下右键拖动旋转。</p>
 <p>树木、道路、岸石和水生动物只作布景，不改变行走、视野或得分。</p>
 <p><b>势力范围</b>　底色按机甲绕开水面、最多走 12 步的到达时间估算。矿点能靠近，不能穿过。援军在两步内跟上时，该方提前一步计算。相差不超过一步算争夺。按陆地统计，不计分。</p>
 <p><b>视野覆盖</b>　斜纹显示机甲能看见的格子，含水面。距离平方不超过 77，地图两端相通。按全图统计。</p>
 <p>蓝红对应两队，紫色表示争夺或视野重叠。两层可叠加，切到单方视野时都会隐藏。</p>
 <p>空格播放或暂停，方向键逐回合查看。点击关键回合可跟拍并在交战时慢放。手动选倍速即可取消慢放。</p>
 <p>按 C 切换电影模式，再点交锋或破城看特写。移动指针或轻触画面唤出操作栏，按 Esc 退出。炮火和碎片表现录像中的交战与战损，不代表额外攻击判定。</p></div></div>
 <div class="vBottom"><div class="vTimeline"><span class="vCounter"><strong>0</strong> / ${T} 回合</span><div class="vTrack">
 <input type="range" aria-label="回合进度" min="0" step="1" max="${T}" value="0"><div class="vTicks"></div></div></div>
 <div class="vControls"><div class="vCameras"><div class="vTabs" role="group" aria-label="战场视野">
 ${['全图','蓝方','红方'].map((n,i)=>`<button type="button" data-view="${i-1}" aria-label="${i?n+'视野':'全知视角'}">${n}</button>`).join('')}
 </div>${btn('follow','跟拍机甲','<span>跟拍</span>')}<div class="vSmallZoom">${zoomButtons}</div></div>
 <div class="vRun">${btn('first','回到开局')}${btn('left','上一回合')}${btn('pause','暂停')}${btn('right','下一回合')}${btn('last','跳至终局')}
 <select aria-label="播放速度">${[.125,.25,.5,1,2,4,8].map(v=>`<option value="${v}" ${v===1?'selected':''}>${v}×</option>`).join('')}</select></div>
 <div class="vJump">${shortcuts.map(e=>`<button type="button" data-jump="${events.indexOf(e)}" title="前往第 ${e.at} 回合前">${svg('flag')}${e.label} <b>${e.at}</b></button>`).join('')}</div></div></div>`
  $('.vTitle span').textContent=title
  let canvas=$('.vStage canvas')
  const range=$('.vTimeline input'),speed=$('.vRun select')
  const help=$('.vHelp'),finish=$('.vFinish'),counter=$('.vCounter strong'),follow=$('[data-v=follow]')
  const sides=[$('.vS0 small'),$('.vS1 small')],scores=[...root.querySelectorAll('.vScore b')]
  const full=$('[data-v=full]'),play=$('[data-v=pause]'),tabs=[...root.querySelectorAll('[data-view]')]
  const ticks=$('.vTicks'),jumps=$('.vJump')
  ticks.innerHTML=events.map((e,i)=>'<button data-jump="'+i+'" aria-label="跳转到第 '+e.at+' 回合前" style="left:'+100*e.at/Math.max(1,T)+'%"></button>').join('')
  let t=limit(Number(turn)||0),view=-1,playing=t<T&&!viewFlags.includes('still'),disposed=false,raf=0,prev=0
  const mine=$('.vMine'),mineNumber=$('.vMine b')
  let lastTurn=-1,lastCam=-2,lastSpot=-1,lastGroup=false,hideEnd=false
  const cue=$('.vCue'),cueName=$('.vCue b'),cueSpeed=$('.vCue span'),impact=$('.vImpact')
  let feature=null,tail=0
  const finale=events.some(e=>e.at===T&&e.label==='破城')||film.u.some(u=>u[2]===T)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  if(reduced&&viewFlags.includes('cinema'))playing=false
  const cinemaButton=$('[data-v=cinema]'),endingTake=$('.vTakeEnd')
  let cinema=false,returnMode='3d',idleTimer=0,holding=false,finishedTake=null
  const alpha=()=>t===T?tail:t-Math.floor(t)
  let field=createRadar(canvas,board,draw,film,venue),engine='map',switchId=0,notifyTimer,seekFrame=0,pendingTurn=0
  let standby=null,expiry
  function dropStandby(){
    clearTimeout(expiry)
    standby?.field.destroy()
    standby=null
  }
  const compact=matchMedia('(max-height:500px)')
  const graph=$('.vTrend canvas').getContext('2d'),panel=$('.vReport'),fog=$('.vFog')
  const moments=[...root.querySelectorAll('.vMoments button')]
  const values=metrics.map(([key])=>{
    const row=$('[data-metric='+key+']')
    return {key,numbers:row.querySelectorAll('b'),meter:row.querySelector('i')}
  })
  const notice=$('.vNotice'),styles=[...root.querySelectorAll('[data-mode]')]
  const picker=$('.vLayers'),openLayers=$('[data-v=layers]'),legend=$('.vLegend')
  const layerRows=layers.map(([bit])=>({
    bit,button:$('[data-layer="'+bit+'"]'),row:$('[data-legend="'+bit+'"]'),
    values:[0,1,2].map(i=>$('[data-ratio="'+bit+'-'+i+'"]'))
  }))
  const startView=viewFlags.includes('blue')?0:viewFlags.includes('red')?1:-1
  const requestedMode=viewFlags.find(s=>s==='map'||s==='3d')
  let bits=startView<0?Math.max(0,layerFlags.findIndex(k=>k&&viewFlags.includes(k))):0
  let expanded=false,calc,legendVersion=0
  function overlay(frame){
    if(view!==-1||!bits)return null
    calc??=createLayers(board)
    return calc(frame,bits)
  }
  function menu(open){
    expanded=open
    picker.classList.toggle('open',open)
    openLayers.setAttribute('aria-expanded',String(open))
  }
  function updateLayers(){
    const active=view===-1?bits:0
    picker.hidden=view!==-1
    picker.classList.toggle('lit',!!active)
    legend.hidden=!active
    panel.classList.toggle('layered',!!active)
    for(const {row,button,bit} of layerRows){
      row.hidden=!(bit&active)
      button.disabled=view!==-1
      button.setAttribute('aria-pressed',String(!row.hidden))
    }
  }
  function percentages(layer){
    if(!layer||legendVersion===layer.version)return
    legendVersion=layer.version
    for(const {bit,values} of layerRows)if(bits&bit){
      const counts=bit===1?layer.landCounts:layer.viewCounts
      const total=bit===1?layer.land:layer.total
      for(const [i,key] of [1,3,2].entries()){
        const n=counts[key],percent=Math.round(n*100/Math.max(1,total))
        const text=(n&&percent===0?'<1':percent===100&&n<total?'>99':percent)+'%'
        if(values[i].textContent!==text)values[i].textContent=text
      }
    }
  }
  if(series>1){
    $('[data-v=prev]').disabled=number<=1
    $('[data-v=next]').disabled=number>=series
  }
  function notify(text,limit=2400){
    clearTimeout(notifyTimer)
    notice.textContent=text;notice.hidden=!text
    if(limit)notifyTimer=setTimeout(()=>notice.hidden=true,limit)
  }
  function endFeature(restore=true){
    if(feature&&restore)speed.value=feature.speed
    if(feature)field.endTake?.()
    if(finishedTake){finishedTake=null;mode()}
    endingTake.hidden=true
    feature=null;cue.hidden=true
  }
  function revealControls(){
    if(!cinema||disposed)return
    root.classList.toggle('quiet',false)
    clearTimeout(idleTimer)
    if(!finishedTake)idleTimer=setTimeout(()=>{
      if(!disposed&&cinema&&!finishedTake)root.classList.toggle('quiet',true)
    },1850)
  }
  function cinemaLayout(on,initial=false){
    cinema=on;lastTurn=-1
    clearTimeout(idleTimer)
    root.classList.toggle('cinema',on);root.classList.toggle('quiet',on&&initial&&playing)
    const label=on?'退出电影模式':'电影模式'
    cinemaButton.querySelector('span').textContent=label
    cinemaButton.setAttribute('aria-label',label)
    cinemaButton.setAttribute('aria-pressed',String(on))
    cinemaButton.title=label+' (C)'
    menu(false)
    field.cinema?.(on,frames,feature?.shot)
    if(!on||!initial||!playing)revealControls()
  }
  function toggleCinema(){
    if(cinema){
      if(finishedTake){endFeature();field.reset()}
      cinemaLayout(false)
      if(returnMode==='map')switchMode('map',false)
    }else{
      returnMode=engine
      cinemaLayout(true)
      if(engine!=='3d')switchMode('3d',false)
    }
    pace();draw()
  }
  function pace(){
    if(!feature)return
    if(cinema){
      const value=String(Math.min(+feature.speed,shotSpeed(t+tail-feature.at)))
      if(speed.value!==value)speed.value=value
      return
    }
    const ahead=feature.at-t
    if(ahead< -2.2){endFeature();return}
    const value=String(Math.min(Number(feature.speed)||1,ahead>4?1:ahead>1?.5:.25))
    if(speed.value!==value)speed.value=value
    if(cueSpeed.textContent!==value+'×')cueSpeed.textContent=value+'×'
  }
  function direct(shot){
    if(shot.id==null||reduced)return
    field.follow(shot.id,shot.cell)
    feature={at:shot.at,id:shot.id,flag:shotFlag(shot),speed:speed.value||'1',shot}
    field.cinema?.(cinema,frames,shot)
    cueName.textContent=shot.label==='破城'?'破城特写':'交锋特写'
    cue.hidden=false;pace()
  }
  speed.onchange=()=>endFeature(false)
  function impactLabel(n){
    impact.hidden=true
    if(view!==-1||!n)return
    // Base captures take priority. Avoid scoring an administrative settlement.
    let raid
    for(const e of events)if(e.label==='破城'&&e.at<=n&&e.at>n-4)raid=e
    if(raid){
      const cells=events.filter(e=>e.label==='破城'&&e.at===raid.at)
      impact.textContent=cells.length>1?'第 '+raid.at+' 回合 · '+cells.length+' 座基地被攻破':
        raid.id+' 号攻破'+(film.u[raid.id][3]?'蓝方':'红方')+'基地'
      impact.hidden=false;return
    }
    for(let j=n;j>0&&j>n-3;j--){
      const a=rows[j].lost[0]-rows[j-1].lost[0],b=rows[j].lost[1]-rows[j-1].lost[1]
      if(a+b<4&&!(feature&&feature.at===j))continue
      impact.textContent='第 '+j+' 回合战损　蓝 '+a+'　红 '+b
      impact.hidden=false;return
    }
  }
  function facts(n,f){
    if(view>=0)return
    for(const {key,numbers,meter} of values){
      const pair=key==='count'?f.count:rows[n][key]
      for(const i of [0,1])numbers[i].textContent=pair[i]
      const all=pair[0]+pair[1]
      meter.style.width=(all?pair[0]*100/all:50)+'%'
      meter.parentElement.classList.toggle('vNone',all===0)
    }
    if(!cinema&&!compact.matches)plot(graph,frames,n)
    moments.forEach((b,i)=>b.classList.toggle('passed',events[i].at<=n))
  }
  async function switchMode(next,save=true){
    const token=switchId+1
    // Reserve the opening shot until WebGL is ready. Controls still work
    // during compilation, including pause, seeking and switching back.
    holding=next==='3d'&&engine!=='3d'&&!!(cinema||feature||field.getGoal?.()?.front)
    if(holding&&raf){cancelAnimationFrame(raf);raf=0}
    try{await replaceMode(next,save)}
    finally{
      if(!disposed&&switchId===token){
        if(cinema&&engine!=='3d')cinemaLayout(false)
        holding=false
        if(playing&&!raf)run(true)
      }
    }
  }
  async function replaceMode(next,save){
    const token=++switchId
    const paint=()=>styles.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===engine)))
    if(save)try{sessionStorage.setItem('league-camera',next)}catch{}
    function ready(){styles[1].disabled=false;styles[1].textContent='3D'}
    if(engine===next){ready();notify('');paint();return}
    let make=createRadar
    let cached
    if(next==='3d'&&standby){
      if(standby.field.resume()){
        cached=standby
        standby=null
      }
      dropStandby()
    }
    if(next==='3d'&&!cached){
      styles[1].disabled=true;styles[1].textContent='载入中'
      notify(holding?'正在准备镜头…':'正在载入 3D 赛场，战术图可继续操作',0)
      try{make=(await loadField()).createField}
      catch{
        if(!disposed&&token===switchId){ready();notify('3D 载入失败，仍可使用战术图')}
        return
      }
    }
    if(disposed||token!==switchId)return
    const fresh=cached?.canvas??canvas.cloneNode(false)
    if(!cached){fresh.removeAttribute('width');fresh.removeAttribute('height')}
    let replacement
    try{
      replacement=cached?.field??make(fresh,board,draw,film,field.getWorld?.())
      if(!cached&&replacement.prepare){
        const wide=view<0&&!bits&&!cinema&&!feature&&field.getFollow()<0&&!(field.getSpot?.()>=0)
        await replacement.prepare({wide})
      }
      if(disposed||token!==switchId){replacement.destroy();return}
      const target=field.getFollow(),n=Math.floor(t)
      layout(next,target)
      canvas.after(fresh)
      replacement.draw(frames[n],frames[n+1],alpha(),view,overlay(frames[n]))
      if(target>=0)replacement.follow(target,field.getGoal?.())
      else if(field.getSpot?.()>=0)replacement.spot(field.getSpot())
      else if(replacement.getFollow()>=0)replacement.reset()
      replacement.cinema?.(cinema,frames,feature?.shot)
    }catch{
      replacement?.destroy();fresh.remove()
      if(!disposed&&token===switchId){ready();layout(engine,field.getFollow());notify('切换画面失败，请重试')}
      return
    }
    if(engine==='3d'&&!document.hidden&&field.suspend?.()){
      standby={field,canvas}
      expiry=setTimeout(dropStandby,matchMedia('(pointer: coarse)').matches?12000:30000)
    }else field.destroy()
    canvas.remove()
    field=replacement;canvas=fresh;engine=next
    ready();paint();notify('');prev=0;draw()
    if(cinema&&!feature&&!reduced&&view===-1&&shortcuts.length&&!viewFlags.includes('cinema')){
      notify('点「'+shortcuts.map(e=>e.label).join('」或「')+'」观看特写',1850)
    }
  }
  function layout(mode,id){
    $('.vBody').classList.toggle('longMap',board.cols>board.rows*2&&!(field.getSpot?.()>=0)&&(mode==='map'||id<0))
  }
  function icon(el,name,label){
    el.innerHTML=svg(name);el.title=label;el.setAttribute('aria-label',label)
  }
  function mode(){
    if(finishedTake){icon(play,'replay','重播当前特写');return}
    icon(play,playing?'pause':t===T?'replay':'play',playing?'暂停':t===T?'重新播放':'播放')
  }
  function draw(){
    if(disposed)return
    const n=Math.floor(t),f=frames[n]
    const layer=overlay(f)
    field.draw(f,frames[n+1],alpha(),view,layer)
    percentages(layer)
    const cell=field.getSpot?.()??-1
    const grouped=!!field.getGoal?.()?.front
    if(lastCam!==field.getFollow()||lastSpot!==cell||lastGroup!==grouped){
      lastGroup=grouped
      lastSpot=cell
      lastCam=field.getFollow()
      layout(engine,lastCam)
      if(feature&&feature.id!==lastCam&&t<feature.at)endFeature()
      follow.setAttribute('aria-pressed',String(lastCam>=0))
      follow.querySelector('span').textContent=lastCam<0?'跟拍':grouped?'阵线':'#'+lastCam
      follow.title=lastCam<0?'跟拍机甲':grouped?'取消跟拍阵线':'取消跟拍 '+lastCam+' 号'
      follow.setAttribute('aria-label',follow.title)
    }
    if(n!==lastTurn){
      lastTurn=n
      const remaining=field.getMines().length
      if(String(remaining)!==mineNumber.textContent||!mine.title){
        mineNumber.textContent=String(remaining)
        mine.disabled=!remaining
        mine.title=remaining?'当前可见 '+remaining+' 座金矿，点击逐个放大':'当前没有可见金矿'
        mine.setAttribute('aria-label',remaining?'定位金矿，当前可见 '+remaining+' 座':mine.title)
      }
      impactLabel(n)
      if(n!==T)hideEnd=false
      for(let i=0;i<2;i++){
        scores[i].textContent=view===-1?f.score[i]:'–'
        sides[i].textContent=(i?'红方':'蓝方')+' · '+(view===-1||i===view?f.count[i]+' 台机甲':'兵力隐藏')
      }
      facts(n,f)
      range.value=n;counter.textContent=n
      range.style.setProperty('--played',(100*n/Math.max(1,T))+'%')
    }
    finish.hidden=hideEnd||view!==-1||t!==T||!help.hidden||playing||!!finishedTake
  }
  function loop(now){
    raf=0
    if(disposed||!playing||holding)return
    // Use one pacing decision for the HUD and the scene. Comparing a
    // second wall clock inside WebGL can discard the frame after a slow draw.
    if(prev&&now-prev<(field.frameInterval??14)){raf=requestAnimationFrame(loop);return}
    const dt=prev?Math.min(125,now-prev):0
    if(cinema&&feature){
      const r=t+tail-feature.at
      const elapsed=dt*Math.min(1,+feature.speed/shotSpeed(r))
      const next=shotTurn(shotTime(r)+elapsed)
      const length=shotLength(feature.shot)
      const point=feature.at+Math.min(length,next)
      t=limit(point);tail=Math.max(0,point-T)
      if(next>=length-1e-8){
        finishedTake=feature.shot;playing=false
        endingTake.querySelector('span').textContent='第 '+feature.at+' 回合 · '+(finishedTake.label==='破城'?'破城':'交锋')
        endingTake.hidden=false
        speed.value=feature.speed
        mode();revealControls();draw()
        return
      }
    }
    else if(t===T)tail=Math.min(3.5,tail+dt/210)
    else t=limit(t+dt*Number(speed.value)/160)
    prev=now
    pace()
    const done=t===T&&!(cinema&&feature)&&(!finale||view!==-1||reduced||tail>=3.5)
    if(done){playing=false;endFeature();mode()}
    draw()
    if(!done)raf=requestAnimationFrame(loop)
  }
  function run(enable){
    playing=enable;prev=0
    if(raf)cancelAnimationFrame(raf)
    raf=playing&&!holding?requestAnimationFrame(loop):0
    mode()
  }
  function seek(p,go=false){
    if(seekFrame){cancelAnimationFrame(seekFrame);seekFrame=0}
    endFeature();tail=0
    t=limit(p);help.hidden=true;hideEnd=false;run(go);draw()
  }
  function camera(v){
    endFeature()
    view=v;lastTurn=-1
    menu(false);updateLayers()
    field.reset()
    tabs.forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.view===v)))
    ticks.hidden=jumps.hidden=v!==-1
    fog.hidden=v===-1;panel.classList.toggle("scoped",v!==-1)
    draw()
  }
  function toggle(){
    if(finishedTake){actions.again();return}
    if(cinema&&feature){help.hidden=true;run(!playing);draw();return}
    if(t===T&&playing){endFeature();run(false);draw()}
    else if(t===T){field.reset();seek(0,true)}
    else{help.hidden=true;run(!playing);draw()}
  }
  function fullscreen(){
    if(!root.requestFullscreen||!document.fullscreenEnabled){full.hidden=true;return}
    icon(full,document.fullscreenElement?'exit':'full',document.fullscreenElement?'退出全屏':'全屏')
  }
  const actions={
    back,return:back,prev:()=>goTo(number-2),next:()=>goTo(number),advance:()=>goTo(number),
    cinema:toggleCinema,
    again:()=>{if(finishedTake)startTake(finishedTake)},
    resume:()=>{
      endFeature();field.reset();cinemaLayout(false)
      if(returnMode==='map')switchMode('map',false)
      if(t<T)run(true)
      draw()
    },
    share:async()=>{
      const replay=cinema&&feature&&t>=feature.at
      const link=new URL(location.href),n=replay?feature.shot.t:Math.floor(t)
      const scope=view<0?layerFlags[bits]:['blue','red'][view]
      const cell=field.getSpot?.()
      const shot=cell>=0?'spot-'+cell:view<0&&feature&&(t<feature.at||replay)?feature.flag:
        view<0&&field.getGoal?.()?.front?'front':''
      link.hash=[share,String(n),cinema?'3d':engine,scope,shot,cinema?'cinema':'',playing||replay?'':'still'].filter(Boolean).join('/')
      try{await navigator.clipboard.writeText(link.href);if(!disposed)notify('已复制第 '+n+' 回合的链接')}
      catch{if(!disposed){history.replaceState(history.state,'',link);notify('已定位到当前回合，可复制地址栏链接')}}
    },
    pause:toggle,replay:toggle,first:()=>{field.reset();seek(0)},
    left:()=>seek(Math.ceil(t)-1),right:()=>seek(Math.floor(t)+1),last:()=>seek(T),
    more:()=>field.zoom(1.55),less:()=>field.zoom(1/1.55),
    reset:()=>{endFeature();field.reset()},stopCue:()=>{endFeature();field.reset();draw()},
    mine:()=>{
      const visible=field.getMines()
      if(!visible.length)return
      const current=field.getSpot()
      const i=visible.findIndex(p=>p.cell===current)
      endFeature()
      if(i>=0&&visible.length===1)field.reset()
      else field.spot(visible[(i+1)%visible.length].cell)
      draw()
    },
    close:()=>{hideEnd=true;draw()},hide:()=>{help.hidden=true;draw()},
    help:()=>{help.hidden=!help.hidden;run(false);draw()},
    layers:()=>{if(view===-1)menu(!expanded)},
    follow:()=>{
      if(field.getFollow()>=0){endFeature();field.reset();draw();return}
      const f=frames[Math.floor(t)]
      const front=view<0&&frontFocus(f,board)
      if(front){field.follow(front.id,front.goal);draw();return}
      const unit=f.units.find(u=>view===-1||u[1]===view)
      if(unit){field.follow(unit[2]);draw()}
    },
    full:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}catch{full.hidden=true}}
  }
  function startTake(shot){
    notify('')
    field.reset();seek(shot.t,true)
    direct(shot);draw()
    if(cinema&&!reduced){clearTimeout(idleTimer);root.classList.toggle('quiet',true)}
  }
  function press(e){
    if(expanded&&!e.target.closest('.vLayers'))menu(false)
    const el=e.target.closest('button')
    if(!el)return
    const {v,jump,view:side,mode,layer}=el.dataset
    if(layer!==undefined){
      if(view===-1&&(+layer===1||+layer===2)){bits^=+layer;updateLayers();draw()}
      return
    }
    if(mode){switchMode(mode);return}
    if(side!==undefined)camera(Number(side))
    else if(jump!==undefined){
      if(view!==-1)return
      const mark=events[Number(jump)]
      const shot=mark.label==='破城'?mark:clashFocus(film,frames,board,mark)
      startTake(shot)
    }else if(v)actions[v]?.()
  }
  function key(e){
    if(e.key==='Escape'&&expanded){menu(false);openLayers.focus();return}
    if(e.key==='Escape'&&!help.hidden){actions.hide();return}
    if(e.key==='Escape'&&cinema){toggleCinema();return}
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('select,input,textarea'))return
    if(e.code==='Space'&&e.target.closest?.(cinema?'button:focus-visible':'button'))return
    if(e.code==='Escape'&&!finish.hidden){actions.close();return}
    const fn={Space:toggle,ArrowLeft:actions.left,ArrowRight:actions.right,Home:actions.first,End:actions.last,KeyF:actions.full,KeyC:toggleCinema}[e.code]
    if(fn){e.preventDefault();fn()}
  }
  function visibility(){if(document.hidden){dropStandby();run(false)}}
  // Coalesce fast scrubs. Paused controls and the expensive renderer should
  // never build several frames between successive screen refreshes.
  range.oninput=()=>{
    if(playing)run(false)
    pendingTurn=Number(range.value)
    if(!seekFrame)seekFrame=requestAnimationFrame(()=>{seekFrame=0;seek(pendingTurn)})
  }
  root.addEventListener('click',press)
  const wake=['pointermove','pointerdown','focusin','keydown']
  for(const type of wake)root.addEventListener(type,revealControls)
  document.addEventListener('keydown',key)
  document.addEventListener('fullscreenchange',fullscreen)
  document.addEventListener('visibilitychange',visibility)
  camera(startView);fullscreen()
  const spot=viewFlags.find(s=>/^spot-\d{1,6}$/.test(s))
  const cell=spot?Number(spot.slice(5)):-1
  if(cell>=0&&cell<board.rows*board.cols)field.spot(cell)
  // Only replay known events in the full observer view. An explicit map or
  // 3D link without a shot stays wide even when very close to a capture.
  const mark=!spot&&view<0&&events.find(e=>e.at>t&&e.at-t<=24&&(
    viewFlags.includes(shotFlag(e))||(!viewFlags.length&&t>0&&e.label==='破城'&&film.u[e.id][1]<=t)))
  const highlight=mark&&(mark.label==='破城'?mark:clashFocus(film,frames,board,mark))
  if(highlight&&highlight.id!=null&&film.u[highlight.id][1]<=t){
    direct(highlight);draw()
  }else if(!spot&&view<0&&viewFlags.includes('front')){
    const front=frontFocus(frames[Math.floor(t)],board)
    if(front){field.follow(front.id,front.goal);draw()}
  }
  let preference=requestedMode
  if(!preference)try{preference=sessionStorage.getItem('league-camera')}catch{}
  if(viewFlags.includes('cinema')){
    cinemaLayout(true,true)
    preference='3d'
  }
  if(preference==='3d'||(!preference&&highlight))switchMode('3d',false)
  run(playing)
  return ()=>{
    disposed=true
    speed.onchange=null
    if(raf)cancelAnimationFrame(raf)
    clearTimeout(notifyTimer)
    clearTimeout(idleTimer)
    for(const type of wake)root.removeEventListener(type,revealControls)
    root.classList.toggle('cinema',false);root.classList.toggle('quiet',false)
    if(seekFrame)cancelAnimationFrame(seekFrame)
    dropStandby()
    field.destroy()
    if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{})
    root.removeEventListener('click',press)
    document.removeEventListener('keydown',key)
    document.removeEventListener('fullscreenchange',fullscreen)
    document.removeEventListener('visibilitychange',visibility)
  }
}
