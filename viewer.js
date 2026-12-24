import {createField} from './field.js?v=2'
import {decode,boardFor} from './engine.js?v=3'

const paths={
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
    return id==null?[]:[{at,t:Math.max(0,at-13),label:'破城',id}]
  })
}
function markers(film,frames,raids){
  const groups=new Map(),events=[]
  film.u.forEach(([,s,e],id)=>{
    if(e>film.t)return
    if(!groups.has(e))groups.set(e,[])
    groups.get(e).push(id)
  })
  const losses=[...groups].sort((a,b)=>b[1].length-a[1].length)
  if(losses.length){
    const [at,ids]=losses[0],t=Math.max(0,at-13)
    events.push({at,t,label:'交锋',id:ids.find(i=>film.u[i][1]<=t)})
  }
  if(raids.length)events.push(raids[0])
  return events.sort((a,b)=>a.at-b.at)
}

export function viewer({root,film,map,teams,title,back,turn=0,team}){
  const frames=decode(film,map),board=boardFor(map),T=film.t,raids=captures(film,frames),events=markers(film,frames,raids)
  const $=s=>root.querySelector(s)
  const limit=t=>Math.max(0,Math.min(T,t))
  const [a,b]=film.s
  const winner=a===b?'双方战平':(a>b?'蓝方':'红方')+'获胜'
  const squad=i=>'<div class="vSide vS'+i+'"><div class="vName">'+team(teams[i])+'</div><small></small></div>'
  root.innerHTML='<div class="vTop"><div class="vTitle">'+btn('back','返回')+'<span></span></div>'+
    '<div class="vMatch">'+squad(0)+'<div class="vScore" title="保有基地各 1 分，拆除敌方基地各 2 分"><b></b><span>:</span><b></b></div>'+squad(1)+'</div>'+
    '<div class="vTools">'+btn('help','回放说明')+btn('full','全屏')+'</div></div>'+
    '<div class="vStage"><canvas role="img" aria-label="机甲对战地图，点选机甲跟拍，拖动平移，双指或滚轮缩放"></canvas>'+
    '<div class="vZoom">'+btn('more','放大')+btn('less','缩小')+btn('reset','全局复位')+'</div>'+
    '<div class="vFinish" hidden><button type="button" data-v="close" aria-label="收起结算">'+svg('close')+'</button><div class="vEyebrow">第 '+T+' 回合 · 终局</div>'+
    '<div class="vFinal"><b>'+a+'</b> <strong>'+winner+'</strong> <b>'+b+'</b></div>'+
    '<div class="vReason">'+ending[codes[film.why]??(typeof film.why==='number'?film.why:0)]+'。</div>'+
    '<div class="vFinalTools">'+btn('replay','重新播放','重看')+'<button type="button" data-v="return">返回赛场</button></div></div>'+
    '<div class="vHelp" hidden><button type="button" aria-label="关闭说明" data-v="hide">'+svg('close')+'</button>'+
    '<strong>怎么看这场比赛</strong><p>圆环标出基地，金色是矿点。保住一座基地得 1 分，拆掉敌方一座基地得 2 分。击毁机甲不直接得分。</p>'+
    '<p>点机甲跟拍，拖动画面平移，右键拖动旋转，双指或滚轮缩放，双击复位。单方视野下隐藏比分和对手兵力，切回全图可查看结果。</p>'+
    '<p>空格暂停或播放，方向键逐帧，时间轴标出关键回合。</p></div></div>'+
    '<div class="vBottom"><div class="vTimeline"><span class="vCounter"><strong>0</strong> / '+T+' 回合</span><div class="vTrack">'+
    '<input type="range" aria-label="回合进度" min="0" step="1" max="'+T+'" value="0"><div class="vTicks"></div></div></div>'+
    '<div class="vControls"><div class="vCameras"><div class="vTabs" role="group" aria-label="战场视野">'+
    ['全图','蓝方','红方'].map((n,i)=>'<button type="button" data-view="'+(i-1)+'" aria-label="'+(i?n+'视野':'全知视角')+'">'+n+'</button>').join('')+
    '</div>'+btn('follow','跟拍机甲','<span>跟拍</span>')+'</div><div class="vRun">'+btn('first','回到开局')+btn('left','上一回合')+btn('pause','暂停')+btn('right','下一回合')+btn('last','跳至终局')+
    '<select aria-label="播放速度">'+[.25,.5,1,2,4,8].map(v=>'<option value="'+v+'" '+(v===1?'selected':'')+'>'+v+'×</option>').join('')+'</select></div>'+
    '<div class="vJump">'+events.map((e,i)=>'<button type="button" data-jump="'+i+'" title="前往第 '+e.at+' 回合前">'+svg('flag')+e.label+' <b>'+e.at+'</b></button>').join('')+'</div></div></div>'
  $('.vTitle span').textContent=title
  const canvas=$('canvas'),range=$('.vTimeline input'),speed=$('.vRun select')
  const help=$('.vHelp'),finish=$('.vFinish'),counter=$('.vCounter strong'),follow=$('[data-v=follow]')
  const sides=[$('.vS0 small'),$('.vS1 small')],scores=[...root.querySelectorAll('.vScore b')]
  const full=$('[data-v=full]'),play=$('[data-v=pause]'),tabs=[...root.querySelectorAll('[data-view]')]
  const ticks=$('.vTicks'),jumps=$('.vJump')
  ticks.innerHTML=events.map(e=>'<i style="left:'+100*e.at/Math.max(1,T)+'%"></i>').join('')
  let t=limit(Number(turn)||0),view=-1,playing=t<T,disposed=false,raf=0,prev=0
  let lastTurn=-1,lastCam=-2,hideEnd=false
  const field=createField(canvas,board,draw,film)
  function icon(el,name,label){
    el.innerHTML=svg(name);el.title=label;el.setAttribute('aria-label',label)
  }
  function mode(){
    icon(play,playing?'pause':t===T?'replay':'play',playing?'暂停':t===T?'重新播放':'播放')
  }
  function draw(){
    if(disposed)return
    const n=Math.floor(t),f=frames[n]
    field.draw(f,frames[n+1],t-n,view)
    if(lastCam!==field.getFollow()){
      lastCam=field.getFollow()
      follow.setAttribute('aria-pressed',String(lastCam>=0))
      follow.querySelector('span').textContent=lastCam<0?'跟拍':'#'+lastCam
      follow.title=lastCam<0?'跟拍机甲':'取消跟拍 '+lastCam+' 号'
      follow.setAttribute('aria-label',follow.title)
    }
    if(n!==lastTurn){
      lastTurn=n
      if(n!==T)hideEnd=false
      for(let i=0;i<2;i++){
        scores[i].textContent=view===-1?f.score[i]:'–'
        sides[i].textContent=(i?'红方':'蓝方')+' · '+(view===-1||i===view?f.count[i]+' 台机甲':'兵力隐藏')
      }
      range.value=n;counter.textContent=n
      range.style.setProperty('--played',(100*n/Math.max(1,T))+'%')
    }
    finish.hidden=hideEnd||view!==-1||t!==T||!help.hidden
  }
  function loop(now){
    raf=0
    if(disposed||!playing)return
    if(prev)t=limit(t+Math.min(125,now-prev)*Number(speed.value)/160)
    prev=now
    draw()
    if(t===T){playing=false;mode()}
    else raf=requestAnimationFrame(loop)
  }
  function run(enable){
    playing=enable;prev=0
    if(raf)cancelAnimationFrame(raf)
    raf=playing?requestAnimationFrame(loop):0
    mode()
  }
  function seek(p,go=false){
    t=limit(p);help.hidden=true;hideEnd=false;draw();run(go)
  }
  function camera(v){
    view=v;lastTurn=-1
    field.reset()
    tabs.forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.view===v)))
    ticks.hidden=jumps.hidden=v!==-1
    draw()
  }
  function toggle(){
    if(t===T){field.reset();seek(0,true)}
    else{help.hidden=true;run(!playing);draw()}
  }
  function fullscreen(){
    if(!root.requestFullscreen||!document.fullscreenEnabled){full.hidden=true;return}
    icon(full,document.fullscreenElement?'exit':'full',document.fullscreenElement?'退出全屏':'全屏')
  }
  const actions={
    back,return:back,pause:toggle,replay:toggle,first:()=>{field.reset();seek(0)},
    left:()=>seek(Math.ceil(t)-1),right:()=>seek(Math.floor(t)+1),last:()=>seek(T),
    more:()=>field.zoom(1.55),less:()=>field.zoom(1/1.55),reset:()=>field.reset(),
    close:()=>{hideEnd=true;draw()},hide:()=>{help.hidden=true;draw()},
    help:()=>{help.hidden=!help.hidden;run(false);draw()},
    follow:()=>{
      if(field.getFollow()>=0){field.reset();return}
      const f=frames[Math.floor(t)]
      const unit=f.units.find(u=>view===-1||u[1]===view)
      if(unit)field.follow(unit[2])
    },
    full:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}catch{full.hidden=true}}
  }
  function press(e){
    const el=e.target.closest('button')
    if(!el)return
    const {v,jump,view:side}=el.dataset
    if(side!==undefined)camera(Number(side))
    else if(jump!==undefined){
      const mark=events[Number(jump)]
      field.reset();seek(mark.t,true)
      if(mark.id!=null)field.follow(mark.id)
    }else if(v)actions[v]?.()
  }
  function key(e){
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('select,input,textarea'))return
    if(e.key==='Escape'&&!help.hidden){actions.hide();return}
    if(e.code==='Space'&&e.target.closest?.('button'))return
    const fn={Space:toggle,ArrowLeft:actions.left,ArrowRight:actions.right,Home:actions.first,End:actions.last,KeyF:actions.full}[e.code]
    if(fn){e.preventDefault();fn()}
  }
  function visibility(){if(document.hidden)run(false)}
  range.oninput=()=>seek(Number(range.value))
  root.addEventListener('click',press)
  document.addEventListener('keydown',key)
  document.addEventListener('fullscreenchange',fullscreen)
  document.addEventListener('visibilitychange',visibility)
  camera(-1);fullscreen()
  const highlight=raids.find(e=>t>0&&e.at>t&&e.at-t<=24&&film.u[e.id][1]<=t)
  if(highlight){
    speed.value='0.5'
    field.follow(highlight.id)
    draw()
  }
  run(playing)
  return ()=>{
    disposed=true
    if(raf)cancelAnimationFrame(raf)
    field.destroy()
    if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{})
    root.removeEventListener('click',press)
    document.removeEventListener('keydown',key)
    document.removeEventListener('fullscreenchange',fullscreen)
    document.removeEventListener('visibilitychange',visibility)
  }
}
