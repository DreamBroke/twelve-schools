export const $=q=>document.querySelector(q)
export const root=$('main')
export const html=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
export const pad=n=>String(n).padStart(2,'0')
export const names=['敢平推','北华梦之队','我方有援军','东海酱油厂','人品守恒定律','包分配','临时工','雾里看花','此路是我开','全凭手气','排队勿插队','明天再递推','我的战队','我的程序','Astra']
export const schools=['榕川大学 · 陈默','北华大学','南川工大','东海理工','西京大学','江城大学','临江理工','海州大学','南岭大学','华原大学','北江工大','中州大学','教练模式','程序参赛','特别邀请']
export const tactics=['分区博弈搜索','全队资源调度','威胁与支援评估','瓶颈布防','蒙特卡洛采样','组合派兵','人工势场','推测敌方动向','要道争夺','混合博弈','编队协同','动态规划']
// Local records and replay data are not HTML. Accept only the numeric fields
// emitted by the engine before building links, score panels and CSV rows.
const uint=n=>Number.isSafeInteger(n)&&n>=0
const side=n=>uint(n)&&n<=1
const pair=(a,ok)=>Array.isArray(a)&&a.length===2&&ok(a[0])&&ok(a[1])
const isTeam=n=>uint(n)&&n<names.length
export const isSessionId=id=>typeof id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
export const validResult=(score,turn)=>pair(score,uint)&&uint(turn)&&turn<=600
export const validGame=g=>!!g&&pair(g.teams,isTeam)&&g.teams[0]!==g.teams[1]&&
 uint(g.map)&&g.map<15&&uint(g.seed)&&g.seed<=2147483647&&validResult(g.score,g.turn)
export const validTune=t=>Array.isArray(t)&&t.length===4&&[0,1,2,3].every(i=>uint(t[i])&&t[i]<=100)
export const validSession=s=>!!s&&isSessionId(s.id)&&isTeam(s.config?.kind)&&
 (s.config.kind!==12||validTune(s.config.tune))&&Array.isArray(s.rows)&&s.rows.length<=312&&s.rows.every(validGame)
