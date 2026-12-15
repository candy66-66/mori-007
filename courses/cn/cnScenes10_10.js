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
     // Demonstrate the missing reply at B immediately. Other TTLs can still be probed.
     if(key==='mute'&&s.mute)s.ttl=2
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

const phase=(t,lab)=>lab?t:t/3
install('cn_ebgp_ibgp',btn('fault',0,'协议协同')+btn('fault',1,'破坏 · R 没收到 iBGP',true)+
 btn('fault',2,'破坏 · R 无到 E 的 IGP 路由',true)+slider('cost','R–E 代价',1,12),
 {fault:0,cost:9},({label,glass,dot,path,line,arrow,sweep,ripple,focus,badge,C,W,M,Y,R},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const p={R:[97,167],M:[291,229],E:[475,167],X:[704,167]}
 const first=s.cost<5?'E':'M',missing=s.fault===1,lost=s.fault===2
 const fail=s.fault&&k>=(missing?2:3),tone=fail?R:C
 glass(23,61,548,220,C,.5)
 glass(633,61,143,220,Y,.6)
 label('本 AS   /   物理链路',138,87,C,16)
 label('外部 AS',704,87,Y,16)
 line(p.R,p.E,M);line(p.E,p.M,M);line(p.M,p.R,M);line(p.X,p.E,Y)
 badge(285,167,44,s.cost,M)
 badge(172,210,36,2,M);badge(404,210,36,3,M)
 if(k<=1)path(...p.X,...p.E,Y,(u-.27)*.87)
 if(k===2){
  path(...p.E,...p.M,C,v*1.48,36)
  if(!missing)path(...p.E,...p.R,C,v*1.48,-57)
  else badge(290,115,134,'R 漏收',R)
 }
 if(k>=3&&!s.fault){
  const route=first==='E'?['R','E']:['R','M','E']
  if(k===5)route.push('X')
  for(let j=1;j<route.length;j++)arrow(p[route[j-1]],p[route[j]],k===5?col:C,v*(route.length-1)-j+1)
 }
 for(const [id,q] of Object.entries(p)){
  dot(q,id,id==='X'?Y:id==='R'&&fail?R:C,23,v*1.6)
 }
 if(k===1)ripple(...p.E,Y,v)
 if(k===4)focus(650,332,244,75,.9,tone)
 if(fail)sweep(u-(missing?2:3),lab)
 label('P 的起源',704,235,Y,15)
 label('eBGP',602,140,Y,14)
 const boxes=[
 ['iBGP   /   R 获悉',k<2?'等待通告':missing?'无候选':'P → E'],
 ['OSPF   /   R 到 E',k<3?'等待查询':lost?'不可达':'成本 '+Math.min(5,s.cost)+' 经 '+first],
 ['FIB   /   实际动作',k<4?'尚未安装':fail?'不装入':'P → '+first]]
 boxes.forEach(([title,data],j)=>{
  const x=142+j*258
  glass(x-115,294,230,72,tone,.46)
  label(title,x,314,M,14);label(data,x,343,tone,17)
 })
 return ['从外部可达到逐跳转发','目的前缀 P   /   边界 E 使用 next-hop-self',
  fail?missing?'R 缺前缀 P 的通告；即使知道怎样去 E，也不能凭空获得外部路由':
  'R 学到 P 的出口 E，却无法解析内部下一跳，本例没有其他候选':
  ['外部 X 向边界 E 通告 P，数据流方向与通告相反','跨域使用 eBGP，E 接收符合策略的候选','E 把下一跳设为自己，经 iBGP 会话分别告诉 M 和 R',
   'OSPF 比较直连 '+s.cost+' 与经 M 的 2 + 3，平局固定经 M',
   'BGP 指定出口 E，R 的转发表为 P 写入内部首跳 '+first,
   first==='E'?'数据走 R → E → X，IGP 已选中更近的直连':'数据走 R → M → E → X，各台设备各查一次表'][k],tone]
 })

