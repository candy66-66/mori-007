// The reader owns requestAnimationFrame, pause, seek and reduced motion.
// Each beat carries its destination state. Rewinding and acting forks the trace.
const btn=(id,title,fault=false)=>`<button data-do="${id}" class="${fault?'nFault':''}">${title}</button>`
const mode=(title,...items)=>`<label>${title}<select data-mode-choice>${items.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`
const choices=(...names)=>names.map(s=>btn(s,s)).join('')
const span=1.32
function install(name,html,build){
 function factory(root,k){
  const {C,Y,R,W,M,L,rect,glass,label,path,ripple,focus,alarm,clamp,spring}=k
  function box(x,y,w,h,title,c=C){
   glass(x,y,w,h,c,.67)
   label(title,x+w/2,y+23,c,17)
   rect(x+12,y+43,w-24,1,L,0)
  }
  function meter(x,y,w,name,value,c,u=1){
   glass(x,y,w,82,c,.72)
   label(name,x+w/2,y+20,M,16)
   label(String(value),x+w/2,y+54,c,27+5*(1-spring(u*2)))
  }
  const spec=build({...k,box,meter})
  const menu=root.querySelector('[data-mode-choice]')
  let cue,clock,trace
  function reset(){
   if(menu)menu.value='0'
   trace=[spec.init(0)]
  }
  function index(t){return Math.min(trace.length-1,Math.max(0,Math.ceil(t/span-1e-6)))}
  function bind(seek,get){
   cue=seek;clock=get
   if(menu)menu.onchange=()=>{trace=[spec.init(+menu.value)];cue(0,false)}
   for(const b of root.querySelectorAll('[data-do]'))b.onclick=()=>{
    const key=b.dataset.do,i=index(clock())
    const start=spec.replay?.(key,trace[i])
    if(start){
     trace=start
     if(menu)menu.value=String(trace[0].mode)
     cue(0)
     return
    }
    const next=spec.act(structuredClone(trace[i]),key)
    if(!next)return
    trace=trace.slice(0,i+1).concat(next)
    cue(i*span)
   }
  }
  function draw(t,lab,less){
   let s,u,prev
   if(lab){
    const i=index(t)
    s=trace[i];prev=trace[Math.max(0,i-1)]
    u=i?clamp(t/span-i+1):1
   }else{
    const n=Math.min(spec.movie.length-1,Math.floor(t*spec.movie.length/18))
    s=spec.movie[n];prev=spec.movie[Math.max(0,n-1)]
    u=clamp(t*spec.movie.length/18-n)
   }
   if(less)u=1
   const c=s.bad?R:C
   const [x,y,X,Z]=s.flow||[400,200,400,200]
   k.bg(X,Z,c)
   const message=spec.paint(s,u,prev)||s.msg
   if(s.flow&&!less){
    const v=u*1.46
    path(x,y,X,Z,c,v,-22)
    ripple(X,Z,c,(v-1)*2.4)
    focus(X,Z,s.width||188,86,.9*Math.sin(Math.PI*u),c)
   }
   if(s.bad)alarm(u*1.1)
   rect(18,378,764,47,s.bad?'#481a2a':'#0c1d31')
   label(message,400,402,s.bad?R:W,16)
   if(lab){
    const cv=root.querySelector('canvas')
    if(cv.getAttribute('aria-label')!==message)cv.setAttribute('aria-label',message)
   }
   return message
  }
  reset()
  return {draw,reset,bind,take:reset,start:()=>0,duration:()=>Math.max(1,trace.length-1)*span,
   marks:()=>trace.map((_,i)=>i*span)}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

install('lock_evolution',mode('协议','分开读写','原子 CAS 自旋','阻塞交接 · Futex 0/1/2')+
 btn('A','A 步进')+btn('B','B 步进')+btn('lost','丢失唤醒：A 在 B 入睡前通知',true),
 ({box,meter,chip,label,C,Y,R,W,M})=>{
 const init=mode=>({mode,word:0,A:'就绪',B:'就绪',spins:0,q:'',msg:'先让 A 申请，再让 B 尝试。持有者再走一步就释放。'})
 function act(s,id){
  if(s.bad)return
  const x=id==='A'?130:670
  s.flow=[x,175,400,135]
  if(s[id]==='持有'){
   const wake=s.q
   s.word=0;s[id]='就绪';s.q=''
   if(wake)s[wake]='重试'
   s.msg=id+' 清零。'+(wake?'唤醒 '+wake+'，它还要重新交换。':'没有已登记的等待者。')
   s.flow=[400,135,wake?800-x:x,175]
  }else if(s[id]==='睡眠'){
   s.msg=id+' 仍在等待队列，不能主动占用处理器。';s.flow=null
  }else if(s.mode===0){
   if(s[id]==='读到 0'){
    s.bad=!!s.word;s.word=1;s[id]='持有'
    s.msg=s.bad?'互斥失效 · A 与 B 都凭旧值写入 1，同时进入。':id+' 写入 1，进入临界区。'
   }else{
    s[id]=s.word?'读到 1':'读到 0';s.msg=id+' 只读取了锁字，还没有写入。'
   }
  }else if(s.mode===1){
   if(s.word){s.spins++;s.msg=id+' 的 CAS 失败，本次空转没有推进临界区。'}
   else{s.word=1;s[id]='持有';s.msg=id+' 的 CAS 成功，0 → 1。'}
  }else if(s[id]==='核对 2'){
   if(s.word===2){
    s.q=id;s[id]='睡眠';s.flow=[x,175,400,300];s.msg='比较仍为 2，'+id+' 登记入睡，释放处理器。'
   }else{s[id]='重试';s.msg='值已变化，WAIT 拒绝睡眠，下一步重试。'}
  }else if(!s.word){
   s.word=s[id]==='重试'?2:1;s[id]='持有'
   s.msg=id+(s.word===2?' 交换读到 0，保留 2 并进入。':' 快路径成功，0 → 1。')
  }else{
   s.word=2;s[id]='核对 2';s.msg=id+' 交换写入 2。下一步由内核核对后再睡。'
  }
  return s
 }
 const step=(s,key)=>act({...s},key)
 const a=step(init(0),'A'),b=step(a,'B'),spin=step(init(1),'A'),fail=step(spin,'B')
 const hold=step(init(2),'A'),check=step(hold,'B'),sleep=step(check,'B'),wake=step(sleep,'A')
 return {init,act,movie:[b,step(step(b,'A'),'B'),spin,spin,fail,step(fail,'B'),check,sleep,wake,wake,step(wake,'B'),step(wake,'B')],
  replay(key){
   if(key==='lost')return [hold,check,step(check,'A'),{...sleep,A:'就绪',word:0,bad:true,msg:'漏掉入睡前的复查 · 锁已空闲，B 仍睡在队列里，没人再通知。'}]
  },
  paint(s,u){
   const c=s.bad?R:C
   for(const [i,id] of ['A','B'].entries()){
    const x=25+i*540
    box(x,60,210,215,'线程 '+id,s[id]==='持有'?Y:c)
    chip(x+105,175,s[id],s.bad?R:s[id]==='持有'?Y:C)
    label(s.q===id?'阻塞':s[id]==='持有'?'临界区内':'临界区外',x+105,235,M,16)
   }
   label(['分开读写','CAS 自旋','Futex'][s.mode],400,36,W,19)
   meter(262,69,276,'锁字',s.word+' '+['FREE','HELD','MAY_WAIT'][s.word],c,u)
   meter(262,167,276,'空转次数',s.spins,Y,u)
   box(255,265,290,96,'等待队列',c);label(s.q||'∅',400,335,c,21)
  }}
})

install('bounded_sem',btn('p','生产一罐')+btn('c','消费一罐')+btn('bad','先 P(mutex) 再 P(empty)',true),
 ({box,meter,label,chip,glass,C,Y,R,W,M})=>{
 const init=()=>({slots:[0,0,0],head:0,tail:0,seq:0,empty:3,full:0,mutex:1,msg:'空位 3，成品 0，队列钥匙可用。'})
 function act(s,key){
  if(s.bad)return
  const frames=[]
  function push(msg,flow){frames.push(structuredClone({...s,msg,flow}))}
  function run(k){
   const p=k==='p',name=p?'生产者':'消费者',take=p?'empty':'full',give=p?'full':'empty'
   const from=p?100:700,to=p?150:400
   if(!s[take]){
    s.wait=k;push(name+' 等待 '+take+'，没有占用 mutex。',[from,225,to,70]);return
   }
   s[take]--
   push(name+' 取得 '+take+' 许可。',[from,225,to,70])
   s.mutex=0
   const i=p?s.tail:s.head
   if(p){s.slots[i]=++s.seq;s.tail=(i+1)%3}
   else{s.slots[i]=0;s.head=(i+1)%3}
   push('P(mutex) 成功，'+name+(p?' 写入':' 取走')+'第 '+(i+1)+' 格。',[650,70,280+120*i,224])
   s.mutex=1;s[give]++
   push('V(mutex) 放锁，再 V('+give+') 发布许可。',[280+120*i,224,p?400:150,70])
   if(s.wait){const waiting=s.wait;s.wait='';frames.at(-1).wait='';run(waiting)}
  }
  run(key)
  return frames
 }
 const filled=init(),movie=[init(),init(),init()]
 for(const key of 'pppcp')movie.push(...act(filled,key))
 const full=movie[11]
 return {init,act,movie,replay(key){
  if(key==='bad')return [full,{...full,mutex:0,wait:'p',flow:[100,225,650,70],msg:'满机时生产者先拿走钥匙，再等空位。'},
   {...full,mutex:0,full:2,wait:'p',bad:true,flow:[700,225,650,70],msg:'死锁 · 消费者已预订一罐却等锁，生产者拿着锁等空位。'}]
 },paint(s,u){
  const c=s.bad?R:C
  ;['empty','full','mutex'].forEach((k,i)=>meter(40+i*250,21,220,k,s[k],i===2&&!s.bad?Y:c,u))
  box(190,135,420,180,'环形缓冲区',c)
  s.slots.forEach((v,i)=>{
   const x=280+i*120
   glass(x-45,197,90,62,v?c:M,v ? .92 : .26)
   label(v?'#'+v:'空',x,228,v?W:M,20)
   label([s.head===i?'读':'',s.tail===i?'写':''].join(' '),x,283,Y,15)
  })
  for(const [i,k] of ['p','c'].entries()){
   const x=100+600*i
   chip(x,225,i?'消费者':'生产者',c,136)
   label(s.wait===k?'等 '+(i?'full':'empty'):s.bad?'等 mutex':'可执行',x,275,s.bad?R:M,15)
  }
  label('已预订、未发布的许可   '+(3-s.full-s.empty),400,346,M,16)
 }}
})

install('mesa_monitor',mode('交接规则','Mesa','Hoare')+btn('next','下一步')+btn('bad','把 while 误写成 if',true),
 ({box,label,chip,meter,C,Y,R,M,W})=>{
 function story(mode,broken=false){
  const frame=(owner,n,door,room,msg,from,to,bad=false)=>({
   owner,n,door,room,msg,bad,flow:[from,198,to,198],mode
  })
  const open=[
   frame('A',0,'补货员','空','A 持锁，看到空槽。',130,400),
   frame('补货员',0,'空','A','A 登记并放锁，补货员进入。',400,670)
  ]
  const rest=mode?[
   frame('A',1,'C · 补货员暂停','空','signal 立即交锁给 A，补货员暂停。',670,400),
   frame('A',0,'C · 补货员暂停','空','A 直接取走这一罐，C 仍在门外。',400,400),
   frame('补货员',0,'C','空','A 退出，补货员恢复并准备离开。',130,400),
   frame('空',0,'空','C','C 进门发现空槽，登记等待。',400,670)
  ]:[
   frame('补货员',1,'A · C','空','signal 使 A 可以竞争锁，补货员仍持锁。',670,130),
   frame('C',0,'A','空','补货员退出，C 抢先拿锁并取走饮料。',130,400),
   frame('A',0,'空','空','C 离开，A 重新持锁，wait 返回。',130,400),
   broken?frame('A',-1,'空','空','下溢 · if 跳过复查，A 对空槽执行了取货。',400,400,true):
    frame('空',0,'空','A','while 复查发现无货，A 再次释放锁并睡眠。',400,670)
  ]
  return open.concat(rest).map((s,i)=>({...s,i,broken}))
 }
 const stories=[story(0),story(1)]
 return {init:m=>stories[m][0],movie:stories[0],
  replay:key=>key==='bad'?story(0,true):null,
  act:s=>s.bad||s.broken?null:stories[s.mode][s.i+1]||stories[s.mode][0],
  paint(s,u){
   const c=s.bad?R:C
   label((s.mode?'Hoare · 立即移交':'Mesa · 通知后竞争')+'   /   '+(s.broken?'if':'while'),400,35,c,19)
   ;['门外 · 竞争锁','临界区 · 工作台','条件队列 · 有货'].forEach((name,i)=>{
    const x=130+270*i
    box(x-112,72,224,261,name,i===1?c:M)
    chip(x,190,[s.door,s.owner,s.room][i],i===1?c:Y,194)
    if(i!==1)label(i?'等待通知':'等待进门',x,284,M,16)
   })
   meter(307,234,186,'库存',s.n,c,u)
   label('持锁者   '+s.owner,400,353,W,16)
  }}
})

install('rw_lock',mode('准入策略','写者优先','允许读者插队')+choices('甲','乙','丙','写者')+
 btn('bad','合并条件变量，只发 signal',true),
 ({box,label,chip,meter,C,Y,R,W,M})=>{
 const init=mode=>({mode,active:[],readers:[],writer:false,waiting:false,msg:'点姓名申请，再点已获准的人办理离开。'})
 function act(s,key,wrong=false){
  if(s.bad||s.merged)return
  const stages=[]
  const put=(msg,x,X)=>stages.push(structuredClone({...s,msg,flow:[x,240,X,240]}))
  function admit(){
   if(s.writer)return
   if(!s.active.length&&s.waiting){
    if(wrong&&s.readers.length){
     put('混合队列误叫丙，丙重新抢锁，发现 WW 仍为 1。',620,400)
     s.bad=true;put('僵死 · 丙重新等待，写者没有收到通知，场内已无人。',400,620)
    }else{
     s.waiting=false;s.writer=true
     put('写者被定向通知，复查通过，WW 减一、AW 加一。',650,155)
    }
   }else if(!s.waiting&&s.readers.length){
    s.active.push(...s.readers);s.readers=[]
    put('没有写者排队，广播后读者依次复查并登记。',415,155)
   }
  }
  if(key==='写者'){
   if(s.waiting)return
   if(s.writer){s.writer=false;put('写者注销，检查两个等待室。',155,400);admit()}
   else if(s.active.length){s.waiting=true;put('还有活跃读者，写者进入等待室。',155,650)}
   else{s.writer=true;put('资料室空闲，写者独占。',650,155)}
  }else if(s.active.includes(key)){
   s.active=s.active.filter(v=>v!==key)
   put(key+' 注销。'+(s.active.length?'仍有读者在场。':'最后一名读者离开。'),155,400)
   admit()
  }else if(!s.readers.includes(key)){
   if(s.writer||(!s.mode&&s.waiting)){
    s.readers.push(key);put(key+' 需要等写者，WR 加一。',155,415)
   }else{
    s.active.push(key);put(key+' 获准读取，AR 加一。',415,155)
   }
  }
  return stages.length?stages:null
 }
 function run(wrong){
  let s=init(0),frames=[]
  for(const key of ['甲','乙','写者','丙','甲','乙',...(wrong?[]:['写者'])]){
   const out=act(structuredClone(s),key,wrong&&key==='乙')
   frames.push(...out);s=out.at(-1)
  }
  return frames
 }
 const [a,b,w,r,leave,empty,enter,exit,read]=run(false)
 return {init,act,movie:[a,a,a,b,b,b,w,w,w,r,r,r,leave,empty,enter,exit,read,read],
  replay:key=>key==='bad'?run(true).map(s=>({...s,merged:true})):null,
  paint(s,u,prev){
   const c=s.bad?R:C
   const counts=v=>[v.active.length,v.readers.length,+v.writer,+v.waiting]
   const before=counts(prev)
   counts(s).forEach((n,i)=>meter(24+i*194,30,170,['AR','WR','AW','WW'][i],n,s.bad?R:i<2?C:Y,n===before[i]?1:u))
   box(30,150,250,170,'正在访问',c)
   chip(155,244,s.writer?'写者':s.active.join(' · ')||'空',s.writer?Y:c,190)
   if(s.merged){
    box(311,150,460,170,'okContinue · 混合等待室',c)
    label([s.waiting?'写者':'',...s.readers].filter(Boolean).join(' · ')||'空',541,244,c,20)
   }else{
    box(310,150,210,170,'okToRead',C)
    box(545,150,220,170,'okToWrite',Y)
    label(s.readers.join(' · ')||'空',415,244,W,19)
    label(s.waiting?'写者':'空',655,244,Y,19)
   }
   label(s.mode?'允许读者插队':'写者优先',400,350,M,17)
  }}
})

install('double_switch',mode('时间片','已到期 · 切到 B','未到期 · 返回 A')+
 btn('next','下一步')+btn('bad','漏切内核栈直接 iret',true),
 ({box,label,chip,glass,rect,focus,C,Y,R,M,W})=>{
 function route(mode,broken=false){
  // Rows: user stack, interrupt frame, switch frame. Columns: A, B.
  const states=[
   ['A 用户态 · 正在执行',0,0,'A 使用用户栈，B 停在上次内核切换中。'],
   ['时钟中断 · 进入内核',0,1,'硬件保存返回位置和旧栈，入口汇编补存寄存器。']
  ]
  if(mode)states.push(
   ['继续运行 A',0,1,'时间片尚未用完，无需调用 switch_threads。'],
   ['iret → A',0,0,'直接恢复 A 的中断帧，B 的现场始终不动。'])
  else{
   states.push(['调度器选 B',0,1,'A 回到就绪队列。选中 B 时，SP 仍在 A 的内核栈上。'],
    ['switch.S · 保存 A',0,2,'保存内核寄存器，把当前 SP 写入 A 的控制块。'])
   if(broken)states.push(
    ['遗漏 SP ← B.stack',0,1,'仍从 A 栈弹出寄存器，错误地把当前身份记成 B。'],
    ['身份 B / 指令 A',0,0,'错帧 · 直接 iret 恢复的是 A 的用户地址，调度目标却是 B。'])
   else states.push(
    ['SP ← B.stack',1,2,'装入 B 保存的内核栈指针，A 的两层现场原地保留。'],
    ['ret → B 内核',1,1,'恢复 B 的内核寄存器，普通 ret 仍在内核态。'],
    ['iret → B 用户态',1,0,'恢复 B 的用户寄存器与返回地址，继续执行 B。'])
  }
  return states.map(([title,col,row,msg],i)=>{
   const [,oldCol,oldRow]=states[Math.max(0,i-1)]
   return {title,col,row,msg,mode,i,bad:broken&&i===5,
    flow:[220+oldCol*360,111+oldRow*98,220+col*360,111+row*98]}
  })
 }
 const paths=[route(0),route(1)],f=paths[0]
 return {init:m=>paths[m][0],movie:[f[0],f[0],f[1],f[1],f[2],f[2],f[3],f[4],f[5],f[5],f[6],f[6]],
  act:s=>s.bad?null:paths[s.mode][s.i+1]||paths[s.mode][0],
  replay:key=>key==='bad'?route(0,true):null,
  paint(s,u){
   const c=s.bad?R:C
   label(s.title,400,24,c,19)
   for(let j=0;j<2;j++){
    const x=220+360*j,id=j?'B':'A',active=j===s.col
    const depth=active?s.row:2
    const tint=active?c:M
    box(x-162,45,324,95,id+' · 用户栈',tint)
    label(id+'  用户 ESP',x,111,active&&s.row===0?c:W,16)
    box(x-162,151,324,211,id+' · 内核栈',tint)
    for(let r=1;r<=2;r++){
     const y=111+98*r,present=depth>=r
     glass(x-128,y-14,256,42,present?tint:M,present ? .7 : .16)
     label(present?(r===1?'Trap Frame · '+id:'内核寄存器 · '+id):'空',x,y+7,present?W:M,16)
    }
    if(depth)label('用户 EIP / ESP / EFLAGS',x,258,M,14)
    if(active){
     const y=111+s.row*98
     rect(x-160,y-10,40,26,s.bad?R:Y,6)
     label('SP ›',x-140,y+3,'#081522',14)
    }
   }
  }}
})

install('fcfs_convoy',btn('long','长任务排头')+btn('short','短任务移到前面')+
 btn('block','重放护航阻塞',true),
 ({box,rect,label,meter,clamp,glow,ripple,alarm:kAlarm,C,Y,R,W,M,B})=>{
 // Every job arrives at zero. Before first service it accrues min(t,start) waiting.
 const timeline=(short=false,warn=false)=>Array.from({length:7},(_,i)=>({short,warn,i}))
 const init=()=>timeline()[0]
 const movie=[[0,12],[12,24],[24,30],[0,6],[6,18],[18,30]].map(([from,to],i)=>({from,to,short:i>=3}))
 return {init,movie,
  replay:key=>timeline(key==='short',key==='block'),
  paint(s,u){
   const now=s.to!==undefined?s.from+(s.to-s.from)*u:s.i?5*(s.i-1+u):0
   const order=s.short?[1,2,3,0]:[0,1,2,3]
   const colors=[s.warn?R:Y,C,B,'#bedaff']
   const names=['计算','甲','乙','丙']
   let start=0,sum=0,waiting=0
   box(22,18,756,153,'FCFS  /  '+(s.short?'短任务在前':'长任务在前')+'    '+now.toFixed(1)+' ms',C)
   for(const id of order){
    const len=id?2:24,x=70+22*start,w=len*22,c=colors[id]
    const done=clamp((now-start)/len),wait=Math.min(now,start)
    sum+=wait
    if(now<start)waiting++
    rect(x,80,w-2,40,c+'25',4)
    if(done>0)rect(x,80,(w-2)*done,40,c,4)
    label(names[id],x+w/2,100,done>.55?'#071423':W,16)
    label(start+'',x,143,M,15)
    const px=45+183*id
    label(names[id]+' 等待 '+wait.toFixed(1),px+79,213,c,16)
    rect(px,237,158,5,'#273a51',2)
    if(wait)rect(px,237,158*wait/28,5,c,2)
    start+=len
    ripple(x+w,100,c,(now-start)/1.5)
   }
   label('30',730,143,M,15)
   const x=70+22*now
   for(let i=1;i<18;i++)if(x-2*i>=70)rect(x-i*2,75,2,3,'rgba(235,251,255,'+(1-i/18)+')',0)
   glow(x,100,29,C,.5);rect(x-1,74,2,53,W,1)
   const avg=(sum/4).toFixed(2)+' ms'
   meter(32,270,236,'平均累计等待',avg,C)
   meter(282,270,236,'平均首次响应 · 已累计',avg,C)
   meter(532,270,236,'尚未开工',waiting,s.warn&&waiting?R:Y)
   if(s.warn&&now<24){
    kAlarm(u*1.1)
    // Three short jobs are held up, but none is deadlocked.
    const v=now/24
    rect(45+710*v,180,2,72,R,0)
    glow(45+710*v,218,50,R,.24)
    return '护航阻塞 · 三个交互请求都在等，最早要到 24 ms 才能开工。'
   }
   return now>=30?'四项全部完成 · 平均等待 '+avg+'，两种顺序都用时 30 ms。':
    '所有任务同时到达 · 未开工者计至当前时刻，首次上核后停止累计。'
  }}
})
