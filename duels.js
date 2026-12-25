import {names,schools,team,badge,options,icon} from './ui.js?v=11'
import {games,tourRows} from './replays.js?v=9'

// Score tables reserve slot 12 for either local entrant. Replays retain
// their original team IDs, including 13 for a JS program and 14 for Astra.
export function pairings({cup,star,session,board}){
 const kind=session?.config.kind
 const ids=board.map(({i})=>i===12?kind:i)
 const pairs=new Map(ids.map(a=>[a,new Map(ids.filter(b=>a!==b).map(b=>[b,[0,0,0]]))]))
 function add([a,b],[x,y]){
  const outcome=Math.sign(x-y)
  pairs.get(a).get(b)[1-outcome]++
  pairs.get(b).get(a)[1+outcome]++
 }
 games.forEach((g,i)=>add(g.teams,cup[i]))
 if(star)for(const g of tourRows(star))add(g.teams,g.score)
 if(session)for(const g of session.rows)add(g.teams,g.score)
 for(const row of pairs.values())for(const [w,d,l] of row.values()){
  if(w+d+l!==24)throw Error('交手场次不完整')
 }
 function link(a,b){
  if(session&&(a===kind||b===kind))return '#stats/'+session.id+'/vs/'+(a===kind?b:a)
  if(a===14||b===14)return '#astra/'+(a===14?b:a)+'/all/1'
  return '#watch/'+a+'/'+b+'/-1/1'
 }
 return {ids,pairs,link}
}

const short=i=>i<12?schools[i].slice(0,2):i===14?'Astra':'我的'
const label=i=>i<12?schools[i]+' · '+names[i]:names[i]
const tone=([w,,l])=>w===24?'sweep':l===24?'swept':w===l?'even':w>l?(w-l>=12?'win':'ahead'):(l-w>=12?'loss':'behind')
const summary=([w,d,l])=>w+' 胜 '+d+' 平 '+l+' 负'
const record=([w,d,l])=>'<b>'+w+'</b><i>/</i>'+d+'<i>/</i>'+l
export function showGrid(box,data){
 const {ids,pairs,link}=pairings(data)
 const initial=data.session?.config.kind??(data.star?14:0)
 const selected=ids.includes(history.state?.perspective)?history.state.perspective:initial
 function cell(a,b){
  if(a===b)return '<td class="self" aria-label="同一支队伍">—</td>'
  const result=pairs.get(a).get(b)
  const text=label(a)+' 对 '+label(b)+'，'+summary(result)+'，查看 24 局录像'
  return `<td><a href="${link(a,b)}" class="${tone(result)}" aria-label="${text}" title="${text}">${record(result)}</a></td>`
 }
 box.innerHTML=`<div class="gridIntro spread"><p><strong>胜 / 平 / 负</strong>　<span class="gridHint">从左侧队伍看对手，点击格子看 24 局录像。</span><span class="listHint">点对手看 24 局录像。</span></p>
 <div class="heatKey" aria-label="按胜负差着色"><span class="win">占优</span><span class="even">持平</span><span class="loss">落后</span></div></div>
 <div class="heat matrix panel"><table aria-label="各队交手胜平负"><thead><tr><th scope="col">战队　/　对手</th>${ids.map(i=>`<th scope="col" title="${label(i)}">${badge(i,21)}${short(i)}</th>`).join('')}</tr></thead>
 <tbody>${ids.map(a=>`<tr><th scope="row">${team(a,true)}</th>${ids.map(b=>cell(a,b)).join('')}</tr>`).join('')}</tbody></table></div>
 <div class="heat pairList"><label>查看战队<select aria-label="查看战队">${options(ids.map(i=>[i,label(i)]),selected)}</select></label>
 <div class="panel" aria-live="polite"></div></div>`
 const matrix=box.querySelector('table')
 let active
 function highlight(target){
  const td=target?.closest('td'),next=td&&matrix.contains(td)?td:null
  if(active===next)return
  if(active){
   active.parentElement.classList.remove('across')
   for(const row of matrix.rows)row.cells[active.cellIndex].classList.remove('down')
  }
  active=next
  if(active){
   active.parentElement.classList.add('across')
   for(const row of matrix.rows)row.cells[active.cellIndex].classList.add('down')
  }
 }
 matrix.onpointerover=e=>highlight(e.target)
 matrix.addEventListener('focusin',e=>highlight(e.target))
 matrix.onpointerleave=()=>highlight(document.activeElement)
 matrix.addEventListener('focusout',e=>highlight(e.relatedTarget))
 const select=box.querySelector('select'),list=box.querySelector('.pairList .panel')
 function renderList(a){
  list.innerHTML=ids.filter(b=>a!==b).map(b=>{
   const result=pairs.get(a).get(b)
   return `<a class="pairRow" href="${link(a,b)}" aria-label="${label(a)} 对 ${label(b)}，${summary(result)}，查看 24 局录像">${team(b,true)}<span class="${tone(result)}">${record(result)}</span>${icon('arrow')}</a>`
  }).join('')
 }
 select.onchange=()=>{
  const perspective=+select.value
  history.replaceState({...history.state,perspective},'')
  renderList(perspective)
 }
 renderList(selected)
}