install('cn_hot_potato',slider('west','西出口成本',1,15)+slider('east','东出口成本',1,15)+
 btn('policy',0,'外部属性打平')+btn('policy',1,'破坏对称 · 偏好西出口',true)+btn('policy',2,'破坏对称 · 偏好东出口',true),
 {west:3,east:8,policy:0},({label,glass,arrow,line,path,badge,dot,rect,focus,sweep,ripple,spring,C,Y,M,W,R},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const west=lab?s.west:k<3?3:11,east=s.east
 const near=west<=east?0:1,winner=s.policy?s.policy-1:near
 const center=[400,125],dst=[400,287],names=['西','东']
 const boundary=[[113,171],[687,171]]
 const detour=near!==winner,tone=detour?Y:C
 glass(22,65,756,167,C,.52)
 label('同一 AS    /    本地偏好相同时比较内部代价',400,85,M,15)
 for(let j=0;j<2;j++){
  const q=boundary[j],w=[west,east][j],c=j===winner?tone:dim
  line(center,q,M+'85');line(q,dst,M+'75')
  if(winner===j){
   arrow(center,q,c,v*2.15)
   arrow(q,dst,c,v*2.15-1)
   ripple(...q,c,(v-.48)*2)
  }
  dot(q,names[j],c,25,v*2)
  badge(j?542:258,146,63,'+'+w,j===winner?tone:M)
  label('偏好 '+(j===s.policy-1?'200':'100'),q[0],113,j===winner?tone:M,15)
  const x=j?470:57
  rect(x,336,270,10,'#233950',5)
  rect(x,336,270*w/15*(.95+.05*spring(v*2)),10,c,5)
  label(names[j]+'出口   IGP '+w,x+135,363,c,15)
 }
 dot(center,'R',C,23)
 dot(dst,'P',Y,22)
 label('外部前缀',400,326,Y,14)
 if(s.policy)sweep(t,lab)
 else if(k===2||k===4)focus(...boundary[winner],101,80,.7,tone)
 return ['热土豆路由   /   选择边界出口','当前出口   '+names[winner],
  s.policy?'先比较本地偏好，'+names[winner]+'出口 200 胜出'+(detour?'，即使内部代价更高':'，无需再比较内部距离'):
  west===east?'内部成本也相同，本模型用固定次序选西':
  '两条外部候选在前序规则上打平，选择 IGP 成本 '+Math.min(west,east)+' 的'+names[winner]+'出口',tone]
 })

// Network-order words for a 60-byte UDP datagram with no options.
// Never transmit probes; animate answers on the fixed symbolic path only.
function sum16(ttl){
 let sum=0x4500+60+4242+(ttl<<8)+17+0xc000+0x0201+0xc633+0x6402
 while(sum>>>16)sum=(sum&65535)+(sum>>>16)
 return (~sum)&65535
}
install('cn_ip_header_ttl',seq(4,i=>btn('ttl',i+1,'TTL = '+(i+1))).join('')+
 btn('mute',1,'破坏 · TTL 2 时 B 不回 ICMP',true)+btn('mute',0,'允许回信'),
 {ttl:1,mute:0},({badge,rect,label,path,line,dot,hex,focus,sweep,ripple,C,Y,M,R,W},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const n=lab?s.ttl:Math.max(0,k-1),progress=lab?u/6:v
 const x=j=>80+160*j
 const silent=s.mute&&n===2
 const hops=Math.min(n,Math.floor(progress*1.75*n))
 const remaining=Math.max(1,n-hops),expired=n>0&&n<4&&hops===n
 const ttl=n?remaining:64,bracket=expired?R:Y
 label('0',32,59,M,12);label('15',393,59,M,12);label('31',764,59,M,12)
 function field(row,offset,w,text,c=C){
  const left=32+offset*23,y=84+31*row
  rect(left,y-14,w*23-2,28,c+'20',4)
  label(text,left+w*11.5-1,y,c,14)
 }
 field(0,0,4,'版本 4')
 field(0,4,4,'IHL 5')
 field(0,8,8,'DSCP / ECN   0')
 field(0,16,16,'总长   60 B')
 field(1,0,16,'Identification   4242')
 field(1,16,3,'000')
 field(1,19,13,'片偏移   0')
 field(2,0,8,'TTL   '+ttl,bracket)
 field(2,8,8,'UDP   17')
 field(2,16,16,'首部校验和   '+hex(sum16(ttl)),Y)
 field(3,0,32,'源地址   192.0.2.1',M)
 field(4,0,32,'目的地址   198.51.100.2',M)
 if(k===0&&!lab)focus(400,146,749,163,.86,C)
 const tone=silent?R:n===4?col:C
 for(let j=0;j<4;j++){
  line([x(j),302],[x(j+1),302],dim)
  if(j<n)path(x(j),302,x(j+1),302,C,progress*1.75*n-j)
 }
 if(n&&progress>.58&&!silent){
  path(x(n),302,x(0),302,n===4?col:Y,(progress-.58)*2.65,47)
  ripple(x(n),302,n===4?col:Y,(progress-.58)*3)
 }
 Array.from('SABCT',(name,j)=>{
  const reached=j>0&&j<=hops
  dot([x(j),302],name,reached?(j===n?bracket:C):M,18,progress*2)
  if(reached)label(j===4?'终点':n-j+1+' → '+(n-j),x(j),265,j===n?bracket:M,14)
 })
 if(silent&&expired)sweep((progress-.58)*4,lab)
 label(!n?'固定示例路径    /    每次发送全新的探测包':
  !expired&&hops<n?'探测中   ·   TTL 逐跳递减':
  silent?'*    B 未回信，超时不能证明链路中断':
  n===4?'终点 T 回应，示例路径结束':'路由器 '+'ABC'[n-1]+' 丢弃原包，返回 ICMP Time Exceeded',400,365,tone,15)
 return ['IPv4 首部   /   探测路径',n?'初始 TTL '+n+'   ·   表内为转发前的首部':'5 行 × 32 bit = 20 B',
  n===0?'IHL 以四字节为单位，本包没有选项，载荷占 40 B':
  silent?'B 仍然会丢弃 TTL 耗尽的包，但可缺失响应；换 TTL 3 继续验证':
  n===4?'发第四个新包，三个中间节点各减 1，TTL 尚余 1 时送达终点':
  '第 '+n+' 个探测包在 '+'ABC'[n-1]+' 耗尽，只有继续转发的路由器需更新首部校验和',tone]
 })

