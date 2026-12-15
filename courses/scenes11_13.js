;(function(){
const button=(k,s,f=false)=>`<button data-do="${k}" class="${f?'nFault':''}" aria-pressed="false">${s}</button>`
const select=(k,s,items)=>`<label>${s}<select data-field="${k}">${items.map((x,i)=>`<option value="${i}">${x}</option>`).join('')}</select></label>`
const range=(k,s,max,min=1,step=1)=>`<label>${s}<input type="range" data-field="${k}" min="${min}" max="${max}" step="${step}"><span></span></label>`
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)),sum=a=>a.reduce((x,y)=>x+y,0)
function install(name,html,defaults,action,render){
 function factory(root,k){
  const {g,C,Y,R,W,M,B,L,rect,glass,label,bg,glow,path,focus,spring,clamp}=k
  const colors=[C,'#b69aff','#76e4a2','#77bfff']
  const controls=[...root.querySelectorAll('[data-field],[data-do]')]
  let o,cue
  function sync(){
   for(const e of controls){
    const {field,do:key}=e.dataset
    if(field){e.value=o[field];if(e.type==='range')e.nextElementSibling.textContent=o[field]}
    else e.setAttribute('aria-pressed',String(!!o[key]))
   }
  }
  function reset(){o={...defaults};sync()}
  function bind(fn){
   cue=fn
   for(const e of controls){
    const {field,do:key}=e.dataset
    e[field?'oninput':'onclick']=()=>{
     if(field)o[field]=+e.value
     action(o,field||key);sync();cue(0)
    }
   }
  }
  function draw(t,lab,less){
   const shot=Math.min(5,Math.floor(t/3)),u=(t-shot*3)/3
   function title(a,b,c=C){
    bg(400,160,c);glass(18,15,764,54,c,.7)
    label(a,36,42,W,19,'left');label(b,762,42,c,18,'right')
   }
   function foot(s,bad=false){
    if(bad&&!less){
     const x=800*(t%1.5)/1.5
     glow(x,210,200,R,.26);rect(x,0,2,440,R+'77',0)
    }
    glass(18,382,764,44,bad?R:C,.76);label(s,400,404,bad?R:W,16)
    return s
   }
   function pulse(x,y,X,Z,c,v){
    path(x,y,X,Z,c,v)
    if(v>=.9&&v<=1.4)k.ripple(X,Z,c,(v-.9)*2)
   }
   const pop=v=>less?1:spring(clamp(v))
   const message=render({...k,colors,title,foot,pulse,pop,shot,u,t,lab,less},o)
   if(lab)root.querySelector('canvas').setAttribute('aria-label',message)
   return message
  }
  reset()
  return {draw,bind,reset,take:reset,start:()=>0,duration:()=>18,marks:()=>seq(19,i=>i)}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

// Milliseconds. Arrivals during dispatch are included before SRTF selects its winner.
const jobs=[[0,9],[1,4],[2,6],[3,3]]
function schedule(mode,q,cost){
 const left=jobs.map(j=>j[1]),first=[],done=[],bars=[],queue=[]
 let time=0,next=0,last=-1,swaps=0
 function admit(){while(next<jobs.length&&jobs[next][0]<=time)queue.push(next++)}
 function pick(){
  if(mode===2)queue.sort((a,b)=>left[a]-left[b]||a-b)
  return queue[0]
 }
 admit()
 while(queue.length){
  if(last>=0&&pick()!==last&&cost){
   bars.push([-1,time,cost]);time+=cost;swaps++;admit()
  }
  const i=pick();queue.shift()
  const d=Math.min(left[i],mode===1?q:mode===2&&next<jobs.length?jobs[next][0]-time:Infinity)
  first[i]??=time
  if(i===last)bars[bars.length-1][2]+=d
  else bars.push([i,time,d])
  time+=d;left[i]-=d;last=i;admit()
  if(left[i])queue.push(i)
  else done[i]=time
 }
 const mean=a=>sum(a.map((v,i)=>v-jobs[i][0]))/4
 return {bars,time,swaps,metrics:[mean(first),mean(done)-sum(jobs.map(j=>j[1]))/jobs.length,mean(done)]}
}
install('sched_arena',select('mode','策略',['FCFS','RR','SRTF'])+range('q','q / ms',7)+range('cost','切换 / ms',1,0,.1)+button('fault','故障 · q = 1，切换 0.5 ms',true),
 {mode:1,q:3,cost:0},(o,key)=>{
 if(key==='fault')Object.assign(o,{mode:1,q:1,cost:.5})
 o.fault=o.mode===1&&o.q===1&&o.cost===.5
},({title,foot,colors,shot,t,u,lab,label,rect,glass,focus,pop,pulse,W,Y,C,M,L},o)=>{
 const {mode,q,cost}=lab?o:{mode:[0,0,1,1,2,2][shot],q:shot===3?1:3,cost:shot===3?.5:0}
 const rows=seq(3,i=>schedule(i,q,cost)),names=['FCFS','RR','SRTF'],sel=rows[mode]
 const scale=640/Math.max(...rows.map(r=>r.time))
 title('到达 / 用时     A 0/9    B 1/4    C 2/6    D 3/3', 'q '+q+'   ·   切换 '+cost+' ms',cost?Y:C)
 rows.forEach(({bars,time,metrics},i)=>{
  const y=94+i*66
  label(names[i],58,y+10,i===mode?C:M,17)
  rect(101,y,640,21,L)
  for(const [j,a,d] of bars){
   const x=101+a*scale,w=d*scale
   rect(x,y,w-.6,21,j<0?Y:colors[j],2)
   if(w>16)label(j<0?'': 'ABCD'[j],x+w/2,y+10,'#071729',14)
  }
  label(time.toFixed(1),765,y+10,W,13)
  label('响应 '+metrics[0].toFixed(2)+'      等待 '+metrics[1].toFixed(2)+'      周转 '+metrics[2].toFixed(2),104,y+37,M,14,'left')
 })
 focus(400,109+mode*66,774,63,.8,C)
 const v=lab?t/18:shot===2||shot===3?u:(shot%2+u)/2
 pulse(101,87+mode*66,101+sel.time*scale,87+mode*66,C,v)
 sel.metrics.forEach((n,i)=>{
  const x=146+i*254
  glass(x-119,289,238,78,colors[i],.7)
  label(['平均响应','平均等待','平均周转'][i],x,308,M,15)
  label(n.toFixed(2)+' ms',x,342,colors[i],21+5*pop((lab?t:u*3)*2))
 })
 return foot(sel.swaps?sel.swaps+' 次切换  ·  实际占比 '+(100*sel.swaps*cost/sel.time).toFixed(1)+'%   ｜   满片连续换人时 '+(100*cost/(q+cost)).toFixed(1)+'%（RR）':names[mode]+'   ｜   同一横轴，彩色表示工作，琥珀表示切换')
})

install('mlfq_cascade',button('fault','故障 · 停止提升并持续注入短任务',true)+button('boost','恢复周期提升'),
 {fault:false},(o,key)=>{o.fault=key==='fault'},
 ({lab,t,title,foot,rect,label,glass,focus,chip,pulse,pop,C,Y,R,M,W,L,colors,glow},o)=>{
 // Half-ms ticks. A burst of Q0 jobs saturates the top queue from tick 8.
 let level=0,used=0,work=0
 const ticks=lab?t:Math.min(18,t<3?t/3:t<6?1+(t-3)*2/3:t<9?3+(t-6)*5/3:t<12?8+(t-9)*2/3:t<15?10+(t-12)*2:16+(t-15)*2/3)
 const n=Math.min(17,Math.floor(ticks)),v=ticks-n
 const flood=!lab||o.fault
 let busy=false,boost=false
 for(let i=0;i<=n;i++){
  boost=i===16&&(!lab||!o.fault)
  if(boost){level=0;used=0}
  busy=!boost&&(i%8===0||(flood&&i>=(lab?8:10)&&level>0))
  if(i<n&&!busy){
   work++;used++
   if(used===2*(1<<level)){level=Math.min(2,level+1);used=0}
  }
 }
 const stuck=flood&&level===2&&n>=(lab?8:10)
 title('MLFQ   /   每格 0.5 ms',boost?'周期提升 ↑':stuck?'Q0 持续满载':busy?'CPU  →  交互':'CPU  →  长计算',stuck?R:C)
 for(let i=0;i<3;i++){
  const y=112+i*76,c=stuck&&i===2?R:colors[i]
  glass(23,y-31,754,62,c,.55);label('Q'+i+'   q='+(1<<i),94,y,c)
  rect(174,y-2,550,4,c+'66')
  if(i===0)chip(648,y,busy?'短请求 · 运行':'交互 · I/O',Y,150)
 }
 const y=112+level*76,progress=used+(busy?0:v)
 const x=245+270*progress/(2*(1<<level))
 const old=boost?264:n===17&&(!lab||!o.fault)?112:used===0&&level>0&&n===(level===1?3:7)?y-76:y
 const yy=old+(y-old)*pop(v*1.7)
 if(old!==y)pulse(515,old,245,y,C,v*1.5)
 pulse(busy?735:176,busy?112:y,busy?650:x,busy?112:y,busy?Y:C,v*1.3)
 chip(x,yy,'长计算',stuck?R:C,112)
 focus(400,busy?112:y,768,69,.68,busy?Y:C)
 const ms=(work+(busy?0:v))/2
 label('累计 '+ms.toFixed(2)+' ms',115,341,stuck?R:W,16)
 rect(208,333,539,16,L);rect(208,333,539*ms/10,16,stuck?R:C)
 return foot(stuck?'饥饿  ·  后续请求占满 Q0，长计算无法获得下一片':boost?'提升到 Q0，与短任务同层竞争':busy?'短请求半毫秒后离开，未耗尽顶层时间片':'长计算消耗本层额度，用尽后降级，底层继续轮转',stuck)
})

install('mars_inversion',button('donate','开启优先级捐赠')+button('fault','故障 · 关闭继承',true),
 {donate:false,fault:true},(o,k)=>{o.donate=k==='donate';o.fault=!o.donate},
 ({lab,t,title,foot,label,rect,glass,chip,focus,glow,pulse,shakeAt,g,R,C,Y,M,L,W},o)=>{
 const gold=lab?o.donate:t>=9,z=lab?t/2:t%9+(t===18?9:0)
 const done=gold&&z>=7,fail=!gold&&z>=7,blocked=z>=3&&(!gold||z<6)
 const run=z<3?2:!gold?1:z<6?2:0
 const left=Math.max(0,7-z),c=fail?R:gold?Y:C
 title('PATHFINDER   /   '+(gold?'优先级继承':'固定优先级'),done?'看门狗 ✓ 已确认':'看门狗   '+left.toFixed(1),c)
 rect(24,77,752,6,L);rect(24,77,752*left/7,6,fail?R:Y)
 const y=128+run*79
 ;['H   总线','M   通信','L   气象'].forEach((s,i)=>{
  const a=128+i*79,color=i===0?Y:i===1?C:gold&&blocked?Y:M
  glass(22,a-30,455,60,color,.68);label(s,98,a,color)
  const state=i===0?done?'完成':blocked?'等待共享锁':z<3?'尚未到达':'执行总线工作':i===1?z<3?'等待唤醒':gold?'就绪 · 等待':'持续抢占 L':gold&&z>=6?'已释放':gold&&blocked?'继承 H · 持锁运行':blocked?'持锁 · 被抢占':'进入临界区'
  label(state,321,a,i===run?color:W,17)
 })
 if(blocked&&gold){glow(294,286,140,Y,.35);pulse(186,128,186,286,Y,z-3)}
 glass(543,98,225,216,c,.7)
 label('共享互斥锁',655,131,M,17)
 chip(655,192,done?'空闲':gold&&z>=6?'H 持有':'L 持有',c,146)
 label(blocked?'H 排队中':done?'进度已上报':'等待总线更新',655,265,W,16)
 pulse(478,y,542,196,c,z%1.25)
 focus(250,y,470,68,.85,c)
 label(done?'H 完成关键工作':fail?'WATCHDOG  /  RESET':'CPU     →     '+['H','M','L'][run],400,350,c,22)
 if(fail){
  g.save();g.translate(shakeAt(z-7),0);rect(0,0,800,440,R+'35')
  glass(153,160,494,102,R,.98);label('系统复位   /   RESET',400,211,R,30);g.restore()
 }
 return foot(fail?'超时  ·  H 等锁，持锁者 L 一直无法运行':done?'H 已在期限内完成，L 恢复基础优先级':blocked?gold?'捐赠沿锁传给 L，先完成解锁所需的工作':'M 可以运行，H 却必须等待 L':'气象任务先持锁，总线随后请求访问',fail)
})

install('cfs_stride',select('mode','派发',['CFS','彩票调度'])+range('weight','C 权重',8)+button('again','重新抽签')+button('fault','故障 · 彩票短窗抖动',true),
 {mode:0,weight:4,seed:17},(o,key)=>{
 if(key==='again'||key==='fault'){o.mode=1;o.seed=Math.floor(Math.random()*2147483646)+1}
 o.fault=key==='fault'
},({t,lab,shot,u,title,foot,label,rect,glass,pulse,focus,colors,M,W,L,C,Y,R,pop,ring:kMarker},o)=>{
 const lottery=lab?o.mode:shot===4,w=[1,2,lab?o.weight:4],total=sum(w)
 const real=[0,0,0],clock=[0,0,0]
 const time=lab?t*(o.fault?4:36)/18:shot<4?t*2:shot===4?u*24:24+u*12
 let seed=lab?o.seed:12345,win=0
 function draw(){
  if(!lottery)return clock.indexOf(Math.min(...clock))
  seed=seed*16807%2147483647
  let r=seed/2147483647*total
  return r<1?0:r<3?1:2
 }
 const count=Math.floor(time),f=time-count
 for(let i=0;i<count;i++){win=draw();real[win]++;clock[win]+=1/w[win]}
 win=draw()
 title(lottery?'LOTTERY   /   按票数抽签':'CFS   /   选最小 vruntime','CPU → '+'ABC'[win]+'    ｜    '+count+' ms',lottery?Y:C)
 const scale=355/Math.max(5,...clock.map(x=>x+1))
 for(let i=0;i<3;i++){
  const y=130+i*94,c=colors[i],v=clock[i]+(i===win?f/w[i]:0)
  glass(22,y-40,755,80,c,.56)
  label('ABC'[i]+'   × '+w[i],82,y,c,19)
  rect(149,y+7,365,6,L)
  rect(149,y+7,v*scale,6,c)
  const x=149+v*scale
  label('v '+v.toFixed(2),x,y-15,c,15)
  label('实得 '+real[i]+' ms',648,y-13,W,18)
  label('目标 '+(w[i]*100/total).toFixed(1)+'%',648,y+15,M,15)
  if(win===i){
   kMarker(x,y+10,4+4*pop(f*3),c)
   pulse(545,68,x,y+10,c,f*1.35)
   focus(400,y,768,84,.76,c)
  }
 }
 return foot(lottery?'中奖概率与权重成正比，短期实得份额会波动':'本轮真实运行 1 ms   →   虚拟时间增加 '+(1/w[win]).toFixed(3),!!(lab&&o.fault))
})

function timeline(edf,over){
 const period=[9,12,15],need=[3,3,over?9:4],queue=[],flags=[],slots=[]
 for(let t=0;t<=45;t++){
  for(const j of queue)if(j.deadline===t)flags.push({i:j.i,t,late:j.left>0})
  if(t===45)break
  period.forEach((p,i)=>{if(t%p===0)queue.push({i,left:need[i],deadline:t+p})})
  const ready=queue.filter(j=>j.left)
  ready.sort((a,b)=>edf?a.deadline-b.deadline||a.i-b.i:a.i-b.i)
  const job=ready[0];slots.push(job?.i)
  if(job)job.left--
 }
 return {period,need,flags,slots}
}
const tracks=seq(4,i=>timeline(i%2,i>1))
install('rms_edf_rt',select('mode','策略',['RMS','EDF'])+button('fault','故障 · EDF 利用率超过 100%',true)+button('normal','恢复 85%'),
 {mode:0,fault:false},(o,k)=>{
 if(k==='fault'){o.mode=1;o.fault=true}
 if(k==='normal')o.fault=false
},({lab,t,shot,u,title,foot,rect,label,colors,focus,pulse,R,C,M,W,Y,L,glow},o)=>{
 const edf=lab?o.mode:shot>=2,over=lab?o.fault:shot>=4
 const {period,need,flags,slots}=tracks[Number(edf)+2*Number(over)]
 const time=lab?t*2.5:((shot%2)+u)*(over?22.5:shot<2?9:15)
 const missed=flags.filter(f=>f.late&&f.t<=time),bad=missed.length>0
 title((edf?'EDF':'RMS')+'    ·    U = '+(over?'118.33%':'85%'),'t = '+time.toFixed(1)+'    ｜   失约 '+missed.length,bad?R:C)
 const X=i=>116+i*14
 for(let i=0;i<=45;i++){
  rect(X(i),103,1,244,i%5?L:L+'ee',0)
  if(i%5===0)label(i,X(i),88,M,14)
 }
 for(let j=0;j<3;j++){
  const y=143+j*82
  label('ABC'[j]+' ('+need[j]+','+period[j]+')',62,y,colors[j],16)
  rect(116,y-13,630,26,L)
  for(let i=0;i<time;i++)if(slots[i]===j)rect(X(i),y-13,13*Math.min(1,time-i),26,colors[j],2)
  for(const f of flags.filter(f=>f.i===j)){
   const x=X(f.t),late=f.late&&f.t<=time
   rect(x,y-32,2,50,R,0);rect(x,y-32,10,8,R,1)
   if(f.t<=time){
    if(late)glow(x,y,40,R,.55)
    label(late?'×':'✓',x,y+29,late?R:C,18)
   }
  }
 }
 const now=slots[Math.floor(time)]
 if(now!=null)focus(434,143+now*82,663,78,.6,colors[now])
 pulse(116,354,746,354,bad?R:C,time/45)
 rect(X(time),101,2,244,W,0)
 return foot(bad?'最近失约   '+ 'ABC'[missed.at(-1).i]+' @ '+missed.at(-1).t+'    ｜    已过期的工作仍继续执行':over?'每 60 格需要 71 格，积压会持续增长':edf?'第 9 格比较截止时刻 15 和 18，C 先补完':'第 9 格 A 抢占 C，第 12 格 B 接着抢占',bad)
})

const ragButtons=['A 拿锁 1','B 拿锁 2','A 申请锁 2','B 申请锁 1'].map((s,i)=>button('edge'+i,s,i===3)).join('')
install('deadlock_banker',select('view','视角',['交互抢锁 RAG','银行家试探分配'])+ragButtons+button('order','统一加锁顺序')+button('clear','清空图')+button('one','试借 A 一份')+button('two','故障 · 试借 A 两份',true),
 {view:0,edges:'',order:false,loan:0},(o,key)=>{
 if(key==='view')return
 if(key==='one'||key==='two'){o.view=1;o.loan=key==='one'?1:2;return}
 o.view=0
 if(key==='clear'||key==='order'){o.edges='';o.order=key==='order';return}
 o.order=false
 const e=key.slice(-1),blocked=[...o.edges].some((a,i)=>a%2===e%2&&[...o.edges.slice(0,i)].some(b=>+a+Number(b)===3))
 if(!blocked&&!o.edges.includes(e))o.edges+=e
},kBank)
function kBank(k,o){
 const {lab,t,shot,u,title,foot,rect,glass,chip,label,pulse,focus,shakeAt,g,glow,pop,C,Y,M,W,R,L}=k
 if(lab?o.view:shot>=3)return bank(k,lab?o.loan:shot===5?2:1,lab?t:(shot===5?u:shot-3+u)*3)
 const order=lab?o.order:shot===2
 const z=lab?t:3*u
 const edges=order?(z<.6?'0':z<1.3?'03':z<2?'032':z<2.5?'3':'31'):lab?o.edges:shot===0?(u<.5?'0':'01'):u<.26?'012':'0123'
 const owners=[-1,-1],links=[]
 for(const e of edges){
  const thread=e%2,lock=[0,1,1,0][e],free=owners[lock]===-1
  if(free)owners[lock]=thread
  links.push(free?[lock+2,thread]:[thread,lock+2])
 }
 const dead=links.length===4&&owners[0]!==owners[1]
 title('RAG   /   单实例互斥锁',dead?'循环等待':order?'从头重演  1 → 2':'绿 · 占有     粉 · 请求',dead?R:C)
 const nodes=[[154,139],[646,305],[154,305],[646,139]]
 g.save()
 if(dead)g.translate(shakeAt(lab?t:z-.78),0)
 links.forEach(([a,b],i)=>{
  const [x,y]=nodes[a],[X,Z]=nodes[b],dx=Math.sign(X-x),dy=Math.sign(Z-y)
  const c=dead?R:a>=2?'#75e5ac':'#ff95cb',tx=X-dx*68,ty=Z-dy*41
  pulse(x+dx*68,y+dy*41,tx,ty,c,i===links.length-1?(z*1.8)%1.35:.96)
  g.beginPath();g.moveTo(tx,ty);g.lineTo(tx-dx*14+dy*7,ty-dy*14+dx*7);g.lineTo(tx-dx*14-dy*7,ty-dy*14-dx*7);g.closePath();g.fillStyle=c;g.fill()
 })
 nodes.forEach(([x,y],i)=>{
  const c=dead?R:i<2?C:Y
  if(i<2){g.beginPath();g.arc(x,y,39,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=2;g.stroke()}
  else glass(x-66,y-36,132,72,c,.8)
  label(i<2?'AB'[i]:'●  锁 '+(i-1),x,y,c,21)
 })
 if(dead)glow(400,221,125,R,.4)
 label(dead?'A → 2 → B → 1 → A':order?(z<2?'B 先等锁 1':'A 归还，B 接手'):'请求成功后反转箭头',400,222,dead?R:W,19)
 g.restore()
 return foot(dead?'死锁  ·  两次释放都在下一次成功申请之后':order?'按序重演先撤销旧分配，所有线程都从锁 1 开始':'依次点击四个取锁按钮，观察最后一条请求边',dead)
}
function bank(k,loan,z){
 const {title,foot,glass,label,rect,pulse,focus,pop,C,M,Y,W,R}=k
 const held=[3+loan,2,2],need=[7,4,6].map((n,i)=>n-held[i])
 const work=[3-loan],order=[]
 while(order.length<3){
  const i=need.findIndex((n,j)=>!order.includes(j)&&n<=work.at(-1))
  if(i<0)break
  order.push(i);work.push(work.at(-1)+held[i])
 }
 const reject=!order.length&&z>=.65,step=Math.min(order.length,Math.max(0,Math.floor((z-2)/1.15))),active=order[step]
 title('银行家   /   A 试借 '+loan+' 份',reject?'拒绝  ·  Avail 仍为 3':'Work = '+work[step],reject?R:C)
 ;['线程','最大','试持有','Need','检验结果'].forEach((s,i)=>label(s,87+i*146,95,M,16))
 held.forEach((n,i)=>{
  const y=142+i*65,back=order.indexOf(i)>=0&&order.indexOf(i)<step
  const c=back?C:need[i]<=work[step]?Y:reject?R:M
  glass(28,y-26,744,52,c,.6)
  ;['ABC'[i],n+need[i],n,need[i],back?'已回收 +'+n:need[i]<=work[step]?'可完成':'仍缺 '+(need[i]-work[step])].forEach((s,j)=>label(s,87+j*146,y,c,18))
 })
 if(active!=null){
  const y=142+active*65
  focus(400,y,764,60,.7,Y)
  pulse(565,y,717,66,Y,Math.max(0,z-1.85-step*1.15))
 }
 label('回收顺序    '+(order.slice(0,step).map(i=>'ABC'[i]).join(' → ')||'—')+'       Work    '+work.slice(0,step+1).join(' → '),400,338,W,18)
 return foot(reject?'不安全  ·  仅剩 1 份，三人至少各需 2 份，撤销试分配':step===3?'安全序列成立  ·  可批准，回收仅在副本上模拟':'从原账本试算，Need ≤ Work 才能回收原持有量',reject)
}
})()

