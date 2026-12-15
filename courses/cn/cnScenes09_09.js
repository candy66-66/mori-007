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
  let s,reduced,active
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
   reduced=less;active=lab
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

const phase=(t,lab)=>lab?t:t/3
const party=['客户','对等','上游'],name='CPU'
const routeButtons=party.map((w,i)=>btn('dest',i,w+' '+ name[i])).join('')

// All amounts denote a normalized settlement unit, not total business profit.
install('cn_as_economics',routeButtons+btn('down',1,'破坏 · 客户撤回',true)+btn('down',0,'恢复客户路由'),
 {dest:0,down:0},({label,dot,line,arrow,path,glass,badge,sweep,ripple,focus,C,Y,M,R,W,B},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const fail=lab?s.down:k===5,sel=lab?s.dest:[-1,0,1,2,0,1][k]
 const selected=sel===0&&fail?1:sel
 const p=[[257,319],[434,207],[257,94]],x=[257,207]
 const palette=[col,B,Y],tone=selected<0?C:palette[selected]
 if(fail)sweep(lab?t:t-15,lab)
 glass(499,63,278,301,tone,.6)
 label('同一前缀    /    出口账本',638,91,W,16)
 p.forEach((q,j)=>{
  const c=fail&&!j?R:palette[j],active=j===selected
  line(x,q,c+'70')
  if(active){
   arrow(x,q,c,v*1.4)
   if(j===0)path(q[0]-26,q[1],x[0]-26,x[1],col,v*1.4,-8)
   if(j===2)path(x[0]-26,x[1],q[0]-26,q[1],Y,v*1.4,-8)
  }
  dot(q,name[j],c,23,active?v*3:1)
  const xx=j===1?434:121,y=j===1?269:q[1]
  label(party[j],xx,y-12,c,17)
  label(fail&&!j?'已撤回':['C 付给 X','双方零结算','X 付给 U'][j],xx,y+15,M,14)
  const yy=146+j*55
  badge(565,yy,85,party[j],c)
  label(fail&&!j?'无候选':['+1 收入','0 结算','−1 成本'][j],682,yy,c,17)
  if(active)focus(636,yy,245,48,.91,c)
 })
 dot(x,'X',C,27)
 label('本地 AS',121,207,W,17)
 label(selected<0?'可点选三条路径':lab?'查看 X → '+name[selected]:'流量 X → '+name[selected],637,310,tone,16)
 label('策略首选   '+(fail?'P':'C'),637,337,M,14)
 return ['自治系统的账本','单边结算模型   /   数据流与付费方向可不同',
 fail?'C 的候选已撤回，P 优于 U，继续保持可达':
 selected<0?'三类邻居都可到达同一前缀，比较 X 的直接结算关系':
 ['发往客户，结算款从 C 流向 X；同前缀下通常优先','发往对等方，按双方零结算模型处理，仍有设备成本','使用上游提供的转接，X 向 U 支付费用'][selected],tone]
 },()=>seq(4,i=>i))

