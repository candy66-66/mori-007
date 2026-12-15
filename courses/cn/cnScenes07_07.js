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

install('cn_lsa_flood',btn('off',0,'序号去重')+btn('off',1,'破坏 · 撤掉序号与去重',true),
 {off:0},({line,label,glass,dot,path,badge,sweep,focus,ripple,C,Y,R,M,W},s,t,lab)=>{
 const u=lab?t:t/3,i=Math.min(5,Math.floor(u)),v=u-i
 const p={A:[60,213],B:[246,95],C:[246,318],D:[435,213]}
 const storm=s.off&&u>=2
 const edges=['AB','AC','BD','CD']
 const tone=storm?R:C
 const seen={A:true,B:u>=1.65,C:u>=1.65,D:u>=2.65}
 line(p.A,p.D,R+'78')
 for(const e of edges)line(p[e[0]],p[e[1]],M+'75')
 badge(245,213,102,'A–D 断开',R,15)
 const send=(id,start,color,delta=v)=>path(...p[id[0]],...p[id[1]],color,(delta-start)*1.8)
 if(i===1){send('AB',0,Y);send('AC',0,Y)}
 if(i===2){send('BD',0,Y);send('CD',.25,Y)}
 if(storm){
  for(const e of edges)for(let k=0;k<i;k++){
   const f=(u*1.8+k/i)%1
   path(...p[e[0]],...p[e[1]],R,f,-15)
   path(...p[e[1]],...p[e[0]],Y,f,15)
  }
  sweep(u-2,lab)
 }else{
  if(i===3){send('CD',-.75,Y);focus(435,213,82,82,.85,Y)}
  if(i===4){send('AB',0,R);focus(246,95,93,89,1,R)}
 }
 for(const [name,q] of Object.entries(p)){
  dot(q,name,storm?R:seen[name]?C:M,21,v)
  if(seen[name])ripple(...q,C,(u-(name==='A'?0:name==='D'?2.65:1.65))*3)
 }
 glass(499,65,278,287,tone,.56)
 label('源 A   /   本地数据库',638,91,W,17)
 ;['A','B','C','D'].forEach((id,j)=>{
  const y=135+j*46,old=!seen[id],color=storm?R:old?M:C
  label(id,533,y,color,18)
  badge(607,y,76,storm?'失控':old?'#41':'#42',color)
  label(storm?'重复转发':old?'旧状态':'已更新',708,y,color,15)
 })
 label(storm?'无抑制，重复副本绕环':i===3?'D   #42 = #42   拒收':i===4?'B   #41 < #42   丢弃':'仅绘制来自 A 的记录',638,319,storm||i===4?R:Y,15)
 return ['可靠洪泛   /   断链后同步','A 的链路记录   #41 → #42',storm?'失去新旧判定和重复抑制，副本反复转发；画面限制光点数量':
 ['A 发现链路失效，立即产生新版本','A 从仍可用的两个端口发出 #42','B、C 收到新版本后转交邻居 D','D 已装入首份 #42，后到的同号副本不再扩散','迟到的旧包不能覆盖更高版本的记录','四个节点认同 A 的邻接状态；确认与重传过程省略'][i],tone]
})

