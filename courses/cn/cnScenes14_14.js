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

// Values on the Reno line are sampled at RTT boundaries. Fast recovery is
// displayed separately so +3 duplicate-ACK credits don't look like a new peak.
function reno(key,j){
 const list=[{w:1,h:8,mode:'慢启动'}]
 for(let i=1;i<=20;i++){
  const {w,h}=list[i-1]
  const event=key==='normal'?(i===8?'dup':i===13?'timeout':''):i===j?key:''
  const nextH=event?Math.max(2,Math.floor(w/2)):h
  const nextW=event==='timeout'?1:event==='dup'?nextH:w<h?Math.min(h,2*w):w+1
  list.push({w:nextW,h:nextH,event,mode:event==='dup'?'快速恢复':event==='timeout'?'超时 · 慢启动':nextW>=nextH?'拥塞避免':'慢启动'})
 }
 return list
}
const filmCuts=[0,1,3,7,8,12,14]
install('cn_tcp_reno_fsm',button('normal','正常锯齿')+button('dup','3 次重复 ACK')+button('timeout','故障 · 超时丢包',true),
 {normal:true,key:'normal',j:8},(o,key,t)=>{
  for(const k of ['dup','timeout','normal'])o[k]=key===k
  o.key=key
  if(key==='normal')return 0
  // Jump straight to an eligible loss if the plot is still empty.
  o.j=t<1?8:Math.min(15,Math.max(key==='dup'?4:1,Math.floor(t)+1))
  return o.j-1
 },({lab,t,n,u,C,Y,B,M,W,L,R,green,top,end,box,line,glass,rect,label,focus,glow,ripple,mix,ease,clamp},o)=>{
  const data=reno(lab?o.key:'normal',o.j)
  const pos=lab?t:mix(filmCuts[n],filmCuts[n+1],n===3?clamp(u*1.32):u)
  const i=Math.min(15,Math.floor(pos)),v=pos-i,a=data[i],b=data[i+1]
  const event=b.event&&v>.12?b.event:a.event
  const bad=event==='timeout',dup=event==='dup'
  const c=bad?R:dup?Y:C
  const phase=b.event&&v>.12?b.mode:a.mode
  top('TCP Reno   /   cwnd · MSS','RTT '+Math.floor(pos)+'    '+phase,c)
  glass(15,68,538,296,B,.5)
  const max=Math.max(16,...data.slice(0,17).map(x=>x.w)),X=k=>55+k*29.4,H=k=>321-k*219/max
  for(let d=0;d<=max;d+=4){
   line(X(0),H(d),X(16),H(d),L);label(d,45,H(d),M,13,'right')
  }
  for(let j=0;j<=16;j+=2)label(j,X(j),342,M,13)
  label('cwnd',93,86,C,15);label('ssthresh',197,86,Y,15)
  for(let j=0;j<=i;j++){
   const prev=data[j],next=data[j+1],p=j<i?1:ease(v)
   const x=X(j),xx=X(j+p),dest=H(mix(prev.w,next.w,p))
   line(x,H(prev.h),xx,H(prev.h),Y+'99',1.6)
   const color=next.event==='timeout'?R:next.event==='dup'?Y:C
   line(x,H(prev.w),xx,dest,color,2.6)
   rect(x-2,H(prev.w)-2,5,5,C,2)
   if(p===1&&prev.h!==next.h)line(xx,H(prev.h),xx,H(next.h),Y,1)
   if(j===i){glow(xx,dest,24,c,.62);rect(xx-4,dest-4,8,8,W,4);ripple(x,H(prev.w),c,v*1.8)}
  }
  const shown=v>.12&&b.event?b:v===1?b:a
  box(670,111,216,82,'当前窗口',shown.w+' MSS',c)
  box(670,211,216,82,'慢启动阈值',shown.h+' MSS',Y)
  box(670,312,216,82,'事件',dup?'暂增至 '+(shown.h+3)+'，再回 '+shown.h:bad?'cwnd → 1':phase,B)
  if(event)focus(670,310,226,95,.7,c)
  return end(bad?'超时，重置拥塞窗口，按新阈值重新慢启动':dup?'快速重传   ·   收到覆盖丢失段的新 ACK 后退出快速恢复':
   a.w<a.h?'每个确认新段的 ACK 加 1 MSS，约每 RTT 翻倍':'拥塞避免   ·   每 RTT 约增加 1 MSS，图中按整轮更新',bad)
 },16)

