import {$,root,html,team,badge,schools,names,tactics,mapName,icon,toast,table,head,title,pad,options,choices} from './ui.js'
import {decode,fixtures,standings,engine} from './engine.js'
import {active,getSession,getFilm} from './store.js'
import {studio,scorecard} from './enter.js?v=2'

const items=[['home','首页'],['watch','观赛厅'],['coach','当教练'],['code','写程序'],['stats','战绩']]
const nav=$('nav'),games=fixtures()
nav.innerHTML=items.map(([id,label])=>`<a href="#${id}" data-key="${id}">${icon(id)}${label}</a>`).join('')
$('.rules').innerHTML=icon('book')+'赛题规则'
let cache
async function load(path,raw=false){
 const r=await fetch('./'+path,{cache:'no-cache'})
 if(!r.ok)throw Error('资源载入失败，请检查网络后重试')
 return raw?r.arrayBuffer():r.json()
}
async function league(){
 if(!cache)cache=Promise.all([load('maps.json',true),load('season.json'),load('cup.json')]).then(([dataBytes,original,cup])=>({
  dataBytes,maps:JSON.parse(new TextDecoder().decode(dataBytes)),original,cup:cup.stats,build:cup.build
 })).catch(e=>{cache=null;throw e})
 return cache
}
const more=(url,label)=>`<a class="more" href="#${url}">${label} ${icon('arrow')}</a>`
function home(d){
 const top=standings(d.original).slice(0,5)
 const highlights=[
  [111,133,'九台机甲，能赢十六台吗？','陈默在第 145 回合拆掉了最后一座基地'],
  [3,526,'北华的防线能撑满六百回合吗？','陈默和梦之队各守一城，平分秋色'],
  [104,574,'只差十回合就要打平','红方的陈默在第 591 回合打破僵局']
 ]
 root.innerHTML=`<section class="hero"><div class="bound heroBody">
 <div class="eyebrow"><i></i>2013　 /　高校机甲邀请赛</div>
 <h1>十二校联赛</h1>
 <p>原赛季北华梦之队夺冠，陈默第二。<br>如果你带队参赛，能排第几？</p>
 <div class="line"><a href="#coach" class="btn primary">${icon('coach')}当教练</a><a href="#code" class="btn glass">${icon('code')}写程序参赛</a></div>
 <div class="metrics"><b>12</b> 校队 <i></i><b>1,584</b> 对局<i></i><b>382,227</b> 回合</div>
 </div></section>
 <div class="bound sections">
 <section>${head('名场面',more('watch','全部录像'))}
 <div class="highlights">${highlights.map(([i,t,h,p],j)=>`<a class="feature panel" href="#film/${i}/${t}"><div class="featureArt shot${j}"><span>0${j+1}</span>${icon('play')}</div><div><small>${schools[games[i].teams[0]].split(' ')[0]}　<span>VS</span>　${schools[games[i].teams[1]].split(' ')[0]}</small><h3>${h}</h3><p>${p}</p></div></a>`).join('')}</div></section>
 <section>${head('原赛季积分榜',more('watch/board','完整排名'))}${table(top,true)}</section></div>
 <div class="bound band spread"><div><h2>指挥第十三支战队</h2><p>不用写代码也能上场。调好采矿、进攻、守家和集结偏好，每所学校各打 24 局。</p></div><a class="btn" href="#coach">设置战术 ${icon('arrow')}</a></div>`
}
function watch(d,args){
 const mode=args[0]==='new'?'new':'old'
 const rank=args[0]==='board'||args[1]==='board'
 const base=mode==='new'?d.cup:d.original
 const url=mode==='new'?'watch/new':'watch/old'
 const path=mode==='new'?'rerun':'film'
 const stats=standings(base)
 root.innerHTML=title('观赛厅',mode==='new'?'十二校 C++ 程序全程重赛。个人联赛沿用这组校际成绩。点击比分在设备上重演。':'这是原始联赛的 1,584 局录像。每队 264 局，胜积 1 分，平积 0.5 分，同分并列。',
 `<div class="switch"><a href="#watch/old/${rank?'board':''}" class="${mode==='old'?'on':''}">原赛季</a><a href="#watch/new/${rank?'board':''}" class="${mode==='new'?'on':''}">C++ 重赛</a></div>`)+
 `<div class="spread tabs"><div class="line"><a href="#${url}" class="${rank?'':'on'}">全部对局</a><a href="#${url}/board" class="${rank?'on':''}">积分榜</a></div><small>12 张正式图 · 互换出生位</small></div>`
 if(rank){
  root.innerHTML+='<div class="columns ranking"><section>'+table(stats)+'</section><section class="panel strategy"><h2>校队战术</h2>'+stats.map(({i})=>`<a href="#${url}/${i}" class="spread">${team(i)}<span>${tactics[i]} ${icon('arrow')}</span></a>`).join('')+'</section></div>'
  return
 }
 const opt=(v,txt)=>options([[-1,txt],...choices],v)
 const q=['old','new'].includes(args[0])?args.slice(1):[]
 root.innerHTML+=`<div class="filters"><select aria-label="第一支队" id="one">${opt(q[0]||-1,'全部校队')}</select><select aria-label="第二支队" id="two">${opt(q[1]||-1,'全部对手')}</select><select aria-label="正式图" id="zone">${options([[-1,'全部地图'],...d.maps.slice(0,12).map((_,i)=>[i,mapName(i)])],q[2]??-1)}</select><button id="rival" class="more">陈默 vs 北华</button></div><div class="panel fixtures"></div><div id="pages" class="spread"></div>`
 let page=Number.parseInt(q[3],10)||1
 function draw(){
  const a=+$('#one').value,b=+$('#two').value,m=+$('#zone').value
  const filtered=games.map((g,i)=>({...g,i})).filter(g=>(a<0||g.teams.includes(a))&&(b<0||g.teams.includes(b))&&(m<0||g.map===m))
  const total=Math.ceil(filtered.length/16)
  page=Math.min(total,Math.max(1,page))
  if(a===b&&a>=0)toast('两栏选择了同一队，显示该队所有比赛。')
  history.replaceState(null,'',`#${url}/${a}/${b}/${m}/${page}`)
  $('.fixtures').innerHTML=filtered.slice((page-1)*16,page*16).map(({teams:[x,y],i,map})=>{
   const [l,r,t]=base[i]
   return `<a class="fixture" href="#${path}/${i}"><span class="maplabel">${mapName(map)}</span>${team(x,true)}<strong><span class="blue">${l}</span> : <span class="red">${r}</span></strong>${team(y,true)}<span class="time">${t} 回合</span>${icon('play')}</a>`
  }).join('')
  $('#pages').innerHTML=`<button class="btn light" id="prev" ${page<=1?'disabled':''}>上一页</button><span>共 ${filtered.length} 局　${page} / ${total}</span><button class="btn light" id="next" ${page===total?'disabled':''}>下一页</button>`
  $('#prev').onclick=()=>{page--;draw();scrollTo(0,0)}
  $('#next').onclick=()=>{page++;draw();scrollTo(0,0)}
 }
 for(const s of document.querySelectorAll('.filters select'))s.onchange=()=>{page=1;draw()}
 $('#rival').onclick=()=>{location.hash=url+'/0/1/-1/1'}
 draw()
}
function rules(kit){
 const markup=s=>s.split(/\n{2,}/).map(l=>{
  const text=html(l.replace(/^#+\s*/,'' )).replaceAll('\n','<br>')
  return l.startsWith('## ')?'<h2>'+text+'</h2>':l.startsWith('### ')?'<h3>'+text+'</h3>':l.startsWith('# ')?'':'<p>'+text+'</p>'
 }).join('')
 root.innerHTML=title('赛题规则','机甲攻防 · 根据第四集场景和裁判整理，建模设问为补写。','<a class="btn" href="#code">'+icon('code')+'打开编辑器</a>')+
 `<div class="rulegrid"><aside class="panel help"><h3>写程序参赛</h3><p>让 AI 把全部策略写进一个 decide.js 文件。只读己方视野，每局重置，单回合限 500 毫秒。</p><button class="btn" id="prompt">${icon('copy')}复制题面和 AI 指令</button><a class="btn light" href="./problem.txt?v=2" download="机甲攻防.txt">下载完整纯文本</a><button class="more" id="jump">跳至网页编程接口 ↓</button><p>训练仅可选 A、B、C 三图。赛后录像包含正式地形，网页数据无法对参赛者保密。</p></aside>
 <article class="panel prose"><h2>先读懂比分</h2><p>保有一座基地得 1 分，拆掉敌军一座基地得 2 分。开局各有一座基地时，若你攻破对方并守住己方，比分就是 3 比 0。击毁机甲不直接得分。</p><p>原赛季保留原始比赛。训练与个人联赛使用 C++ 网页重制版，采用独立的布矿随机序列与确定性搜索预算。网页 JavaScript 程序报错或超时将暂停，出错场次不计分。</p>${markup(kit.task)}<h2 id="api">网页 JavaScript 接口</h2>${markup(kit.guide)}<h3>最小程序</h3><pre>function decide(s) {
  return []  // 全员停留
}</pre></article></div>`
 $('#jump').onclick=()=>$('#api').scrollIntoView()
 $('#prompt').onclick=async()=>{try{await navigator.clipboard.writeText(kit.prompt);toast('题面与指令已复制')}catch{toast('未能写入剪贴板，请下载完整纯文本。')}}
}
let homeTime
function speed(){
 const seconds=ms=>ms<1?'不到 1 毫秒':ms<1000?Math.round(ms)+' 毫秒':(ms/1000).toFixed(2)+' 秒'
 const doc=performance.getEntriesByType('navigation')[0]
 root.innerHTML=title('访问测速','在当前设备上测试本站，结果只显示在这里。')+
 '<article class="panel prose"><h2>本次打开</h2><p>'+
 (doc?'网页首字节　<strong>'+seconds(doc.responseStart)+'</strong><br>':'')+
 (homeTime?'首页可操作　<strong>'+seconds(homeTime)+'</strong>（不含等待图片显示的时间）':'从首页进入这里，可以看到首页可操作时间。')+
 '</p><a href="#home">返回首页 ↗</a><h2>测试比赛资源</h2><p>依次下载三份本站文件，跳过浏览器缓存，合计约 2 MB。每次最多等 20 秒，连接可以复用。下载耗时包含等待首字节的时间。</p><button class="btn" id="probe">开始测速</button><div id="samples" aria-live="polite"></div></article>'
 const btn=$('#probe'),out=$('#samples')
 let ctrl,closed=false
 btn.onclick=async()=>{
  btn.disabled=true;btn.textContent='测速中…';out.replaceChildren()
  for(const [name,file] of [['首页主图','city.jpg'],['裁判和十二校','league.wasm'],['三维赛场','field.js']]){
   const line=document.createElement('p')
   line.textContent=name+'　正在连接…';out.append(line)
   ctrl=new AbortController()
   const timer=setTimeout(()=>ctrl.abort(),20000)
   try{
    const start=performance.now()
    const r=await fetch('./'+file+'?probe='+Date.now(),{cache:'no-store',signal:ctrl.signal})
    const first=performance.now()-start
    if(!r.ok)throw Error('HTTP '+r.status)
    const size=(await r.arrayBuffer()).byteLength
    line.innerHTML='<b>'+name+'</b>　'+Math.round(size/1024)+' KiB（解压后）<br>首字节 '+seconds(first)+'　下载完成 '+seconds(performance.now()-start)
   }catch(e){line.textContent=name+'　'+(ctrl.signal.aborted?'超时，请换个网络重试':'下载失败，请重试')}
   finally{clearTimeout(timer)}
   if(closed)return
  }
  btn.disabled=false;btn.textContent='再测一次'
 }
 return ()=>{closed=true;ctrl?.abort()}
}
function about(){
 root.innerHTML=title('关于联赛','2013 是剧情年份。学校与角色均为虚构。')+
 `<article class="panel prose"><h2>两套独立赛季</h2><p>原赛季由十二份 Java 程序实战完成，北华采用 xathis 的 2011 冠军程序。原站的 1,584 局保留为赛后档案。没有在本站分发该程序。</p><p>网页重赛使用 C++ 重制的裁判和十二支队伍，编译为 WebAssembly。北华按照局部博弈思路独立实现，陈默改用算量预算，随机流和部分启发式算法有变。两个版本的战绩分别统计。校队获得相同的局部观察，不会读取整张地图。</p><h2>个人比赛</h2><p>每一届将你的程序与十二校的 C++ 版本实打 288 局。只用同版十二校间的 1,584 局作基准，合计 1,872 局。没有公共排位。计算发生在浏览器，代码、战绩和录像留在此设备。清除站点数据会移除本机记录。网站托管服务会正常接收静态文件访问请求。</p><h2>制作与致谢</h2><p>机甲、基地与三维场景来自第四集制作。比赛规则及地图源自 <a href="https://github.com/aichallenge/aichallenge/tree/4237971f22767ef7f439d297e4e6ad7c458415dc/ants">AI Challenge 2011 · Ants</a>，战局取自实际程序输出。赛事网站布局与功能参考 Meow AI Arena。战队昵称为本作创作。</p><p>感谢 Three.js、QuickJS、quickjs-emscripten 和 Zig 工具链。<a href="./credits.txt">开源声明</a>　<a href="./player.LICENSE.txt">编程运行环境许可</a></p></article>`
}
let clean,revision=0,seen=false
async function render(){
 const n=++revision
 clean?.();clean=null
 const [k,...args]=location.hash.slice(1).split('/')
 const route=k||'home',view=['film','rerun','local'].includes(route)
 const prev=seen
 seen=true
 document.body.classList.toggle('inViewer',view)
 root.className=view?'viewerPage':route==='home'?'':'bound pad'
 root.innerHTML='<div class="loading">正在载入'+(view?'赛场':'联赛')+'…</div>'
 document.title=(view?'比赛回放':items.find(x=>x[0]===route)?.[1]||'机甲攻防')+' · 十二校联赛'
 nav.querySelectorAll('a').forEach(a=>a.classList.toggle('current',a.dataset.key===route))
 scrollTo(0,0)
 const back=()=>prev?history.back():location.hash=route==='local'?'stats':'watch'
 try{
  if(route==='about'){about();return}
  if(route==='speed'){clean=speed();return}
  const d=await league()
  if(n!==revision)return
  if(view){
   const [{viewer},data]=await Promise.all([import('./viewer.js?v=2'),(async()=>{
    if(k==='local'){
     const s=await getSession(args[0]),idx=Number(args[1]),g=s?.rows[idx],film=await getFilm(args[0]+'-'+idx)
     if(!g||!film)throw Error('此浏览器没有这场比赛的录像')
     return {film,teams:g.teams,map:d.maps[g.map],title:(s.trial?'训练赛':'个人联赛')+' · '+mapName(g.map)}
    }
    const index=Number(args[0]),g=games[index]
    if(!g)throw Error('场次不存在')
    const map=d.maps[g.map],teams=g.teams
    let film
    if(k==='film'){
     const [a,b]=teams.slice().sort((x,y)=>x-y)
     const data=await load(`films/${pad(a)}-${pad(b)}.json`)
     film=data[index%24]
    }else{
     const mod=await WebAssembly.compile(await load('league.wasm',true))
     film=engine(mod)(map,g,true).film
     const [a,b,t]=d.cup[index]
     if(film.t!==t||film.s[0]!==a||film.s[1]!==b)throw Error('版本已更新，请刷新后重试')
    }
    return {teams,map,film,title:(k==='film'?'原赛季':'C++ 重赛')+' · '+mapName(g.map)}
   })()])
   if(n!==revision)return
   root.innerHTML=''
   const turn=k==='film'?Math.max(0,Math.min(data.film.t,Number(args[1])|0)):0
   clean=viewer({root,...data,back,turn,team:id=>team(id)})
  }else if(route==='coach'||route==='code'){
   const kit=route==='code'?await load('kit.json?v=2'):null
   if(n===revision)clean=studio(d,kit)
  }else if(route==='stats')clean=scorecard(d,args[0])
  else if(route==='watch')watch(d,args)
  else if(route==='rules'){const kit=await load('kit.json?v=2');if(n===revision)rules(kit)}
  else {home(d);if(n===1)homeTime=performance.now()}
 }catch(e){
  if(n===revision){
   root.innerHTML='<div class="loading">'+html(e.message)+'<br><a class="btn" href="#home">返回首页</a></div>'
  }
 }
}
window.addEventListener('hashchange',render)
window.addEventListener('league-progress',()=>nav.querySelector('[data-key=stats]').classList.toggle('running',!!active))
render()