install('cn_valley_free',routeButtons+btn('leak',1,'破坏 · 把上游路由发给对等方',true)+btn('leak',0,'恢复导出过滤'),
 {dest:2,leak:0},({label,line,dot,arrow,focus,glass,badge,ripple,sweep,path,C,M,Y,W,R},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const breach=lab?s.leak:k===3||k===4
 const source=lab?breach?2:s.dest:Math.min(k,2)
 const data=breach&&(lab?u>=1:k===4),c=breach?R:C
 const xo=[251,203],inn=[80,203],out=[[429,103],[429,203],[429,303]]
 glass(505,63,272,299,c,.55)
 label('从谁学  /  向谁发',642,87,W,16)
 party.forEach((id,j)=>{
  label(id,606+62*j,129,M,14)
  label(id,542,175+48*j,M,14)
  party.forEach((_,a)=>{
   const illicit=breach&&j===2&&a===1,ok=j===0||a===0
   badge(606+62*a,175+48*j,50,illicit?'泄露':ok?'✓':'×',illicit?R:ok?col:dim)
  })
 })
 label('出站按邻居类别过滤',642,329,M,14)
 label('来源',80,143,M,15);label('其他邻居',429,62,M,14)
 label(party[source],80,255,Y,16)
 if(data){
  arrow(out[1],xo,R,v*2)
  arrow(xo,inn,R,v*2-1)
 }else arrow(inn,xo,Y,v*2.8)
 dot(inn,name[source],Y,23)
 out.forEach((p,j)=>{
  const allowed=!source||j===0,bad=breach&&j===1,color=bad?R:allowed?C:dim
  if(!data){
   if(allowed||bad)arrow(xo,p,color,(v-.26)*1.8)
   else {line(xo,p,dim);badge(349,(p[1]+203)/2,34,'×',R)}
  }else if(!bad)line(xo,p,dim)
  dot(p,name[j]+(j===source?'′':''),color,21,v)
  label(party[j],429,p[1]+38,color,14)
 })
 dot(xo,'X',C,24)
 focus(641,175+48*source,257,43,.89,c)
 if(breach)sweep(lab?t:t-9,lab)
 label(data?'数据 P → X → U    净结算 −1':'路由通告从左向右传播',218,352,c,16)
 return ['无谷导出模拟器',data?'数据流  /  与通告反向':'通告流  /  同类邻居以 ′ 区分',
 data?'P 不支付转接费，X 却要向 U 买转接，形成未约定的免费中转':
 breach?'泄露上游路由后，P 会把 X 当成可用的转接出口':
 source===0?'客户路由可以发给各类其他邻居，仍须通过防环等检查':
 '从'+party[source]+'学到的路由只导出给客户，禁止向其他对等方与上游转告',c]
 },()=>seq(4,i=>i))

install('cn_bgp_pathvec',btn('back',1,'路径绕回 AS1')+btn('back',0,'正常传播')+
 btn('ignore',1,'破坏 · 跳过本 AS 检查',true)+btn('ignore',0,'恢复防环'),
 {back:1,ignore:0},({label,dot,line,path,arrow,ripple,focus,glass,badge,sweep,C,Y,R,W,M},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const back=s.ignore||s.back,reject=back&&k>=4,wrong=reject&&s.ignore
 const P=[[108,186],[272,98],[435,186]]
 const tone=wrong?R:reject?Y:C
 const packet=k===5&&!wrong
 line(P[0],P[1],M);line(P[1],P[2],M)
 if(back)line(P[2],P[0],M+'66')
 if(k===1||k===2)arrow(P[k-1],P[k],C,v*1.3)
 if((k===3&&back)||reject&&!packet)arrow(P[2],P[0],reject?R:Y,v*1.3)
 if(packet){
  arrow(P[2],P[1],col,v*2.1)
  arrow(P[1],P[0],col,v*2.1-1)
 }
 if(wrong){sweep(u-4,lab);ripple(...P[0],R,v)}
 P.forEach((q,j)=>dot(q,'AS'+(j+1),j===0&&reject?R:C,26,v))
 label('起源 P',108,233,Y,15)
 glass(498,65,278,245,tone,.6)
 label('发出通告时的路径向量',638,92,W,16)
 for(let j=0;j<3;j++){
  const visible=j<=k&&(j!==2||back||k>=2)
  label('AS'+(j+1),541,141+54*j,M,15)
  badge(675,141+j*54,164,visible?['[ 1 ]','[ 2, 1 ]','[ 3, 2, 1 ]'][j]:'···',reject&&j===2?R:visible?C:dim)
 }
 if(reject)focus(676,249,178,43,.83,R)
 const members=k<2?[1]:k<3?[2,1]:[3,2,1]
 label('AS_PATH',103,281,M,14)
 members.forEach((id,j)=>badge(210+j*83,281,66,'AS'+id,id===1&&reject?R:Y))
 label(packet?'数据转发   AS3 → AS2 → AS1':wrong?'错误接收含自身的候选':reject?'AS1 ∈ [3, 2, 1]    拒绝该路径':back?'AS1 起源，通告每次在左端加入发送者编号':'只沿链状邻接传播，无回传',400,348,tone,17)
 return ['路径向量   /   单一目的前缀 P',packet?'数据平面':'控制平面',
 wrong?'错误候选进入后续选路，不能再依赖本 AS 检查阻止回环':
 packet?'原有合法路径继续可用，普通 IP 数据包并不携带 AS_PATH':
 !back&&k>=2?'AS3 收到路径 [2,1]，下一跳指向 AS2':
 ['AS1 宣告自己起源的前缀 P','AS2 收到 [1]，向外通告时在左侧加上 2','AS3 收到 [2,1]，向外通告时再加上 3','假设策略允许，通告 [3,2,1] 绕回 AS1','拒收含自己编号的候选；路径防环不保证策略收敛'][k],tone]
 })