install('cn_ip_frag',btn('mode',0,'完整交付')+btn('mode',1,'破坏 · 丢失第二片',true)+
 btn('mode',2,'破坏 · DF 禁分片',true)+btn('mode',3,'乱序到达'),
 {mode:0},({label,rect,path,badge,line,ripple,focus,sweep,mix,spring,glass,C,Y,R,W,M,B},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const colors=[C,Y,B],sizes=[1480,1480,1020],offset=[0,185,370]
 const missing=s.mode===1,df=s.mode===2
 const order=s.mode===3?[2,0,1]:[0,1,2]
 const bad=(missing&&k>=4)||(df&&k>=1)
 const tone=bad?R:C,scale=708/3980
 label('原始   20 B 首部 + 3980 B 载荷   /   ID 4242',400,72,W,16)
 rect(28,94,14,26,M,4)
 for(let j=0;j<3;j++){
  const x=48+offset[j]*8*scale,w=sizes[j]*scale
  rect(x,94,w-2,26,k<2||df?C:colors[j],4)
 }
 label('MTU 1500 B   /   DF '+Number(df),399,142,tone,15)
 if(df&&k>=1){
  glass(110,184,580,139,R,.85)
  label('4000 > 1500   ·   不允许拆分',400,218,R,22)
  label('路由器丢弃原包，通常返回需要分片的 ICMP 差错',400,260,W,17)
  label('由发送端调整后续报文大小',400,294,Y,15)
  sweep(u-1,lab)
 }else{
  for(let j=0;j<3;j++){
   const x=145+j*255,y=228,colr=missing&&j===1&&k>=4?R:colors[j]
   if(k>=1){
    glass(x-112,166,224,113,colr,.65)
    label('片 '+(j+1)+'   /   '+(sizes[j]+20)+' B',x,185,colr,16)
    label('载荷 '+sizes[j]+' B',x,211,M,15)
    label(k>=3?'MF '+(j<2?1:0)+'    Offset '+offset[j]:'每片另有 20 B 头',x,247,colr,15)
    if(k===2)path(48+(offset[j]*8+sizes[j]/2)*scale,120,x,166,colr,v*1.5)
   }
   if(k>=4){
    const start=48+offset[j]*8*scale,w=sizes[j]*scale
    const progress=(u-4)*3.4-order.indexOf(j)
    const skip=missing&&j===1
    rect(start,317,w-2,32,colr+'22',4)
    if(progress>0&&!skip){
     const pos=mix(279,317,spring(progress))
     path(x,279,start+w/2,317,colr,progress)
     rect(start,pos,w-2,32,colr+'94',4)
     if(progress>=1)ripple(start+w/2,332,colr,(progress-1)*2)
    }
    label(skip?'缺片 2':offset[j]*8+' – '+(offset[j]*8+sizes[j]-1),start+w/2,333,W,15)
   }
  }
  if(k===1)focus(400,222,752,127,.78,Y)
  if(k<4)label('非末片载荷上限   ⌊(1500 − 20) / 8⌋ × 8 = 1480 B',400,329,Y,16)
  if(missing&&k>=4)sweep(u-4,lab)
 }
 return ['IPv4 分片   /   终点重组',df?'路径 MTU 不足':'偏移单位 8 B   ·   每片 ID 相同',
  df?'DF 置 1 时不允许中间路由器拆包，不能用三片绕过限制':
  bad?'缺少 1480–2959，超时后丢弃整组；IP 本身不负责重传':
  k>=4&&s.mode===3?'片 3、1、2 依次到达；终点按字节范围放置，不靠到达次序':
  ['4000 B 是总长度，原始数据只有 3980 B','每个新片都要携带自己的首部','三片总长合计 4040 B，多出两份首部','前两片还有后续，最后一片 MF = 0，起点 2960 ÷ 8 = 370','按源、目的、协议与 ID 分组，再按偏移放回载荷','范围连续且末端已知，终点恢复原始 4000 B 数据报'][k],tone]
 })
})()