export function validReplay(f){
 if(!f||!validResult(f.s,f.t))return false
 const period=(start,end)=>uint(start)&&start<=f.t&&uint(end)&&start<end&&end<=f.t+1
 return Array.isArray(f.b)&&f.b.every(b=>Array.isArray(b)&&uint(b[0])&&side(b[1])&&period(0,b[2]))&&
  Array.isArray(f.m)&&f.m.every(m=>Array.isArray(m)&&uint(m[0])&&period(m[1],m[2]))&&
  Array.isArray(f.u)&&f.u.every(u=>Array.isArray(u)&&uint(u[0])&&period(u[1],u[2])&&side(u[3])&&typeof u[4]==='string')
}
const art=[["275de1","M6 18 16 6 26 18 22 18 16 12 10 18ZM9 22 16 15 23 22 16 26Z"],["9e213b","M16 4 19 13 28 16 19 19 16 28 13 19 4 16 13 13Z"],["137564","M5 22 11 9 17 22ZM15 15 20 6 27 22 19 22Z"],["0c88ae","M5 11Q12 5 17 10T27 9V13Q22 18 16 14T5 15zM5 19Q12 13 17 18T27 17V21Q22 26 16 22T5 23Z"],["713fc4","M8 6 16 13 24 6V13L16 20 8 13ZM8 18 16 24 24 18V23L16 28 8 23Z"],["a65817","M5 24V10L9 6V12H14V7H18V12H23V6L27 10V24H21V16H11V24Z"],["057c91","M7 20 14 5V20ZM17 20V8L25 20ZM5 22H27L21 26H11Z"],["245594","M14 6H18V20L23 17 21 14 28 15 26 22 25 20 16 27 7 20 6 22 4 15 11 14 9 17 14 20Z"],["478046","M16 4 25 16H20L27 23H18V28H14V23H5L12 16H7Z"],["b13965","M16 6Q23 6 20 13Q28 8 27 17Q26 22 19 20Q23 28 16 27Q9 27 13 20Q5 23 5 16Q5 10 12 13Q9 6 16 6Z"],["385281","M5 9 16 14 27 9 16 5ZM5 13 16 18 27 13V18L16 23 5 18ZM5 21 16 26 27 21 16 29Z"],["ad491d","M6 24V10L10 6V20H14V10L18 6V20H22V10L26 6V24Z"]]
export function badge(i,size=27){
 const [color,path]=i===14?['5747aa','M16 1 Q18 14 31 16 Q18 18 16 31 Q14 18 1 16 Q14 14 16 1Z']:art[i]||['00837c','M16 4 27 16 16 28 5 16Z']
 return `<svg width="${size}" style="flex:none" viewBox="0 0 40 44" aria-hidden="true"><path fill="#${color}" d="M2 6 20 1 38 6 37 23Q36 33 20 43 4 33 3 23Z"/><path stroke="#fff" fill="none" opacity=".55" d="M5 8 20 4 35 8 34 24Q33 32 20 40 7 32 6 24Z"/><path transform="translate(4 4)" fill="white" d="${path}"/></svg>`
}
export const team=(i,sub=false)=>`<span class="team">${badge(i)}<span>${names[i]}${sub?' <small>'+schools[i]+'</small>':''}</span></span>`
export const mapName=i=>i<12?pad(i+1)+' '+['开放战区','回廊迷宫','蜂巢迷宫'][Math.floor(i/2)%3]:['A · 开放地形','B · 狭道迷宫','C · 多基地争夺'][i-12]
export const icon=k=>{
 const path={
 home:'M3 11 12 3 21 11V21H15V14H9V21H3Z',
 watch:'M3 5H21V19H3ZM10 9 15 12 10 15Z',
 coach:'M5 20V9M5 5V4M12 20V16M12 12V4M19 20V12M19 8V4M2 9H8M9 15H15M16 9H22',
 code:'M7 6 1 12 7 18M17 6 23 12 17 18M14 3 10 21',
 stats:'M4 21V13H8V21ZM10 21V4H14V21ZM16 21V9H20V21Z',
 play:'M6 4 20 12 6 20Z', arrow:'M4 12H20M13 5L20 12 13 19',
 book:'M5 3H19V21H5ZM9 8H15M9 12H15',cup:'M6 3H18V8Q18 15 12 15Q6 15 6 8ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 15V20M7 21H17',
 save:'M12 3V16M6 10 12 16 18 10M4 16V21H20V16',
 copy:'M9 9H21V21H9ZM5 16H3V3H16V5',
 cross:'M5 5L19 19M5 19L19 5',bolt:'M14 2 4 14H11L10 22 20 10H13Z',
 }[k]
 return `<svg class="ic" viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
}
let timer
export function toast(msg){
 const el=$('#toast');el.textContent=msg;el.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,4200)
}
export function download(name,text){
 const a=document.createElement('a')
 a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}
export const title=(h,p,extra='')=>`<div class="spread title"><div><h1>${html(h)}</h1><p>${html(p)}</p></div>${extra}</div>`
export const head=(h,extra='')=>`<div class="spread headrow"><h2>${html(h)}</h2>${extra}</div>`
export const options=(list,selected)=>list.map(([i,text])=>`<option value="${html(i)}" ${String(selected)===String(i)?'selected':''}>${html(text)}</option>`).join('')
export const choices=schools.slice(0,12).map((s,i)=>[i,s+' · '+names[i]])
export function table(stats,small=false,personal=false,destination){
 const club=i=>destination?`<a class="rowLink" href="#${html(destination(i))}">${team(i,true)}</a>`:team(i,true)
 return `<div class="panel tscroll"><table class="${small?'brief':''}"><thead><tr><th>排名</th><th>战队</th><th>胜</th><th>平</th><th>负</th><th>积分</th></tr></thead><tbody>${stats.map(r=>`<tr class="${r.i===12||r.i===14&&personal===14?'me':r.i===0?'chen':''}"><td><span class="place p${r.rank}">${r.rank}</span></td><td>${club(personal&&r.i===12?personal:r.i)}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td><b>${r.points.toFixed(1)}</b></td></tr>`).join('')}</tbody></table></div>`
}
export function terrain(canvas,map){
 const {rows,cols,grid}=map,ctx=canvas.getContext('2d')
 const w=canvas.width,h=canvas.height
 ctx.fillStyle='#1d405e';ctx.fillRect(0,0,w,h)
 const scale=Math.min((w-16)/cols,(h-16)/rows)
 const ox=(w-cols*scale)/2,oy=(h-rows*scale)/2
 const bases=[]
 for(let p=0;p<grid.length;p++){
  if(grid[p]==='%')continue
  const x=ox+(p%cols)*scale,y=oy+Math.floor(p/cols)*scale
  ctx.fillStyle='#aed8dc';ctx.fillRect(x,y,scale+.35,scale+.35)
  if('01'.includes(grid[p]))bases.push([x+scale*.5,y+scale*.5,grid[p]])
 }
 for(const [x,y,s] of bases){
  ctx.fillStyle=s==='0'?'#2057ef':'#ff4848';ctx.strokeStyle='white';ctx.lineWidth=2
  ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();ctx.stroke()
 }
}