install('cn_bufferbloat_bbr',knob('queue','排队数据',0,6000,250,' KB')+button('full','故障 · 大缓存满载',true)+button('drain','回到 BDP'),
 {queue:6000,full:true},(o,key)=>{
  if(key==='full')o.queue=6000
  if(key==='drain')o.queue=0
  o.full=o.queue===6000
 },({lab,t,n,u,z,C,Y,B,R,L,M,W,green,top,end,box,rect,glass,label,glow,line,beam,clamp,ease,focus,pop},o)=>{
  const q=lab?o.queue:Math.round(6000*ease(z-1))
  const rate=100,delay=20+q*8/rate
  const bad=q>=4000
  top('Bufferbloat   /   瓶颈 100 Mbps','最小 RTT   20 ms',bad?R:C)
  for(let i=0;i<2;i++){
   const y=135+i*154,color=i?green:bad?R:Y
   const amount=i?0:q
   glass(17,y-69,766,145,color,.58)
   label(i?'BBR   ·   稳态模型':'丢包驱动   ·   持续送入',38,y-45,color,17,'left')
   label('在途 '+(250+amount)+' KB',413,y-45,W,16)
   const f=amount/6000
   line(42,y+5,570,y+5,L,5)
   beam(45,y+5,227,y+5,C,t*1.6%1.4)
   label('传播 250 KB',130,y+40,C,14)
   for(let j=0;j<24;j++){
    rect(234+j*13,y-12,11,33,L,3)
    if(j<24*f)rect(234+j*13,y-12,11*clamp(24*f-j),33,color,3)
   }
   label('排队 '+amount+' KB',389,y+40,M,15)
   rect(552,y-24,7,25,B,2);rect(552,y+10,7,25,B,2)
   beam(562,y+5,611,y+5,color,t*1.6%1.4)
   box(692,y,156,94,'100 Mbps', (i?20:delay)+' ms',color)
   if(i&&n>=3)focus(691,y,167,104,.72,green)
  }
  return end(n>=3&&!lab?'100 Mbps × 20 ms ÷ 8 = 250 KB，理想定速时额外队列接近 0':
   '上轨额外延迟 '+(delay-20)+' ms   ·   下轨按 BDP 稳态示意，省略探测波动',bad&&n<3)
 })

const peak=1000,factor=.7,constant=.4,K=Math.cbrt(peak*(1-factor)/constant)
install('cn_cubic_vs_reno',knob('rtt','RTT',20,240,10,' ms')+button('far','故障 · 拉长 RTT',true)+button('base','恢复 100 ms'),
 {rtt:100},(o,key)=>{
  if(key==='far')o.rtt=240
  if(key==='base')o.rtt=100
  o.far=o.rtt===240
 },({lab,t,u,n,z,C,B,Y,M,W,R,L,green,label,rect,glass,line,glow,focus,top,end,box,clamp,mix},o)=>{
  const rtt=lab?o.rtt:100,finish=500*rtt/1000,limit=Math.max(finish,K),bad=rtt>=200
  const elapsed=lab?limit*clamp(z/5.7):[0,0,5*u,5+(K-5)*u,K+(finish-K)*u,finish][n]
  const reno=t=>Math.min(peak,500+t*1000/rtt)
  const cubic=t=>t>=K?peak:constant*(t-K)**3+peak
  const prior=!lab&&!n
  top('回到前峰   /   1000 MSS','RTT  '+rtt+' ms    ·    '+elapsed.toFixed(1)+' s',bad?R:C)
  glass(18,68,512,302,B,.5)
  const X=v=>73+433*v/limit,H=w=>322-(w-400)*.35
  for(let i=400;i<=1000;i+=100){
   line(X(0),H(i),X(limit),H(i),i===1000?Y:L,1)
   label(i,63,H(i),M,13,'right')
  }
  for(let i=0;i<=5;i++)label(+(limit*i/5).toFixed(1)+'s',X(limit*i/5),346,M,13)
  label('仅比较恢复到 Wmax 的曲线',282,89,M,15)
  if(!prior){
   for(const [f,c] of [[reno,Y],[cubic,C]]){
    line(73,H(peak),73,H(f(0)),c,1.5)
    for(let j=1;j<=90;j++){
     const a=(j-1)/90*elapsed,b=j/90*elapsed
     line(X(a),H(f(a)),X(b),H(f(b)),c,2.4)
    }
    const x=X(elapsed),y=H(f(elapsed))
    rect(x-4,y-4,8,8,c,4);glow(x,y,25,c,.6)
   }
  }
  box(658,114,236,91,'Reno  ·  '+finish+' s',Math.round(prior?1000:reno(elapsed))+' MSS',Y)
  box(658,219,236,91,'CUBIC  ·  '+K.toFixed(2)+' s',Math.round(prior?1000:cubic(elapsed))+' MSS',C)
  box(658,322,236,87,'Reno 增长率',(1000/rtt).toFixed(1)+' MSS/s',bad?R:W)
  return end(prior?'同一峰值发生丢包，两种算法分别保留 50% 和 70%':
   '纯三次目标 W(t) = 0.4(t − K)³ + 1000，忽略友好区及实际 ACK 限制',bad)
 },15)