// Store each settled set independently so seeking backwards restores the heap.
const nodes='ABCDEF'
const initial={AB:2,AC:3,BC:2,BD:5,CD:1,CE:6,DE:1,DF:5,EF:2,cut:0}
function spf(s){
 const order=[],d={A:0,B:Infinity,C:Infinity,D:Infinity,E:Infinity,F:Infinity}
 const prev={},hop={}
 const edges=Object.keys(s).filter(e=>e!=='cut'&&(!s.cut||e!=='CD'))
 return seq(6,()=>{
  const pick=Array.from(nodes).filter(v=>!order.includes(v)).sort((a,b)=>d[a]-d[b])[0]
  order.push(pick)
  const changed=[]
  for(const e of edges)if(e.includes(pick)){
   const v=e.replace(pick,'')
   if(d[v]>d[pick]+s[e]){
    prev[v]=pick
    d[v]=d[pick]+s[e]
    hop[v]=hop[pick]??v
    changed.push(v)
   }
  }
  return {fixed:order.slice(),pick,changed,d:{...d},prev:{...prev},hop:{...hop}}
 })
}
install('cn_dijkstra_run',slider('AC','A–C',1,10)+slider('BD','B–D',1,10)+
 btn('cut',1,'破坏 · 移除 C–D',true)+btn('cut',0,'恢复 C–D'),initial,
 ({label,line,dot,badge,path,ripple,sweep,glass,focus,C,Y,M,W,R},s,t,lab)=>{
 const u=lab?t:t/3,i=Math.min(5,Math.floor(u)),v=u-i
 const {fixed,pick,changed,d,prev,hop}=spf(s)[i]
 const P={A:[60,160],B:[198,89],C:[198,218],D:[348,89],E:[348,218],F:[480,160]}
 const done=x=>fixed.includes(x)
 for(const e in s)if(e!=='cut'){
  const [a,b]=e,p=P[a],q=P[b]
  const back=prev[a]===b?a:prev[b]===a?b:null
  const active=back&&changed.includes(back)
  const color=s.cut&&e==='CD'?R:back&&done(back)?C:back?Y:dim
  line(p,q,color,active?3:2)
  if(active)path(...P[pick],...P[back],Y,v*1.8)
  badge((p[0]+q[0])/2,(p[1]+q[1])/2,29,s.cut&&e==='CD'?'×':s[e],color,14,22)
 }
 for(const [id,p] of Object.entries(P)){
  dot(p,id,done(id)?C:Y,21,id===pick?v*2:1)
  if(id===pick)ripple(...p,Y,v)
 }
 glass(520,57,258,308,C,.5)
 label('节点     d      前驱   已定',648,83,W,15)
 Array.from(nodes,(x,j)=>{
  const y=122+j*43,c=done(x)?C:Y
  label(x,551,y,c,17);label(isFinite(d[x])?d[x]:'∞',612,y,c,17)
  label(prev[x]??'—',683,y,c,17);label(done(x)?'✓':'·',749,y,c,17)
  if(x===pick)focus(649,y,237,39,.65,Y)
 })
 label('A 的转发表   /   目的 → 首跳',31,270,M,16,'left')
 Array.from('BCDEF',(id,j)=>badge(71+95*j,307,82,id+' → '+(done(id)?hop[id]:'·'),done(id)?C:dim,15))
 const queue=Array.from(nodes).filter(x=>!done(x)&&isFinite(d[x])).sort((a,b)=>d[a]-d[b])
 label('候选队列   '+(queue.map(x=>x+'('+d[x]+')').join('   ')||'已清空'),29,353,Y,15,'left')
 if(s.cut)sweep(t,lab)
 return ['Dijkstra   /   从 A 出发','已确定   { '+fixed.join('  ')+' }',
  '锁定 '+pick+'，距离 '+d[pick]+'   ·   '+(changed.length?'松弛后改进 '+changed.map(x=>x+' = '+d[x]).join('，'):i===5?'全部完成，去 F 经 '+hop.F+'，总成本 '+d.F:'没有更短的候选路径'),s.cut?R:C]
 })

install('cn_transient_loop',slider('delay','B 滞后跳数',0,6)+
 btn('stuck',1,'破坏 · 阻止 B 更新',true)+btn('stuck',0,'恢复传播'),{delay:3,stuck:0},
 ({dot,line,arrow,path,label,glass,badge,sweep,focus,ripple,C,Y,M,R,W},s,t,lab)=>{
 const u=lab?t:t/3
 const cut=u>=1,changed=u>=2
 // Keep a packet's trajectory, rather than teleporting it when B installs a route.
 const instant=lab?2+s.delay*.6:4
 const updated=!s.stuck&&u>=instant
 const p={A:[130,143],B:[399,143],Z:[670,143]}
 const d=updated?C:R
 const loop=changed&&!updated
 const trace=['A']
 let time=2
 while(time<10&&trace.at(-1)!=='Z'){
  const at=trace.at(-1)
  trace.push(at==='A'?'B':!s.stuck&&time+1e-6>=instant?'Z':'A')
  time+=.6
 }
 line(p.A,p.B,M);line(p.B,p.Z,M)
 path(...p.A,...p.Z,cut?R:C,cut?-1:u*1.5,-86)
 badge(399,61,118,cut?'A–Z 断链':'A–Z = 1',cut?R:C)
 badge(260,118,34,1,M);badge(536,118,34,4,M)
 if(changed)arrow([150,138],[378,138],loop?R:C)
 if(!updated)arrow([378,155],[150,155],loop?R:Y)
 else arrow(p.B,p.Z,C)
 if(changed){
  const k=(u-2)/.6
  trace.slice(1).forEach((to,i)=>{
   const v=k-i
   if(v>=0&&v<1.34)path(...p[trace[i]],...p[to],to==='Z'?C:Y,v,to==='A'?33:-26)
  })
  if(loop)sweep(u-2,lab)
  if(updated)ripple(...p.B,C,(u-instant)*1.4)
 }
 for(const [id,q] of Object.entries(p))dot(q,id,id==='Z'?C:loop?R:Y,22,u%1)
 for(const [x,id,next,ready] of [[214,'A',changed?'B':'Z',changed],[587,'B',updated?'Z':'A',updated]]){
  const c=ready?C:cut?R:M
  glass(x-167,204,334,98,c,.55)
  label(id+' 的表项     Z → '+next,x,232,W,18)
  label(ready?'新版本已安装':cut?'仍用旧表':'故障前稳定状态',x,272,c,16)
 }
 if(loop)focus(265,144,340,91,.7,R)
 const n=Math.max(1,Math.floor((u-2)/.6)+1)
 label(changed?'转发轨迹    '+trace.slice(0,n).join(' → '):'旧最短路径    B → A → Z',400,345,loop?R:Y,17)
 return ['瞬态微环   /   逐台安装转发表',!cut?'稳定':!changed?'故障检测':loop?'A 新表   /   B 旧表':'A、B 都已更新',
 !cut?'A 经直连到 Z，B 经 A 成本为 2，低于直连的 4':
 !changed?'A–Z 断开，A 重算到 Z 的最短路径，B 尚未更新':
 loop?'A 指 B，B 却指回 A，两张表分别来自不同版本的拓扑':
 'B 已改走直连，下一次到 B 即可前往 Z；A 经 B 的成本为 5',loop?R:C]
 },s=>[0,1,...seq(5+s.delay,i=>2+i*.6)])

