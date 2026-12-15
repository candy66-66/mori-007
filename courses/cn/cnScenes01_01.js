// CS 168 · 01. NightLab owns the clock, seeking, visibility and device scaling.
;(()=>{
 const TEAL='#6fe3bc', PINK='#cfadff', TAU=2*Math.PI
 const display=new Intl.NumberFormat('en-US',{maximumFractionDigits:3})
 const number=n=>display.format(n)
 const two=i=>String(i).padStart(2,'0')
 const knob=(key,label,min,max,step,unit)=>'<label style="flex:1 1 226px">'+label+
  '<input type="range" data-var="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'">'+
  '<output data-value="'+key+'" data-unit="'+unit+'"></output></label>'
 const action=(key,name)=>'<button type="button" data-op="'+key+'">'+name+'</button>'
 const fault=(name,undo)=>'<button type="button" class="nFault" data-op="fault" data-label="'+name+
  '" data-undo="'+undo+'" aria-pressed="false">'+name+'</button>'
 function scene(name,controls,initial,duration,ticks,paint){
  function factory(root,k){
   const q=s=>root.querySelector(s),ranges=[...root.querySelectorAll('[data-var]')]
   const broken=q('.nFault'),canvas=q('canvas')
   let state
   function sync(){
    broken.setAttribute('aria-pressed',String(state.fault))
    broken.textContent=state.fault?broken.dataset.undo:broken.dataset.label
    for(const el of ranges){
     const key=el.dataset.var,display=q('[data-value="'+key+'"]')
     const locked=key==='window'&&state.fault
     el.disabled=locked
     el.value=locked?1:state[key]
     display.value=number(+el.value)+' '+display.dataset.unit
     el.setAttribute('aria-valuetext',display.value)
    }
    const next=q('[data-op="next"]')
    if(next)next.textContent=state.slot===4?'从第 1 隙重演':'下一时隙'
   }
   function reset(){state={...initial,fault:false};sync()}
   function bind(cue){
    for(const input of ranges)input.oninput=()=>{
     state[input.dataset.var]=+input.value
     sync();cue(0)
    }
    for(const button of root.querySelectorAll('[data-op]'))button.onclick=()=>{
     const op=button.dataset.op
     if(op==='fault'){
      state.fault=!state.fault
      if('slot' in state)state.slot=1
      if('serial' in state)state.reroute=state.fault
     }
     if(op==='send'){state.serial++;state.reroute=false}
     if(op==='next')state.slot=state.slot%4+1
     if(op==='fill'){state.window=state.rate*state.rtt/8;state.fault=false}
     sync();cue(0)
    }
   }
   function draw(t,lab,less){
    const frame=Math.min(5,Math.floor(t/3))
    const u=lab?t/duration:t/3-frame
    const bad=lab&&state.fault
    k.bg(170+440*k.ease(lab?u:t/18),165,k.C)
    const art=instruments(k,t,less)
    const report=paint({...k,...art,t,lab,less,bad,s:state,i:frame,u})
    if(bad){
     k.alarm(less?1:t)
     if(!less&&t<1.1){
      const x=800*k.ease(t/1.1)
      k.glow(x,218,122,k.R,.22)
      k.rect(x,0,1.5,440,k.R+'a0',0)
     }
    }
    if(lab&&canvas.getAttribute('aria-label')!==report)canvas.setAttribute('aria-label',report)
    return report
   }
   reset()
   return {draw,reset,bind,take:reset,start:()=>0,duration:()=>duration,marks:()=>ticks}
  }
  factory.controls=()=>controls
  NightLab.register(name,factory)
 }
 // All locations use the reader's 800 × 440 coordinate space.
 function instruments(k,t,less){
  const {g,rect,label,glow,spring,clamp,mix,C,W,L}=k
  function circle(x,y,r,c,fill=false,w=1){
   g.beginPath();g.arc(x,y,r,0,TAU)
   if(fill){g.fillStyle=c;g.fill()}else k.stroke(c,w)
  }
  function line(x,y,X,Y,c,width=1){
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);k.stroke(c,width)
  }
  function header(title,status,c=C){
   rect(24,20,3,20,c,1)
   label(title,39,30,W,19,'left')
   const alpha=less?.5:.5+.22*Math.sin(4*t)
   glow(765,30,15,c,alpha)
   circle(765,30,3.2,c,true)
   label(status,748,30,c,16,'right')
   line(24,54,776,54,L)
  }
  function footer(txt,c=C){
   rect(22,380,756,44,'#0c1b2c',10)
   line(42,380,758,380,c+'63')
   label(txt,400,402,c,17)
  }
  function pop(v,dist=12){return less?0:dist*(1-spring(clamp(v)))}
  // Draw the luminous front and its wake on the same curve as the underlying wire.
  function pulse(x,y,X,Y,f,c=C,arc=0){
   if(f<0||f>1)return
   const point=a=>[mix(x,X,a),mix(y,Y,a)+Math.sin(Math.PI*a)*arc]
   const [a,b]=point(f)
   if(!less){
    const begin=Math.max(0,f-.32)
    const grad=g.createLinearGradient(...point(begin),a,b)
    grad.addColorStop(0,c+'00');grad.addColorStop(1,c)
    g.beginPath();g.moveTo(...point(begin))
    for(let j=1;j<=12;j++)g.lineTo(...point(mix(begin,f,j/12)))
    k.stroke(grad,2.5)
    glow(a,b,18,c,.72)
   }
   circle(a,b,3.3,W,true)
  }
  return {circle,line,header,footer,pop,pulse}
 }

 const routers=[
  [53,211,'手机'],[144,211,'Wi-Fi'],[249,211,'接入 ISP'],[351,145,'区域 ISP'],
  [475,119,'Tier-1 骨干'],[579,181,'IXP'],[658,216,'目标 AS'],[749,216,'服务器'],[478,300,'备用 ISP']
 ]
 const main=[0,1,2,3,4,5,6,7],detour=[0,1,2,3,8,5,6,7]
 const fibers=[[0,1,-9],[1,2,0],[2,3,-21],[3,4,-31],[4,5,-27],[5,6,-8],[6,7,0],[3,8,32],[8,5,36]]
 function buildAtlas(){
  const tile=document.createElement('canvas')
  tile.width=1600;tile.height=880
  const g=tile.getContext('2d')
  g.scale(2,2)
  // A dotted shore on either side of a curved transoceanic backbone.
  const shores=[
   [[13,98],[94,71],[180,84],[231,110],[241,143],[281,153],[249,182],[188,181],[174,224],[151,240],[168,263],[131,244],[101,210],[88,160],[55,142],[16,146]],
   [[160,256],[226,248],[263,271],[294,284],[253,322],[217,364],[194,346],[198,316],[164,298]],
   [[510,86],[579,66],[639,87],[665,71],[764,94],[791,163],[746,208],[721,239],[679,211],[640,232],[621,193],[573,160],[530,183],[497,160],[521,134]],
   [[547,186],[602,199],[632,241],[616,269],[592,326],[559,329],[545,291],[541,261],[503,249],[500,224]]
  ]
  g.save()
  g.beginPath();g.rect(14,57,772,310);g.clip()
  for(let x=-200;x<1050;x+=80){
   g.beginPath();g.moveTo(x,54);g.quadraticCurveTo(x+(x-400)*.19,202,x,374);g.strokeStyle='#617e9b22';g.lineWidth=1;g.stroke()
  }
  for(let y=91;y<380;y+=61){
   g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(400,y+(210-y)*.28,800,y);g.strokeStyle='#617e9b22';g.stroke()
  }
  g.beginPath()
  for(const poly of shores){
   g.moveTo(...poly[0]);for(const p of poly.slice(1))g.lineTo(...p)
   g.closePath()
  }
  g.fillStyle='#42698918';g.fill();g.clip()
  g.fillStyle='#749cbb40'
  for(let y=70;y<375;y+=7)for(let x=6;x<800;x+=7)g.fillRect(x,y,1.6,1.6)
  g.restore()
  return tile
 }
 let mapLayer
 function node(k,j,c,v){
  const {g,line,circle,glow,rect,label,less,ripple,pop,focus}=k
  const [x,y,name]=routers[j],lit=v>=0
  const dy=lit?pop(v*2,6):0
  const a=lit&&!less?Math.max(0,1-v):0
  if(a)focus(x,y,63,63,a*.7,c)
  g.save();g.translate(x,y+dy)
  if(lit)glow(0,0,41,c,.20+.26*a)
  circle(0,0,22,'#091627',true);circle(0,0,22,c,false,1.45)
  if(j===0){
   rect(-7,-12,14,24,c,3);rect(-5,-10,10,16,'#091627',2);circle(0,9,1.3,'#091627',true)
  }else if(j===1){
   for(const r of [7,12,17]){g.beginPath();g.arc(0,7,r,-2.33,-.81);k.stroke(c,2)}
   circle(0,7,2.4,c,true)
  }else if(j===7){
   for(const yy of [-8,0,8]){
    rect(-12,yy-3,24,6,c,2);rect(-9,yy-1,4,2,'#091627',0)
   }
  }else if(j===5){
   for(let n=0;n<4;n++){line(0,0,9,9,c,1.6);circle(9,9,2.6,c,true);g.rotate(Math.PI/2)}
   circle(0,0,4,c,true)
  }else{
   for(let n=0;n<2;n++){
    line(-12,-5,11,-5,c,2);line(6,-10,11,-5,c,2);line(6,0,11,-5,c,2);g.rotate(Math.PI)
   }
  }
  g.restore()
  label(name,x,y+([3,4].includes(j)?-39:41),lit?c:k.M,16)
  if(!less)ripple(x,y,c,v*.94)
 }
 scene('cn_net_of_nets',action('send','发请求')+fault('挖断主干光缆！','修复主干光缆'),
  {serial:1,reroute:false},6,[0,1,2,3,4,5,6],k=>{
   const {g,t,lab,s,bad,header,footer,glow,label,circle,line,rect,pulse,ease,C,Y,R,M}=k
   const route=bad?detour:main
   // Hop start times map the seven optical segments to six storyboard shots.
   const film=[2.7,5.7,8.7,10.3,11.9,13.4,14.9,17.3]
   const times=lab?(s.reroute?[-3,-2,-1,0,1.6,3.1,4.1,5.6]:[0,.8,1.6,2.4,3.2,4,4.8,5.6]):film
   const hop=Math.max(0,times.findLastIndex(at=>at<=t))
   const dest=route[Math.min(hop+1,7)],arrived=t>=times[7]
   header('01   /   跨洲际请求',bad?'主干中断   ·   备用路由已启用':'主路径   /   REQ '+two(lab?s.serial:1),bad?R:C)
   g.drawImage(mapLayer??=buildAtlas(),0,0,800,440)
   for(const [from,to,arc] of fibers){
    const [x,y]=routers[from],[x1,y1]=routers[to]
    const idx=route.indexOf(from),used=idx>=0&&route[idx+1]===to
    const cut=bad&&from===3&&to===4
    const c=bad&&(from===8||to===8)?Y:C
    g.save()
    if(!used)g.setLineDash([5,6])
    g.beginPath()
    for(let n=0;n<=40;n++){
     const f=n/40
     g.lineTo(x+(x1-x)*f,y+(y1-y)*f+arc*Math.sin(f*Math.PI))
    }
    k.stroke(cut?R:!used?'#587899':idx<=hop?c+'bb':c+'55',used?1.7:1)
    g.restore()
    if(cut){
     const X0=(x+x1)/2,Y0=(y+y1)/2+arc
     glow(X0,Y0,28,R,.5);circle(X0,Y0,13,'#260e18',true);circle(X0,Y0,13,R)
     line(X0-5,Y0-5,X0+5,Y0+5,R,2);line(X0+5,Y0-5,X0-5,Y0+5,R,2)
    }
    if(used&&hop===idx&&t>=times[idx]){
     const f=ease((t-times[idx])/(times[idx+1]-times[idx]))
     pulse(x,y,x1,y1,f,c,arc)
    }
   }
   for(let j=0;j<routers.length;j++){
    const n=route.indexOf(j)
    const age=n<0?-1:n===0?t:t-times[n]
    node(k,j,j===8&&bad?Y:age<0?M:C,age)
   }
   rect(38,78,185,34,'#091929',7)
   circle(55,95,4,bad?Y:C,true)
   label(bad?'备用出口  /  B':'主用出口  /  A',72,96,bad?Y:C,15,'left')
   label('接入网',141,303,M,16)
   line(33,284,273,284,M+'70');line(33,278,33,284,M);line(273,278,273,284,M)
   label('跨网互联',653,303,M,16)
   line(575,284,770,284,M+'70');line(575,278,575,284,M);line(770,278,770,284,M)
   const msg=arrived?'服务器收到请求  ·  '+(bad?'经备用 ISP 绕行':'主路径畅通'):
    t<times[0]?'手机封装请求  ·  准备交给无线接入点':routers[route[hop]][2]+'   →   '+routers[dest][2]
   footer(msg,bad?Y:C)
   return (bad?'主干已断，区域路由器有预装的备用路径。':'')+msg+'。'+(arrived?'到达同一服务器，路径可以不同。':'IXP 提供互联设施，转发策略由各网络决定。')
  })

 // All arrivals at a slot boundary are admitted in a fixed order. Four can enter
 // service immediately; only the remaining packets count against waiting space.
 function ledger(slot,peak,capacity){
  let waiting=[],shared=0,dedicated=0,discarded=0,source=[0,0,0,0],steps=[]
  for(let n=0;n<slot;n++){
   const incoming=[]
   for(let j=0;j<4;j++)for(let user=0;user<4;user++){
    if(peak||n===user){incoming.push(user);source[user]++}
   }
   const sent=source.map(v=>Math.min(1,v))
   source=source.map((v,j)=>v-sent[j])
   dedicated+=sent.reduce((a,b)=>a+b,0)
   const batch=waiting.concat(incoming),out=batch.slice(0,4)
   const dropped=Math.max(0,batch.length-out.length-capacity)
   waiting=batch.slice(4,4+capacity)
   discarded+=dropped;shared+=out.length
   steps.push({incoming,sent,source,dedicated,shared,waiting,dropped,discarded,out})
  }
  return steps.at(-1)
 }
 scene('cn_circuit_vs_packet',
  knob('capacity','等候容量',0,16,4,'包')+action('next','下一时隙')+fault('4 人同时峰值灌满链路','恢复错峰流量'),
  {slot:1,capacity:8},3,[0,.75,1.5,2.25,3],k=>{
   const {lab,s,i,u,bad,header,footer,pulse,line,rect,label,glass,circle,ripple,glow,pop,clamp,ease,C,Y,M,W,R,B}=k
   const slot=lab?s.slot:Math.min(4,i),cap=lab?s.capacity:8
   const pending=!slot
   const a=ledger(Math.max(1,slot),bad,cap)
   const colors=[C,Y,PINK,TEAL]
   const source=pending?[0,0,0,0]:a.source
   const current=pending?0:a.sent.reduce((x,y)=>x+y,0)
   const overload=a.dropped>0,c=overload?R:bad?Y:C
   const phase=!lab&&i===5?1:u
   header('02   /   同一条 4 包出口',pending?'每人固定 1 包   /   共享 4 包':(bad?'同步峰值':'错峰突发')+'   ·   时隙 '+slot+' / 4',c)
   glass(22,67,756,134,B,.5)
   glass(22,214,756,152,c,overload?.95:.52)
   line(591,81,591,188,k.L);line(591,230,591,352,k.L)
   label('电路交换',41,88,W,18,'left')
   label('源端待发',193,88,M,15)
   label('四份固定速率   /   空闲份额不可借用',412,88,M,15)
   function packets(x,y,n,color,width=14){
    for(let b=0;b<n;b++){
     const X=x+b*(width+3)
     rect(X,y-5,width,10,color,2)
     rect(X+2,y-4,2,8,'#ffffff99',1)
    }
   }
   for(let j=0;j<4;j++){
    const y=114+j*22,tint=colors[j],live=!pending&&a.sent[j]
    circle(48,y,5,tint,true)
    label('ABCD'[j],69,y,tint,16)
    label(!pending&&(bad||j===slot-1)?'+4':'·',102,y,!pending&&(bad||j===slot-1)?tint:M,15)
    const num=source[j]
    if(num>4)label(num+' 包',186,y,tint,15)
    else if(num)packets(153,y,num,tint)
    else line(176,y,195,y,k.L,2)
    const left=254,right=559
    rect(left,y-8,right-left,16,live?tint+'16':'#121f30',5)
    line(left,y,right,y,live?tint+'78':'#445367',1)
    for(let h=0;h<5;h++)line(left+30+h*60,y-3,left+30+h*60,y+3,M+'4d')
    if(live){
     const f=ease((phase-.08)*1.36)
     pulse(left,y,right,y,f,tint)
     packets(left+(right-left-20)*f,y,1,tint,20)
     ripple(right,y,tint,(phase-.79)*4.8)
    }else label('空闲',408,y,'#849cb4',13)
   }
   function readout(y,count,cumulative,tint){
    label('本隙发出',683,y,M,15)
    label(count+' / 4',683,y+32-pop(phase*4,6),tint,28)
    label('累计  '+cumulative+'  包',683,y+65,W,16)
   }
   readout(100,current,pending?0:a.dedicated,B)
   readout(251,pending?0:a.out.length,pending?0:a.shared,C)
   label('分组交换',41,236,W,18,'left')
   label('等待区   '+a.waiting.length+' / '+cap,272,236,a.waiting.length?Y:M,15)
   label('共享出口   4 包 / 隙',478,236,M,15)
   // One column at ingress per user. Draw the remaining FIFO in row order.
   for(let j=0;j<4;j++){
    const x=52+j*29
    label('ABCD'[j],x,261,colors[j],14)
    const sent=!pending&&(bad||j===slot-1)
    for(let h=0;h<4;h++){
     const y=278+h*15
     rect(x-10,y-5,20,10,sent?colors[j]+'77':k.L,2)
     if(sent)rect(x-9,y-4,4,8,colors[j],1)
    }
   }
   line(163,293,196,293,M);line(189,287,196,293,M);line(189,299,196,293,M)
   rect(203,254,139,78,'#050d19',9)
   if(!cap)label('不留队',273,293,M,16)
   for(let j=0;j<cap;j++){
    const x=216+(j%4)*30,y=270+Math.floor(j/4)*15
    rect(x,y-5,24,10,k.L,2)
    if(j<a.waiting.length)packets(x,y-pop(clamp(phase*4-j*.07),7),1,colors[a.waiting[j]],24)
   }
   for(const y of [273,313])line(353,y,565,y,C+'80',1.3)
   rect(353,274,212,38,C+'0a',2)
   if(!pending){
    for(let h=0;h<4;h++){
     const tint=colors[a.out[h]],f=ease((phase-.06-h*.11)/.55),x=430-h*24
     if(f>0&&f<1)pulse(x+10,293,x+120,293,f,tint)
     packets(x+110*f,293,1,tint,19)
    }
   }
   if(overload){
    k.path(338,317,408,345,R,(phase*1.6)%1.05,10)
    glow(410,345,22,R,.37)
    label('×  尾丢 '+a.dropped+' 包',476,344,R,16)
   }else label('无尾丢',467,344,TEAL,15)
   label('到达 '+(pending?0:a.incoming.length)+' 包',96,345,M,15)
   label('FIFO',273,346,M,14)
   const backlog=source.reduce((a,b)=>a+b,0)
   const msg=pending?'同样的总容量  ·  上方每人一份，下方按需分配':
    '源端积压 '+backlog+' 包     /     共享队列 '+a.waiting.length+' 包     /     累计尾丢 '+a.discarded+' 包'
   footer(msg,overload?R:W)
   return '第 '+slot+' 隙结算。固定通道累计发出 '+a.dedicated+' 包，源端剩 '+backlog+
    ' 包。共享累计发出 '+a.shared+' 包，等候 '+a.waiting.length+' 包，本隙丢 '+a.dropped+' 包，累计丢 '+a.discarded+' 包。'
  })

 const delayControls=knob('bytes','包长 L',100,2500,100,'B')+
  knob('rate','带宽 R',1,100,1,'Mb/s')+knob('km','距离 d',100,8000,100,'km')+
  fault('队首塞入 12 包','恢复前方 2 包')
 scene('cn_four_delays',delayControls,{bytes:1500,rate:10,km:1000},8,[0,2,4,6,8],k=>{
  const {s,lab,less,bad,i,u,label,rect,line,circle,pulse,header,footer,glass,glow,ripple,clamp,pop,C,Y,M,W,R,B}=k
  const bytes=lab?s.bytes:1500,rate=lab?s.rate:10,km=lab?s.km:1000
  const q=bad?12:2,proc=.3,tx=bytes*8/(rate*1000),prop=km/200,wait=q*tx
  const start=proc+wait,first=start+prop,finish=first+tx
  const durations=[proc,wait,tx,prop],ends=[0,proc,start,start+tx,finish]
  // This clock follows the last bit. Earlier bits propagate during serialization.
  const now=lab?u*finish:i===0?0:i===5?finish:ends[i-1]+durations[i-1]*u
  const phase=now<proc?0:now<start?1:now<start+tx?2:3
  const colors=[B,bad?R:Y,C,TEAL],tint=colors[phase]
  const progress=v=>v>1-1e-9?1:clamp(v)
  const f0=progress((now-start)/prop),f1=progress((now-start-tx)/prop)
  const entered=progress((now-start)/tx)
  header('03   /   从入队前到收齐','时钟   '+number(now)+' / '+number(finish)+' ms',bad?R:tint)
  label('路由器',40,79,M,16,'left')
  label('出口  '+number(rate)+' Mb/s',228,79,C,16)
  label('光纤   '+number(km)+' km',501,79,TEAL,16)
  label('收端',748,79,M,16)
  rect(25,98,198,81,'#0a1625',12)
  rect(34,113,155,49,'#162337',8)
  const service=clamp((now-proc)/wait)*q
  const remaining=q-Math.floor(service+1e-8)
  const size=Math.min(29,138/(q+1))
  for(let j=0;j<q;j++){
   const x=188-(j+1-service)*size
   if(j<Math.floor(service))continue
   const col=bad?R:Y
   rect(x,122,size-3,31,col+'b8',2)
   if(q<=2)label(j+1,x+(size-3)/2,137,'#0c1321',15)
  }
  const pos=188-(q+1-service)*size
  if(entered<1){
   const offset=phase===0?pop(now/proc,8):0
   rect(pos+entered*(size-3),122-offset,(size-3)*(1-entered),31,C,3)
   if(phase===0&&!less)glow(pos+size/2,137,35,C,.38)
  }
  // Toll barrier, dashed road and curb markings.
  const x0=238,x1=726,span=x1-x0
  rect(x0,104,span,68,'#0f2336',6)
  for(const y of [103,173])line(x0,y,x1,y,M+'b0',1)
  for(let j=0;j<20;j++)line(x0+j*24+4,138,x0+j*24+16,138,M+'66',2)
  for(let j=0;j<=10;j++)line(x0+j*span/10,175,x0+j*span/10,j%5?179:183,M)
  const on=now>=start&&now<start+tx
  rect(196,103,33,70,'#1c334b',6)
  for(let j=0;j<3;j++)rect(202+j*7,113,4,17,on?C:M,2)
  rect(200,140,25,25,'#0a1421',5);circle(212,152,6,on?C:phase===1?colors[1]:M,true)
  rect(733,100,32,76,'#1b3045',6)
  for(let j=0;j<3;j++){
   rect(737,107+j*22,24,16,'#071725',3)
   circle(744,115+j*22,2.8,f0===1?TEAL:M,true)
  }
  // Packets ahead use exactly the same propagation speed as the selected one.
  for(let j=0;j<q;j++){
   const age=now-proc-j*tx
   if(age<0||age>tx+prop)continue
   const a=x0+span*clamp((age-tx)/prop),b=x0+span*clamp(age/prop)
   rect(a,129,Math.max(1,b-a),18,colors[1]+'50',2)
   if(age<prop)circle(b,138,3,colors[1],true)
  }
  if(phase===1)label('前包占用出口',492,119,colors[1],15)
  // Each marker is emitted at its own time. The front can arrive before the
  // final marker even enters the fiber when the serialization time is long.
  if(now>=start){
   const a=x0+span*f1,b=x0+span*f0
   rect(a,116,Math.max(1,b-a),44,C+'25',4)
   for(let j=0;j<=20;j++){
    const f=(now-start-j*tx/20)/prop
    if(f<0||f>1)continue
    rect(x0+f*span-2,126,4,24,j===20?Y:C,2)
   }
   if(f0<1)pulse(x0,138,x1,138,f0,C)
   else glow(x1,138,26,TEAL,.37)
   if(entered===1&&f1<1){glow(a,138,22,Y,.4);circle(a,138,4,Y,true)}
   if(!less)ripple(x1,138,TEAL,(now-first)/Math.min(1.5,prop))
  }
  label('前方 '+remaining+' 包',103,198,remaining?colors[1]:M,16)
  label('已送入 '+Math.round(entered*100)+'%',274,198,C,16)
  label(f0===1?'首位已到达':now>=start?'首位在途':'首位待发',504,198,f0===1?TEAL:M,16)
  label(f1===1?'整包收齐':entered===1?'末位在途':'末位待发',709,198,f1===1?TEAL:M,16)
  const names=['处理','排队','传输','传播'],formulas=['查表与校验',q+' × L / R','L / R','d / s']
  for(let j=0;j<4;j++){
   const x=24+190*j,focus=lab?j===phase:i===j+1
   const dy=focus&&!lab?pop(u*3,7):0
   glass(x,223+dy,180,82,colors[j],focus?.96:.32,10)
   label(names[j],x+15,245+dy,colors[j],17,'left')
   label(formulas[j],x+166,245+dy,M,14,'right')
   label(number(durations[j])+' ms',x+90,280+dy,focus?colors[j]:W,23)
  }
  // A common linear scale, with no artificial minimum for short intervals.
  for(let j=0;j<4;j++){
   const x=26+748*ends[j]/finish,w=748*durations[j]/finish
   rect(x,323,w,14,colors[j]+'52',0)
   const done=clamp((now-ends[j])/durations[j])
   if(done)rect(x,323,w*done,14,colors[j],0)
   line(x,320,x,339,colors[j])
  }
  const marker=26+748*now/finish
  line(marker,315,marker,343,W,2);glow(marker,330,13,W,.38)
  label('0 ms',26,357,M,15,'left')
  label('末位时间轴  ·  按实际耗时比例',400,357,M,15)
  label(number(finish)+' ms',774,357,W,16,'right')
  footer('首位抵达 '+number(first)+' ms     /     末位抵达 '+number(finish)+' ms     /     相隔 '+number(tx)+' ms',bad?R:C)
  return '处理 0.3 ms ＋ 排队 '+number(wait)+' ms ＋ 传输 '+number(tx)+' ms ＋ 传播 '+number(prop)+
   ' ms ＝ '+number(finish)+' ms。'+(bad?'前方 12 包都要先用出口。':'首位一进入光纤就开始传播，末位还在后方。')
 })

 const pipeControls=knob('rate','带宽 R',20,200,20,'Mb/s')+
  knob('rtt','往返 RTT',20,160,20,'ms')+knob('window','窗口 W',1,4000,1,'kB')+
  action('fill','填满管道')+fault('窗口锁成 1 包','恢复发送窗口')
 scene('cn_bdp_pipe',pipeControls,{rate:100,rtt:80,window:100},8,[0,2,4,6,8],k=>{
  const {g,s,t,i,u,lab,less,bad,header,footer,rect,line,label,glow,circle,ripple,glass,pop,C,Y,M,W,R,B}=k
  const rate=lab?s.rate:100,rtt=lab?s.rtt:80,capacity=rate*rtt/8
  const win=lab?(bad?1:s.window):i===3?100:capacity
  const inFlight=Math.min(win,capacity),share=inFlight/capacity,speed=rate*share
  const color=bad?R:share<1?Y:C
  const width=240+2.25*rtt,h=17+rate*.18,x0=400-width/2,x1=x0+width,y=181
  // A steady-state circular timeline: every horizontal position is the age
  // of data still awaiting its ACK, from zero to one complete feedback period.
  const phase=(.41+t*80/rtt/3)%1
  header('04   /   带宽延迟积',bad?'停等   ·   每轮仅 1 包':share===1?'窗口足够   ·   满速':'窗口受限   ·   等待确认',color)
  function oval(x,y,w,h,c,fill=false){
   g.beginPath();g.ellipse(x,y,w,h,0,0,TAU)
   if(fill){g.fillStyle=c;g.fill()}else k.stroke(c,1.3)
  }
  const r=16
  line(x0,92,x1,92,B,1.2)
  for(const x of [x0,x1]){
   line(x,83,x,108,B);line(x,110,x,y-h-5,M+'55')
   const d=x===x0?1:-1
   line(x,92,x+d*9,87,B);line(x,92,x+d*9,97,B)
  }
  rect(277,72,246,40,'#0b1729',10)
  label('往返 RTT   '+rtt+' ms',400,92,B,19)
  if(!less)ripple(x1,y,C,phase*3)
  const top=y-h,base=y+h
  const pipe=g.createLinearGradient(0,top,0,base)
  for(const [v,c] of [[0,'#497991'],[.05,'#21465d'],[.34,'#0b1d31'],[.7,'#081727'],[.95,'#183a4b'],[1,'#548293']])pipe.addColorStop(v,c)
  rect(x0,top,width,h*2,pipe,0)
  oval(x0,y,r,h,'#132d43',true);oval(x1,y,r,h,'#0e2737',true)
  const fill=g.createLinearGradient(0,top,0,base)
  for(const [v,a] of [[0,'31'],[.18,'b3'],[.48,'54'],[.79,'81'],[1,'20']])fill.addColorStop(v,color+a)
  function water(a,b){
   if(a>=b)return
   const X=x0+a*width,len=(b-a)*width
   rect(X,top+2,len,h*2-4,fill,0)
   line(X,top+5,X+len,top+5,color+'bb')
  }
  water(Math.max(phase-share,0),phase)
  if(phase<share)water(1+phase-share,1)
  for(let n=0;n<=32;n++){
   const x=x0+n*width/32
   line(x,base,x,base+(n%4?4:9),M+'a0')
  }
  // The body represents the real fraction. A separate luminous marker keeps
  // a single packet visible even when its width is a fraction of a pixel.
  const dots=Math.max(1,Math.ceil(share*width/11))
  for(let j=0;j<dots;j++){
   const x=x0+(phase-j*share/dots+1)%1*width
   const height=Math.max(5,h*.42)
   line(x,y-height,x,y+height,color+'d0',2)
   if(!j){
    glow(x,y,24,color,.61)
    circle(x,y,3.4,W,true)
   }
  }
  for(const x of [x0,x1]){
   oval(x,y,r,h,M);oval(x,y,r-5,h-5,'#b4edf662')
  }
  line(x0,top,x1,top,'#b7e5f6');line(x0,base,x1,base,'#598fa5')
  line(x0,top+8,x1,top+8,'#edffff61',2)
  label('发出',x0-53,y,W,17)
  label('确认',x1+53,y,W,17)
  label('粗细  '+rate+' Mb/s',38,261,C,17,'left')
  label('发送窗口  '+number(win)+' kB',400,261,color,17)
  label('1 包 = 1 kB',762,261,M,16,'right')
  const facts=[
   ['满管所需  /  R × RTT',number(capacity)+' kB',B],
   ['在途  /  '+number(inFlight)+' 包',number(inFlight*8000)+' bit',C],
   ['有效吞吐  /  '+number(share*100)+'%',number(speed)+' Mb/s',color]
  ]
  for(let j=0;j<3;j++){
   const [title,value,col]=facts[j],x=24+j*253
   const active=lab?j===2:i===j+2||i===5
   const dy=active&&!lab?pop(u*3,7):0
   glass(x,286+dy,246,77,col,active?.85:.36,10)
   label(title,x+123,306+dy,M,15)
   label(value,x+123,338+dy,col,22)
  }
  let message=rate+' Mb/s × '+rtt+' ms ＝ '+number(capacity*8000)+' bit ＝ '+number(capacity)+' kB'
  if(!lab&&i===0)message='管径表示带宽   /   每秒最多送出 100 000 000 bit'
  if(!lab&&i===1)message='沿时间轴向右走   /   从发出到收到确认，经过 80 ms'
  if(!lab&&i===5)message='同样的 80 ms   /   100 kB 窗口跑 10 Mb/s，1 MB 跑 100 Mb/s'
  if(share<1)message='还差 '+number(capacity-win)+' kB 满管    ·    可用带宽闲置 '+number((1-share)*100)+'%'
  if(lab&&win>capacity)message='窗口超过 BDP 也受链路限速   /   本模型不含排队'
  footer(message,color)
  return '窗口 '+number(win)+' kB，满速需要 '+number(capacity)+' kB。在途 '+number(inFlight*8000)+
   ' bit，理想吞吐 '+number(speed)+' Mb/s。'+(share<1?'空白区对应等确认时闲置的发送机会。':'窗口足够补上每次确认释放的额度。')
 })
})()