// Fixed sample stream keeps early marking reproducible when the timeline is dragged.
const draws=[.84,.63,.77,.61,.91,.03,.74,.27,.16,.86,.06,.67,.43,.24,.05,.84]
function simulate(mode){
 let q=16,avg=16,streams=[17,17,17],pending=[]
 return draws.map((draw,j)=>{
  const feedback=pending.filter(i=>i.at===j)
  feedback.forEach(({id})=>streams[id]=Math.ceil(streams[id]/2))
  avg=.5*avg+.5*q
  const prob=avg<40?0:avg>=80?1:.8*(avg-40)/40
  const signal=mode!=='tail'&&draw<prob
  const arrival=streams.reduce((a,b)=>a+b,0)
  const proposal=q+arrival-40-(mode==='red'&&signal?1:0)
  const overflow=proposal>100
  q=Math.max(0,Math.min(100,proposal))
  const selected=overflow?[0,1,2]:signal?[j%3]:[]
  for(const id of selected)if(!pending.some(e=>e.id===id&&e.at>j))pending.push({id,at:j+2})
  return {q,avg,overflow,signal,arrival,feedback,prob,selected}
 })
}
const queueModel={tail:simulate('tail'),red:simulate('red'),ecn:simulate('ecn')}
install('cn_ecn_red',button('tail','故障 · 尾部丢弃',true)+button('red','RED')+button('ecn','ECN'),
 {ecn:true,key:'ecn'},(o,key)=>{
  o.key=key
  for(const k of ['tail','red','ecn'])o[k]=k===key
 },({top,end,box,lab,n,u,t,z,C,Y,R,L,M,W,B,line,rect,glass,label,beam,fly,glow,focus,pop,green,clamp},o)=>{
  const mode=lab?o.key:['tail','tail','tail','red','ecn','ecn'][n]
  const p=lab?15*clamp(z/5.8):[6*u,6+3*u,9+3*u,5.9*clamp(u*1.2),3+2.9*u,6+1.8*u][n]
  const j=Math.floor(p),v=p-j,trace=queueModel[mode],d=trace[j],bad=d.overflow
  const ecn=mode==='ecn',tone=bad?R:d.signal?Y:C
  top('队列管理   /   '+({tail:'尾部丢弃',red:'RED',ecn:'ECN'}[mode]),'容量 100    ·    第 '+(j+1)+' 轮',tone)
  box(124,126,203,94,'三条流合计',d.arrival+' 包 / 轮',d.feedback.length?Y:W)
  box(677,126,207,94,'接收端',bad?'尾部丢包':d.signal?ecn?'收到 CE':'提前丢弃':'正常接收',tone)
  box(399,126,154,94,'路由器','服务 40 包',C)
  beam(225,123,321,123,C,v*1.5)
  fly(476,123,572,123,tone,v*1.37,bad?'×':d.signal?ecn?'CE':'×':ecn?'ECT':'数据',52)
  const respond=ecn&&j>=1&&trace[j-1].signal&&!trace[j-1].overflow
  if(respond)fly(681,178,122,178,Y,v*1.25,'ECE',60,24)
  if(d.feedback.length)focus(124,126,214,100,.75,Y)
  glass(19,225,764,141,C,.42)
  label('队列 '+d.q+'    /    均值 '+d.avg.toFixed(1),40,248,W,16,'left')
  label(mode==='tail'?'满时丢弃':'提前通知概率 '+Math.round(d.prob*100)+'%',757,248,M,15,'right')
  rect(54,282,690,29,L,5)
  rect(54,282,d.q*6.9,29,tone+'aa',5)
  rect(54+d.avg*6.9,271,3,50,W,1)
  for(const a of [0,40,80,100]){
   const x=54+6.9*a
   line(x,271,x,318,a===100?R:Y,1)
   label(a,x,340,M,15)
  }
  return end(d.feedback.length?'反馈到达，'+d.feedback.length+' 条流降低速率，观察总注入量':
   bad?'缓冲已满，尾部溢出使多条流先后收到同一轮信号':
   respond?'接收端用 TCP 的 ECE 标志把拥塞信号带回发送方':
   d.signal?ecn?'ECT 报文被标记 CE，保留数据并传递拥塞信号':'平均队列升高，本轮抽样提前丢弃':
   '白线表示平均队长，早期信号在平均队长进入阈值区间后出现',bad)
 })

})()
