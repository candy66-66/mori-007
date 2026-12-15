// CS162 17–19. Every diagram is a function of the reader's seekable clock.
;(()=>{
const select=(id,title,items)=>`<label>${title}<select data-field="${id}">${items.map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select></label>`
const btn=(id,s,bad=false)=>`<button data-op="${id}" class="${bad?'nFault':''}" aria-pressed="false">${s}</button>`
const tau=Math.PI*2
function install(name,html,defaults,build){
 function factory(root,k){
  const {g,label,rect,glass,path,focus,chip,mix,ease,spring,clamp,C,Y,R,M,W,L}=k
  function panel(x,y,w,h,title,c=C){
   glass(x,y,w,h,c,.66);label(title,x+w/2,y+22,c,17);rect(x+12,y+42,w-24,1,L,0)
  }
  function bar(x,y,w,f,c,h=12){
   rect(x,y,w,h,L,5)
   if(f>0)rect(x,y,w*clamp(f),h,c,5)
  }
  function fly(s,x,y,X,V,u,c=C,w=74,bend=-28){
   path(x,y,X,V,c,u,bend)
   if(u<0||u>1.35)return
   const p=ease(u)
   g.save();g.translate(mix(x,X,p),mix(y,V,p)+bend*Math.sin(Math.PI*p))
   const z=.73+.27*spring(u*3);g.scale(z,z);g.globalAlpha=1-ease((u-1)/.35)
   chip(0,0,s,c,w);g.restore()
  }
  function spot(x,y,w,h,u,c=C){focus(x,y,w,h,Math.sin(Math.PI*clamp(u)),c)}
  const spec=build({...k,panel,bar,fly,spot})
  let o,cue,clock
  const fields=[...root.querySelectorAll('[data-field]')],buttons=[...root.querySelectorAll('[data-op]')]
  function sync(){
   for(const el of fields){
    el.value=o[el.dataset.field]
    if(el.type==='range')el.nextElementSibling.textContent=el.value
   }
   for(const el of buttons)el.setAttribute('aria-pressed',String(!!o[el.dataset.op]))
  }
  function reset(){o={...defaults};sync()}
  function update(id,value){
   const old={...o},t=clock()
   o[id]=value
   const at=spec.change?.(o,id,old,t)??0
   sync();cue(at)
  }
  function bind(seek,get){
   cue=seek;clock=get
   for(const el of fields)el.oninput=()=>update(el.dataset.field,+el.value)
   for(const el of buttons)el.onclick=()=>update(el.dataset.op,!o[el.dataset.op])
  }
  function draw(t,lab,less){
   const [msg,c=C,detail]=spec.draw(t,lab,lab?o:defaults,less)
   rect(16,381,768,45,'#0c1d31')
   label(msg,400,404,c,16)
   return detail||msg
  }
  reset()
  return {draw,bind,reset,take:reset,start:()=>0,duration:()=>spec.duration?.(o)??18,
   marks:()=>spec.marks?.(o)??[0,3,6,9,12,15,18]}
 }
 NightLab.register(name,Object.assign(factory,{controls:()=>html}))
}

const refs='ABCDABEABCDE'
// Store individual U-bit clears as well as the final outcome of each reference.
function policy(n,type,dirty){
 let frames=Array(n).fill(null),hand=0,count=0
 const log=[]
 for(let i=0;i<refs.length;i++){
  const page=refs[i],scan=[],copy=()=>frames.map(f=>f&&{...f})
  const before=copy(),start=hand
  let slot=frames.findIndex(f=>f?.page===page)
  const hit=slot>=0
  if(!hit){
   count++;slot=frames.indexOf(null)
   if(slot<0&&type===0){
    for(;;){
     const f=frames[hand]
     const action=f.u?'清 U':f.d&&!f.cold?'安排写回':'替换'
     scan.push({frames:copy(),hand,action})
     if(action==='替换'){slot=hand;break}
     if(f.u){f.u=0;f.cold=0}
     else{f.cold++;f.d=false}
     hand=(hand+1)%n
    }
   }else if(slot<0){
    const scores=frames.map(f=>{
     if(type===1)return f.born
     if(type===2)return f.last
     const next=refs.indexOf(f.page,i+1)
     return next<0?-Infinity:-next
    })
    slot=scores.indexOf(Math.min(...scores))
   }
   frames[slot]={page,born:i,d:false}
   hand=(slot+1)%n
  }
  Object.assign(frames[slot],{last:i,u:1,cold:0,d:dirty&&page==='A'})
  log.push({before,start,scan,slot,hit,count,hand,frames:copy(),page})
 }
 return log
}
install('clock_replace',select('type','策略',['Clock','FIFO','LRU','OPT / MIN'])+select('size','页框',['3 框','4 框'])+btn('dirty','A 写入 · 脏页二次机会')+btn('bad','触发 Belady 异常',true),
 {type:0,size:0,dirty:false,bad:false},k=>{
 const {g,bg,panel,rect,ring,glow,stroke,fly,label,ease,clamp,mix,alarm,shakeAt,spot,C,Y,R,W,L,M}=k
 const fifo=[policy(3,1,false),policy(4,1,false)],cache=new Map()
 const names=['Clock','FIFO','LRU','OPT']
 function compare(t){
  const p=clamp(t/5.45)*12,i=Math.min(12,Math.floor(p)),end=i===12
  bg(100+54*p,205,end?R:Y)
  panel(15,14,770,348,'FIFO    /    同一串访问，两个容量',end?R:Y)
  for(let j=0;j<12;j++){
   const x=139+j*54
   label(refs[j],x,88,j<i?W:M,21)
   for(let row=0;row<2;row++){
    const s=fifo[row][j],y=143+row*110,c=s.hit?C:R
    rect(x-23,y-24,46,48,j<i?c+'32':L,7)
    if(j<i){label(s.hit?'✓':'缺',x,y,c,17);label(s.count,x,y+40,W,15)}
   }
  }
  for(let row=0;row<2;row++){
   const y=143+row*110
   label((row+3)+' 框',64,y,row?Y:C,17)
   label('累计',64,y+40,M,14)
  }
  rect(113+54*p,65,2,241,Y,0)
  const a=fifo[0][i-1],b=fifo[1][i-1]
  label('三框 '+(a?.count||0)+' 次     四框 '+(b?.count||0)+' 次',400+(end?shakeAt(t-5.45):0),334,end?R:W,20)
  if(end)alarm(t-5.45)
  return [end?'Belady 异常   /   多一框，缺页从 9 增至 10':i>=7?'第七次 E 进入后，四框失去了 A · 红色是缺页':'FIFO 命中不更新队列 · 比较每一列的累计次数',end?R:Y]
 }
 return {duration:o=>o.bad?6:18,marks:o=>Array.from({length:13},(_,i)=>i*(o.bad ? .5 : 1.5)),
 change(o,id){
  if(id==='bad')Object.assign(o,{type:1,size:1,dirty:false})
  else{o.bad=false;if(id==='dirty')o.type=0;if(o.type!==0)o.dirty=false}
 },draw(t,lab,o){
  if(o.bad||!lab&&t>=12)return compare(lab?t:t-12)
  const n=3+o.size,type=o.type,dirty=lab?o.dirty:t>=9
  const key=[n,type,dirty].join()
  if(!cache.has(key))cache.set(key,policy(n,type,dirty))
  const list=cache.get(key)
  const p=lab?t/1.5:t<3?t:t<9?3+Math.min(.999,(t-3)/3.95):3+Math.min(.999,(t-9)/2.92)
  const i=Math.min(11,Math.floor(p)),s=list[i],u=p-i
  const len=s.scan.length,q=len?u*len/.8:0,j=Math.min(len-1,Math.floor(q))
  const a=s.scan[j],done=u>=(len ? .93 : .72),frames=done?s.frames:a?.frames||s.before
  const spin=type===0?s.start+(len?j+(j===len-1?ease((u-.93)/.07):ease(q-j)):s.hit?0:ease(u)):s.slot
  const theta=spin*tau/n-Math.PI/2
  bg(200+115*Math.cos(theta),193+115*Math.sin(theta),C)
  ring(200,193,132,L,2);ring(200,193,111,C+'55',1)
  for(let h=0;h<60;h++){
   const ang=h*tau/60
   rect(199+148*Math.cos(ang),192+148*Math.sin(ang),h%5?2:4,h%5?2:4,h%5?L:C,1)
  }
  if(type===0){
   g.save();g.translate(200,193);g.rotate(theta)
   g.beginPath();g.moveTo(0,0);g.arc(0,0,106,-.55,0);g.closePath();g.fillStyle=Y+'24';g.fill()
   g.beginPath();g.moveTo(0,0);g.lineTo(94,0);stroke(Y,4);glow(89,0,32,Y,.8);g.restore()
  }
  ring(200,193,30,Y,2);label(s.page,200,194,W,25)
  for(let h=0;h<n;h++){
   const ang=tau*h/n-Math.PI/2,x=200+122*Math.cos(ang),y=193+122*Math.sin(ang),f=frames[h]
   const active=h===(done?s.slot:a?.hand??s.slot),c=active?Y:f?.u?C:M
   k.glass(x-49,y-31,98,62,c,active?1:.47)
   label(f?.page||'—',x,y-10,c,20)
   label(f?type===0?'U'+f.u+'  D'+Number(f.d):'入 '+(f.born+1)+' 用 '+(f.last+1):'空框',x,y+14,M,13)
   if(h===s.slot&&!s.hit&&!done)fly(s.page,200,193,x,y,len?(u-.8)/.13:u/.72,C,54,0)
  }
  panel(390,16,393,345,names[type]+'    /    '+n+' 框   ·   第 '+(i+1)+' 次',C)
  for(let h=0;h<12;h++){
   const x=418+h*30,c=h<i||h===i&&done?list[h].hit?C:R:M
   if(h===i)rect(x-14,75,28,60,L,5)
   label(refs[h],x,91,h===i?Y:W,17)
   label(h<i||h===i&&done?list[h].hit?'✓':'×':'·',x,120,c,17)
  }
  const count=s.count-Number(!s.hit&&!done)
  label('累计缺页',490,177,M,17);label(count+' 次',656,177,Y,26)
  const action=done?s.hit?'命中 '+s.page:'装入 '+s.page:a?'框 '+(a.hand+1)+'   '+a.action:s.hit?'命中，保留页面':'选择框 '+(s.slot+1)
  k.chip(586,232,action,Y,263)
  label(['U 访问位    D 脏位','比较装入编号，最小者先出','比较末次使用编号，最小者先出','比较下次出现，最晚者先出'][type],586,294,W,16)
  label(dirty?'A 写入 · 第一次冷扫安排写回':type===0?'扫过亮灯，熄灯并继续':'入 / 用   为访问序号',586,332,M,15)
  if(a)spot(586,232,270,48,q-j,Y)
  return [action+'   ·   '+names[type]+'   /   完整访问串共 '+list.at(-1).count+' 次缺页',C]
 }}
})

install('thrashing_curve','<label>并发进程 <input data-field="n" type="range" min="1" max="8" value="4"><output>4</output></label>'+btn('bad','制造抖动',true)+btn('release','挂起部分进程释放页框'),{n:4},k=>{
 const {bg,panel,rect,label,stroke,g,path,glow,alarm,bar,shakeAt,ease,mix,C,Y,R,M,W,L}=k
 const cpu=[0,33,61,81,96,43,23,13,7]
 return {change(o,id,old){
  if(id==='bad')o.n=old.n>4?4:8
  if(id==='release')o.n=Math.min(4,old.n)
  o.from=old.n;o.bad=o.n>4;o.release=false
 },draw(t,lab,o){
  const step=Math.min(5,Math.floor(t/3)),seq=[1,2,3,4,5,8,4]
  const n=lab?o.n:seq[step+1],prev=lab?o.from||n:seq[step],z=lab?t:t-step*3
  const f=mix(prev,n,ease(z/.85)),load=n*3,hot=n>4,c=hot?R:C
  const a=Math.floor(f),pct=mix(cpu[a],cpu[Math.min(8,a+1)],f-a)
  bg(370+f*40,280-pct*2,c)
  panel(16,17,312,343,'工作集    /    '+n+' × 3 = '+load+' 框',c)
  for(let i=0;i<8;i++){
   const x=31+i*36
   label('P'+(i+1),x+14,85,i<n?W:M,14)
   for(let j=0;j<3;j++)rect(x,172-j*27,28,22,i<f?i>=4?R:C:L,4)
  }
  rect(172,101,2,102,R,0)
  label('物理容量 12 框    缺口 '+Math.max(0,load-12),172,224,c,16)
  label('换页通道',75,270,M,15)
  for(let j=0;j<3;j++)path(131,256+j*15,295,256+j*15,hot?R:C,(t*(hot?2.3:.35)+j*.38)%1.32)
  label(hot?'频繁换入换出':'热页可驻留',172,326,c,18)
  panel(347,17,437,343,'有效 CPU 利用率   /   示意模型',c)
  const X=i=>367+48*i,V=v=>275-1.82*v
  for(let v=0;v<=100;v+=25){rect(401,V(v),358,1,L,0);label(v,378,V(v),M,13)}
  for(let j=1;j<=8;j++){
   label(j,X(j),299,M,14)
   if(j>1){g.beginPath();g.moveTo(X(j-1),V(cpu[j-1]));g.lineTo(X(j),V(cpu[j]));stroke(j>4?R:C,3)}
  }
  rect(X(4),76,1,201,R+'88',0)
  glow(X(f),V(pct),36,c,.85);k.ring(X(f),V(pct),7,W,3)
  label('并发数   /   有效计算 '+Math.round(pct)+'%',567+(hot?shakeAt(z):0),334,c,17)
  if(hot)alarm(z)
  return [hot?'需求超过 12 框 · 更多进程在等盘，尝试挂起多余进程':prev>4?'释放页框后，留下的工作集能同时放下':'每个进程三页，四个进程刚好用满十二框',c]
 }}
})

install('pio_vs_dma',select('mode','搬运',['PIO · 逐份','DMA · 成批'])+btn('bad','高速设备每字节发一次中断',true),{mode:0,bad:false},k=>{
 const {bg,rect,panel,fly,path,bar,alarm,shakeAt,label,chip,spot,C,Y,R,M,W,L}=k
 return {change(o,id){if(id==='mode')o.bad=false;if(o.bad)o.mode=1},draw(t,lab,o){
  const dma=lab?o.mode===1:t>=6,bad=o.bad
  const z=lab?t/18:dma?(t-6)/12:t/6
  const f=k.clamp(dma?(z-.22)/.52:z/.96)*8
  const busy=bad&&z>=.22,c=busy?R:dma?C:Y
  const work=dma&&!bad?Math.round(100*k.clamp((z-.22)/.52)):0
  bg(177+450*k.ease(f/8),165,c)
  panel(18,23,308,175,'CPU   /   '+(dma?'DMA':'PIO'),c)
  panel(463,23,318,175,'物理内存    '+Math.floor(f)+' / 8',C)
  panel(210,278,380,90,'磁盘控制器   ·   DMA 引擎',dma?C:Y)
  const status=busy?'IRQ × '+Math.floor(f*512):dma?z<.22?'配置描述符':z<.74?'计算业务':z<.9?'完成中断':'处理结果':'搬运循环'
  label(status,171+(busy?shakeAt(t%1.5):0),98,c,20)
  bar(44,128,254,work/100,c);label('业务进度  '+work+'%',171,165,W,16)
  for(let j=0;j<8;j++)rect(484+35*j,92,28,44,j<Math.floor(f)?C:L,6)
  label('每格代表 512 B',623,164,M,15)
  rect(34,230,732,6,L,3);label('PCIe',80,256,M,14)
  label(dma?'设备自主写入 4 KiB':'CPU 按字取出，再写入内存',400,345,W,16)
  if(!dma){
   const u=f%1
   if(f<8){fly('读',338,284,182,172,u*2,Y,60);fly('写',182,172,499+35*Math.floor(f),115,u*2-1,C,60)}
   spot(172,110,315,181,u,Y)
  }else{
   if(z<.28)fly('地址 + 长度',181,171,341,293,z/.21,Y,148)
   if(z>.2&&z<.8)for(let j=0;j<8;j++){
    const u=f-j
    if(u>=-.1&&u<=1.3)for(let h=-1;h<=1;h++)path(493+h*5,281,498+j*35+h*5,116,C,u-h*.05,-17)
   }
   if(busy&&z<.82){
    for(let h=0;h<4;h++)path(340,280,138+h*20,99,R,(t*3+h*.34)%1.32,-30)
    alarm(t%1.7)
   }else if(!bad&&z>.73)fly('IRQ',316,283,179,97,(z-.74)/.13,Y,80)
  }
  return [busy?'中断风暴 · 4096 B 分成 4096 次通知，示例单核无暇计算':dma?'一张描述符 · 设备传输，CPU 可做计算 · 完成时通知一次':'PIO · 4 KiB ÷ 4 B = 1024 轮读写，画面按组显示',c]
 }}
})

install('mmio_bus',select('mode','调用方式',['阻塞等待','非阻塞轮询','异步回调'])+btn('start','写命令 0xF000')+btn('status','读状态 0xF004')+btn('ram','普通写 0x2000')+btn('bad','写错地址 · 设备没启动',true),
 {mode:0,op:'start',bad:false},k=>{
 const {bg,panel,rect,bar,label,fly,path,chip,alarm,shakeAt,spot,C,Y,R,M,W,L}=k
 return {duration:()=>9,marks:()=>[0,1,2,3,4,5,6,7,8,9],change(o,id,old,t){
  if(['start','ram','status'].includes(id))delete o[id]
  if(id==='status'){
   o.op='status';o.elapsed=old.op==='ram'?-1:old.op==='status'&&old.elapsed<0?-1:(old.elapsed||0)+t
  }else{o.op=id==='ram'||id==='bad'&&o.bad?'ram':'start';o.elapsed=0}
  if(id!=='bad')o.bad=false
 },draw(t,lab,o){
  const mode=lab?o.mode:t<9?0:t<12?1:2
  const ram=lab?o.op==='ram':t<3,read=lab&&o.op==='status'
  const z=lab?(t+(o.elapsed||0))/9:ram?t/3:t<9?(t-3)/6:t<12?(t-9)/3:(t-12)/6
  const idle=ram||read&&o.elapsed<0,done=!idle&&z>=.78
  const phase=lab?t/1.89:z*4.76
  const c=o.bad?R:ram?C:Y,address=ram?'0x2000':read?'0xF004':'0xF000'
  const state=idle?'IDLE':done?'DONE':z<.21?'IDLE':'BUSY'
  bg(ram?650:540,ram?90:270,c)
  panel(14,16,217,343,'CPU  /  驱动',c)
  panel(269,16,197,343,'互连 · 地址译码',Y)
  panel(508,16,275,123,'RAM  /  普通内存',ram?C:M)
  panel(508,161,275,198,'设备控制器',ram?M:Y)
  chip(122,110,read?'LOAD':'STORE 1',c,144)
  label(address,122,159,W,19)
  label(['阻塞调用','非阻塞调用','异步调用'][mode],122,233,M,16)
  const msg=idle?'未提交请求':z<.21?'提交中':done?['唤醒 → 就绪','重试成功','完成回调'][mode]:['线程睡眠','EAGAIN · 再试','继续计算'][mode]
  label(msg,122+(o.bad?shakeAt(t):0),284,c,17)
  label('0x2000',367,109,ram?C:M)
  label('普通存储',367,143,M,15)
  label('0xF000–F0FF',367,236,!ram?Y:M,16)
  label('MMIO 区间',367,273,M,15)
  label('0x2000   =   '+(ram&&phase>=.8?1:'—'),646,95,ram?C:M,18)
  label('CMD      '+(idle||z<.21?'—':'READ'),645,236,W,18)
  label('STAT     '+state,645,279,done?C:c,18)
  bar(544,313,204,idle?0:(z-.21)/.57,c)
  path(201,158,366,177,c,phase*2)
  path(366,177,538,ram?95:read?279:236,c,phase*2-1)
  if(read){
   const sample=(o.elapsed+1.89)/9
   fly(idle||sample<.21?'IDLE':sample>=.78?'DONE':'BUSY',597,279,124,184,(t-1.89)/1.4,C,90,40)
  }
  if(mode===1&&!done&&!idle&&z>.22)path(539,285,176,288,C,(z*9)%1.35,36)
  if(done)fly(mode===2?'回调':'完成',581,282,121,276,(z-.78)/.19,C,89,49)
  if(o.bad)alarm(t)
  spot(646,ram?77:260,278,ram?126:202,phase/1.5,c)
  return [o.bad?'写到了 RAM · 命令寄存器没有收到请求':read?'读取状态寄存器 · '+state+'   /   读状态不会重新发起请求':ram?'同一条存储指令，普通地址只改变内存':msg+'   ·   设备状态 '+state+'   /   命令与状态使用不同地址',c]
 }}
})

install('hdd_seek',select('size','请求',['随机 4 KiB','顺序 4 MiB'])+select('mode','调度',['FIFO','SSTF','SCAN 电梯'])+btn('bad','SSTF 持续涌入近处请求',true),
 {mode:0,size:0,bad:false},k=>{
 const {g,bg,ring,rect,stroke,glow,label,panel,bar,spot,alarm,shakeAt,mix,ease,C,Y,R,W,M,L}=k
 const jobs=[90,48,55,12,70],routes=[jobs,[48,55,70,90,12],[55,70,90,99,48,12]]
 const r=n=>62+n*.94
 // Pivot offset 200, arm length 165. Solve triangle for the head's target radius.
 const angle=n=>Math.acos((200*200+165*165-r(n)**2)/(2*200*165))
 const head=a=>[200-165*Math.cos(a),-165*Math.sin(a)]
 function rotor(a){const [x,y]=head(a);return Math.atan2(y,x)}
 return {change(o,id){if(id==='bad'&&o.bad){o.mode=1;o.size=0}else o.bad=false},
 draw(t,lab,o,less){
  const mode=lab?o.mode:t<9?0:t<12?1:2,big=lab?o.size===1:t>=15,bad=o.bad
  const single=!lab&&t<6
  const route=bad?Array.from({length:12},(_,i)=>i%2?50:49):routes[mode]
  const f=lab?t/18:single?t/6:Math.min(1,(t%3)/2.85)
  const p=!lab&&t===18?route.length:f*(single?1:route.length)
  const i=Math.min(route.length-1,Math.floor(p)),u=p-i
  const src=i?route[i-1]:50,target=route[i],edge=target===99
  const h=mix(angle(src),angle(target),ease(u/(edge?1:.46)))
  const [hx,hy]=head(h),current=Math.round((Math.hypot(hx,hy)-62)/.94)
  const c=bad?R:big?C:Y
  const travel=route.slice(0,i).reduce((a,v,j)=>a+Math.abs(v-(j?route[j-1]:50)),0)+Math.abs(current-src)
  bg(194+hx,196+hy,c)
  g.save();g.translate(194,196)
  ring(0,0,163,L,4);ring(0,0,25,Y,3)
  for(let j=0;j<=100;j+=4)ring(0,0,r(j),j%20?'#24405a':'#45637b',1)
  const spin=less?0:p*tau*1.5
  g.save();g.rotate(spin)
  for(let j=0;j<32;j++){
   g.rotate(tau/32);rect(42,0,116,j%4?1:2,'#90e7ff24',0)
  }
  g.restore()
  ring(0,0,r(target),Y,2)
  for(const n of bad?[12,49,50,90]:jobs){
   if(!bad&&route.indexOf(n)<i)continue
   const at=bad&&n===target?i:route.indexOf(n)
   const a=rotor(angle(n))+spin-(less?0:(at+.8)*tau*1.5)
   const x=r(n)*Math.cos(a),y=r(n)*Math.sin(a),col=bad&&n===90?R:n===target?Y:C
   glow(x,y,19,col,.75);ring(x,y,5,col,4)
  }
  if(bad)ring(0,0,r(90),R,3)
  g.save();g.translate(200,0);g.rotate(h)
  g.beginPath();g.moveTo(0,-14);g.lineTo(-165,-4);g.lineTo(-165,4);g.lineTo(0,14);g.closePath()
  g.fillStyle='#7694ad';g.fill();stroke(W,1)
  rect(-172,-7,14,14,W,3);ring(0,0,17,Y,4);g.restore()
  glow(hx,hy,23,C,.8);k.ripple(hx,hy,C,(u-.8)*6)
  g.restore()
  label('磁道 '+current+'   →   '+target+'   /   '+(edge?'端点折返':u<.46?'寻道':u<.8?'等扇区':'传输'),197,365,W,16)
  panel(427,15,356,347,['FIFO','SSTF','SCAN'][mode]+'   ·   '+(big?'连续 4 MiB':'随机 4 KiB'),c)
  label(bad?'远端 90 仍在等 · 49 ↔ 50':route.join(' › '),605,82,bad?R:W,16)
  label('已移动 '+travel+' 条磁道',605,116,c,16)
  const times=[5,1000/240,(big?4194304:4096)/50000],sum=times.reduce((a,b)=>a+b)
  label('单次平均模型  /  ms',605,158,M,14)
  times.forEach((v,j)=>{
   const y=198+j*43,col=[Y,C,W][j]
   label(['寻道','旋转','传输'][j],469,y,col,15)
   bar(502,y-6,168,v/sum,col)
   label(v.toFixed(3),758,y,W,15,'right')
  })
  label('合计 '+sum.toFixed(3)+' ms',605+(bad?shakeAt(t):0),330,c,18)
  if(bad)alarm(t%3)
  if(single)spot(607,199+43*(u<.46?0:u<.8?1:2),322,41,(u*3)%1,Y)
  return [bad?'饥饿 · 90 号磁道一直等待，每轮都有更近的请求':big?'连续区段只计一次初始定位 · 下方按平均值估时':'上方比较移动距离，下方按平均寻道 5 ms 建模 · 动作慢放',c]
 }}
})

install('ssd_ftl',select('batch','回收前更新',['三页 · 甲乙丙','两页 · 甲乙','一页 · 甲'])+btn('bad','关闭 TRIM 且盘面写满 95%',true),
 {batch:0,bad:false},k=>{
 const {g,bg,rect,label,bar,panel,fly,path,alarm,spot,ease,mix,shakeAt,C,Y,R,W,M,L}=k
 const pages='甲乙丙丁'
 return {change(o,id){if(id==='batch')o.bad=false;else o.batch=o.bad?2:0},
 marks:o=>o.bad?[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]:[0,3,6,7.5,9,12,15,18],
 draw(t,lab,o){
  const bad=o.bad,n=3-o.batch
  const cycle=bad?Math.min(2,Math.floor(t/6)):0
  const z=bad?t-cycle*6:t/3
  const from=cycle%2,to=1-from
  const breaks=n===3?[1,2,2.5,3,4]:n===2?[1,2,3,3.5,4]:[.4,1.3,2.2,3.1,4]
  const j=breaks.slice(1).filter(b=>b<=z).length
  const u=z<breaks[0]?0:j===4?1:(z-breaks[j])/(breaks[j+1]-breaks[j])
  const count=j,erased=z>=5,gc=z>=breaks[n]&&!erased,c=bad?R:gc?Y:C
  const x=b=>b?644:156,y=i=>119+64*i
  const nand=cycle*4+count,host=cycle*n+Math.min(n,count)
  bg(mix(x(from),x(to),ease(z/4)),186,c)
  for(let b=0;b<2;b++){
   panel(x(b)-135,16,270,346,'擦除块 '+(b?'B':'A')+'   /   '+(b===from?(erased?'已擦除':'来源'):'目的'),b===to?C:Y)
   for(let i=0;i<4;i++){
    const empty=b===from?erased:i>=count,stale=!empty&&b===from&&i<count
    const col=empty?M:stale?R:b===to?C:Y
    rect(x(b)-119,y(i)-24,238,48,empty?L:col+'27',9)
    label('P'+(b*4+i),x(b)-88,y(i),M,15)
    label(empty?'空页':pages[i]+' · '+(stale?'旧址失效':b===from?'有效':i<n?'新版':'已搬迁'),x(b)+23,y(i),col,16)
    if(stale)rect(x(b)-46,y(i)-1,136,2,R,0)
   }
   if(b===from&&z>=4&&z<5){
    const h=247*ease(z-4)
    rect(x(b)-122,91,244,h,Y+'55',4);rect(x(b)-122,91+h,244,3,W,1)
    k.glow(x(b),91+h,94,Y,.65)
   }
  }
  panel(309,16,182,346,'FTL   /   映射',c)
  for(let i=0;i<4;i++){
   const b=i<count?to:from
   label(pages[i]+' → P'+(b*4+i),400,y(i),i<count?C:W,18)
   path(b?491:309,y(i),b?524:276,y(i),i<count?C:Y,i===j-1?u*2:-1)
  }
  if(j<4&&z>=breaks[0]){
   const copy=j>=n
   fly((copy?'搬迁 ':'写入 ')+pages[j],copy?x(from):400,copy?y(j):53,x(to),y(j),u,copy?Y:C,106,-24)
   spot(x(to),y(j),241,52,u,copy?Y:C)
  }
  if(bad&&gc)alarm((z-1.3)%1.8)
  const action=erased?'回收完成':z>=4?'整块擦除':gc?'GC 搬迁':z<breaks[0]?'等待更新':'异地写入'
  const msg=action+'   /   主机 '+host+' 页   ·   闪存 '+nand+' 页   ·   写放大 '+(host?(nand/host).toFixed(2)+'×':'—')
  return [msg,c,bad?'整盘占用 95% · 模拟每次更新都要搬三页，连续三轮。'+msg:msg]
 }}
})
})()

