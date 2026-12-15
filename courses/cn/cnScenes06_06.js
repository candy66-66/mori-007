// One playhead for film, laboratory, scrubbing and reduced-motion mode.
;(() => {
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const btn=(k,v,txt,red=false)=>'<button data-key="'+k+'" data-set="'+v+'" class="'+(red?'nFault':'')+'">'+txt+'</button>'
const slider=(k,title,a,b)=>'<label>'+title+' <input data-key="'+k+'" type="range" min="'+a+'" max="'+b+'"><output></output></label>'
const col='#78f2be',dim='#50637c'
function install(key,html,initial,paint,marks=()=>seq(7,i=>i)){
 function factory(root,K){
  const {C,W,M,R,Y,L,g,rect,stroke,glow,ring,spring,mix,path,label,glass,ease,focus}=K
  const controls=[...root.querySelectorAll('[data-key]')]
  let s,reduced
  function sync(){
   for(const el of controls){
    const val=s[el.dataset.key]
    if(el.dataset.set!=null)el.setAttribute('aria-pressed',String(+el.dataset.set===val))
    else {el.value=val; el.nextElementSibling.textContent=val}
   }
  }
  function reset(){s={...initial};sync()}
  function bind(cue){
   for(const el of controls){
    const {key,set}=el.dataset
    el[set==null?'oninput':'onclick']=()=>{
     s[key]=+((set??el.value))
     sync();cue(0)
    }
   }
  }
  function badge(x,y,w,txt,c=C,size=15,h=28){
   rect(x-w/2,y-h/2,w,h,'#081422',7)
   rect(x-w/2,y-h/2,w,h,c+'18',7);stroke(c+'80',1)
   label(txt,x,y,c,size)
  }
  function dot(p,name,c=C,r=22,progress=1){
   const [x,y]=p,z=r*(reduced?1:.86+.14*spring(progress))
   glow(x,y,z*2,c,.24)
   g.beginPath();g.arc(x,y,z,0,Math.PI*2);g.fillStyle='#0a182a';g.fill()
   ring(x,y,z,c,2)
   label(name,x,y,c,Math.min(19,z*.85))
  }
  function line(a,b,c=L,w=2){
   g.beginPath();g.moveTo(...a);g.lineTo(...b);stroke(c,w)
  }
  function arrow(a,b,c=C,u=-1){
   line(a,b,c,2.1)
   const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
   g.save();g.translate(b[0]-dx*30/d,b[1]-dy*30/d);g.rotate(Math.atan2(dy,dx))
   g.beginPath();g.moveTo(6,0);g.lineTo(-5,-6);g.lineTo(-5,6);g.closePath();g.fillStyle=c;g.fill();g.restore()
   if(u>=0&&u<=1.32)path(...a,...b,c,u)
  }
  function sweep(dt,lab){
   if(reduced||dt<0||dt>1.1)return
   if(lab)K.alarm(dt)
   else{const x=800*ease(dt);glow(x,220,230,R,.32*(1-dt/1.1));rect(x,0,3,440,R+'9f',0)}
  }
  function draw(t,lab,less){
   reduced=less
   K.bg(352,154,C)
   g.save()
   const [title,meta,msg,c=C]=paint(U,lab?s:initial,t,lab,less)
   g.restore()
   rect(23,19,4,20,c,2)
   label(title,39,30,W,19,'left');label(meta,776,30,c,16,'right')
   glass(18,383,764,43,c,.7,11);label(msg,400,405,c,16)
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  const U={...K,badge,dot,line,arrow,sweep}
  reset()
  return {draw,reset,take:reset,bind,start:()=>0,marks:()=>marks(s),duration:()=>marks(s).at(-1)}
 }
 factory.controls=()=>html
 NightLab.register(key,factory)
}

const fmt=n=>n>=16?'∞':n
const A='ABCD'
const phase=(t,lab)=>lab?t:t/3
function vectors(fail){
 const table=seq(4,i=>seq(4,j=>({d:i===j?0:16,h:'·'})))
 const links=[['A','B',1],['B','C',2],['C','D',1],['A','D',7],['A','C',5]]
 if(fail)links.splice(1,1)
 for(const [a,b,d] of links){
  table[A.indexOf(a)][A.indexOf(b)]={d,h:b}
  table[A.indexOf(b)][A.indexOf(a)]={d,h:a}
 }
 const snapshots=[table]
 // Read only the previous round. In-place relaxation would leak news too early.
 for(let k=0;k<4;k++){
  const prev=snapshots.at(-1)
  snapshots.push(prev.map((row,i)=>row.map((old,j)=>{
   let result=old
   for(let v=0;v<4;v++){
    const d=table[i][v].d+prev[v][j].d
    if(d<result.d)result={d,h:A[v]}
   }
   return result
  })))
 }
 return {links,snapshots}
}
const runs=[vectors(false),vectors(true)]
install('cn_dv_converge',btn('fail',0,'完整拓扑')+btn('fail',1,'移除 B–C 后重算',true)+
 seq(4,i=>btn('src',i,'追踪 '+A[i])).join(''),{fail:0,src:0},
 ({label,badge,path,glass,line,dot,focus,sweep,ripple,C,Y,R,W,M},s,t,lab)=>{
 const u=phase(t,lab),src=s.src
 const i=Math.floor(u/2)
 const round=u>=5?3:i,part=u>=5?u-5:u%2-1
 const {links,snapshots}=runs[s.fail],tab=snapshots[round]
 const P={A:[68,112],B:[280,112],C:[280,292],D:[68,292]}
 const go=part>=0&&part<=1
 if(s.fail){line(P.B,P.C,R+'88');badge(280,202,34,'×',R);sweep(t,lab)}
 for(const [a,b,w] of links){
  const p=P[a],q=P[b]
  line(p,q,M+'88')
  if(go){path(...p,...q,C,part*1.4,-28);path(...q,...p,Y,part*1.4,28)}
  badge((p[0]+q[0])/2,(p[1]+q[1])/2,32,w,M,14,24)
 }
 for(const [a,p] of Object.entries(P))dot(p,a,a===A[src]?Y:C,23,u)
 label(go?'邻居同时交换旧表':'每格  距离 / 下一跳',175,348,W,15)
 glass(339,62,437,296,C,.55)
 label('源 ＼ 目的',398,92,M,14)
 for(let j=0;j<4;j++){
  const y=141+54*j
  label(A[j],387,y,j===src?Y:C,19)
  label(A[j],469+j*82,92,C,17)
  tab[j].forEach(({d,h},k)=>{
   const change=round>0&&d!==snapshots[round-1][j][k].d
   const x=469+82*k
   badge(x,y,70,fmt(d)+' / '+h,change?Y:j===k?dim:W,15,34)
   if(change)ripple(x,y,Y,u-round*2)
  })
 }
 focus(559,141+54*src,415,49,1,Y)
 const row=tab[src].map(({d})=>fmt(d)).join('   ')
 return ['距离向量   /   同步轮次','第 '+round+' 轮   ·   '+(round===3?'无改进':'直连成本 + 邻居距离'),
   A[src]+' 的距离向量   [ '+row+' ]      '+(round===3?'稳定，继续通告也不再改变':'金色格标出本轮缩短的距离'),s.fail?R:C]
 })

// One delivery at a time. Infinite announcements invalidate a route learned
// via that neighbor, even though they are not improvements.
const unit={A:[71,154],B:[266,154],C:[466,154]}
function trio(K,cut,b,c,from,u,tag,tint){
 const {line,dot,label,C,Y,R,M,path,badge}=K
 const P=unit
 line(P.A,P.B,cut?R+'75':M);line(P.B,P.C,M)
 badge(167,154,40,cut?'×':tag,cut?R:M)
 badge(366,154,35,1,M)
 const a=from?'C':'B',z=from?'B':'C'
 if(u>=0)path(...P[a],...P[z],tint,u*1.2,-47)
 for(const [id,p] of Object.entries(P)){
  dot(p,id,id==='A'?C:tint,22,u)
  label('d = '+fmt(id==='A'?0:id==='B'?b:c),p[0],p[1]+51,id==='A'?C:tint,17)
 }
}
function graph(K,events,idx,max){
 const {rect,label,line,Y,C,R,M,path}=K
 const x=i=>87+i*676/(events.length-1),y=n=>340-93*n/max
 for(const n of [0,max/2,max]){
  line([82,y(n)],[766,y(n)],M+'3a',1)
  label(n,51,y(n),M,13)
 }
 for(let j=0;j<=idx;j++)for(let q=0;q<2;q++){
  const c=q?C:Y
  const p=[x(j),y(events[j][q])]
  if(j)line([x(j-1),y(events[j-1][q])],p,c,2.2)
  rect(p[0]-3,p[1]-3,6,6,c,3)
 }
 label('B',105,363,Y,15);label('C',166,363,C,15)
 label('事件序号 '+idx,743,363,M,14,'right')
}
const countSeq=[[1,2]]
for(let j=0;j<15;j++){
 const [b,c]=countSeq.at(-1)
 countSeq.push(j%2?[b,Math.min(16,b+1)]:[Math.min(16,c+1),c])
}
install('cn_count_infinity',btn('cut',0,'恢复 A–B')+btn('cut',1,'断开 A–B',true),{cut:1},
 (K,s,t,lab)=>{
 const {Y,M,C,W,R,glass,label,sweep,focus,badge}=K
 const tick=lab?t-1:t<6?t/3-2:t<9?(t-6)/3:1+(t-9)*14/8
 const cut=lab?!!s.cut:t>=3
 const j=cut?Math.max(0,Math.min(15,Math.floor(tick))):0
 const [b,c]=countSeq[j],u=!cut||tick<0||j>=15?-1:tick-j
 const tint=cut&&j<15?R:C
 // The chart keeps the last pre-failure quote, while B's live route is withdrawn.
 trio(K,cut,cut&&!j?16:b,c,j%2===0,u,1,tint)
 glass(535,68,240,150,tint,.6)
 label('到 A 的下一跳',655,92,W,16)
 label('B → '+(!cut?'A':!j||b===16?'失效':'C'),655,128,Y,17)
 label('C → '+(c===16?'失效':'B'),655,158,C,17)
 label(!cut?'稳定':!j?'撤回滞后':j===15?'不可达':j===14?'传播 ∞':'相互依赖',655,193,tint,16)
 graph(K,countSeq,j,16)
 if(cut){sweep(lab?t:t-3,lab);if(!j)focus(169,155,62,48,1,R)}
 if(cut&&!j)badge(266,91,132,'直连 1 → ∞',R,16)
 const text=!cut?'A–B 直连，B 报 1，C 经 B 报 2':tick<0?'B 已撤销直连；C 尚未收到撤回，仍报 2':
 j===15?'16 视作无穷，B 和 C 均撤销了去 A 的转发项':
 (j%2?'B 向 C':'C 向 B')+' 报 '+fmt(j%2?b:c)+'    接收方加 1 得 '+fmt(Math.min(16,(j%2?b:c)+1))
 return ['计数到无穷   /   目的地 A','RIP 式上限 16 = ∞',text,tint]
 },()=>seq(17,i=>i))

install('cn_poison_reverse',btn('n',2,'两台路由器')+btn('n',3,'三角拓扑')+
 btn('drop',1,'破坏 · C 漏收撤回',true)+btn('drop',0,'可靠送达'),{n:2,drop:0},
 ({C,Y,R,W,M,label,badge,line,path,dot,arrow,glass,focus,sweep},s,t,lab)=>{
 const tri=lab?s.n===3:t>=9,miss=lab?s.drop:1
 const tick=lab?t:tri?(t-9)/3:t/3
 const cut=lab?tick>=2:tri||tick>=2
 const rate=lab?tick-3:(tick-1)*3
 const j=tri&&cut&&miss?Math.min(5,Math.max(0,Math.floor(rate))):0
 const P={A:[72,185],B:[224,185],C:[422,tri?101:185],D:[422,280]}
 const d=cut?{B:16,C:miss?2:16,D:16}:{B:1,C:2,D:2}
 const next=cut?{B:'—',C:miss?'B':'—',D:'—'}:{B:'A',C:'B',D:'B'}
 const nodes=tri?'BCD':'BC',cycle='CDB'
 for(let i=0;i<j;i++){
  const to=cycle[(i+1)%3]
  d[to]=i+3;next[to]=cycle[i%3]
 }
 const bad=j>=2
 const c=bad?R:Y
 line(P.A,P.B,cut?R+'77':M)
 badge(148,185,40,cut?'×':'1',cut?R:M)
 line(P.C,P.B,M)
 if(tri){line(P.C,P.D,M);line(P.D,P.B,M)}
 if(cut&&miss)badge(312,tri?106:96,142,'C 漏收撤回',R)
 const tx=cycle[j%3],rx=cycle[(j+1)%3]
 if(tri&&rate>=0&&miss){
  path(...P[tx],...P[rx],c,(rate-j)*1.3,-18)
  if(bad)sweep(rate-2,lab)
 }else if(tick>=1||tri)path(...P.C,...P.B,Y,(tick%1)*1.28,48)
 for(const id of nodes)if(next[id]!=='—')arrow(P[id],P[next[id]],bad?R:C)
 for(const id of 'A'+nodes)dot(P[id],id,bad&&id!=='A'?R:C,22,tick)
 if(!tri&&tick>=1){
  badge(320,246,150,'C → B 报 ∞',Y)
  if(cut)focus(320,246,165,45,.85,Y)
 }
 glass(507,66,269,246,c,.56)
 label('节点    距 A    下一跳',642,95,W,16)
 Array.from(nodes,(v,i)=>{
  const y=139+i*45
  label(v,557,y,C,17);label(fmt(d[v]),632,y,Y,17);label(next[v],723,y,c,17)
 })
 label(bad?'转发环 B → D → C → B':tri&&miss&&cut?'有限报价绕到第三方':'不向下一跳报有限值',642,275,c,15)
 const summary=!cut?'C 从 B 学到距离 2，对 B 单独反向通告 ∞':!miss?'两侧都收到撤回，旧路径全部作废':
 !tri?'即使 C 保留旧距离 2，也不会让 B 相信绕经 C 可达':
 !j?'B 通知 D 失联，C 漏收撤回，仍可向 D 报 2':bad?'毒性逆转只限制直接回报，三台相互依赖，度量继续上涨':'D 选 C 后，仍可以把距离 3 通告给 B'
 label(tri&&miss&&cut?'通告顺序   C → D → B → C   /   每次 +1':'蓝色箭头为数据流向，金色光点为路由通告',400,349,c,16)
 return ['毒性逆转   /   按邻居定制报价',tri?'三角拓扑':'双节点回路测试',summary,c]
 },s=>seq(s.n===3?9:5,i=>i))

// B and C retain direct alternatives to A. One event processes one neighbor
// update. A local link change immediately causes B to re-evaluate its options.
function news(start,end){
 const a=[[start,start+1]]
 let b=Math.min(end,start+2),c=start+1
 a.push([b,c])
 for(let i=0;i<30;i++){
  const nb=Math.min(end,c+1),nc=Math.min(12,b+1)
  if(b===nb&&c===nc)break
  b=nb;c=nc
  a.push([b,c])
 }
 return a
}
install('cn_dv_async_link',btn('init',6,'初始 A–B = 6')+btn('init',1,'初始 A–B = 1')+
 slider('cost','新成本',1,15)+btn('cost',12,'破坏 · A–B 涨至 12',true)+btn('cost',1,'降至 1'),
 {init:6,cost:1},(K,s,t,lab)=>{
 const {C,Y,M,W,R,label,glass,arrow,line,dot,path,badge,sweep}=K
 const fast=lab?s.cost<=s.init:t<9
 const start=lab?s.init:fast?6:1,end=lab?s.cost:fast?1:12
 const rows=news(start,end),last=rows.length-1
 const tick=lab?t:fast?t/3:1+(t-9)*last/9
 const i=Math.min(last,Math.floor(tick)),v=tick-i
 const [b,c]=rows[i],cost=i?end:start
 const P={A:[102,87],B:[404,87],C:[250,207]},live=b<cost&&c<12
 const tint=live?R:C
 for(const e of ['AB','AC','BC'])line(P[e[0]],P[e[1]],M)
 arrow(P.B,b===cost?P.A:P.C,live?R:Y)
 arrow(P.C,c===12?P.A:P.B,live?R:C)
 if(i<last&&i>0)path(...P[i%2?'B':'C'],...P[i%2?'C':'B'],Y,v*1.3,-24)
 badge(252,87,52,cost,i&&cost>start?R:Y)
 badge(148,146,40,12,M);badge(350,146,40,1,M)
 for(const id in P)dot(P[id],id,id==='A'?C:tint,20,v)
 glass(505,61,264,157,tint,.56)
 label('到 A 的候选',635,84,W,16)
 label('B    '+b+'   经 '+(b===cost?'A':'C'),635,122,Y,17)
 label('C    '+c+'   经 '+(c===12?'A':'B'),635,153,C,17)
 label(i===last?'稳定':live?'相互依赖':'重新估价',635,191,tint,15)
 if(!fast)sweep(tick-1,lab)
 graph(K,rows,i,16)
 return ['异步更新   /   比较涨价与降价','A–B    '+start+' → '+end+'    ·    A–C 固定 12',
 !i?'旧表已稳定，准备修改 B 的直连成本':i===last?'稳定   ·   B 到 A 为 '+b+'，C 到 A 为 '+c+'   /   本地重算后又更新 '+(last-1)+' 次':
 live?'B 和 C 都把对方当捷径，下一条更新只能让估价继续升高':'取直连与邻居报价加一的最小值，再通知邻居',tint]
 },s=>seq(news(s.init,s.cost).length+1,i=>i))
})()
