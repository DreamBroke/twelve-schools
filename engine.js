const lookup={'.':0,'%':1,'0':2,'1':3}
export function boardFor({rows,cols,grid}){
 return {rows,cols,water:Uint8Array.from(grid,c=>+(c==='%'))}
}
export function schedule(you){
 const out=[],order=[0,2,4,1,3,5,6,8,10,7,9,11]
 for(let r=0;r<12;r++)for(let j=0;j<12;j++){
  const map=order[(j+r)%12]
  for(const teams of [[you,j],[j,you]])out.push({teams,map,seed:7100+map})
 }
 return out
}
export function challenge(you){
 if(!Number.isInteger(you)||you<0||you>13)throw Error('请选择挑战者')
 return Array.from({length:24},(_,i)=>{
  const map=i>>1
  return {teams:i%2?[14,you]:[you,14],map,seed:7100+map}
 })
}
// One round visits every opponent on both sides. The first pairing of
// each round is Astra, so a player can study those replays during the run.
export function invitationalPlan(kind){
 if(kind===14)return schedule(14)
 if(kind!==12&&kind!==13)throw Error('请选择参赛程序或教练战术')
 const schools=schedule(kind),star=challenge(kind),rounds=[]
 for(let i=0;i<12;i++)rounds.push(...star.slice(i*2,i*2+2),...schools.slice(i*24,i*24+24))
 return rounds
}
export function fixtures(){
 const result=[]
 for(let a=0;a<11;a++)for(let b=a+1;b<12;b++)for(let map=0;map<12;map++)
  for(const teams of [[b,a],[a,b]])result.push({teams,map,seed:7100+map})
 return result
}
export function standings(base,played=[]){
 return scoreTable(base,played,null)
}
export function invitationalTable(base,astra,played=[]){
 if(!Array.isArray(astra)||astra.length!==288)throw Error('Astra 对阵十二校的成绩不完整')
 if(played.length){
  const kind=played[0].teams.find(i=>i===12||i===13)
  const plan=invitationalPlan(kind)
  if(played.length!==plan.length||played.some((g,i)=>g.map!==plan[i].map||g.seed!==plan[i].seed||
    g.teams[0]!==plan[i].teams[0]||g.teams[1]!==plan[i].teams[1]))throw Error('挑战赛场次缺失或重复')
 }
 return scoreTable(base,played,astra)
}
function scoreTable(base,played,astra){
 const row=i=>({i,w:0,d:0,l:0,points:0})
 const stats=Array.from({length:played.length?13:12},(_,i)=>row(i))
 const star=astra?row(14):null
 if(star)stats.push(star)
 function count(i,a,b){
  if(i===14&&!star)throw Error('邀请赛不计入联赛')
  if(!Number.isInteger(a)||a<0)throw Error('存在无效比分')
  const r=i===14?star:stats[i===13?12:i]
  r[a>b?'w':a<b?'l':'d']++
  r.points+=a>b?1:a<b?0:0.5
 }
 const matches=fixtures()
 if(!base||base.length!==matches.length)throw Error('校际赛程数据不完整')
 for(const [index,s] of base.entries()){
  const [x,y]=matches[index].teams
  count(x,s[0],s[1]);count(y,s[1],s[0])
 }
 if(astra){
  const tour=schedule(14)
  for(const [j,s] of astra.entries()){
   const [x,y]=tour[j].teams
   count(x,s[0],s[1]);count(y,s[1],s[0])
  }
 }
 for(const {teams:[i,j],score:[a,b]} of played){count(i,a,b);count(j,b,a)}
 stats.sort((a,b)=>b.points-a.points)
 stats.forEach((a,i)=>a.rank=stats[i-1]?.points===a.points?stats[i-1].rank:i+1)
 return stats
}
function record({rows,cols}){
 const units=new Map(),rock=new Map(),bases=new Map(),m=[],u=[],b=[]
 function step(old,cell){
  const d=cell-old.cell
  old.item[4]+=d===0?'-':d===1||d===1-cols?'e':d===-1||d===cols-1?'w':d===cols||d===cols*(1-rows)?'s':'n'
  old.cell=cell
 }
 function push(s){
  let k=11
  const turn=s[0]
  for(let j=0;j<s[7];j++){
   const cell=s[k++],side=s[k++],id=s[k++]
   const old=units.get(id)
   if(old){
    step(old,cell);old.item[2]=turn+1
   }else{
    const item=[cell,turn,turn+1,side,'']
    units.set(id,{cell,item});u.push(item)
   }
  }
  for(let j=0;j<s[8];j++){
   const cell=s[k++],side=s[k++]
   if(!bases.has(cell)){const item=[cell,side,turn+1];bases.set(cell,item);b.push(item)}
   bases.get(cell)[2]=turn+1
  }
  for(let j=0;j<s[9];j++){
   const cell=s[k++]
   if(rock.get(cell)?.[2]!==turn){
    const item=[cell,turn,turn+1]
    rock.set(cell,item);m.push(item)
   }else rock.get(cell)[2]=turn+1
  }
  const losses=s[k++]
  for(let j=0;j<losses;j++){
   const id=s[k++],cell=s[k++],old=units.get(id)
   if(old){step(old,cell);units.delete(id)}
  }
 }
 return {push,finish:s=>({u,m,b,t:s[0],s:[s[1],s[2]],why:s[10]})}
}
export function engine(module){
 let guest=null,x
 const wasi={fd_close:()=>8,fd_write:()=>8,fd_seek:()=>8,proc_exit:()=>{throw Error('计算引擎退出')}}
 const instance=new WebAssembly.Instance(module,{wasi_snapshot_preview1:wasi,league:{
  guest(turn,ptr,out){guest(turn,new Int32Array(x.memory.buffer,ptr),new Int32Array(x.memory.buffer,out))}
 }})
 x=instance.exports
 x._initialize?.()
 return function play(map,{teams,seed,tune=[50,50,50,50]},save=false,bot,progress){
  const {rows,cols,grid}=map
  guest=bot
  const p=new Int32Array(x.memory.buffer,x.mapInput(),grid.length)
  for(let i=0;i<p.length;i++)p[i]=lookup[grid[i]]
  if(!x.startGame(rows,cols,seed,...teams,...tune))throw Error('无法初始化这张地图')
  const tape=save?record(map):null
  let s
  for(let t=0;t<=600;t++){
   const ended=t?x.turnGame():0
   if(save||ended){
    const ptr=x.stateGame()
    s=new Int32Array(x.memory.buffer,ptr)
    tape?.push(s)
   }
   if(ended)return {score:[s[1],s[2]],turn:s[0],reason:s[10],film:tape?.finish(s)}
   if(t%30===0)progress?.(t)
  }
  throw Error('超过终局回合')
 }
}
export function decode(film,map){
 const {cols,rows}=map,T=film.t
 const frames=Array.from({length:T+1},(_,turn)=>({turn,units:[],mines:[],bases:[],count:[0,0],score:[0,0]}))
 for(const [pos,side,end] of film.b)for(let i=0;i<end&&i<=T;i++)frames[i].bases.push([pos,side])
 for(const [pos,t,end] of film.m)for(let i=t;i<end&&i<=T;i++)frames[i].mines.push(pos)
 film.u.forEach(([pos,t,end,side,moves],id)=>{
  let c=pos%cols,r=Math.floor(pos/cols)
  for(let i=t;i<end&&i<=T;i++){
   const f=frames[i]
   f.units.push([r*cols+c,side,id]);f.count[side]++
   const d=moves[i-t]
   if(d==='n')r=(r+rows-1)%rows
   if(d==='s')r=(r+1)%rows
   if(d==='w')c=(c+cols-1)%cols
   if(d==='e')c=(c+1)%cols
  }
 })
 const total=film.b.length/2
 for(const f of frames){
  const a=f.bases.filter(b=>b[1]===0).length,b=f.bases.length-a
  f.score=[a+2*(total-b),b+2*(total-a)]
 }
 frames[T].score=film.s
 return frames
}

