import {$,root,html,toast,team,schools,names,tactics,icon,title,head,options,choices,terrain,table,mapName,download} from './ui.js'
import {active,begin,pause,sessions,getSession} from './store.js'
import {standings} from './engine.js'
const presets=[
 ['均衡发展',[65,65,58,50]],['抢矿爆兵',[98,42,40,17]],['抱团强攻',[45,96,22,88]],['稳守反击',[79,50,97,63]]
]
const sliders=[
 ['采矿','离矿点多远时，值得派机甲去采？','就近','扩张'],
 ['进攻','发现敌方基地，愿意调多少兵力去拆？','试探','压上'],
 ['守家','敌军靠近基地时，多早开始调兵回防？','留少量','重兵'],
 ['集结','附近有敌人，倾向独自探路还是和队友抱团？','分散','结队']
]
const key='univ13-'
const get=(k,defaultVal)=>{try{return JSON.parse(localStorage.getItem(key+k))??defaultVal}catch{return defaultVal}}
const put=(k,v)=>{try{localStorage.setItem(key+k,JSON.stringify(v))}catch{toast('浏览器没有保存草稿，请另存。')}}
const guide='<a class="more" href="#rules">'+icon('book')+'赛题与接口</a>'
const clock=t=>t<60000?(t/1000).toFixed(1)+' 秒':Math.floor(t/60000)+' 分 '+Math.floor((t%60000)/1000)+' 秒'
const date=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const describe=c=>c.kind===13?'程序 · '+c.label:'教练 · '+c.label
export function studio(d,kit){
 const isCode=!!kit
 const kind=isCode?13:12
 let tune=get('tune',presets[0][1]),temp=get('template',2)
 const settings=`<section class="panel setup">
 <h2>先试一局</h2>
 <label>选择校队<select id="rival">${options(choices,1)}</select></label>
 <small id="skill"></small>
 <div class="line halves"><label>训练图<select id="map">${options([12,13,14].map(i=>[i,mapName(i)]),12)}</select></label><label>我方位置<select id="seat"><option value="0">蓝方</option><option value="1">红方</option></select></label></div>
 <canvas id="grid" width="640" height="300" aria-label="训练图预览"></canvas>
 <div class="spread mapInfo"><small id="dimensions"></small><small><span class="blue">● 蓝</span>　<span class="red">● 红</span></small></div>
 <label>环境种子<input id="seed" type="number" step="1" min="0" max="2147483647" value="8104" inputmode="numeric"></label>
 <button class="btn trial" id="trial">${icon('play')}训练一局</button>
 <p class="note">训练图与正式地图分开。可以改种子、换边，看看战术能否适应不同开局。</p></section>`
 const entry=`<div class="join"><div><h3>加入十二校联赛</h3><p>12 支校队，每队 24 局。个人榜使用 C++ 重赛成绩。</p></div><button class="btn primary" id="join">${icon('cup')}一键参赛</button></div>
 <p id="alert" role="alert"></p><p class="note">报名时固定当前${isCode?'程序':'战术'}。每局在本机计算，战绩保存在当前浏览器。请留在站内，关闭页面后可从战绩页续赛。</p>`
 const coach=`<section class="panel config"><div class="spread"><h2>战术板</h2><button class="more" id="reset">恢复默认</button></div>
 <div class="pills">${presets.map(([name],i)=>`<button data-preset="${i}">${name}</button>`).join('')}</div>
 ${sliders.map(([h,p,l,r],i)=>`<div class="slider"><div class="spread"><label for="s${i}">${h}</label><output id="out${i}"></output></div><p>${p}</p><input id="s${i}" type="range" min="0" max="100"><div class="spread"><small>${l}</small><small>${r}</small></div></div>`).join('')}</section>`
 const editor=kit?`<section class="editor"><div class="source"><div class="spread editbar"><select id="template" aria-label="选择模板">${options(kit.templates.map((s,i)=>[i,s.title]),temp)}</select><div class="line"><button id="import">导入</button><button id="save">另存</button><button id="reset">还原</button></div></div>
 <p id="tip"></p>
 <textarea spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="JavaScript 策略代码" id="code" wrap="off" maxlength="65536"></textarea>
 <div class="spread editfoot"><span>JavaScript　·　500 ms / 回合</span><span id="length"></span></div></div>
 <input type="file" id="file" accept=".js,.txt" hidden>
 <div class="spread copybar"><button class="more" id="prompt">${icon('copy')}复制完整题面与 AI 指令</button><a href="./problem.txt" download class="more">下载题面</a></div></section>`:''
 root.innerHTML=title(isCode?'写程序参赛':'当教练',isCode?'实现 decide(s)，替你的战队下达每一回合的指令。源码只在本机 QuickJS 中运行。':'选一套战术或调节四项偏好。你负责赛前部署，比赛开始后由机甲自主行动。',guide)+
 `<div class="columns studio"><div>${isCode?editor:coach}${entry}</div>${settings}</div>`
 if(isCode){
  const code=$('#code')
  function info(){$('#length').textContent=code.value.length+' / 65536'}
  function show(){
   code.value=get('code'+temp,kit.templates[temp].code)
   $('#tip').textContent=kit.templates[temp].desc;info()
  }
  $('#template').onchange=e=>{temp=+e.target.value;put('template',temp);show()}
  code.oninput=()=>{put('code'+temp,code.value);info()}
  code.onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();code.setRangeText('  ',code.selectionStart,code.selectionEnd,'end');code.oninput()}}
  $('#save').onclick=()=>download('decide.js',code.value)
  $('#import').onclick=()=>$('#file').click()
  $('#file').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   e.target.value=''
   if(file.size>262144)return toast('源码文件太大')
   const text=await file.text()
   if(text.length>65536)return toast('源码上限为 65,536 个字符')
   if(code.isConnected&&confirm('用文件替换当前模板的草稿？')){code.value=text;code.oninput()}
  }
  $('#reset').onclick=()=>{if(confirm('还原模板将覆盖当前草稿，继续吗？')){code.value=kit.templates[temp].code;code.oninput()}}
  $('#prompt').onclick=async()=>{try{await navigator.clipboard.writeText(kit.prompt);toast('题面、规则和编程接口已复制')}catch{toast('请点击旁边的下载题面。')}}
  show()
 }else{
  function update(){
   for(let i=0;i<4;i++){
    const el=$('#s'+i);el.value=tune[i];el.style.setProperty('--fill',tune[i]+'%')
    $('#out'+i).textContent=tune[i]
   }
   document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(presets[+b.dataset.preset][1])===String(tune)))
   put('tune',tune)
  }
  function preset(i){tune=presets[i][1].slice();update()}
  for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>preset(+b.dataset.preset)
  for(let j=0;j<4;j++)$('#s'+j).oninput=e=>{tune[j]=+e.target.value;update()}
  $('#reset').onclick=()=>preset(0);update()
 }
 $('#rival').onchange=e=>$('#skill').textContent='战术　'+tactics[+e.target.value]
 $('#rival').dispatchEvent(new Event('change'))
 $('#map').onchange=()=>{
  const i=+$('#map').value,m=d.maps[i]
  $('#seed').value=[8104,8102,8100][i-12]
  $('#dimensions').textContent=m.rows+' × '+m.cols+'　每方 '+(m.grid.split('0').length-1)+' 座基地'
  terrain($('#grid'),m)
 }
 $('#map').onchange()
 const one=$('#trial'),all=$('#join'),err=$('#alert')
 async function run(trial){
  err.textContent=''
  const config=isCode?{kind,code:$('#code').value,label:$('#code').value===kit.templates[temp].code?kit.templates[temp].title:'自编策略'}:
    {kind,tune:[...tune],label:presets.find(x=>String(x[1])===String(tune))?.[0]||'自定义'}
  if(isCode&&(!config.code.trim()||config.code.length>65536)){err.textContent='请填写 1 至 65,536 个字符的代码。';return}
  const seed=$('#seed').valueAsNumber
  if(trial&&(!Number.isInteger(seed)||seed<0||seed>2147483647)){err.textContent='请选择 0 至 2147483647 之间的整数种子。';return}
  const teams=[kind,+$('#rival').value]
  if(+$('#seat').value)teams.reverse()
  one.disabled=all.disabled=true
  try{
   const id=await begin({config,trial:trial?{teams,map:+$('#map').value,seed}:null,...d})
   if(err.isConnected)location.hash='stats/'+id
  }catch(e){err.textContent=e.message;toast(e.message)}
  finally{one.disabled=all.disabled=false}
 }
 one.onclick=()=>run(true);all.onclick=()=>run(false)
}
const outcome=r=>{const seat=r.teams[0]>=12?0:1;return Math.sign(r.score[seat]-r.score[1-seat])}
const rival=r=>r.teams.find(i=>i<12)
function csv(s){
 const head='场次,地图,种子,蓝方,红方,蓝方分数,红方分数,回合数,我的结果'
 const rows=s.rows.map((g,i)=>[i+1,mapName(g.map),g.seed,...g.teams.map(t=>names[t]),...g.score,g.turn,['负','平','胜'][1+outcome(g)]].join(','))
 download('league.csv','\ufeff'+[head,...rows].join('\r\n'))
}
export function scorecard(d,id){
 let off=false,sub
 const init=async()=>{
  const list=await sessions()
  if(off)return
  let s=list.find(x=>x.id===id)||list.find(x=>x.id===active?.s.id)||list[0]
  if(!s){
   root.innerHTML=title('我的战绩','每个赛季单独保存，不公开排名。')+`<div class="welcome panel"><h2>带领第十三支队伍上场</h2><p>先试一局，或直接参加 288 局个人联赛。</p><div class="line"><a class="btn" href="#coach">当教练</a><a class="btn light" href="#code">写程序参赛</a></div></div>`
   return
  }
  if(id!==s.id)history.replaceState(null,'','#stats/'+s.id)
  const trial=!!s.trial,kind=s.config.kind,total=trial?1:288
  root.innerHTML=title(trial?'训练战绩':'个人联赛','战绩只存在当前浏览器，清除网站数据前请自行备份。',
  `<a class="btn light" href="#${kind===13?'code':'coach'}">返回${kind===13?'编辑器':'战术板'}</a>`)+
  `<div class="spread archive"><select id="session" aria-label="选择战绩">${options(list.map((x,i)=>[x.id,(x.trial?'练习':'联赛')+' '+(list.length-i)+'　'+describe(x.config)+'　'+date(x.created)]),s.id)}</select><div class="line">
  ${kind===13?'<button id="keep" class="more">保存参赛程序</button>':''}<button id="csv" class="more">导出战绩</button></div></div>
  <div class="scorebox"><div class="spread"><div><span class="eyebrow">${html(describe(s.config))}</span><h2 id="score"></h2></div><div class="record" id="record"></div></div>
  <progress id="bar" max="${total}" value="0"></progress>
  <div class="spread"><span id="message"></span><button id="control" class="btn glass" hidden></button></div></div>
  <p role="alert" id="alert"></p><p class="note" id="detail"></p>
  <div class="columns results ${trial?'single':''}"><section id="board" ${trial?'hidden':''}></section>
  <section>${head('比赛回放','<span id="amount"></span>')}
  <div class="panel library"><div class="line halves" ${trial?'hidden':''}><select id="filter" aria-label="对手筛选">${options([[-1,'全部对手'],...choices],-1)}</select><select aria-label="赛果筛选" id="outcome"><option value="">全部结果</option><option value="1">胜</option><option value="0">平</option><option value="-1">负</option></select></div>
  <div id="replays"></div><div class="spread paging" id="pages"></div></div></section></div>
  ${trial?'':`<details class="panel explainer"><summary>个人榜怎么算？</summary><p>用同版本十二校 C++ 重赛的 1,584 局作基础。你在 12 张地图上和每所学校交换出生位各赛一次，共 288 局，双方战绩同时更新。13 支队伍各赛 288 局，总共 1,872 局。胜 1 分，平 0.5 分，负 0 分，同分并列。打完后才给最终名次，不与其他观众比较。</p></details>`}`
  $('#session').onchange=e=>location.hash='stats/'+e.target.value
  if(kind===13)$('#keep').onclick=()=>download('decide.js',s.config.code)
  $('#csv').onclick=()=>csv(s)
  let page=1,last=-1
  function library(){
   const filtered=s.rows.map((g,i)=>({...g,i})).reverse().filter(g=>(+$('#filter').value<0||rival(g)===+$('#filter').value)&&(!$('#outcome').value||outcome(g)===+$('#outcome').value))
   const pages=Math.max(1,Math.ceil(filtered.length/8));page=Math.min(pages,page)
   $('#amount').textContent=filtered.length+' 局'
   $('#replays').innerHTML=filtered.slice((page-1)*8,page*8).map(g=>{
    const i=+(g.teams[1]>=12)
    return `<a class="bout" href="#local/${s.id}/${g.i}"><span class="verdict v${outcome(g)}">${['负','平','胜'][1+outcome(g)]}</span><div><b>对阵 ${names[rival(g)]}</b><small>第 ${g.i+1} 局 · ${mapName(g.map)} · ${g.turn} 回合</small></div><div><b>${g.score[i]} : ${g.score[1-i]}</b><small>我方执${i?'红':'蓝'}</small></div>${icon('play')}</a>`
   }).join('')||'<p class="empty">'+(s.rows.length?'没有匹配的对局':'完赛即可查看回放')+'</p>'
   $('#pages').innerHTML=pages<=1?'':`<button id="prev" ${page===1?'disabled':''}>上一页</button><small>${page} / ${pages}</small><button id="next" ${page===pages?'disabled':''}>下一页</button>`
   if(pages>1){$('#next').onclick=()=>{page++;library()};$('#prev').onclick=()=>{page--;library()}}
  }
  $('#filter').onchange=$('#outcome').onchange=()=>{page=1;library()}
  const btn=$('#control')
  btn.onclick=async()=>{
   if(active?.s.id===s.id)pause()
   else{
    btn.disabled=true
    try{await begin({previous:s,...d});update()}catch(e){toast(e.message);btn.disabled=false}
   }
  }
  let wasRunning=false
  async function update(){
   if(off)return
   let run=active?.s.id===s.id?active:null
   if(run)s=run.s
   if(!run&&wasRunning)s=await getSession(s.id)
   if(off)return
   wasRunning=!!run
   const done=s.rows.length,complete=done===total
   const wins=s.rows.filter(r=>outcome(r)===1).length,loss=s.rows.filter(r=>outcome(r)===-1).length,draw=done-wins-loss
   const final=!trial&&complete?standings(d.cup,s.rows):null
   const rank=final?.find(t=>t.i===12).rank
   $('#score').textContent=complete?(trial?['训练失利','训练平局','训练获胜'][1+outcome(s.rows[0])]:(final.filter(t=>t.rank===rank).length>1?'并列':'')+'第 '+rank+' 名 / 13 队'):(run?'比赛中':'已暂停')+'　'+done+' / '+total+' 局'
   $('#record').innerHTML=`<div><b>${wins}</b>胜</div><div><b>${draw}</b>平</div><div><b>${loss}</b>负</div>${trial?'':'<div><b>'+(wins+.5*draw)+'</b>积分</div>'}`
   $('#bar').value=done;$('#bar').hidden=complete
   $('#message').textContent=run?(run.pausing?'正在打完当前一局…':'第 '+(done+1)+' 局　·　'+(run.turn?'已推进 '+run.turn+' 回合':'准备开局')+'　·　保持网页开启'):(complete?'已打完 '+done+' 局　·　用时 '+clock(s.elapsed):'保留已完赛场次，使用报名版本续赛')
   $('#alert').textContent=s.error||''
   $('#csv').disabled=!done
   btn.hidden=complete;btn.disabled=!!run?.pausing;btn.textContent=run?'暂停比赛':'继续比赛'
   $('#detail').textContent=(trial?'本局不计联赛积分。环境种子 '+s.trial.seed+'。':(complete?'已按 C++ 重赛版结算。':'采用 C++ 重赛版，完赛后出榜。'))+(kind===12?'　采矿 / 进攻 / 守家 / 集结　'+s.config.tune.join(' / '):'')
   if(last===done)return
   last=done;library()
   if(!trial){
    const duels=choices.map(([i])=>{
     const rows=s.rows.filter(g=>rival(g)===i),w=rows.filter(g=>outcome(g)>0).length,l=rows.filter(g=>outcome(g)<0).length
     return `<button data-rival="${i}" class="spread duel">${team(i)}<span>${w} 胜 ${rows.length-w-l} 平 ${l} 负 ${icon('arrow')}</span></button>`
    }).join('')
    $('#board').innerHTML=(final?head('本届积分榜')+table(final,false,kind):'')+head('分校战绩','<small>点校队筛选录像</small>')+'<div class="panel">'+duels+'</div>'
    for(const b of document.querySelectorAll('.duel'))b.onclick=()=>{$('#filter').value=b.dataset.rival;$('#outcome').value='';page=1;library();$('#filter').scrollIntoView({block:'nearest'})}
   }
  }
  sub=()=>update().catch(e=>toast(e.message));window.addEventListener('league-progress',sub)
  wasRunning=true;await update()
 }
 init().catch(e=>{if(!off)root.innerHTML=title('无法读取战绩',html(e.message))})
 return ()=>{off=true;window.removeEventListener('league-progress',sub)}
}
