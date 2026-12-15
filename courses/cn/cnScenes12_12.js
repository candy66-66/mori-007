// CS 168. Rendering is a pure function of the reader playhead and experiment settings.
;(()=>{
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const button=(key,name,hot=false)=>`<button type="button" class="${hot?'nFault':''}" data-act="${key}" aria-pressed="false">${name}</button>`
const choice=(key,title,items)=>`<label>${title}<select data-var="${key}">${items.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`
const knob=(key,title,lo,hi,step=1,unit='')=>`<label style="flex:1 1 218px">${title}<input type="range" min="${lo}" max="${hi}" step="${step}" data-var="${key}"><span data-unit="${unit}"></span></label>`
function install(name,html,defaults,change,render,duration=12){
 function factory(root,k){
  const {g,C,Y,R,W,B,M,L,bg,glass,label,rect,path,ripple,glow,clamp,ease,mix,spring,focus}=k
  const green='#75ebae',violet='#c0a6ff',ink='#061527'
  const cv=root.querySelector('canvas'),fields=[...root.querySelectorAll('[data-var]')],buttons=[...root.querySelectorAll('[data-act]')]
  let o,cue,clock,time,reduced
  function sync(){
   for(const e of fields){
    e.value=o[e.dataset.var]
    if(e.type==='range')e.nextElementSibling.textContent=e.value+e.nextElementSibling.dataset.unit
   }
   for(const b of buttons)b.setAttribute('aria-pressed',String(!!o[b.dataset.act]))
  }
  function reset(){o={...defaults};sync()}
  function apply(key){const start=change(o,key,clock())??0;sync();cue(start)}
  function bind(fn,get){
   cue=fn;clock=get
   for(const b of buttons)b.onclick=()=>apply(b.dataset.act)
   for(const e of fields)e.oninput=()=>{const key=e.dataset.var;o[key]=+e.value;apply(key)}
  }
  function line(x,y,X,Z,c=L,width=1){
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Z);k.stroke(c,width)
  }
  function top(a,b,c=C){
   bg(385,195,c)
   rect(21,18,4,22,c,2);label(a,37,29,W,19,'left')
   glow(767,29,16,c,.55);rect(764,26,6,6,c,3);label(b,751,29,c,17,'right')
   line(21,54,778,54,L)
  }
  function end(s,bad=false){
   const c=bad?R:C
   if(bad&&!reduced){
    const x=800*ease(time%1.65/1.65)
    glow(x,200,190,R,.25);rect(x,0,2,440,R+'77',0)
   }
   glass(17,382,766,45,c,.62,11);label(s,400,405,bad?R:W,16)
   return s
  }
  function beam(x,y,X,Z,c,p,bend=0){
   path(x,y,X,Z,c,p,bend)
   ripple(X,Z,c,(p-.98)*2.8)
  }
  function pop(v){return reduced?1:spring(clamp(v))}
  function box(x,y,w,h,key,value,c=C){
   glass(x-w/2,y-h/2,w,h,c,.62,11)
   label(key,x,y-h*.21,M,15);label(value,x,y+h*.18,c,17)
  }
  function fly(x,y,X,Z,c,p,s,w=67,bend=0){
   beam(x,y,X,Z,c,p,bend)
   if(p<0||p>1)return
   const f=ease(p),cx=mix(x,X,f),cy=mix(y,Z,f)+bend*Math.sin(f*Math.PI)
   rect(cx-w/2,cy-13,w,26,c,7);label(s,cx,cy,ink,14)
  }
  const palette={...k,green,violet,ink,top,end,line,beam,pop,box,fly}
  function draw(t,lab,less){
   time=t;reduced=less
   const z=lab?t/duration*6:t/3,n=Math.min(5,Math.floor(z)),u=z-n
   const msg=render({...palette,t,lab,less,z,n,u},o)
   if(lab&&cv.getAttribute('aria-label')!==msg)cv.setAttribute('aria-label',msg)
   return msg
  }
  reset()
  return {draw,reset,bind,take:reset,start:()=>0,duration:()=>duration,marks:()=>seq(7,i=>i*duration/6)}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

install('cn_tcp_seq_ack',knob('len','首段长度',20,80,5,' B')+button('fault','故障 · 丢失首段',true)+button('normal','正常到达'),
 {len:40,fault:false,normal:true},(o,key)=>{
  if(key==='fault'||key==='normal'){o.fault=key==='fault';o.normal=!o.fault}
 },({top,end,box,beam,fly,pop,lab,t,n,u,z,rect,glass,label,glow,focus,line,clamp,ease,C,Y,B,M,L,R,green,W,ink},o)=>{
  const len=lab?o.len:40,lost=lab?o.fault:n>=4
  const v=lab?z:lost?(z-4)*3:z*1.5
  const first=lost?v>=4.55:v>=1.24,second=v>=2.86
  const ack=!first?100:second?200:100+len
  const gap=lost&&!first&&second
  const x=i=>64+6.72*i
  top('TCP   /   连续 100 字节',lost?'首段 '+(first?'已补齐':'丢失'):'顺序抵达',lost&&!first?R:C)
  glass(20,70,760,102,B,.6)
  label('发送端 · 第一个字节 100',40,91,M,15,'left')
  ;[0,len].forEach((off,i)=>{
   const length=i?100-len:len,X=x(off),w=length*6.72,c=i?Y:C
   rect(X,112,w-2,40,c+'33',6)
   label('Seq '+(100+off)+'  ·  '+length+' B',X+w/2,132,c,w<160?13:16)
  })
  const active=v<1.55?0:v<3.5?1:lost?0:-1
  if(active>=0){
   const X=x(active?(100+len)/2:len/2),p=v<1.55?v/1.24:v<3.5?(v-1.55)/1.31:(v-3.5)/1.05
   const bad=lost&&v<1.55
   fly(X,155,X,bad?210:268,bad?R:active?Y:C,bad?p*1.7:p,bad?'×':active?'第 2 段':v>=3.5?'重传':'第 1 段',78)
   if(bad&&p>.6)label('×',X,210,R,26)
  }
  if(v>=1.24&&!lost||second){
   const p=lost&&v>=4.55?(v-4.55)*.92:second?(v-2.86)*1.22:(v-1.24)*2.4
   const X=active===0?685:96
   fly(X,262,X,154,gap?Y:green,p,'ACK '+ack,93)
  }
  label(gap?'缓存后段，前缀仍为空':first&&second?'100 字节连续可交付':first?'连续前缀 '+len+' B':'等待首字节',400,211,W,16)
  glass(20,253,760,116,C,.5)
  for(let j=0;j<100;j++){
   const got=j<len?first:second,c=j<len?C:Y
   rect(x(j),281,5.6,27,got?c:lost&&j<len?R+'4f':L,1)
  }
  ;[0,len,100].forEach(j=>{
   line(x(j),270,x(j),314,M,1)
   label(100+j,x(j),324,M,14)
  })
  const a=x(ack-100),col=gap?R:green
  rect(a-2,267,4,45,col,1);glow(a,287,27,col,.42)
  label('Ack = '+ack,400,351,col,18+2*pop(u*3))
  return end(gap?'首段缺失，后段暂存。累计确认停在 100':first&&second?'已收齐 [100, 200)，下一期望字节是 200':first?'首段末字节 '+(99+len)+'，下一期望字节 '+ack:lost?'首次传输有空洞，不能越过缺口累计确认':'Seq 指向段首字节，色带长度表示数据字节数',gap)
 })

const connect=[
 ['SYN    Seq 99',0,'SYN_SENT','LISTEN','SYN_SENT','SYN_RCVD'],
 ['SYN + ACK    Seq 499   Ack 100',1,'SYN_SENT','SYN_RCVD','SYN_SENT','SYN_RCVD'],
 ['ACK    Seq 100   Ack 500',0,'ESTABLISHED','SYN_RCVD','ESTABLISHED','ESTABLISHED']
]
const close=[
 ['FIN + ACK    Seq 100   Ack 500',0,'FIN_WAIT_1','ESTABLISHED','FIN_WAIT_1','CLOSE_WAIT'],
 ['ACK    Seq 500   Ack 101',1,'FIN_WAIT_1','CLOSE_WAIT','FIN_WAIT_2','CLOSE_WAIT'],
 ['FIN + ACK    Seq 500   Ack 101',1,'FIN_WAIT_2','LAST_ACK','TIME_WAIT','LAST_ACK'],
 ['ACK    Seq 101   Ack 501',0,'TIME_WAIT','LAST_ACK','TIME_WAIT','CLOSED']
]
install('cn_tcp_handshake',button('open','三次握手')+button('close','四次挥手')+button('fault','故障 · 两次握手遇旧 SYN',true)+button('guard','三次握手遇旧 SYN'),
 {open:true},(o,key)=>{for(const k of ['open','close','fault','guard'])o[k]=k===key},
 ({top,end,box,beam,line,label,rect,glow,focus,glass,lab,z,n,C,Y,R,M,L,W,green,ink,mix,ease},o)=>{
  const closing=lab?o.close:n>=3,ghost=lab&&(o.fault||o.guard)
  const steps=closing?close:ghost?[
   ['旧 SYN    Seq 99',0,'CLOSED','LISTEN','CLOSED','SYN_RCVD'],
   ['SYN + ACK    Seq 499   Ack 100',1,'CLOSED',o.fault?'ESTABLISHED':'SYN_RCVD','CLOSED',o.fault?'ESTABLISHED':'SYN_RCVD'],
   [o.fault?'没有活跃的客户端':'未收到最终 ACK，等待超时',0,'CLOSED',o.fault?'ESTABLISHED':'SYN_RCVD','CLOSED',o.fault?'ESTABLISHED':'LISTEN']
  ]:connect
  const pos=lab?z*steps.length/6:!closing?z:z<4?(z-3)*2:z-2
  const idx=Math.min(steps.length-1,Math.floor(pos)),v=pos-idx,a=steps[idx]
  const client=a[v>=.73?4:2],server=a[v>=.73?5:3]
  const bad=ghost&&o.fault&&idx>0
  top(closing?'主动关闭   /   无载荷示例':ghost?'延迟旧 SYN   /   忽略复位':'建立连接   /   ISN 99 与 499',
      ghost?o.fault?'缺失最后确认':'要求最终 ACK':closing?'四次挥手':'三次握手',bad?R:C)
  box(143,101,235,75,'客户端',client,C)
  box(657,101,235,75,'服务端',server,bad?R:Y)
  line(144,139,144,361,L,2);line(656,139,656,361,L,2)
  label('时间 ↓',51,250,M,15)
  for(let i=0;i<=idx;i++){
   const [name,right]=steps[i],X=right?656:144,XX=800-X
   const y=162+i*(closing?55:72),p=i===idx?v/.73:1.5,c=bad&&i>0?R:right?Y:C
   if(ghost&&i===2){label(name,400,y+16,bad?R:green,17);continue}
   beam(X,y,XX,y+31,c,p)
   const arrive=ease(p)
   rect(mix(X,XX,arrive)-4,y+31*arrive-4,8,8,c,4)
   rect(246,y+2,308,26,ink,6)
   label(name,400,y+15,i===idx?W:M,15)
  }
  if(bad)focus(657,101,243,80,.8,R)
  return end(bad?'错误提前进入 ESTABLISHED，客户端却没有这条连接':
   ghost?'等不到最后确认，半连接超时后可释放。此例假设未收到 RST':
   closing?idx===3?'最后确认后主动关闭端等 2MSL，可再次确认迟到的 FIN':
   idx===2?'服务端发出 FIN，客户端接收后进入 TIME_WAIT':'客户端先关闭发送方向，服务端仍能发送数据':
   idx===2?'最后确认抵达后，两端都已验证对方的初始序号':'每个 SYN 消耗一个序号，纯 ACK 不占用序号',bad)
 })

const samples=[100,104,96,102,170,190,175,162,143,123,110,98]
function estimates(trace){
 let mean=0,dev=0,rto=0
 return trace.map((r,i)=>{
  const prior=rto
  dev=i ? .75*dev+.25*Math.abs(r-mean):r/2
  mean=i ? .875*mean+.125*r:r
  rto=mean+4*dev
  return {r,mean,dev,rto,prior}
 })
}
install('cn_rtt_rto',knob('jitter','突增幅度',0,140,10,' ms')+button('fault','故障 · 固定 RTO 80 ms',true)+button('auto','恢复动态 RTO'),
 {jitter:90,auto:true},(o,key)=>{
  if(key==='fault'||key==='auto'){o.fault=key==='fault';o.auto=!o.fault}
 },({top,end,metric,box,label,line,g,rect,ring,glow,path,focus,lab,n,z,C,B,R,Y,W,M,L,green,clamp},o)=>{
  const bad=lab?o.fault:n===5
  const data=estimates(samples.map((x,i)=>i<4||!lab?x:Math.round(100+(x-100)*o.jitter/90)))
  const time=lab?z*2:bad?(z-5)*12:z<3?z*2:6+(z-3)*3
  const current=Math.min(11,Math.floor(time))
  const cap=Math.max(350,50*Math.ceil(Math.max(...data.map(x=>x.rto))/50))
  const X=i=>66+45*i,H=x=>330-x*246/cap
  const misses=data.filter((d,i)=>i<=current&&d.r>(bad?80:d.prior||Infinity)).length
  top('RTT   /   毫秒',bad?'固定 80 ms':'SRTT + 4 × DevRTT',bad?R:C)
  for(let i=0;i<=cap;i+=50){
   line(60,H(i),568,H(i),L)
   if(cap<=400||i%100===0)label(i,47,H(i),M,12,'right')
  }
  for(let i=0;i<12;i++)label(i+1,X(i),346,M,13)
  const x=X(Math.min(11,time))
  rect(x,75,1,256,M+'aa',0)
  const trace=(fn,c)=>{
   for(let i=0;i<=current;i++){
    const a=fn(data[i])
    if(i<11){
     const f=clamp(time-i),b=fn(data[i+1])
     line(X(i),H(a),X(i+f),H(a+(b-a)*f),c,2)
    }
    rect(X(i)-3,H(a)-3,6,6,c,3)
    if(i===current)glow(X(i),H(a),14,c,.56)
   }
  }
  trace(d=>d.r,C);trace(d=>d.mean,B);trace(d=>bad?80:d.rto,bad?R:Y)
  const d=data[current],fmt=x=>x.toFixed(1)
  ;[['RTT',d.r,C],['SRTT',fmt(d.mean),B],['DevRTT',fmt(d.dev),M],['RTO',bad?80:fmt(d.rto),bad?R:Y]].forEach(([key,val,c],i)=>box(678,99+i*76,201,66,key,val+' ms',c))
  for(let i=0;i<=current;i++)if(data[i].r>(bad?80:data[i].prior||Infinity))label('×',X(i),H(data[i].r)-13,R,18)
  label('样本序号    ·    超时判定用更新前的 RTO',313,368,M,14)
  return end(bad?'过早超时 '+misses+' 次，原段仍会抵达，额外重发增加负荷':
   '独立样本 '+(current+1)+'   ·   '+(current?'上一轮 RTO '+fmt(d.prior)+' ms':'初始化偏差为样本的一半')+'   ·   越线 '+misses+' 次',bad)
 })

function bufferRun(read,loss,disabled){
 let used=0,seen=12,missed=false
 return seq(9,i=>{
  const before=used,drain=Math.min(used,i<4?read:4)
  used-=drain
  const drop=loss&&i===4&&seen===0
  if(drop)missed=true
  const probe=missed&&!disabled&&i===6
  if(!missed||probe){seen=12-used;missed=false}
  const send=probe?0:Math.min(4,seen)
  used+=send
  if(send)seen=12-used
  return {before,drain,drop,probe,send,used,seen,missed}
 })
}
install('cn_flow_control',knob('read','应用读取',0,4,1,' KB/轮')+button('loss','故障 · 丢失开窗通知',true)+button('disabled','禁用探测',true)+button('enabled','启用探测')+button('fast','恢复快读'),
 {read:1,loss:false,enabled:true},(o,key)=>{
  if(key==='fast')Object.assign(o,{read:4,loss:false,disabled:false,enabled:true})
  if(key==='loss'||key==='disabled')Object.assign(o,{loss:true,read:1,disabled:key==='disabled',enabled:key!=='disabled'})
  if(key==='enabled'){o.disabled=false;o.enabled=true}
  if(key==='read'){o.loss=false;o.disabled=false;o.enabled=true}
 },({top,end,box,fly,line,label,glass,rect,glow,focus,mix,ease,lab,z,C,Y,R,M,W,L,B,green},o)=>{
  const read=lab?o.read:1,disable=lab&&o.disabled
  const frames=bufferRun(read,lab?o.loss:true,disable)
  const pos=z<3?z*4/3:z<4?4+(z-3)*2:z<5?6+z-4:7+(z-5)*2
  const i=Math.min(8,Math.floor(pos)),u=pos-i
  const {before,drain,drop,probe,send,used,seen,missed}=frames[i]
  const water=before-drain*ease(u*2)+send*ease((u-.46)*2.2)
  const tone=missed?R:used===12?Y:C
  top('流量控制   /   接收缓存 12 KB','第 '+(i+1)+' 轮   ·   应用读取上限 '+(i<4?read:4)+' KB',tone)
  box(128,123,211,97,'发送端记录的窗口',seen+' KB',missed?R:Y)
  box(670,123,213,97,'接收端实际空位',12-used+' KB',C)
  if(send)fly(235,106,565,106,C,u*1.1,'数据 '+send+' KB',112)
  if(probe)fly(235,106,565,106,Y,u*2.1,'零窗口探测',112)
  if(drop||probe||!missed)fly(565,151,drop?400:235,151,drop?R:Y,(u-.35)*1.6,'rwnd '+(12-used),93)
  if(drop)label('× 丢失',400,176,R,16)
  glass(21,195,758,165,tone,.65)
  label('本轮末占用  '+used+' / 12 KB',45,222,W,17,'left')
  label('本轮已读 '+drain+' KB   ·   发送 '+send+' KB',753,222,M,16,'right')
  for(let k=0;k<12;k++){
   rect(42+k*60,250,55,68,L,4)
   const h=68*Math.max(0,Math.min(1,water-k))
   if(h)rect(42+k*60,318-h,55,h,tone+'bd',4)
   label(k+1,69+k*60,284,W,15)
  }
  label(i<4?'阶段一  /  调节应用读取速度':'阶段二  /  应用恢复快读，每轮最多 4 KB',400,338,M,15)
  if(missed)focus(128,123,218,104,.68,R)
  return end(missed?disable?'窗口更新丢失，发送端仍以为没有空间，探测已禁用':'应用已腾出空间，发送端仍记着 0，等待坚持定时器':
   probe?'探测触发新的窗口通告，下一轮恢复发送':seen===0?'接收缓存已满，发送端暂停发送新数据':'每轮先读后收，普通新数据不超过接收端通告的余量',missed)
 })

})()
