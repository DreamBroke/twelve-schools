import {$,root,html,team,badge,schools,names,tactics,mapName,icon,toast,table,head,title,pad,options,choices,isSessionId,validGame,validReplay,download} from './ui.js?v=11'
import {standings,invitationalTable} from './engine.js?v=5'
import {games,league,astra,maps,kit as loadKit,fixture,recording,tourRows} from './replays.js?v=9'

import {showGrid} from './duels.js?v=1'
import {highlights,filmPath} from './highlights.js?v=1'
const items=[['home','首页'],['watch','观赛厅'],['code','参加比赛'],['stats','战绩']]
const nav=$('nav')
nav.innerHTML=items.map(([id,label])=>`<a href="#${id}" data-key="${id}">${icon(id)}${label}</a>`).join('')
$('.rules').innerHTML=icon('book')+'赛题规则'
const more=(url,label)=>`<a class="more" href="#${url}">${label} ${icon('arrow')}</a>`
const invited=()=>{try{return localStorage.getItem('univ13-invited')==='true'}catch{return false}}
function reveal(){
 try{localStorage.setItem('univ13-invited','true')}catch{}
}
const access=()=>invited()?'<a class="starLink" href="#astra"><span aria-hidden="true">✦</span> Astra 邀请赛</a>':''
function home(d){
 const board=standings(d.cup),top=board.slice(0,5),rank=board.find(t=>t.i===0).rank
 const [blue,red]=games[8].teams
 root.innerHTML=`<section class="hero"><div class="bound heroBody">
 <div class="eyebrow"><i></i><button id="year">2013</button> / 高校机甲邀请赛${access()}</div>
 <h1>十二校联赛</h1>
 <p>${names[top[0].i]}夺冠，陈默第${['一','二','三'][rank-1]||rank}。<br>换你的程序上场，能排第几？</p>
 <div class="line"><a href="#watch" class="btn primary">${icon('play')}看比赛</a><a href="#code" class="btn glass">${icon('cup')}参加比赛</a></div>
 <div class="metrics"><b>12</b> 校队<i></i><b>1,584</b> 对局<i></i><b>${d.cup.reduce((t,r)=>t+r[2],0).toLocaleString('en-US')}</b> 回合</div>
 <a class="spotlight" href="#film/8/162/3d/clash-175/cinema"><span class="spotPlay">${icon('play')}</span><div><small>电影特写　/　第 09 局</small><strong>${names[blue]} <em>VS</em> ${names[red]}</strong></div>${icon('arrow')}</a>
 </div></section>
 <div class="bound sections">
 <section>${head('名场面',more('watch','全部录像'))}
 <div class="highlights">${highlights.map((shot,j)=>`<a class="feature panel" href="#${filmPath(shot)}"><div class="featureArt"><img src="./${shot.image}?v=1" alt="" width="720" height="600"><span>0${j+1}</span>${icon('play')}</div><div><small>${schools[games[shot.game].teams[0]].split(' ')[0]}　<span>VS</span>　${schools[games[shot.game].teams[1]].split(' ')[0]}</small><h3>${shot.title}</h3><p>${shot.note}</p></div></a>`).join('')}</div></section>
 <section>${head('联赛积分榜',more('watch/board','完整排名'))}${table(top,true,false,i=>'watch/'+i)}</section></div>
 <div class="bound band spread"><div><h2>成为第十三支战队</h2><p>自己写程序，或让 AI 实现你的策略。与每支校队各打 24 局，看看你能排第几。</p></div><div class="line"><a class="btn" href="#code">参加比赛 ${icon('arrow')}</a></div></div>`
 let signals=0
 $('#year').onclick=()=>{if(++signals===3){$('#toast').hidden=true;location.hash='astra'}else toast(signals===1?'收到一段来自未来的信号　· ○ ○':'正在接通　· · ○')}
}
function pager(page,pages,count,draw){
 const box=$('#pages')
 box.innerHTML=pages<=1?'':`<button class="btn light" id="prev" ${page<=1?'disabled':''}>上一页</button><span>共 ${count} 局　${page} / ${pages}</span><button class="btn light" id="next" ${page===pages?'disabled':''}>下一页</button>`
 if(pages<=1)return
 const move=n=>{draw(n);$('.matchTools').scrollIntoView({block:'start'})}
 $('#prev').onclick=()=>move(page-1)
 $('#next').onclick=()=>move(page+1)
}
function tabs(url,section,extra,season='联赛'){
 const links=[['','对局录像'],['board',season+'积分榜'],['grid','交手记录']]
 const current=['grid','board'].includes(section)?section:''
 return `<div class="spread tabs"><div class="line">${links.map(([key,text])=>`<a href="#${url}${key?'/'+key:''}"${current===key?' class="on" aria-current="page"':''}>${text}</a>`).join('')}</div>${extra}</div>`
}
const onePage=24
function matchRow({teams:[x,y],map,slot,path},[l,r,t],outcome){
 const tag=outcome==null?'':`<span title="Astra ${['负','平','胜'][1+outcome]}" class="verdict v${outcome}">${['负','平','胜'][1+outcome]}</span>`
 return `<a class="fixture" href="#${path}"><span class="maplabel"><b>${pad(slot+1)}局</b> ${mapName(map)}</span>${team(x,true)}<strong><span class="blue">${l}</span> : <span class="red">${r}</span></strong>${team(y,true)}<span class="time">${t} 回合${tag}</span>${icon('play')}</a>`
}
const countLabel=rows=>[1,0,-1].map((n,i)=>`<b>${rows.filter(r=>r.outcome===n).length}</b> ${['胜','平','负'][i]}`).join('　')
const outcomes=[['all','全部'],['win','胜',1],['draw','平',0],['loss','负',-1]]
function shortcuts(rows){
 return outcomes.slice(1).map(([key,label,n])=>{
  const count=rows.filter(r=>r.outcome===n).length
  return `<a class="quick-${key}" href="#astra/-1/${key}/1" aria-label="查看 Astra 全部${count}${label}"><b>${count}</b> ${label}${icon('arrow')}</a>`
 }).join('')
}
function special(d,x,args){
 reveal()
 const grid=args[0]==='grid',rank=args[0]==='board',stand=standings(d.cup),order=stand.map(t=>t.i)
 const rows=tourRows(x.stats,order),board=invitationalTable(d.cup,x.stats)
 const byTeam=order.map(i=>[i,rows.filter(r=>r.school===i)])
 root.innerHTML=`<section class="signal">
 <svg class="orbits" aria-hidden="true" viewBox="0 0 400 400" fill="none" stroke="currentColor"><g transform="translate(200 200)">
 ${[70,109,142,176].map((r,j)=>`<circle r="${r}" opacity=".38"/><circle cx="${r}" r="${j===1?6:3}" transform="rotate(${32-137*j})" fill="currentColor"/>`).join('')}
 <ellipse rx="197" ry="56" transform="rotate(-36)" opacity=".58"/>
 <path fill="white" d="M0 -92 Q6 -6 78 0 Q6 6 0 92 Q-6 6 -78 0 Q-6 -6 0 -92Z"/></g></svg>
 <div class="eyebrow"><i></i> 赛后邀请赛　/　独立计分</div>
 <h1>Astra <span>挑战十二校</span></h1>
 <div class="tourNumbers">${shortcuts(rows)}</div>
 <div class="line">
 <a class="btn primary" href="#star/1/24/54/3d/raid-67/cinema" title="对阵北华 · 第 24 局第 67 回合">${icon('play')}破城特写</a>
 <a class="btn glass" href="#star/10/9/210/3d/clash-223" title="对阵北江工大 · 第 9 局第 223 回合">${icon('play')}集群交锋</a>
 <a class="btn glass" href="#star/1/24" aria-label="看北华第 24 局全场"><span><span class="fullOpponent">北华</span>第 24 局全场</span></a>
 <button class="btn glass" id="enroll" aria-expanded="false" aria-controls="entry">${icon('cup')}我要挑战</button>
 <span class="tourTotal">288 局录像 · 即点即看</span></div>
 </section>
 <section id="entry" class="panel enlist" hidden>
 <div><h2>单挑 Astra</h2><p>12 张正式地图，换边交手 24 局。</p>
 <div class="line"><a class="btn" href="#code/astra">单挑 Astra</a></div></div>
 <div><h2>挑战十二校和 Astra</h2><p>打完 312 局，查看你在 14 支队伍里的排名。</p>
 <div class="line"><a class="btn" href="#code/all">挑战 13 队</a></div></div>
 <small>选好赛制后，导入你的程序。程序只在本机运行。已参加过比赛？从<a class="inlineLink" href="#stats">我的战绩</a>继续挑战。</small></section>
 ${tabs('astra',args[0],'<button id="export" class="more">'+icon('save')+'导出战绩</button>','邀请赛')}
 ${grid?'<section class="cross"></section>':`<div class="tourGrid"><aside class="panel opponents">${head('对手','<small>Astra 胜 / 平 / 负</small>')}
 ${[[-1,rows],...byTeam].map(([i,set])=>`<button class="duel spread" data-school="${i}">${i===-1?'<strong>全部校队</strong>':team(i)}<span>${[1,0,-1].map(n=>'<b>'+set.filter(g=>g.outcome===n).length+'</b>').join(' / ')}</span></button>`).join('')}</aside>
 <section class="tourPanel">${rank?'<p class="summary">十二校 1,584 局 + Astra 288 局，每队 288 局。<a class="inlineLink" href="#watch/board">查看常规榜</a></p>'+table(board,false,14,i=>'astra/'+(i===14?-1:i)) :
 `<div class="matchTools"><div class="filters">
 <h2 id="pairTitle"></h2><select id="school" aria-label="选择对手">${options([[-1,'全部校队'],...order.map(i=>choices[i])],args[0]??-1)}</select>
 <div class="outcomes" role="group" aria-label="按 Astra 赛果筛选"></div></div>
 <div class="spread summary"><span id="opponent"></span><small>Astra 视角 · 蓝方在左</small></div></div>
 <div class="panel fixtures"></div><div id="pages" class="spread"></div>`}</section></div>`}`
 $('#enroll').onclick=e=>{
  const box=$('#entry');box.hidden=!box.hidden
  e.currentTarget.setAttribute('aria-expanded',String(!box.hidden))
  if(!box.hidden)box.scrollIntoView({block:'nearest'})
 }
 $('#export').onclick=()=>{
  const data=rows.map(g=>[names[g.school],g.slot+1,mapName(g.map),g.seed,...g.teams.map(i=>names[i]),...g.score,g.turn,['负','平','胜'][1+g.outcome]].join(','))
  download('astra-288.csv','\ufeff对手,对阵局号,地图,种子,蓝方,红方,蓝方分数,红方分数,回合数,Astra 赛果\r\n'+data.join('\r\n'))
 }
 const jump=()=>$('.matchTools')?.scrollIntoView({block:'start'})
 for(const a of document.querySelectorAll('.tourNumbers a'))a.onclick=e=>{
  if(a.hash===location.hash){e.preventDefault();jump()}
 }
 if(grid){
  showGrid($('.cross'),{cup:d.cup,star:x.stats,board})
  return
 }
 const buttons=[...document.querySelectorAll('[data-school]')]
 let result=['win','draw','loss'].includes(args[1])?args[1]:'all'
 function draw(n=1){
  const school=+$('#school').value
  const selected=school<0?rows:rows.filter(g=>g.school===school)
  for(const b of buttons)b.setAttribute('aria-pressed',String(+b.dataset.school===school))
  const byResult=key=>key==='all'?selected:selected.filter(g=>g.outcome===outcomes.find(v=>v[0]===key)[2])
  const filtered=byResult(result),pages=Math.max(1,Math.ceil(filtered.length/onePage)),page=Math.min(pages,Math.max(1,+n||1))|0
  history.replaceState(history.state,'',`#astra/${school}/${result}/${page}`)
  for(const a of document.querySelectorAll('.tourNumbers a')){
   if(school===-1&&a.classList.contains('quick-'+result))a.setAttribute('aria-current','true')
   else a.removeAttribute('aria-current')
  }
  $('#pairTitle').textContent=school<0?'全部对局':'对阵 '+names[school]
  $('#opponent').textContent=(result==='all'?'共 ':'Astra '+outcomes.find(v=>v[0]===result)[1]+' · ')+filtered.length+' 局'
  $('.outcomes').innerHTML=outcomes.map(([key,label])=>`<button data-result="${key}" aria-pressed="${key===result}">${label} <b>${byResult(key).length}</b></button>`).join('')
  $('.fixtures').innerHTML=filtered.slice((page-1)*onePage,page*onePage).map(g=>matchRow(g,[...g.score,g.turn],g.outcome)).join('')||'<div class="empty">这组对局没有匹配的赛果。<button class="more" id="clearResults">看这组全部录像</button></div>'
  if($('#clearResults'))$('#clearResults').onclick=()=>{result='all';draw()}
  pager(page,pages,filtered.length,draw)
 }
 for(const b of buttons)b.onclick=()=>{
  if(rank){location.hash='astra/'+b.dataset.school;return}
  $('#school').value=b.dataset.school;result='all';draw()
  $('.matchTools').scrollIntoView({block:'nearest'})
 }
 if(rank)return
 $('#school').onchange=()=>{result='all';draw()}
 $('.outcomes').onclick=e=>{
  const b=e.target.closest('button')
  if(b){result=b.dataset.result;draw();$('.outcomes [aria-pressed=true]').focus({preventScroll:true})}
 }
 draw(args[2])
 if((result!=='all'||args[0]>=0)&&!history.state?.fromList)jump()
}
function watch(d,args){
 const q=['old','new'].includes(args[0])?args.slice(1):args
 const rank=q[0]==='board',stats=standings(d.cup)
 root.innerHTML=title('观赛厅',rank?'每队 264 局，胜积 1 分，平积 0.5 分，同分并列。':'12 张正式地图，每组对手换边交手 24 局。',access())+
  tabs('watch',q[0],'<small>常规赛　/　1,584 局</small>','联赛')
 if(q[0]==='grid'){
  root.insertAdjacentHTML('beforeend','<section class="cross"></section>')
  showGrid($('.cross'),{cup:d.cup,board:stats})
  return
 }
 if(rank){
  root.insertAdjacentHTML('beforeend','<div class="columns ranking"><section>'+table(stats,false,false,i=>'watch/'+i)+'</section><section class="panel strategy"><h2>校队战术</h2>'+stats.map(({i})=>`<a href="#watch/${i}" class="spread">${team(i)}<span>${tactics[i]} ${icon('arrow')}</span></a>`).join('')+'</section></div>')
  return
 }
 const teams=matchMedia('(max-width:740px)').matches?choices.map(([i])=>[i,names[i]]):choices
 const opt=(v,txt)=>options([[-1,txt],...teams],v)
 root.insertAdjacentHTML('beforeend',`<div class="matchTools"><div class="filters"><select aria-label="第一支队" id="one">${opt(q[0],'全部校队')}</select><select aria-label="第二支队" id="two">${opt(q[1],'全部对手')}</select><select aria-label="正式图" id="zone">${options([[-1,'全部地图'],...choices.map(([i])=>[i,mapName(i)])],q[2])}</select><button id="rival" class="more">陈默 vs 北华</button><button id="resetFilters" class="more">重置</button></div><div class="summary spread"><span id="matches"></span><small>每组按局号排列 · 蓝方在左</small><span class="line" id="featuredClash"><a class="more" href="#film/1521/524/3d/front" title="第 10 局 · 第 524 回合，208 台机甲在场">${icon('play')}百机列阵</a><a class="more" href="#film/516/141/3d/clash-154" title="第 13 局 · 第 154 回合">${icon('play')}看基地攻防</a></span></div></div><div class="panel fixtures"></div><div id="pages" class="spread"></div>`)
 function draw(n=1){
  const a=+$('#one').value,b=+$('#two').value,m=+$('#zone').value
  const filtered=[]
  for(const [i,g] of games.entries()){
   if((a<0||g.teams.includes(a))&&(b<0||g.teams.includes(b))&&(m<0||g.map===m))filtered.push(i)
  }
  const total=Math.max(1,Math.ceil(filtered.length/onePage)),page=Math.min(total,Math.max(1,+n||1))|0
  history.replaceState(history.state,'',`#watch/${a}/${b}/${m}/${page}`)
  $('#featuredClash').hidden=page!==1||a!==-1||b!==-1||m!==-1
  const side=a<0?b:a
  const results=side<0?'':countLabel(filtered.map(i=>{
   const p=games[i].teams.indexOf(side),s=d.cup[i]
   return {outcome:Math.sign(s[p]-s[1-p])}
  }))
  $('#matches').innerHTML=(side>=0?names[side]+'　'+results+'　·　':'')+filtered.length.toLocaleString('en-US')+' 局'
  $('#resetFilters').disabled=a===-1&&b===-1&&m===-1
  $('.fixtures').innerHTML=filtered.slice((page-1)*onePage,page*onePage).map(i=>matchRow(fixture('film',[i]),d.cup[i])).join('')
  pager(page,total,filtered.length,draw)
 }
 for(const s of document.querySelectorAll('.filters select'))s.onchange=()=>{
  if($('#one').value===$('#two').value&&+$('#one').value>=0){
   $(s.id==='one'?'#two':'#one').value=-1
   toast('已切到这支队伍的全部对手')
  }
  draw()
 }
 $('#rival').onclick=()=>{$('#one').value=0;$('#two').value=1;$('#zone').value=-1;draw()}
 $('#resetFilters').onclick=()=>{for(const s of document.querySelectorAll('.filters select'))s.value=-1;draw()}
 draw(q[3])
}
async function kit(){
 const data=await loadKit()
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data.prompt))
 if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!=='aaab5e273b9c5aefb75adff454c8be25aa82fb35739d7574bc2e3e9a26c8debd')
  throw Error('题面校验未通过，请勿复制或下载，刷新后重试。')
 return data
}
function rules(kit){
 const markup=s=>s.split(/\n{2,}/).map(l=>{
  const text=html(l.replace(/^#+\s*/,'' )).replaceAll('\n','<br>')
  return l.startsWith('## ')?'<h2>'+text+'</h2>':l.startsWith('### ')?'<h3>'+text+'</h3>':l.startsWith('# ')?'':'<p>'+text+'</p>'
 }).join('')
 root.innerHTML=title('赛题规则','机甲攻防 · 根据第四集场景和裁判整理，建模设问为补写。','<a class="btn" href="#code">'+icon('cup')+'参加比赛</a>')+
 `<div class="rulegrid"><aside class="panel help"><h3>如何参赛</h3><p>网页参赛只需一个 JavaScript 文件，无需提交报告。可以自己写，也可以复制完整题面发给 AI，生成 decide.js。</p><p>程序只能读取己方视野，每局重置，每回合限时 500 毫秒。</p><button class="btn" id="prompt">${icon('copy')}复制题面与 AI 指令</button><button class="btn light" id="problemText">下载完整纯文本</button><a class="more" href="#code/practice">用编程助手本地试跑 →</a><button class="more" id="jump">跳至网页编程接口 ↓</button><p>训练仅可选 A、B、C 三图。赛后录像包含正式地形，网页数据无法对参赛者保密。</p></aside>
 <article class="panel prose"><h2>先读懂比分</h2><p>保有一座基地得 1 分，拆掉敌军一座基地得 2 分。开局各有一座基地时，若你攻破对方并守住己方，比分就是 3 比 0。击毁机甲不直接得分。</p><p>观赛、训练和参赛共用同一套裁判和校队程序。个人联赛沿用观赛厅的全部校际赛果。网页 JavaScript 程序报错或超时将暂停，出错场次不计分。</p>${markup(kit.task)}<h2 id="api">网页 JavaScript 接口</h2>${markup(kit.guide)}<h3>最小程序</h3><pre>function decide(s) {
  return []  // 全员停留
}</pre></article></div>`
 $('#problemText').onclick=()=>download('机甲攻防.txt',kit.prompt)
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
 `<article class="panel prose"><h2>同一届联赛</h2><p>裁判和十二支队伍用 C++ 编写，编译为 WebAssembly。陈默把可能交火的机甲分成小组，逐组推演攻守。北华还会比较全队的采矿路线，给不同的机甲分派任务。每支队伍只能获得自己的局部视野。观赛厅展示的 1,584 局录像与积分榜来自同一次实战。</p><h2>个人比赛</h2><p>你可以自己写程序，也可以让 AI 把你的策略写成程序。参加个人联赛时，你的程序与十二校再打 288 局，加上校际赛共计 1,872 局。赛后还可以接受邀请挑战新对手，邀请赛单独计分。没有公共排位。计算发生在浏览器，代码、战绩和录像留在此设备。清除站点数据会移除本机记录。网站托管服务会正常接收静态文件访问请求。</p><h2>制作与致谢</h2><p>机甲、基地与三维场景来自第四集制作。比赛规则及地图源自 <a href="https://github.com/aichallenge/aichallenge/tree/4237971f22767ef7f439d297e4e6ad7c458415dc/ants">AI Challenge 2011 · Ants</a>，战局取自实际程序输出。赛事网站布局与功能参考 Meow AI Arena。战队昵称为本作创作。</p><p>感谢 Three.js、QuickJS、quickjs-emscripten 和 Zig 工具链。<a href="./credits.txt">开源声明</a>　<a href="./player.LICENSE.txt">编程运行环境许可</a></p></article>`
}
let clean,revision=0,seen=false
const isView=k=>['film','rerun','star','local'].includes(k)
const viewerModule=()=>import('./viewer.js?v=14')
const chartModule=()=>import('./radar.js?v=14')
async function terrain(mapId){
 if(mapId==null)return
 const [{prepareVenue},{maps:grids}]=await Promise.all([chartModule(),maps()])
 return prepareVenue(grids[mapId],mapId)
}
const participant=()=>import('./enter.js?v=13')
const records=()=>import('./store.js?v=10')
function loadStudio(){return Promise.all([participant(),records(),maps(),league(),import('./program.js?v=9')])}
async function localReplay(args){
 const idx=Number(args[1]),id=args[0]
 if(!isSessionId(id)||!Number.isSafeInteger(idx)||idx<0||idx>=312)throw Error('场次不存在')
 const {getSession,getFilm}=await records()
 const [s,film]=await Promise.all([getSession(id),getFilm(id+'-'+idx)])
 const g=s?.rows[idx]
 if(!validGame(g)||!film)throw Error('此浏览器没有这场比赛的录像')
 const event=s.tour?(s.config.kind===14?'Astra 挑战十二校':'13 队挑战'):s.boss?'Astra 邀请赛':s.trial?'训练赛':'个人联赛'
 return {film,teams:g.teams,mapId:g.map,title:event+' · '+mapName(g.map),number:idx+1,series:s.rows.length,
   link:n=>'local/'+id+'/'+n}
}
async function publicReplay(route,args){
 const g=fixture(route,args)
 if(!g)throw Error('场次不存在')
 const film=await recording(g)
 return {film,teams:g.teams,mapId:g.map,title:(g.school==null?'十二校联赛':'Astra 邀请赛')+' · '+mapName(g.map),
  number:g.slot+1,series:24,share:g.path,link:n=>g.school==null?'film/'+(g.index-g.slot+n):'star/'+g.school+'/'+(n+1)}
}
function waiting(view,back){
 root.innerHTML=view?'<div class="vWait" role="status"><div class="scan"></div><b>正在读取录像</b><span>加载地图与对战记录</span><button class="btn glass" id="leave">返回</button></div>':'<div class="loading" role="status">正在载入联赛…</div>'
 if(view)$('#leave').onclick=back
}
function restore(){
 const state=history.state
 if(!state?.fromList)return
 const target=[...root.querySelectorAll('a[href]')].find(a=>a.hash===state.fromList)
 if(!target)return
 scrollTo(0,state.y||0)
 target.focus({preventScroll:true})
 if(target.getBoundingClientRect().top<0||target.getBoundingClientRect().bottom>innerHeight-62)target.scrollIntoView({block:'center'})
 history.replaceState(state.filters?{filters:state.filters}:null,'')
}
async function render(){
 const n=++revision
 clean?.();clean=null
 // Keep bookmarks for the retired entry, including the two invitational formats.
 let [route,...args]=location.hash.slice(1).split('/')
 if(route==='coach'){
  route='code'
  const mode=['astra','all'].includes(args[0])?'/'+args[0]:''
  history.replaceState(null,'','#code'+mode)
 }
 route||='home'
 const view=isView(route)
 const prev=seen
 seen=true
 document.body.classList.toggle('inViewer',view)
 root.className=view?'viewerPage':route==='home'?'':'bound pad'
 document.title=(view?'比赛回放':route==='astra'?'Astra 邀请赛':items.find(x=>x[0]===route)?.[1]||'机甲攻防')+' · 十二校联赛'
 nav.querySelectorAll('a').forEach(a=>{
  const current=a.dataset.key===(route==='astra'?'watch':route)
  a.classList.toggle('current',current)
  if(current)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 scrollTo(0,0)
 const back=()=>{
  if(prev&&history.length>1){history.back();return}
  location.hash=route==='local'?'stats':route==='star'?'astra/'+(fixture('star',args)?.school??-1):'watch'
 }
 waiting(view,back)
 try{
  if(route==='about'){about();return}
  if(route==='speed'){clean=speed();return}
  if(route==='rules'){const guide=await kit();if(n===revision)rules(guide);return}
  if(view){
   const recording=route==='local'?localReplay(args):publicReplay(route,args)
   const venueTask=route==='local'?recording.then(data=>terrain(data.mapId)):terrain(fixture(route,args)?.map)
   const uiTask=viewerModule()
   // An explicit 3D link can fetch its renderer in parallel with the
   // selected recording. A normal map visit never pulls in the meshes.
   if(route!=='local'&&args.includes('3d'))uiTask.then(m=>n===revision&&m.loadCamera()).catch(()=>{})
   const [{viewer},{createRadar,createLayers},{maps:grids},data,venue]=await Promise.all([
    uiTask,chartModule(),maps(),recording,venueTask
   ])
   if(n!==revision)return
   if(!validReplay(data.film))throw Error('录像格式不正确')
   if(route==='star')reveal()
   const at=route==='star'?2:1
   const turn=data.share?Math.max(0,Math.min(data.film.t,Number(args[at])|0)):0
   const viewFlags=data.share?args.slice(at+1,at+6):[]
   const goTo=i=>{
    if(i<0||i>=data.series)return
    history.replaceState(null,'','#'+data.link(i))
    seen=prev
    render()
   }
   clean=viewer({root,...data,map:grids[data.mapId],back,turn,viewFlags,team,names,goTo,createRadar,createLayers,venue})
  }else if(['code','stats'].includes(route)){
   const [[{studio,scorecard},,grid,d],guide]=await Promise.all([loadStudio(),route==='code'?kit():null])
   if(n!==revision)return
   const data={...d,...grid}
   clean=route==='stats'?scorecard(data,args[0],restore,args.slice(1)):studio(data,guide,args[0])
  }else{
   const [d,x]=await Promise.all([league(),route==='astra'?astra():null])
   if(n!==revision)return
   if(route==='watch')watch(d,args)
   else if(route==='astra')special(d,x,args)
   else{home(d);if(n===1)homeTime=performance.now()}
   restore()
  }
 }catch(e){
  if(n===revision){
   root.innerHTML='<div class="loading" role="alert">'+html(e.message)+'<div class="line"><button id="retry" class="btn">重新加载</button><button class="btn light" id="leave">返回</button></div></div>'
   $('#retry').onclick=()=>{seen=prev;render()}
   $('#leave').onclick=back
  }
 }
}
if('scrollRestoration' in history)history.scrollRestoration='manual'
root.addEventListener('click',e=>{
 const a=e.target.closest('a[href]')
 if(a&&isView(a.hash.slice(1).split('/')[0])&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey)
  history.replaceState({...history.state,fromList:a.hash,y:scrollY},'')
})
// Only warm a specific packet on deliberate intent. No film downloads on
// page load, no speculative 3D bundle and no prefetch on data saver networks.
function warm(a){
 if(!a||navigator.connection?.saveData)return
 const [route,...args]=a.hash.slice(1).split('/')
 if(isView(route)){
  const tasks=[viewerModule(),chartModule(),maps()]
  if(route!=='local'){
   const game=fixture(route,args)
   if(game)tasks.push(recording(game),terrain(game.map))
  }
  Promise.allSettled(tasks)
 }else if(route==='code'||route==='stats'){
  Promise.allSettled([loadStudio(),route==='code'?kit():null])
 }else if(route==='astra')astra().catch(()=>{})
 else if(route==='rules')kit().catch(()=>{})
}
let intent
document.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse')return
 const a=e.target.closest('a[href]')
 if(a?.contains(e.relatedTarget))return
 clearTimeout(intent)
 if(a)intent=setTimeout(()=>{if(a.isConnected&&a.matches(':hover'))warm(a)},160)
})
document.addEventListener('pointerdown',e=>warm(e.target.closest('a[href]')),{passive:true})
document.addEventListener('focusin',e=>{if(e.target.matches('a:focus-visible'))warm(e.target)})
window.addEventListener('hashchange',render)
window.addEventListener('league-progress',e=>nav.querySelector('[data-key=stats]').classList.toggle('running',e.detail))
render()