// Offline, abstract prefixes only. The preference gadget runs in synchronous
// rounds. A two-edge path is eligible only if its neighbor advertised direct.
install('cn_bgp_hijack',btn('mode',0,'正常起源')+btn('mode',1,'破坏 · 子前缀误引',true)+
 btn('mode',2,'过滤未授权起源')+btn('mode',3,'Bad Gadget')+btn('mode',4,'让 A 优先直达'),
 {mode:0},({label,line,dot,arrow,path,glass,badge,sweep,ripple,focus,C,Y,R,W,M},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const mode=lab?s.mode:k===0?0:k<=2?1:3
 if(mode<=2){
  const invalid=mode===1,show=mode>0,c=invalid?R:C
  const P=[[81,202],[245,202],[430,117],[430,290]]
  line(P[1],P[2],dim);line(P[1],P[3],dim)
  arrow(P[0],P[1],c,v*2.3)
  arrow(P[1],P[invalid?3:2],c,v*2.3-1)
  P.forEach((p,j)=>dot(p,['源','X','L','F'][j],j===3?invalid?R:dim:C,22))
  label('合法起源',430,76,C,15)
  label('无权起源',430,331,R,15)
  label('发往 Q',81,246,W,15)
  label('P 内子段 Q',245,246,M,14)
  glass(509,63,267,280,c,.52)
  label('X 的可用转发项',643,99,W,17)
  badge(643,154,218,'P /22  →  L',C,17,42)
  badge(643,220,218,invalid?'Q /24  →  F':show?'Q 已过滤':'无子前缀',invalid?R:M,17,42)
  label(invalid?'Q 被吸入黑洞':'Q 仍可正常送达',643,288,c,16)
  if(invalid){
   sweep(lab?t:t-3,lab)
   focus(643,220,226,53,.85,R)
   ripple(...P[3],R,(v-.85)*6)
  }
  return ['抽象前缀   /   离线选择实验','Q ⊂ P   ·   只影响 Q 内目的地',
   !show?'P 的合法起源为 L，X 的路由覆盖其内部全部子段':invalid?
   'X 若接受无权起源的子段，最长匹配会误导 Q 流量；可用起源授权过滤降低风险':
   '拒绝未授权的子段路由，X 仍然保留覆盖 Q 的合法父前缀',c]
 }
 const round=lab?Math.min(5,k):k===3?0:k===4?1:2+Math.min(3,Math.floor(v*4))
 let choices=[false,false,false]
 for(let r=0;r<round;r++)choices=choices.map((_,j)=>!(mode===4&&!j)&&!choices[(j+1)%3])
 const stable=mode===4&&round>=2,c=stable?C:R
 const P=[[234,95],[420,315],[58,315]],D=[236,235]
 const ids='ABC'
 P.forEach((p,j)=>{
  line(p,D,M+'55');line(p,P[(j+1)%3],dim)
 })
 P.forEach((p,j)=>{
  const q=P[(j+1)%3]
  arrow(p,choices[j]?q:D,choices[j]?Y:C,v*1.3)
  dot(p,ids[j],choices[j]?Y:C,22,v)
 })
 dot(D,'D',C,22)
 glass(482,62,294,283,c,.58)
 label('本轮通告   /   各自选择',629,94,W,17)
 choices.forEach((b,j)=>{
  badge(630,148+j*52,228,ids[j]+' → '+(b?ids[(j+1)%3]+' → ':'')+'D',b?Y:C,16)
 })
 label(stable?'已稳定':'只接受指定邻居的直达报价',629,305,c,15)
 if(round>=2&&!stable)sweep(lab?t-2:t-15,lab)
 return ['Bad Gadget   /   同步更新','第 '+round+' 轮   ·   '+(stable?'稳定':'策略冲突'),
  mode===4?'A 坚持直达，C 可经 A，B 无法再经直达的 C，最终改用直达':
  !round?'三家初始直达 D，分别偏爱经 B、C、A 的两段路径':
  choices[0]?'上轮邻居全直达，本轮都绕行；下一轮不再满足两段偏好':
  '上轮邻居均已绕行，本轮只好恢复直达；下一轮又会改选',c]
 })
})()
