import {$,root,html,toast,team,schools,names,tactics,icon,title,head,options,choices,terrain,table,mapName,download,validTune,validSession} from './ui.js?v=10'
import {active,begin,pause,sessions,getSession,isCurrent,planFor} from './store.js?v=9'
import {standings,invitationalTable} from './engine.js?v=5'
import {LIMIT,drafts,fileName,sourceText,validate} from './program.js?v=9'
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
const put=(k,v)=>{try{localStorage.setItem(key+k,JSON.stringify(v));return true}catch{toast('浏览器没有保存草稿，请另存。')}}
const guide='<a class="more" href="#rules">'+icon('book')+'赛题与接口</a>'
const clock=t=>t<60000?(t/1000).toFixed(1)+' 秒':Math.floor(t/60000)+' 分 '+Math.floor((t%60000)/1000)+' 秒'
const date=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const describe=c=>c.kind===14?'Astra':c.kind<12?names[c.kind]:c.kind===13?'程序 · '+c.label:'教练 · '+c.label
export function studio(d,kit,mode){
 let flush=()=>{}
 const isCode=!!kit
 const isSpecial=mode==='all'||mode==='astra'
 if(isSpecial)put('invited',true)
 const unlocked=isSpecial||get('invited',false)
 const formats=[
  ['league','十二校联赛','288 局','加入十二校联赛','每所学校各打 24 局，查看 13 队排名。','一键参赛'],
  ['all','十二校 + Astra','312 局','一次挑战 13 队','每轮先迎战 Astra，再对阵十二校。打完查看 14 队排名。','挑战 13 队'],
  ['astra','单挑 Astra','24 局','单独对阵 Astra','12 张正式地图，红蓝换边，共 24 局。','开始挑战']
 ]
 const selected=isSpecial?mode:'league'
 const kind=isCode?13:12
 let tune=get('tune',null)
 if(!validTune(tune))tune=presets[0][1].slice()
 const settings=`<section class="panel setup" tabindex="-1">
 <div class="spread setupTitle"><h2>先试一局</h2><button class="btn trial" id="trial">${icon('play')}训练一局</button></div>
 <label>选择校队<select id="rival">${options(choices,1)}</select></label>
 <small id="skill"></small>
 <div class="line halves"><label>训练图<select id="map">${options([12,13,14].map(i=>[i,mapName(i)]),12)}</select></label><label>我方位置<select id="seat"><option value="0">蓝方</option><option value="1">红方</option></select></label></div>
 <canvas id="grid" width="640" height="300" aria-label="训练图预览"></canvas>
 <div class="spread mapInfo"><small id="dimensions"></small><small><span class="blue">● 蓝</span>　<span class="red">● 红</span></small></div>
 <label>环境种子<input id="seed" type="number" step="1" min="0" max="2147483647" value="8104" inputmode="numeric"></label>
 <p class="note">训练图与正式地图分开。可以改种子、换边，看看战术能否适应不同开局。</p></section>`
 const entry=`<div class="join" tabindex="-1">
 ${unlocked?`<div class="formats" role="group" aria-label="选择赛制">${formats.map(([value,label,total])=>`<button data-format="${value}" aria-pressed="${value===selected}">${label}<small>${total}</small></button>`).join('')}</div>`:''}
 <div><h3 id="formatTitle"></h3><p id="formatDetail"></p></div><button class="btn primary" id="join"></button></div>
 <p id="alert" role="alert"></p><p class="note">报名时固定当前${isCode?'程序':'战术'}。每局在本机计算，战绩保存在当前浏览器。请留在站内，关闭页面后可从战绩页续赛。</p>`
 const coach=`<section class="panel config"><div class="spread"><h2>战术板</h2><button class="more" id="reset">恢复默认</button></div>
 <div class="pills">${presets.map(([name],i)=>`<button data-preset="${i}">${name}</button>`).join('')}</div>
 ${sliders.map(([h,p,l,r],i)=>`<div class="slider"><div class="spread"><label for="s${i}">${h}</label><output id="out${i}"></output></div><p>${p}</p><input id="s${i}" type="range" min="0" max="100"><div class="spread"><small>${l}</small><small>${r}</small></div></div>`).join('')}</section>`
 const editor=kit?`<section class="editor">
 <div class="spread copybar"><button class="btn" id="prompt">${icon('copy')}复制题面与 AI 指令</button><a href="./problem.txt?v=3" download class="more">下载题面</a></div>
 <div class="source" id="source">
 <div class="editbar"><span class="filename"><b>JS</b><span id="filename"></span></span><button id="import">导入文件</button><button id="save">另存</button><button id="wide" aria-pressed="false">展开</button></div>
 <div class="padCode"><div class="gutter" aria-hidden="true"><pre id="lines"></pre></div>
 <textarea spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="JavaScript 策略代码" id="code" wrap="off"></textarea>
 <div id="emptyCode"><button id="pick"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-6 6 6-6 6 6M4 15v5h16v-5"/></svg><strong>导入一个 .js 文件</strong></button><span>也可以拖入文件，或直接粘贴完整源码</span><button id="sample">试用示例程序</button></div></div>
 <div class="spread editfoot"><span id="draftStatus" role="status"></span><span id="length"></span></div>
 </div>
 <input type="file" id="file" accept=".js,.txt,text/javascript,application/javascript,text/plain" hidden>
 <div id="legacy" hidden></div></section>`:''
 root.innerHTML=title(isCode?'写程序参赛':'当教练',isCode?'把题面发给 AI，让它生成 decide.js。导入文件就能参赛，代码只在本机运行。':'选一套战术或调节四项偏好。你负责赛前部署，比赛开始后由机甲自主行动。',guide)+
 `<div class="studioLinks"><button id="toEntry">${icon('cup')}参赛设置</button><button id="toTrial">${icon('play')}训练设置</button></div><div class="columns studio"><div>${isCode?editor:coach}${entry}</div>${settings}</div>`
 for(const [btn,area] of [['#toEntry','.join'],['#toTrial','.setup']])$(btn).onclick=()=>{
  $(area).focus({preventScroll:true});$(area).scrollIntoView({block:'start'})
 }
 if(isCode){
  const code=$('#code'),source=$('#source'),picker=$('#file'),length=$('#length'),draft=$('#draftStatus'),lines=$('#lines')
  const {file,old}=drafts(get,kit.templates)
  let name=file.name,nlines=0,ticket=0,saveTimer
  flush=()=>{
   if(!saveTimer)return
   clearTimeout(saveTimer);saveTimer=0
   const ok=put('program-v1',{name,code:code.value})
   draft.textContent=!ok?'保存失败，请另存':code.value.length>LIMIT?'长度超限':'已在本机保存'
  }
  const showError=msg=>{const alert=$('#alert');alert.textContent=msg;toast(msg)}
  function update(save=true){
   const text=code.value
   let count=1
   for(let k=text.indexOf('\n');k>=0;k=text.indexOf('\n',k+1))count++
   if(count!==nlines){
    nlines=count
    lines.textContent=Array.from({length:Math.min(count,LIMIT+1)},(_,i)=>i+1).join('\n')
   }
   $('#filename').textContent=name
   $('#filename').title=name
   $('#emptyCode').hidden=!!text
   $('#save').disabled=!text
   $('#import').textContent=text?'更换文件':'导入文件'
   length.textContent=count+' 行　'+text.length.toLocaleString('en-US')+' / 65,536'
   const over=text.length>LIMIT
   $('#alert').textContent=over?'程序超过 65,536 个字符，请精简后再参赛。':''
   draft.textContent=over?'长度超限':!text?'JavaScript · 仅在本机运行':save?'保存中…':'本机草稿'
   if(save){clearTimeout(saveTimer);saveTimer=setTimeout(flush,200)}
   lines.style.transform='translateY(-'+code.scrollTop+'px)'
  }
  function replace(text,filename){
   if(!code.isConnected||!text.trim())return
   if(code.value.trim()&&code.value!==text&&!confirm('用新程序替换当前编辑器里的代码？已报名的比赛不受影响。'))return
   code.value=text;name=fileName(filename);code.scrollTop=code.scrollLeft=0
   code.setSelectionRange(0,0);update()
  }
  code.value=file.code;update(false)
  code.oninput=()=>update()
  code.onscroll=()=>{lines.style.transform='translateY(-'+code.scrollTop+'px)'}
  code.onfocus=()=>source.classList.add('typing')
  code.onblur=()=>{flush();source.classList.remove('typing')}
  code.onpaste=e=>{
   const raw=e.clipboardData?.getData('text/plain')
   if(!raw)return
   if(code.selectionStart===0&&code.selectionEnd===code.value.length&&sourceText(raw)!==raw.replace(/\r\n?/g,'\n')){
    e.preventDefault();code.setRangeText(sourceText(raw),0,code.value.length,'end');update()
   }
  }
  code.onkeydown=e=>{
   if(e.key==='Tab'&&!e.shiftKey&&code.value){e.preventDefault();code.setRangeText('  ',code.selectionStart,code.selectionEnd,'end');update()}
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('#save').click()}
  }
  $('#save').onclick=()=>download(name,code.value)
  $('#import').onclick=$('#pick').onclick=()=>picker.click()
  $('#sample').onclick=()=>replace(kit.templates[2].code.replace('第三课：',''),'结队攻城.js')
  const wide=$('#wide')
  wide.onclick=()=>{
   const full=source.classList.toggle('expanded')
   wide.setAttribute('aria-pressed',String(full));wide.textContent=full?'收起':'展开'
   if(full&&code.value)code.focus()
  }
  source.onkeydown=e=>{if(e.key==='Escape'&&source.classList.contains('expanded'))wide.click()}
  async function read(files){
   const current=++ticket
   if(!files.length)return
   if(files.length!==1)return showError('只需要一个文件。请把整份策略放进同一个 .js 文件。')
   const f=files[0]
   if(!/\.(js|txt)$/i.test(f.name))return showError('请选择 JavaScript 文件（.js 或 .txt）。')
   if(f.size>262144)return showError('文件过大，源码不能超过 65,536 个字符。')
   try{
    const text=sourceText(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()))
    if(current!==ticket||!code.isConnected)return
    if(!text.trim()||text.length>LIMIT||text.includes('\u0000'))return showError(validate(text))
    replace(text,f.name)
   }catch{if(code.isConnected&&current===ticket)showError('读取失败，请检查文件是否为 UTF-8 文本。')}
  }
  picker.onchange=()=>{const files=Array.from(picker.files);picker.value='';read(files)}
  source.ondragover=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();source.classList.add('dragging')}}
  source.ondragleave=e=>{if(!source.contains(e.relatedTarget))source.classList.remove('dragging')}
  source.ondrop=e=>{source.classList.remove('dragging');if(e.dataTransfer.files.length){e.preventDefault();read(Array.from(e.dataTransfer.files))}}
  if(old.length){
   const legacy=$('#legacy');legacy.hidden=false
   legacy.innerHTML='<details><summary>找回本机草稿</summary>'+old.map((s,i)=>'<button class="more" data-old="'+i+'">下载「'+html(s.title)+'」草稿</button>').join('')+'</details>'
   legacy.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>download(fileName(old[i].title),old[i].code))
  }
  $('#prompt').onclick=async()=>{try{await navigator.clipboard.writeText(kit.prompt);toast('已复制，请发给 AI 生成一份 decide.js 文件')}catch{toast('复制失败，请下载题面发给 AI。')}}
 }else{
  let changed=false
  flush=()=>{if(changed){changed=false;put('tune',tune)}}
  function update(changedIndex=-1){
   for(let i=0;i<4;i++){
    if(changedIndex!==-1&&i!==changedIndex)continue
    const el=$('#s'+i);el.value=tune[i];el.style.setProperty('--fill',tune[i]+'%')
    $('#out'+i).textContent=tune[i]
   }
   document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(presets[+b.dataset.preset][1])===String(tune)))
  }
  function preset(i){tune=presets[i][1].slice();changed=true;update();flush()}
  for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>preset(+b.dataset.preset)
  for(let j=0;j<4;j++){
   const el=$('#s'+j)
   el.oninput=()=>{tune[j]=+el.value;changed=true;update(j)}
   el.onchange=flush
  }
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
 const formatsUI=[...document.querySelectorAll('[data-format]')]
 let format=selected
 function selectFormat(value){
  format=value
  const [,,,name,detail,label]=formats.find(f=>f[0]===value)
  for(const b of formatsUI)b.setAttribute('aria-pressed',String(b.dataset.format===value))
  $('#formatTitle').textContent=name;$('#formatDetail').textContent=detail
  $('.title h1').textContent=(isCode?'写程序参赛':'当教练')+(value==='all'?' · 挑战 13 队':value==='astra'?' · 单挑 Astra':'')
  all.innerHTML=icon('cup')+label
 }
 for(const b of formatsUI)b.onclick=()=>{
  selectFormat(b.dataset.format)
  history.replaceState(null,'','#'+(isCode?'code':'coach')+(format==='league'?'':'/'+format))
 }
 selectFormat(selected)
 async function run(trial){
  flush()
  err.textContent=''
  const config=isCode?{kind,code:$('#code').value,label:kit.templates.find(t=>t.code===$('#code').value||t.code.replace('第三课：','')===$('#code').value)?.title||'自编策略'}:
    {kind,tune:[...tune],label:presets.find(x=>String(x[1])===String(tune))?.[0]||'自定义'}
  if(isCode){const error=validate(config.code);if(error){err.textContent=error;toast(error);$('#code').focus();return}}
  const seed=$('#seed').valueAsNumber
  if(trial&&(!Number.isInteger(seed)||seed<0||seed>2147483647)){err.textContent='请选择 0 至 2147483647 之间的整数种子。';return}
  const teams=[kind,+$('#rival').value]
  if(+$('#seat').value)teams.reverse()
  const pending=trial?one:all,label=pending.innerHTML
  pending.textContent='正在准备…'
  one.disabled=all.disabled=true
  for(const b of formatsUI)b.disabled=true
  try{
   const id=await begin({config,boss:format==='astra'&&!trial,tour:format==='all'&&!trial,trial:trial?{teams,map:+$('#map').value,seed}:null,...d})
   if(err.isConnected)location.hash='stats/'+id
  }catch(e){err.textContent=e.message;toast(e.message)}
  finally{pending.innerHTML=label;one.disabled=all.disabled=false;for(const b of formatsUI)b.disabled=false}
 }
 one.onclick=()=>run(true);all.onclick=()=>run(false)
 const onHide=()=>{if(document.hidden)flush()}
 window.addEventListener('pagehide',flush)
 document.addEventListener('visibilitychange',onHide)
 return ()=>{flush();window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',onHide)}
}
function csv(s,outcome){
 if(!validSession(s))return toast('战绩数据格式不正确')
 const head='场次,地图,种子,蓝方,红方,蓝方分数,红方分数,回合数,'+names[s.config.kind]+'的赛果'
 const rows=s.rows.map((g,i)=>[i+1,mapName(g.map),g.seed,...g.teams.map(t=>names[t]),...g.score,g.turn,['负','平','胜'][1+outcome(g)]].join(','))
 download(s.tour?(s.config.kind===14?'astra-288.csv':'challenge-312.csv'):'league.csv','\ufeff'+[head,...rows].join('\r\n'))
}
export function scorecard(d,id,restore){
 let off=false,sub,paint
 const init=async()=>{
  const saved=await sessions()
  if(off)return
  const list=saved.filter(validSession)
  if(saved.length!==list.length)toast('存在格式不正确的战绩，已跳过显示。')
  let s=list.find(x=>x.id===id)||list.find(x=>x.id===active?.s.id)||list[0]
  if(!s){
   root.innerHTML=title('我的战绩','每个赛季单独保存，不公开排名。')+`<div class="welcome panel"><h2>带领第十三支队伍上场</h2><p>先试一局，或直接参加 288 局个人联赛。</p><div class="line"><a class="btn" href="#coach">当教练</a><a class="btn light" href="#code">写程序参赛</a></div></div>`
   return
  }
  if(id!==s.id)history.replaceState(null,'','#stats/'+s.id)
  const trial=!!s.trial,boss=!!s.boss,tour=!!s.tour,old=!isCurrent(s,d.build),kind=s.config.kind
  const star=kind===14,full=tour&&!star,single=trial||boss||old,fixed=star||kind<12
  const plan=planFor(s),total=plan.length
  const mySeat=g=>g.teams.indexOf(kind)
  const outcome=g=>{const i=mySeat(g);return Math.sign(g.score[i]-g.score[1-i])}
  const rival=g=>g.teams[1-mySeat(g)]
  const opponents=full?[[14,'Astra'],...choices]:choices
  const baseline=full&&!old?await d.loadAstra():null
  if(off)return
  const explanation=full?'十二校之间的 1,584 局，加上 Astra 与十二校的 288 局，以及你参加的 312 局。14 支队伍各赛 312 局，共 2,184 局。':star?'十二校之间的 1,584 局，加上本次 Astra 对十二校的 288 局。13 支队伍各赛 288 局，共 1,872 局。':'观赛厅的 1,584 局校际赛，加上你与十二校的 288 局。13 支队伍各赛 288 局，共 1,872 局。'
  root.innerHTML=title(old?'历史战绩':star?'Astra 挑战十二校':full?'挑战 13 队':boss?'Astra 邀请赛':trial?'训练战绩':'个人联赛','仅保存在当前浏览器。清除站点数据会移除记录。',
  boss||tour?'<a class="btn light" href="#astra">返回邀请赛</a>':`<a class="btn light" href="#${kind===13?'code':'coach'}">返回${kind===13?'编辑器':'战术板'}</a>`)+
  `<div class="spread archive"><select id="session" aria-label="选择战绩">${options(list.map((x,i)=>[x.id,(!isCurrent(x,d.build)?'历史 · ':'')+(x.tour?(x.config.kind===14?'十二校巡回赛':'13 队挑战'):x.boss?'单挑 Astra':x.trial?'练习':'联赛')+' '+(list.length-i)+'　'+describe(x.config)+'　'+date(x.created)]),s.id)}</select><div class="line">
  ${kind===13?'<button id="keep" class="more">保存参赛程序</button>':''}<button id="csv" class="more">导出战绩</button></div></div>
  <div class="scorebox"><div class="spread"><div><span class="eyebrow">${html(describe(s.config))}</span><h2 id="score"></h2></div><div class="record" id="record"></div></div>
  <progress aria-label="比赛进度" id="bar" max="${total}" value="0"></progress>
  <div class="spread"><span id="message"></span><button id="control" class="btn glass" hidden></button><a id="watchTrial" class="btn primary" hidden>${icon('play')}看回放</a></div></div>
  <p role="alert" id="alert"></p><p class="note" id="detail"></p>
  <div id="invite"></div>
  <div class="columns results ${single?'single':''}"><section id="board" ${single?'hidden':''}></section>
  <section>${head('比赛回放','<span id="amount"></span>')}
  <div class="panel library"><div class="line halves" ${single?'hidden':''}><select id="filter" aria-label="对手筛选">${options([[-1,'全部对手'],...opponents],-1)}</select><select aria-label="赛果筛选" id="outcome"><option value="">全部结果</option><option value="1">胜</option><option value="0">平</option><option value="-1">负</option></select></div>
  <div id="replays"></div><div class="spread paging" id="pages"></div></div></section></div>
  ${single?'':`<details class="panel explainer"><summary>本届排名怎么算？</summary><p>${explanation}胜 1 分，平 0.5 分，负 0 分，同分并列。完赛后结算，只在此设备上显示。</p></details>`}`
  $('#session').onchange=e=>location.hash='stats/'+e.target.value
  if(kind===13)$('#keep').onclick=()=>download('decide.js',s.config.code)
  $('#csv').onclick=()=>csv(s,outcome)
  const prior=history.state?.filters
  if(prior&&!single){
   for(const [key,el] of [['rival',$('#filter')],['result',$('#outcome')]]){
    if([...el.options].some(o=>o.value===prior[key]))el.value=prior[key]
   }
  }
  let page=Math.max(1,Number(prior?.page)|0),last=-1
  function library(){
   const filtered=s.rows.map((g,i)=>({...g,i})).reverse().filter(g=>(+$('#filter').value<0||rival(g)===+$('#filter').value)&&(!$('#outcome').value||outcome(g)===+$('#outcome').value))
   const pages=Math.max(1,Math.ceil(filtered.length/8));page=Math.min(pages,page)
   const filters={rival:$('#filter').value,result:$('#outcome').value,page}
   const prev=history.state?.filters
   if(prev?.rival!==filters.rival||prev?.result!==filters.result||prev?.page!==page)
    history.replaceState({...history.state,filters},'')
   $('#amount').textContent=filtered.length+' 局'
   $('#replays').innerHTML=filtered.slice((page-1)*8,page*8).map(g=>{
    const i=mySeat(g)
    return `<a class="bout" href="#local/${s.id}/${g.i}"><span class="verdict v${outcome(g)}">${['负','平','胜'][1+outcome(g)]}</span><div><b>对阵 ${names[rival(g)]}</b><small>第 ${g.i+1} 局 · ${mapName(g.map)} · ${g.turn} 回合</small></div><div><b>${g.score[i]} : ${g.score[1-i]}</b><small>${star?'Astra 执':'我方执'}${i?'红':'蓝'}</small></div>${icon('play')}</a>`
   }).join('')||'<p class="empty">'+(s.rows.length?'没有匹配的对局':'完赛即可查看回放')+'</p>'
   $('#pages').innerHTML=pages<=1?'':`<button id="prev" ${page===1?'disabled':''}>上一页</button><small>${page} / ${pages}</small><button id="next" ${page===pages?'disabled':''}>下一页</button>`
   if(pages>1){$('#next').onclick=()=>{page++;library()};$('#prev').onclick=()=>{page--;library()}}
  }
  $('#filter').onchange=$('#outcome').onchange=()=>{page=1;library()}
  const btn=$('#control')
  btn.onclick=async()=>{
   if(fixed){location.hash=star?'astra':'astra/'+kind;return}
   if(active?.s.id===s.id)pause()
   else{
    btn.disabled=true
    try{if(old){const id=await begin({config:s.config,boss,tour,trial:s.trial,...d});if(!off)location.hash='stats/'+id}else{await begin({previous:s,...d});update()}}catch(e){toast(e.message);btn.disabled=false}
   }
  }
  let wasRunning=false
  const message=$('#message'),record=$('#record')
  const progress=(run,done)=>run.pausing?'正在打完当前一局…':'第 '+(done+1)+' 局　·　对阵 '+names[rival(plan[done])]+'　·　'+(run.turn?'已推进 '+run.turn+' 回合':'准备开局')+'　·　保持网页开启'
  if(!single){
   $('#board').innerHTML='<div id="finalTable"></div>'+head(full?'分对手战绩':'分校战绩','<small>点对手筛选录像</small>')+'<div class="panel">'+
    opponents.map(([i])=>`<button data-rival="${i}" class="spread duel">${team(i)}<span><span class="duelScore"></span> ${icon('arrow')}</span></button>`).join('')+'</div>'
   for(const b of document.querySelectorAll('.duel'))b.onclick=()=>{$('#filter').value=b.dataset.rival;$('#outcome').value='';page=1;library();$('#filter').scrollIntoView({block:'nearest'})}
  }
  const rivalScores=new Map([...document.querySelectorAll('[data-rival]')].map(b=>[+b.dataset.rival,b.querySelector('.duelScore')]))
  async function update(){
   if(off)return
   let run=active?.s.id===s.id?active:null
   if(run)s=run.s
   if(!run&&wasRunning)s=await getSession(s.id)
   if(off)return
   // A turn update changes one line. Never rebuild tables, revalidate
   // history or replace a focused control until a game has actually ended.
   if(run&&wasRunning&&last===s.rows.length){
    message.textContent=progress(run,last);btn.disabled=run.pausing
    return
   }
   if(!validSession(s))throw Error('战绩数据格式不正确')
   wasRunning=!!run
   const done=s.rows.length,complete=done===total
   const totals=new Map(opponents.map(([i])=>[i,[0,0,0]]))
   let wins=0,loss=0,draw=0
   for(const row of s.rows){
    const result=outcome(row),byRival=totals.get(rival(row))
    if(result>0)wins++;else if(result<0)loss++;else draw++
    if(byRival)byRival[1-result]++
   }
   let final
   if(!single&&complete){
    if(star)final=invitationalTable(d.cup,s.rows.map(g=>[...g.score,g.turn]))
    else if(full)final=invitationalTable(d.cup,baseline,s.rows)
    else final=standings(d.cup,s.rows)
   }
   const rank=final?.find(t=>t.i===(star?14:12)).rank
   $('#score').textContent=old?'历史记录　'+done+' / '+total+' 局':complete?(boss?(wins>loss?'挑战成功':wins===loss?'战成平手':'Astra 获胜'):trial?['训练失利','训练平局','训练获胜'][1+outcome(s.rows[0])]:(final.filter(t=>t.rank===rank).length>1?'并列':'')+'第 '+rank+' 名 / '+final.length+' 队'):(run?'比赛中':'已暂停')+'　'+done+' / '+total+' 局'
   record.innerHTML=`<div><b>${wins}</b>胜</div><div><b>${draw}</b>平</div><div><b>${loss}</b>负</div>${trial?'':'<div><b>'+(wins+.5*draw)+'</b>积分</div>'}`
   $('#bar').value=done;$('#bar').hidden=complete
   message.textContent=fixed?'保留了这次本机记录。最新一届已可直接点播。':old?'录像和战绩已保留，可用同一套设置重新参赛。':run?progress(run,done):(complete?'已打完 '+done+' 局　·　用时 '+clock(s.elapsed):'保留已完赛场次，使用报名版本续赛')
   if(trial&&complete){
    const g=s.rows[0],i=mySeat(g)
    message.textContent='对阵 '+names[rival(g)]+'　'+g.score[i]+' : '+g.score[1-i]+'　·　'+g.turn+' 回合'
    const link=$('#watchTrial');link.href='#local/'+s.id+'/0';link.hidden=false
   }
   $('#alert').textContent=s.error||''
   $('#csv').disabled=!done
   btn.hidden=complete&&!old&&!fixed;btn.disabled=!!run?.pausing;btn.textContent=fixed?'看本届录像':old?'重新参赛':run?'暂停比赛':'继续比赛'
   $('#detail').textContent=(old?'历史记录不参与本届排名。':star?'胜负从 Astra 的视角统计。每所学校各打 24 局。':full?'你与十二校和 Astra 各打 24 局，单独计算 14 队排名。':boss?names[kind]+' 对阵 Astra，胜负从挑战方看。邀请赛不计入联赛积分。':trial?'本局不计联赛积分。环境种子 '+s.trial.seed+'。':(complete?'本届 1,872 局已全部结算。':'每所学校各打 24 局，完赛后出榜。'))+(kind===12?'　采矿 / 进攻 / 守家 / 集结　'+s.config.tune.join(' / '):'')
   if(last===done)return
   last=done;library()
   if(final&&!tour){
    put('invited',true)
    $('#invite').innerHTML=`<aside class="invitation"><div><small>✦　收到一封来自未来的邀请函</small><h2>Astra 正在等你</h2><p>沿用这次的${kind===13?'程序':'战术'}，和它单独打 24 局。</p></div><div class="line"><button class="btn primary" id="accept">接受挑战</button><a class="btn glass" href="#astra">看校队录像</a></div></aside>`
    $('#accept').onclick=async e=>{
     const b=e.currentTarget;b.disabled=true
     try{const next=await begin({config:s.config,boss:true,...d});if(!off)location.hash='stats/'+next}
     catch(e){toast(e.message);b.disabled=false}
    }
   }
   if(!single){
    if(final)$('#finalTable').innerHTML=head(tour?'邀请赛积分榜':'本届积分榜')+table(final,false,kind)
    for(const [i,el] of rivalScores){
     const [w,d,l]=totals.get(i),text=w+' 胜 '+d+' 平 '+l+' 负'
     if(el.textContent!==text)el.textContent=text
    }
   }
  }
  sub=()=>{
   if(paint||off||!wasRunning&&active?.s.id!==s.id)return
   paint=requestAnimationFrame(()=>{paint=0;update().catch(e=>toast(e.message))})
  }
  window.addEventListener('league-progress',sub)
  wasRunning=true;await update()
  if(!off)restore?.()
 }
 init().catch(e=>{if(!off)root.innerHTML=title('无法读取战绩',e.message)})
 return ()=>{off=true;if(paint)cancelAnimationFrame(paint);window.removeEventListener('league-progress',sub)}
}