install('cn_ospf_areas',btn('mode',0,'分区 + 汇总')+btn('mode',1,'不合并两个前缀')+
 btn('mode',2,'破坏 · 取消分区',true),{mode:0},
 ({glass,badge,label,dot,path,line,ripple,focus,sweep,C,W,Y,B,M,R},s,t,lab)=>{
 const u=lab?t:t/3,k=Math.min(5,Math.floor(u)),v=u-k
 const flat=s.mode===2,agg=!s.mode,color=flat?R:C
 const p={a:[79,134],b:[79,230],X:[268,181],r:[400,135],Y:[532,181],c:[722,134],d:[722,230]}
 if(flat){
  glass(24,64,752,208,R,.5)
  label('统一范围   /   区内链路变化传遍全图',400,88,R,17)
 }else{
  for(const [id,x,c] of [['1',145,C],['0',400,Y],['2',655,B]]){
   glass(x-123,64,246,208,c,.5)
   label('Area '+id+(id==='0'?'   骨干':''),x,88,c,17)
  }
 }
 const links=['ab','aX','bX','Xr','rY','Yc','Yd','cd']
 const stages=[1,1,2,4,4,5,5,5]
 for(const [j,e] of links.entries()){
  const [a,b]=e,x=p[a],y=p[b],when=stages[j]
  const c=j<3?C:flat?R:Y
  line(x,y,M+'6d')
  const tt=(u-when-(j===4?.41:0))*(j===3||j===4?2.3:1.4)
  if(tt>=0&&tt<1.32)path(...x,...y,c,tt)
 }
 for(const [id,q] of Object.entries(p)){
  const border=id==='X'||id==='Y'
  dot(q,border&&!flat?'ABR':id.toUpperCase(),flat&&k>=3?R:border?Y:C,border?25:17,v*3)
 }
 if(k===2&&!flat)focus(268,181,78,78,1,Y)
 if(k===1)ripple(...p.a,C,v)
 if(flat)sweep(u-3,lab)
 badge(150,304,235,'10.1.0.0/24',C)
 badge(150,343,235,'10.1.1.0/24',C)
 if(k>=3){
  label(flat?'同一范围':agg?'汇总':'分别发布',372,322,color,15)
  path(285,344,460,344,color,(u-3)*1.2)
  badge(615,321,290,flat?'全网邻接明细':agg?'10.1.0.0/23':'两份 /24 路由',flat?R:Y,16,44)
 }else label('明细拓扑保存在区域内部',533,323,M,16)
 return ['OSPF   /   分区与汇总',flat?'一个洪泛域':'相邻区域通过 ABR 交换可达信息',
 flat?'取消分区后，内部链路的更新也会传到远端节点':
 ['Area 0 连接两个非骨干区域，边界路由器同时参与相邻区域','Area 1 产生区内链路更新，邻居逐跳传播','区内拓扑通告止于边界，ABR 另行计算可达信息',
 agg?'配置合适的范围，将两个连续且对齐的 /24 汇总为 /23':'保留两个 /24，仍然只传可达性信息',
 '区域间可达信息经骨干到达另一台 ABR','Area 2 学到前缀及代价，无需取得 Area 1 的每条内部边'][k],color]
 })
})()
