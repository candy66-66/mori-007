// CS 162 · Systems lab. A frame depends only on the selected experiment and the playhead.
;(()=>{
 const button=(key,name,bad=false)=>'<button type="button" data-action="'+key+'" class="'+(bad?'nFault':'')+'">'+name+'</button>'
 const menu=(key,name,options)=>'<label>'+name+'<select data-field="'+key+'">'+options.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
 const slider=(key,name,min,max,step)=>'<label>'+name+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-field="'+key+'"><output></output></label>'
 const green='#6aebba'
 function register(name,controls,init,setup){
  function make(root,k){
   const {g,C,Y,R,M,W,L,chip,label,rect,glow,path,ring,ripple,ease,clamp,spring,mix}=k
   const q=s=>root.querySelector(s)
   function panel(x,y,w,h,name,tone=C,active=true){
    k.glass(x,y,w,h,tone,active?.9:.33)
    label(name,x+15,y+21,active?tone:M,16,'left')
    line([x+12,y+39],[x+w-12,y+39],active?tone+'55':L)
   }
   function bar(x,y,w,v,tone=C,h=7){
    rect(x,y,w,h,L,h/2)
    if(v>0){rect(x,y,w*clamp(v),h,tone,h/2);glow(x+w*clamp(v),y+h/2,18,tone,.35)}
   }
   let s,quiet=false,clock,seek
   const fields=[...root.querySelectorAll('[data-field]')]
   const actions=[...root.querySelectorAll('[data-action]')]
   function line(a,b,c=L,w=1,dash=[]){
    g.save();g.setLineDash(dash);g.beginPath();g.moveTo(...a);g.lineTo(...b);k.stroke(c,w);g.restore()
   }
   function head(title,stat,c=C){
    rect(22,16,3,23,c,1);label(title,38,28,W,18,'left')
    label(stat,776,28,c,16,'right');line([22,52],[778,52])
   }
   function seat(pos,text,c=C,active=false,w=66){
    const [x,y]=pos
    if(active)glow(x,y,47,c,.38)
    chip(x,y,text,c,w)
    if(active)rect(x-w*.21,y+18,w*.42,2,c,1)
   }
   function pulse(a,b,u,c=C,text='',arc=0){
    if(u<0||u>1.36)return
    const [x,y]=a,[X,Z]=b
    path(x,y,X,Z,c,u,arc)
    if(text){
     const v=ease(u)
     g.save();g.translate(mix(x,X,v),mix(y,Z,v)+arc*Math.sin(v*Math.PI))
     const m=.75+.25*spring(3*u)
     g.scale(m,m);g.globalAlpha=1-ease((u-1)*3)
     rect(-22,-12,44,24,'#0a1c2a',7);label(text,0,0,c,14);g.restore()
    }
   }
   function charge(x,y,w,h,t,c=C){
    if(t<0||t>1)return
    k.focus(x,y,w,h,Math.sin(t*Math.PI),c);ripple(x,y,c,t)
   }
   const spec=setup({...k,q,panel,bar,head,line,seat,pulse,charge,quiet:()=>quiet})
   function sync(){
    for(const f of fields){
     f.value=s[f.dataset.field]
     if(f.type==='range')f.nextElementSibling.value=f.value
    }
    spec.sync?.(s)
   }
   function reset(){s=init();sync()}
   function change(key,value){
    const previous={...s}
    if(value!==undefined)s[key]=value
    const play=spec.act(s,key,previous,clock())
    sync();seek(typeof play==="number"?play:0,play!==false)
   }
   function bind(cue,time){
    seek=cue;clock=time
    for(const f of fields)f.oninput=()=>change(f.dataset.field,+f.value)
    for(const b of actions)b.onclick=()=>change(b.dataset.action)
   }
   function draw(t,lab,less){
    quiet=less
    const span=spec.duration||6,z=lab?6*t/span:t/3,j=Math.min(5,Math.floor(z)),u=z-j
    const [summary,c=C,flash=-1]=spec.paint(lab?s:init(),z,j,u,lab)
    if(flash>=0&&flash<1.1&&!less){
     if(lab)k.alarm(flash)
     else{const x=800*ease(flash);glow(x,218,145,R,.25*(1-flash));rect(x,52,2,318,R+'80',1)}
    }
    rect(20,385,760,42,'#0e1f32',12);rect(40,385,720,1,c+'66',0)
    label(summary,400,406,c,16)
    return summary
   }
   reset()
   const duration=()=>spec.duration||6
   return {reset,take:reset,start:()=>0,draw,bind,duration,marks:()=>spec.marks||Array.from({length:7},(_,i)=>i*duration()/6)}
  }
  make.controls=()=>controls
  NightLab.register(name,make)
 }

 register('os_irq_handoff',
  menu('old','A 进入前',['IF = 1','IF = 0'])+button('run','正常换栈')+button('early','入队前开中断',true)+button('skip','漏恢复 IF',true),
  ()=>({old:0,mode:'run'}),k=>{
  const {bg,C,Y,R,W,B,L,M,label,seat,rect,ring,line,panel,head,pulse,charge,shakeAt}=k
  return {duration:9,act(s,id){s.mode=id==='old'?'run':id},
   paint(s,z,j,u,lab){
    const lost=s.mode==='early',skip=s.mode==='skip',saved=1-s.old
    // In this model B is a runnable lock owner with IF=1 saved on B's own stack.
    const transfer=lost?2.25:3.38,back=lost?3.72:5.58
    const b=z>=transfer&&z<back,release=lost?3.2:5.22,asleep=lost?z>=4.42:z>=2.64&&z<5.33
    const done=!lost&&z>=5.86,miss=lost&&z>=release,fail=miss||skip&&z>=4.56
    const fl=z<1.45?saved:lost&&z>=2.18&&!asleep?1:b&&z>=4.56&&z<5&&!skip?1:done?saved:lost&&asleep?1:0
    const tone=fail?R:b?B:C,err=fail?(z-(lost?release:4.56))*(lab?1.5:3):-1
    bg(b?650:156,153,tone);head('单核  /  两个内核栈',fail?miss?'LOST WAKEUP':'IF 仍为 0':done?'A 继续运行':b?'B 运行中':asleep?'调度器':'A 运行中',tone)
    const lock=z<release?'B':!lost?'A':'空闲'
    for(const i of [0,1]){
     const x=i?662:138,c=i?B:C,on=i?b:!b&&!asleep,id=i?'B':'A'
     panel(x-111,75,222,201,id+'  /  内核栈',c,on)
     const value=i?'1':z>=1.44?String(saved):'—'
     ;[i?'Release()':'Acquire()', '保存 IF = '+value,i?'续点 · B':'续点 · A'].forEach((f,h)=>{
      const active=h===1&&(i?b:z>=1.44)&&on
      rect(x-96,123+h*39,192,34,active?Y+'30':L,7);label(f,x,140+h*39,active?Y:on?W:M,16)
     })
     label(i?(b?'当前 SP':'可调度'):(asleep?'睡眠':b||z>=5.33&&!done?'已保存':'当前 SP'),x,259,asleep&&!i?Y:c,14)
    }
    panel(290,75,220,201,'CPU 0  /  本核标志',tone)
    const cx=400+shakeAt(err)
    ring(cx,170,40,L,5);ring(cx,170,40,fail?R:fl?C:Y,4,fl?1:.23)
    label('IF='+fl,cx,170,fail?R:fl?C:Y,21)
    label(asleep&&!b&&lost?'空闲线程':fl?'时钟中断可达':'屏蔽可屏蔽中断',400,239,fail?R:W,15)
    ;[[1.06,1.45,[360,170],[138,179],Y,'IF'],[transfer-.36,transfer,[661,218],[440,195],B,'SP'],[back-.28,back,[138,218],[352,196],C,'SP']].forEach(([a,t,p,q,c,n])=>pulse(p,q,(z-a)/(t-a),c,n))
    if(!skip&&!lost){pulse([662,179],[440,170],(z-4.12)/.44,Y,'1');charge(400,170,95,95,(z-4.56)*2.5,Y)}
    if(!lost)pulse([138,179],[360,170],(z-5.6)/.26,Y,String(saved))
    if(skip&&fail)label('×',560,184,R,34)
    line([114,331],[699,331],L,2,[5,5])
    seat([124,331],'持锁 · '+lock,lock==='空闲'?M:lock==='B'?B:C,true,158)
    seat([400,331],'等待队列  [ '+(asleep?'A':'  ' )+' ]',miss?R:asleep?Y:M,asleep,198)
    seat([677,331],miss?'唤醒落空':lost?'抢占窗口':z>=5.33?'唤醒 A':'释放与唤醒',miss?R:Y,z>=release,158)
    pulse([138,269],[340,311],(z-(lost?4.04:2.19))/(lost?.38:.45),lost?R:C,'A',-12)
    pulse([677,309],[468,311],(z-(release-.29))/.29,lost?R:Y,'唤醒',-21)
    if(!lost)pulse([346,310],[175,274],(z-5.33)/.25,C,'A',-16)
    const captions=['B 持锁。A 进入内核，准备请求同一把锁。','把旧 IF 压在 A 的栈上，再关闭本核可屏蔽中断。','锁忙，A 先排进等待队列，再交还 CPU。','换 SP 只换到 B 的栈，此时中断仍关闭。','B 恢复自己保存的 1，与 A 当初的 IF 无关。',done?'A 接过锁，按自己的栈恢复 IF = '+saved+'。':'B 在关中断的短区间交接锁，唤醒 A 并调度。']
    const msg=lost&&z>=2?(miss?(asleep?'锁已空闲，A 却睡在队列里，没有下一次唤醒。':'B 看到空队列，释放锁时没有线程可唤醒。'):'A 刚看到锁忙就开中断，时钟让 B 抢先运行。'):skip&&fail?(done?'A 恢复原标志，但 B 运行期间漏掉了时钟抢占。':'B 漏恢复自己的 IF，时钟抢占失效，只能等它主动交还。'):captions[j]
    return [msg,tone,err]
   }}
 })
 register('os_ttas_cas_list',
  menu('pick','机制',['TAS 争写','TTAS 先读','CAS 头插'])+button('run','重放')+button('aba','触发 ABA · 弹栈',true)+button('tag','加入版本号'),
  ()=>({pick:0,mode:'run'}),k=>{
  const {C,B,Y,L,R,M,W,head,charge,pulse,line,bar,seat,rect,panel,bg,label,shakeAt,ease}=k
  return {duration:8,act(s,id){s.mode=id==='pick'?'run':id},
   paint(s,z,j,u,lab){
    const aba=s.mode!=='run',tag=s.mode==='tag',list=aba||(lab?s.pick===2:z>=3)
    if(!list){
     const ttas=lab?!!s.pick:z>=1,t=lab?z/2:z,busy=t<2.2,elapsed=lab?t/2:ttas?t-1:t
     const tick=Math.min(12,Math.floor(12*elapsed)),req=ttas?0:tick
     const count=req+(busy?0:Math.min(4,Math.floor(8*(t-2.2))+1))
     bg(156+(tick%4)*167,155,ttas?C:Y);head('共享缓存行  /  四个等待核',ttas?'TTAS · 先读后交换':'TAS · 每次都交换',ttas?C:Y)
     line([93,248],[710,248],M,2)
     for(let i=0;i<4;i++){
      const x=140+173*i,live=busy?ttas||tick%4===i:i===0,c=busy?ttas?C:Y:i===0?C:M
      panel(x-75,78,150,123,'CORE 0'+(i+1),c,live)
      label(!busy&&i===0?'取得锁':ttas&&busy?'读 L1 = 1':'交换 1',x,143,live?c:W,17)
      bar(x-53,170,106,busy?ease((elapsed*3+i*.25)%1):i===0?1:.15,c)
      line([x,201],[x,248],L,2)
      if(busy&&ttas)pulse([x-44,180],[x+44,180],(elapsed*3+i/4)%1,C,'',-11)
      if(busy&&!ttas&&tick%4===i)pulse([x,201],[x,248],(elapsed*12)%1,Y)
      if(!busy)pulse([x,199],[400,283],(t-2.2-i*.068)*2.6,i===0?C:Y,'1',12)
     }
     seat([400,296],busy?'锁 = 1 · 原持有者':t<2.53?'释放 · 写 0':'锁 = 1 · 核 01',busy?Y:C,true,206)
     label('交换请求（示意）',40,355,M,16,'left');bar(204,354,489,count/16,ttas?C:Y);label(String(count),736,357,W,20)
     return [busy?(ttas?'缓存行已共享。读到 1 就留在本地，不重复申请写权限。':'即便写回同一个 1，原子交换仍要竞争独占权限。'):'释放写入 0 后四核争抢，仅一个交换能读回 0。',ttas?C:Y]
    }
    const t=lab?z/2:z-3,fail=t>=2.36&&aba&&!tag,err=fail?(t-2.36)*2.6:-1
    const changed=t>=1.12,finish=t>=2.36,red=fail?R:finish?C:Y
    const nodes=aba?(t<.68?['A','B','C']:t<1.12?['B','C']:t<1.64?['C']:fail?['B','C']:['A','C']):finish?['X','Y','A','B']:changed?['Y','A','B']:['A','B']
    const version=aba?(t<.68?0:t<1.12?1:t<1.64?2:fail?4:3):finish?2:changed?1:0
    bg(205+125*nodes.length,210,red);head(aba?'ABA  /  另一例 · 弹出栈顶':'无锁头插  /  CAS(head, old, X)',aba?tag?'检查指针与版本':'只检查指针':'失败后重试',red)
    panel(34,73,344,101,'线程 1  /  本地快照',B)
    panel(422,73,344,101,'线程 2  /  并发修改',Y)
    label(aba?'old = A'+(tag?' @0':'')+'  ·  next = B':t>=2?'old = Y  ·  X.next = Y':'old = A  ·  X.next = A',206,142,W,17)
    label(aba?t<.68?'等待':t<1.12?'弹出 A':t<1.64?'再弹出 B':'压回 A，A.next = C':changed?'Y 抢先成为新头':'准备插入 Y',594,142,Y,17)
    line([85,254],[711,254],L,2)
    seat([95,254],'head'+(tag?' @'+version:''),red,true,132)
    const homes={X:260,Y:392,A:524,B:656}
    nodes.forEach((n,i)=>{
     const x=aba?({A:327,B:489,C:651})[n]:homes[n],c=fail&&i===0?R:i===0?C:M
     seat([x+(i?0:shakeAt(err)),254],n,c,i===0,80)
     if(i===0){line([162,253],[x-43,253],red,2,[6,4]);label('▶',x-48,253,red,14)}
     else label('→',x-(aba?81:66),253,B,24)
    })
    const arrivals=aba?[[.68,489],[1.12,651],[1.64,327]]:[[1.12,392]]
    arrivals.forEach(([at,x])=>{pulse([565,174],[x,232],(t-at+.29)/.29,Y);charge(x,254,95,50,(t-at)*3.5,Y)})
    if(!aba){pulse([209,174],[103,231],(t-1.28)/.34,R,'CAS');charge(95,254,140,50,(t-1.62)*3,R)}
    pulse([209,174],[103,231],(t-2)/.36,red,'CAS')
    charge(95,254,140,50,(t-2.36)*2,red)
    label(aba?finish?tag?'(A, 0) ≠ (A, 3)  ·  拒绝旧快照':'A == A  ·  旧 next 把 B 错接回来':tag?'检查 (指针, 版本)':'A 的地址能回来，后继却已改变':finish?'CAS 成功  ·  X → Y → A → B':t>=1.62?'CAS 失败  ·  当前 Y ≠ 预期 A':'发布前先把新结点的 next 填好',400,338,red,18)
    return [aba?(finish?tag?'原子比较整对值，版本变过，必须重新读取栈顶。':'B 已不属于栈。只比较地址让过期的 next 覆盖了当前栈顶。':'弹栈需要同时相信旧头与它的后继。请盯住 A 的下一格。'):t<1?'X 尚未发布，先令 X.next 指向读到的头 A。':t<2?'Y 先成功，旧 CAS 不能直接覆盖 Y。':'重读头 Y，修正 X.next，再以 Y 为预期值提交。',red,err]
   }}
 })
 register('os_sem_vs_mon',
  menu('kind','同步方式',['信号量 · 先等资源','管程 · 条件变量'])+button('ok','按正确顺序执行')+button('flip','交换两个 P',true),
  ()=>({kind:0,bad:false}),k=>{
  const {C,R,Y,M,W,B,L,seat,panel,head,label,line,pulse,charge,bar,bg,shakeAt}=k
  return {duration:8,act(s,id){s.bad=id==='flip';if(s.bad)s.kind=0},
   paint(s,z,j,u,lab){
    const mon=lab?!!s.kind:z>=3,dead=lab?s.bad:!mon,t=lab?z/2:mon?z-3:z
    const cycle=dead&&t>=2.12,err=cycle?(t-2.12)*(lab?2.6:3):-1
    // A granted full/empty permit is no longer in the semaphore's count.
    const owner=dead?(t>=.7?'C':'—'):mon&&t>=.33&&t<1.16?'C':t>=1.43&&t<2.16?'P':t>=2.39&&t<2.95?'C':'—'
    const item=!dead&&t>=1.78&&t<2.8,empty=+(t<(dead?1.72:1.28)||!dead&&t>=2.99)
    const x=400+shakeAt(err),color=cycle?R:mon?B:C
    bg(owner==='C'?153:owner==='P'?649:x,196,color)
    head(mon?'管程  /  一个锁与两个条件变量':'信号量  /  一个槽位',cycle?'DEADLOCK':dead?'错误顺序':mon?'while (count == 0)':'先资源 · 后互斥',color)
    const cops=dead?['P(mutex)','P(full)','取出数据']:mon?['lock()','notEmpty.wait()','重取锁 · 复查','取出 · 解锁']:['P(full)','P(mutex)','取出 · V(mutex)','V(empty)']
    const pops=mon?['lock()','放入一件','notEmpty.signal()','unlock()']:['P(empty)','P(mutex)','放入 · V(mutex)','V(full)']
    const ci=dead?(t<1?0:1):mon?(t<.7?0:t<2.12?1:t<2.72?2:3):t<2.28?0:t<2.56?1:t<2.97?2:3
    const pi=t<(dead?1.68:1.22)?-1:dead?(t<2?0:1):mon?(t<1.58?0:t<1.9?1:t<2.07?2:3):t<1.38?0:t<1.65?1:t<2.2?2:3
    for(const i of [0,1]){
     const a=i?566:24,c=cycle?R:i?Y:C,row=i?pi:ci
     panel(a,75,210,224,i?'P  /  生产者':'C  /  消费者',c,cycle||owner===(i?'P':'C')||(!i&&t<1))
     ;(i?pops:cops).forEach((v,h)=>{
      if(h===row){k.rect(a+11,126+h*41,188,35,c+'25',7);k.rect(a+11,131+h*41,2,25,c,1)}
      label(v,a+105,144+h*41,h===row?c:M,16)
     })
    }
    panel(x-124,75,248,224,mon?'监视器  /  count':'许可数  /  可用量',color)
    seat([x,149],mon?'锁 · '+owner:'mutex = '+ +(owner==='—')+'  /  '+owner,cycle?R:owner==='P'?Y:C,owner!=='—',190)
    k.glass(x-90,185,180,53,item?Y:M,.7)
    if(item)bar(x-73,227,146,1,Y,3)
    label(item?'■  已放入一件':'□  空槽',x,210,item?Y:M,17)
    label(mon?'count = '+ +item:'empty = '+empty+'   full = 0',x,269,cycle?R:M,16)
    line([122,342],[678,342],L,1,[5,5])
    const blocked=dead?t>=1:mon?t>=1.16&&t<2.04:t>=.51&&t<2.26
    seat([179,342],blocked?(mon?'notEmpty  /  C':'等 full  /  C'):!dead&&t>=2.8?'C 已取走':'条件等待  [  ]',cycle?R:blocked?C:M,blocked,220)
    seat([620,342],cycle?'等 mutex  /  P':mon&&t>=2.04&&t<2.39?'C 等重获锁':'锁队列  [  ]',cycle?R:M,cycle,220)
    if(dead){
     pulse([229,144],[308,148],(t-.34)/.36,C,'P')
     pulse([118,203],[171,319],(t-1)/.4,R,'C')
     pulse([620,190],[620,317],(t-1.78)/.34,R,'P')
     if(cycle){pulse([290,342],[508,342],(t-2.12)*1.8,R,'互等',-16);pulse([508,342],[290,342],(t-2.16)*1.8,R,'',18)}
    }else{
     pulse([133,260],[178,321],mon?(t-.78)/.38:(t-.16)/.35,C,'C')
     pulse([564,185],[430,212],(t-1.43)/.35,Y,'1')
     pulse([590,295],[247,320],(t-(mon?1.77:2.06))/(mon?.27:.2),B,mon?'唤醒':'V',-22)
     pulse([302,212],[224,244],(t-2.5)/.3,C,'1')
     charge(400,212,188,59,(t-1.78)*3,Y)
    }
    const msg=dead?(cycle?'C 持锁等货，P 已预留空位却拿不到锁，谁都不能继续。':t<1?'单槽为空。C 先拿走互斥许可，尚未检查是否有货。':'C 睡在 full 上，仍占着 mutex；P 也必须先拿锁才能放入。'):mon?(t<1.16?'C 在锁内检查 count，发现槽里没有东西。':t<2.04?'等待与解锁原子衔接，P 终于能进来放入一件。':t<2.8?'P 通知后解锁。C 拿回锁，重新检查 count。':'C 取走一件并通知空位，随后解锁。'):t<1.43?'先等 full，C 睡眠时不占 mutex。P 能正常申请空槽。':t<2.26?'P 入槽并解锁。V(full) 交给等待的 C。':'C 先得到满槽许可，再取锁消费，最后归还空槽许可。'
    return [msg,color,err]
   }}
 })
 register('os_hoare_vs_mesa',
  menu('rule','通知语义',['Hoare · 立即移交','Mesa · 重新竞争'])+menu('barge','新来者',['B 尝试插队','无 B'])+button('loop','用 while 复查')+button('once','Mesa 用 if 代替 while',true),
  ()=>({rule:0,barge:0,once:false}),k=>{
  const {C,Y,B,R,M,L,W,bg,head,line,rect,glass,seat,pulse,charge,shakeAt,label,ease}=k
  return {duration:8,act(s,id){s.once=id==='once';if(s.once){s.rule=1;s.barge=0}},
   paint(s,z,j,u,lab){
    const mesa=lab?!!s.rule:z>=3,t=lab?z/2:mesa?1.58+(z-3)*1.42/3:z
    const race=mesa&&!s.barge,fail=race&&s.once&&t>=2.76,err=fail?(t-2.76)*4:-1
    const release=2.01,take=race?2.23:mesa?2.78:2.46
    const owner=t<.5?'A':t<.75?'—':t<(mesa?release:2.04)?'P':!mesa?(t<2.74?'A':'P'):race&&t<2.46?'B':t>=2.92&&!fail?'—':'A'
    const hold=t>=1.43&&t<take,who=owner==='P'?Y:owner==='B'?B:C,tone=fail?R:mesa?B:C
    bg(320+ease((t-1.5)*2)*250,owner==='P'?124:228,tone)
    head(mesa?'Mesa  /  就绪后重新竞争':'Hoare  /  立即交接持锁权',fail?'EMPTY READ':'锁持有者  '+owner,tone)
    const x=v=>155+588*v/3
    const rows=[['P',116,Y],['A',202,C],['B',288,B]]
    const spans=mesa?[[0,0,.5,1],[1,.75,2.01,0],[2,2.01,2.46,2],[3,race?2.46:2.01,fail?3:2.92,1]]:[[0,0,.5,1],[1,.75,2.04,0],[2,2.04,2.74,1],[3,2.74,3,0]]
    const signal=mesa?1.71:2.04
    for(const [id,y,c] of rows){
     const lit=owner===id
     seat([75,y],id+'  '+(id==='A'?'等待者':id==='P'?'生产者':'新来者'),lit?c:M,lit,102)
     line([155,y],[744,y],L,3)
     for(let i=0;i<13;i++)line([x(i/4),y-6],[x(i/4),y+6],L)
     if(id==='A'&&t>.5)line([x(.5),y],[x(Math.min(signal,t)),y],C,2,[4,6])
     if(id==='B'&&s.barge)label('本轮无 B',390,y-19,M,14)
     for(const [idx,a,b,whoIdx] of spans){
      if(rows[whoIdx][0]!==id||a>=t||id==='B'&&!race)continue
      const w=x(Math.min(b,t))-x(a)
      rect(x(a),y-9,w,18,(fail&&idx===3?R:c)+'40',6)
      rect(x(a),y-1,w,2,fail&&idx===3?R:c,1)
     }
     if(lit){k.glow(x(t),y,26,fail?R:c,.6);k.ring(x(t),y,6,fail?R:c,3)}
    }
    label('等待 · 释放锁',x(.51),169,C,15)
    label('放入 1',x(1.43),87,Y,15)
    label('signal',x(signal),140,Y,15)
    if(t>=signal-.25)pulse([x(signal),117],[x(signal),200],(t-signal+.25)/.25,mesa?B:Y,mesa?'就绪':'锁')
    if(!mesa)pulse([x(2.74),202],[x(2.74),116],(t-2.55)/.19,Y,'锁')
    if(race){
     pulse([x(2.01),117],[x(2.01),285],(t-1.79)/.22,B,'锁')
     pulse([x(2.46),287],[x(2.46),203],(t-2.24)/.22,C,'锁')
     label('B 先取走',x(2.22),317,B,15)
    }
    if(!mesa&&t>2.04)label('P 暂停',x(2.41),88,Y,15)
    line([x(t),64],[x(t),321],tone+'75',1,[4,6])
    seat([138,350],'槽内件数  '+ +hold,hold?Y:M,hold,196)
    const wait=t>=.5&&t<signal||race&&!fail&&t>=2.92
    seat([407,350],wait?'条件队列  [ A ]':'条件队列  [  ]',wait?C:M,wait,204)
    seat([664+shakeAt(err),350],fail?'空槽误取':t<take?'尚未取出':race?'B 已取出':'A 已取出',fail?R:t<take?M:race?B:C,fail,170)
    charge(138,350,201,45,(t-1.43)*4,Y)
    const msg=t<.75?'A 看见空槽，入条件队列并释放锁。':t<signal?'P 持锁放入一件，再通知等待者 A。':!mesa?'锁立即交给 A。P 暂停，等 A 交还管程后才继续。':t<2.01?'通知仅使 A 有资格争锁，P 此刻还在管程内。':!race?'这里没有 B。A 拿锁复查，确实还有一件可以取。':t<2.46?'P 解锁后 B 抢在 A 前面，先消费这唯一的一件。':fail?'if 跳过了重新检查，A 对空槽执行取出，逻辑出错。':'A 拿回锁后发现 count 又是 0，while 让它重新等待。'
    return [msg,tone,err]
   }}
 })
 register('os_raii_lock',
  menu('method','写法',['C++ · lock_guard','Python · with','手动配对'])+menu('exception','出口',['抛出异常','正常返回'])+button('manual','手写锁漏清理',true)+button('safe','用作用域管理'),
  ()=>({method:0,exception:0}),k=>{
  const {C,Y,R,W,B,M,L,head,bg,seat,charge,panel,pulse,shakeAt,rect,label,bar,line,ease}=k
  return {duration:8,act(s,id){
    if(id==='manual'){s.exception=0;s.method=2}
    if(id==='safe')s.method=0
   },paint(s,z,j,u,lab){
    const kind=lab?s.method:z<3?2:0,t=lab?z/2:z<3?z:z-3
    const py=kind===1,raw=kind===2,ex=!s.exception,lost=raw&&ex,leak=lost&&t>=1.78
    // Assume an outer catch and normal unwinding. The mutex outlives the throwing function.
    const owns=t>=.43&&(lost||t<1.88),arrive=t>=2.16,grant=!lost&&t>=2.52
    const err=leak?(t-1.78)*2.66:-1,clr=leak?R:grant?B:owns?Y:C
    bg(grant?646:owns?470:190,176,clr)
    head('作用域  /  异常由外层捕获',py?'PYTHON · WITH':raw?'MANUAL · LOCK':'C++ · LOCK_GUARD',clr)
    const lines=py?['with m:','    update()','    '+(ex?'raise Error()':'commit()'),'# 自动调用 __exit__','except Error: …']:raw?['m.lock();','update();',ex?'throw Error{};':'commit();','m.unlock();','catch (...) { … }']:['lock_guard<mutex> g(m);','update();',ex?'throw Error{};':'commit();','// 自动析构 g','catch (...) { … }']
    const idx=t<.54?0:t<1?1:t<1.48?2:t<1.96&&!lost?3:ex?4:5
    panel(23,72,336,255,'线程 A  /  执行路径',leak?R:C,!grant)
    lines.forEach((v,i)=>{
     const yy=137+i*40,hot=idx===i,skipped=lost&&i===3&&t>=1.41,c=hot?(i===2&&ex?R:i===3?Y:C):skipped?R:M
     if(hot){rect(36,yy-16,308,32,c+'24',5);rect(36,yy-11,3,22,c,1)}
     label(String(i+1),50,yy,hot?c:M,14)
     label(i===4&&!ex?'正常返回':v,73,yy,c,17,'left')
     if(skipped){line([69,yy],[192,yy],R,2);label('跳过',310,yy,R,14)}
    })
    if(lost&&t>=1.04&&t<1.95)pulse([308,213],[308,297],(t-1.04)/.6,R,'抛出',-4)
    const x=573+shakeAt(err)
    panel(390,72,385,255,'互斥锁 m  /  生命周期跨越函数',clr)
    k.ring(x,187,54,L,6)
    k.ring(x,187,54,clr,5,owns||grant?1:.2)
    label(owns?'A 持锁':grant?'B 持锁':'空闲',x,187,clr,19)
    const f=1-ease((t-1.45)/.53)
    if(f>.02){
     k.g.save();k.g.translate(582,282);k.g.scale(1,.2+.8*f);k.g.globalAlpha=f
     k.glass(-141,-22,282,44,raw?M:Y,.95)
     label(raw?'当前栈帧 · 无清理对象':py?'with 退出钩子 · __exit__':'栈上对象 g · 析构时解锁',0,0,raw?M:Y,16)
     k.g.restore()
    }else label(leak?'栈帧消失，锁仍被占用':ex?'外层捕获 · 锁已释放':'离开作用域 · 锁已释放',580,281,leak?R:M,16)
    pulse([355,136],[519,180],(t-.1)/.33,Y,'锁')
    if(!lost)pulse(raw?[355,257]:[580,264],[564,225],(t-1.51)/.37,Y,'解锁')
    if(!lost)charge(573,187,126,126,(t-1.88)*3,C)
    line([108,353],[703,353],L,2,[4,4])
    seat([155,353],t<1.95?'A · 临界区调用':'A · 已离开函数',leak?R:M,false,216)
    seat([652,353],grant?'B · 已进入':arrive?'B · 请求锁':'B · 尚未到达',grant?B:leak&&arrive?R:M,arrive,197)
    pulse([645,328],[632,205],(t-2.16)/.36,lost?R:B,'B')
    let msg=t<1?'同一把 m 仍存在，线程 A 先进入临界区。':ex&&t<1.5?'更新抛出异常，控制流将沿作用域退出。':raw?(lost?'手写 unlock 不在异常清理路径上。B 会被永久挡住。':'没有异常，手写 unlock 正常执行，B 随后可进入。'):py?'离开 with 时运行 __exit__，即使更新抛异常也释放锁。':'已构造的 g 在退出作用域时析构，释放 m，B 可以进入。'
    if(t<1&&!raw)msg=py?'进入 with 时获取锁，退出清理钩子已就位。':'g 在栈上构造并锁住 m，清理责任随对象保留。'
    return [msg,clr,err]
   }}
 })
 register('os_cpu_burst_dist',
  slider('n','2 ms 短段数',2,12,1)+slider('long','长段 / ms',10,80,2)+menu('order','执行顺序',['短段先跑','长段先跑'])+button('convoy','长作业堵在队首',true)+button('resetCase','还原 9 + 1'),
  ()=>({n:9,long:42,order:0}),k=>{
  const {C,Y,W,L,B,R,M,label,bg,head,bar,panel,charge,rect,line,shakeAt,ease,mix}=k
  return {duration:10,act(s,id){
    if(id==='convoy')s.order=1
    if(id==='resetCase')Object.assign(s,{n:9,long:42,order:0})
   },paint(s,z,j,u,lab){
    const {n,long}=s,total=2*n+long,queue=lab?!!s.order:z<3
    const show=lab||z>=2,clock=lab?total*ease(z/6):z<2?0:z<3?60*ease(u):z<4?2*ease(u):z<5?2+18*ease(u):20+40*ease(u)
    const tt=clock+1e-8,segments=[...Array(n).fill(2)]
    if(queue)segments.unshift(long);else segments.push(long)
    const begin=queue?long:0,delay=begin+2*(n-1),mean=begin+n-1
    const issue=queue&&show&&clock<long,err=issue?(lab?z*10/6:u*3):-1
    const tone=issue?R:queue?Y:C
    bg(64+674*clock/total,245,tone)
    head('单核  /  全部在 0 ms 就绪','总工作量  '+(2*n)+' + '+long+' = '+total+' ms',tone)
    const cells=[['按次数计',n/(n+1),n+' 短','1 长'],['按占用时间计',2*n/total,2*n+' ms',long+' ms']]
    cells.forEach(([title,r,left,right],i)=>{
     const x=24+i*384,v=lab?1:ease(z-i*.7+.12)
     panel(x,69,366,112,title,i?Y:C)
     rect(x+17,124,332,10,L,4)
     if(v>.001){
      rect(x+17,124,332*r*v,10,C,4)
      rect(x+17+332*r*v,124,332*(1-r)*v,10,Y,4)
     }
     label(left+' · '+(100*r).toFixed(1)+'%',x+17,155,C,15,'left')
     label(right+' · '+(100-100*r).toFixed(1)+'%',x+348,155,Y,15,'right')
    })
    label(show?queue?'长段先跑':'短段先跑':'一段 CPU 执行就是一个 burst',33,209,show?tone:W,17,'left')
    label('t = '+clock.toFixed(1)+' ms',763,209,W,17,'right')
    const scale=720/total
    let at=0,done=0
    for(const d of segments){
     const x=40+scale*at,w=d*scale-2,large=d===long,c=large?issue?R:Y:C
     const f=k.clamp((clock-at)/d),live=clock>=at&&clock<at+d
     rect(x,233,w,39,c+'29',4)
     if(f>0)rect(x,233,w*f,39,c+'85',4)
     if(large||w>22)label(d+'',x+w/2+(large?shakeAt(err):0),253,f>.6?W:c,15)
     if(live)bar(x,278,w,f,c,3)
     at+=d
     if(tt>=at)done++
    }
    const pos=40+720*clock/total
    line([pos,224],[pos,285],W,1.5)
    k.glow(pos,252,19,tone,.4)
    label('0',40,296,M,13);label(total+' ms',760,296,M,13,'right')
    const stats=[['已完成',done+' / '+(n+1)],['短段平均等候',mean+' ms'],['短段最大等候',delay+' ms'],['全程平均吞吐',((n+1)*1000/total).toFixed(1)+' 段/s']]
    stats.forEach(([name,val],i)=>{
     const cx=113+i*191
     label(name,cx,326,M,15);label(val,cx,355,i===2&&queue?R:i===3?W:C,19)
     if(i)line([cx-96,316],[cx-96,362],L)
    })
    const msg=!show?(j===0?'短段占九成次数。每段代表一次 CPU 需求，不等于一个进程。':'改按时长加权，唯一的长段占走 42 / 60 = 70% 的时间。'):tt>=total?'忽略切换开销，两种顺序总耗时相同，短请求的等待却不同。':queue?'队首长段会推迟所有短段，最后一个短段要等 '+delay+' ms 才开始。':clock<2?'从短段开始。只需 2 ms 就能完成第一个交互计算段。':done===n?'短段全部完成，长段仍在运行。短窗口与全程吞吐要分开看。':'短段依次完成，每个短段只给后面的请求增加 2 ms 等待。'
    return [msg,tone,err]
   }}
 })
 register('os_burst_predict',
  slider('alpha','α',0,1,.1)+slider('spike','第 4 次 / ms',8,32,2)+button('mid','平滑 · α=0.5')+button('chase','α=1 追着尖峰跑',true)+button('freeze','α=0 冻结',true),
  ()=>({alpha:.5,spike:20}),k=>{
  const {C,Y,M,W,L,R,B,head,bg,bar,line,label,rect,charge,seat,ease,shakeAt}=k
  const fmt=x=>String(+x.toFixed(4))
  return {duration:10,act(s,id){if(id==='mid')s.alpha=.5;if(id==='chase')s.alpha=1;if(id==='freeze')s.alpha=0},
   paint(s,z,j,u,lab){
    const a=s.alpha,actual=[4,4,4,s.spike,4,4],data=[8]
    actual.forEach(v=>data.push(a*v+(1-a)*data.at(-1)))
    const step=lab?z:[0,u,1+2*u,3+u,4+2*u,6][j],n=Math.max(0,Math.ceil(step)-1),v=ease(step-n),done=step>=6
    const bad=(a===1||a===0)&&step>3.45,err=bad?(step-3.45)*10/6:-1,c=bad?R:C
    const x=i=>89+107*i,y=ms=>279-195*ms/Math.max(24,s.spike)
    bg(x(n+v),y(data[n+1]),c)
    head('指数移动平均  /  毫秒','α = '+a.toFixed(1)+'   ·   1 − α = '+(1-a).toFixed(1),c)
    const max=Math.max(24,s.spike)
    for(let h=0;h<=4;h++){
     const m=max*h/4
     line([72,y(m)],[762,y(m)],L,1,[3,6])
     label(fmt(m),54,y(m),M,13,'right')
    }
    label('实测段长',90,66,Y,14,'left');label('更新后的估计',208,66,c,14,'left')
    if(!lab&&j===5)label('虚线对照 · α = 1',741,66,B,14,'right')
    for(let i=0;i<=6;i++){
     const X=x(i)
     label(i===0?'初猜':'第 '+i+' 次',X,296,i===n+1?W:M,14)
     if(!i)continue
     const h=actual[i-1],H=y(h),f=ease((step-i+1)*2.5)
     rect(X-19,H,38,279-H,Y+'17',4)
     if(f>0)rect(X-19,279-(279-H)*f,38,(279-H)*f,Y+'75',4)
     label(String(h),X-28,H-9,f?Y:M,14)
     if(!lab&&j===5)line([x(i-1),y(i===1?8:actual[i-2])],[X,H],B,2,[5,4])
    }
    for(let i=0;i<=n+1;i++){
     const live=i===n+1,t=live?v:1,ms=live?k.mix(data[i-1],data[i],v):data[i],X=x(i-1+t),Y0=y(ms)
     if(i)line([x(i-1),y(data[i-1])],[X,Y0],c,2.6)
     if(i===0||t>.02){
      k.glow(X,Y0,live?23:12,c,.38)
      k.ring(X,Y0,live?5:3.5,c,2.5)
      if(t>.98)label(fmt(data[i]),X+4,Y0-17,c,14)
     }
    }
    const left=a*actual[n],right=(1-a)*data[n]
    const text='τ'+(n+2)+' = '+a.toFixed(1)+' × '+actual[n]+' + '+(1-a).toFixed(1)+' × '+fmt(data[n])+' = '+fmt(data[n+1])+' ms'
    label(step===0?'τ1 = 8 ms   ·   尚未观察到任何实际执行段':text,400+shakeAt(err),328,step===0?M:c,18)
    label('本次观测',33,360,Y,14,'left');bar(118,358,225,a,Y)
    label('以往估计',402,360,C,14,'left');bar(494,358,226,1-a,C)
    if(step>0)charge(x(n+1),y(data[n+1]),68,44,(step-n-.8)*5,c)
    const msg=bad?(a===1?'只看最近一次，尖峰把下次估计抬到 '+s.spike+' ms，再立刻跌回 4 ms。':'观测权重为零，初始的 8 ms 永远不更新。'):done?'较大的 α 追得更紧，也会把偶然的尖峰带进下一次预测。':step===0?'浅色柱是随后要揭晓的实际值，预测器还只能用初猜。':n===3?'读到长段才更新。新估计用于下一次，不能预知刚才的尖峰。':'新观测贡献 '+fmt(left)+' ms，旧估计贡献 '+fmt(right)+' ms，两份相加。'
    return [msg,c,err]
   }}
 })
 register('os_multicore_affinity',
  menu('plan','双核运行',['固定原核','逐轮交换','B 每轮迟到 3 ms','成组对齐'])+slider('cold','冷启动 / ms',1,5,1)+button('swap','每轮强制迁移',true)+button('gang','伙伴成组运行'),
  ()=>({plan:0,cold:2}),k=>{
  const {C,Y,M,R,W,L,B,label,head,rect,bg,bar,line,charge,panel,pulse,shakeAt,ease}=k
  return {duration:10,act(s,id){if(id==='swap')s.plan=1;if(id==='gang')s.plan=3},
   paint(s,z,j,u,lab){
    const mode=lab?s.plan:j<3?0:j<5?1:u<.5?2:3,mig=mode===1,lag=mode===2?3:0
    const rows=[],base=12+s.cold
    let total=0
    for(let r=0;r<3;r++){
     const warm=r===0||mig?s.cold:0
     rows.push({start:total,warm,flip:mig&&(r%2===1)})
     total+=warm+4+lag
    }
    const progress=lab?3*ease(z/6):[0,ease(u),1+2*ease(u),2*ease(u),2+ease(u),3][j]
    const r=Math.min(2,Math.floor(progress)),row=rows[r]
    const t=row.start+(row.warm+4+lag)*(progress-r)
    const err=mig&&r>0?(progress-1)*2.1:-1,tone=mig&&r?R:lag?Y:C
    const fit=v=>141+605*v/Math.max(12+3*s.cold,base+9)
    bg(fit(t),261,tone)
    head(['固定原核','逐轮交换','伙伴迟到','成组对齐'][mode]+'  /  轮末屏障','第 '+(r+1)+' 轮   ·   '+t.toFixed(1)+' / '+total+' ms',tone)
    for(let i=0;i<2;i++){
     const x=i?445:26,id=i!==+row.flip?'B':'A',c=id==='A'?C:B
     const dt=t-row.start-i*lag,heating=dt>=0&&dt<row.warm,wait=dt>=row.warm+4&&t<total-1e-6&&lag
     panel(x,70,329,118,'CORE '+i+'  /  '+id+' 的工作集',c)
     const status=dt<0?'还未调度':heating?'重热 '+s.cold+' ms':wait?'等 B 到屏障':dt>=row.warm+4?'本轮完成':'执行 4 ms'
     label(status,x+312,91,heating?Y:wait?R:c,15,'right')
     label('私有缓存',x+14,135,M,14,'left')
     const fill=row.warm?k.clamp(dt/row.warm):1
     for(let h=0;h<8;h++){
      const xx=x+93+h*27+(heating?shakeAt(err):0)
      const old=i===0?B:C,prev=row.flip?old:i?C:B
      rect(xx,125,22,22,h<fill*8?c:r?prev+'77':L,4)
     }
     bar(x+13,165,302,(dt-row.warm)/4,c)
    }
    if(mig&&r>0){
     const f=(progress-r)*3.8
     pulse([356,111],[444,111],f,row.flip?C:B,row.flip?'A':'B',-16)
     pulse([444,144],[356,144],f,row.flip?B:C,row.flip?'B':'A',16)
    }
    label('金 · 预热',38,211,Y,14,'left');label('青 · A',160,211,C,14,'left');label('蓝 · B',254,211,B,14,'left')
    label('斜线 · 等待伙伴',374,211,R,14,'left');label('虚线 · 屏障',740,211,M,14,'right')
    for(let i=0;i<2;i++){
     const yy=236+43*i
     label('核 '+i,62,yy+13,M,16)
     for(const v of rows){
      const start=v.start+i*lag,end=start+v.warm+4,c=(i!==+v.flip)?B:C
      for(const [a,b,col] of [[start,start+v.warm,Y],[start+v.warm,end,c]]){
       if(a===b)continue
       rect(fit(a),yy,fit(b)-fit(a)-1,26,col+'33',4)
       if(t>a)rect(fit(a),yy,fit(Math.min(t,b))-fit(a),26,col+'b0',4)
      }
      if(!i&&lag)for(let p=fit(end);p<fit(end+lag)-8;p+=7)line([p,yy+24],[p+8,yy+2],R,1.4)
      const bound=fit(v.start+v.warm+4+lag)
      if(!i)line([bound,229],[bound,312],M,1,[4,4])
     }
    }
    line([fit(t),229],[fit(t),311],W,1.8);k.glow(fit(t),270,28,tone,.45)
    label('每核纯计算 12 ms   +   预热 '+s.cold*(mig?3:1)+' ms   +   伙伴延迟 '+lag*3+' ms',400,337,W,16)
    label('完工 '+total+' ms   /   较固定同时派发 '+(total-base)+' ms 额外耗时',400,363,tone,16)
    const msg=mig?'每次换核都要重建工作集。两核同时预热，墙钟按一份计算。':lag?'只有 A 先运行，每轮都在屏障前多等 3 ms，三轮多等 9 ms。':mode===3?'绑定原核且同时派发伙伴，省去屏障前的额外等待。':r?'前一轮的工作集还在同一个核，后两轮直接计算。':'A、B 同时开始。每核仅能保留一个工作集，首次都要预热。'
    return [msg,tone,err]
   }}
 })
 register('os_starvation_matrix',
  slider('gap','短作业到达间隔 / 片',1,4,1)+menu('boost','MLFQ',['不提升','每 8 片提升'])+button('full','每片都来短作业',true)+button('lift','开启周期提升'),
  ()=>({gap:1,boost:0}),k=>{
  const {Y,C,L,B,M,W,R,rect,bg,label,head,line,bar,charge,ease,shakeAt}=k
  const policies=['FCFS','RR','SRTF','MLFQ','Priority']
  function trace(policy,gap,boost){
   // L precedes S0. Requeue before the next arrival. One high-level quantum per boost.
   let left=8,q=['L'],service=0,waiting=0
   return Array.from({length:32},(_,i)=>{
    if(i%gap===0)q.push('S')
    const promoted=policy==='MLFQ'&&boost&&left>0&&i>0&&i%8===0
    let at=0
    if(promoted)at=q.indexOf('L')
    else if(policy==='Priority'||policy==='MLFQ'||policy==='SRTF'&&left>1)
     at=Math.max(0,q.indexOf('S'))
    const id=q.splice(at,1)[0]||'—'
    if(id==='L'){
     service++
     if(--left){
      if(policy==='RR')q.push('L')
      else q.unshift('L')
     }
    }else if(left)waiting++
    return {id,promoted,service,waiting,left}
   })
  }
  return {duration:10,act(s,id){
   if(id==='full'){s.gap=1;s.boost=0}
   if(id==='lift')s.boost=1
  },paint(s,z,j,u,lab){
   const boost=lab?!!s.boost:j===5,risk=s.gap===1,at=lab?32*ease(z/6):j===5?32*ease(u):Math.min(32,z*8)
   const n=Math.floor(at),x=t=>159+t*15.45,warning=risk&&at>=8,err=warning&&!boost?(at-8)*.2:-1
   bg(x(at),120+Math.min(4,j)*44,warning&&!boost?R:C)
   head('饥饿压力台  /  单核 · 每格一片','t = '+n+' / 32   ·   每 '+s.gap+' 片到达 S',warning?Y:C)
   label('■  L · 剩 8 片',36,76,C,14,'left');label('■  S · 需 1 片',190,76,Y,14,'left')
   label('提升间隔 · '+(boost?'8 片':'关闭'),362,76,B,14,'left');label('L 已得 / 已等',715,76,M,14)
   const snapshots=[]
   policies.forEach((id,i)=>{
    const y=107+48*i,events=trace(id,s.gap,boost),last=events[n-1]||{service:0,waiting:0,left:8}
    snapshots.push(last)
    const alert=warning&&!last.service&&i>=2&&!((boost&&i===3))
    const active=lab||[0,0,1,2,4,3][j]===i||i===3&&j===4
    label(id,32+(alert?shakeAt(err):0),y+12,alert?R:active?W:M,17,'left')
    for(const [h,ev] of events.entries()){
     const f=k.clamp(at-h),c=ev.id==='L'?C:ev.id==='S'?Y:L
     rect(x(h),y,13,23,L,3)
     if(f>0)rect(x(h),y,13,23,c+(active?'cf':'77'),3)
     if(ev.promoted){
      label('▲',x(h)+6,y-8,B,11)
      charge(x(h)+6,y+11,22,33,(at-h)/2,B)
     }
     if(f>0&&f<1)k.glow(x(h)+6,y+12,24,c,.62)
    }
    bar(159,y+29,492,last.service/8,alert?R:C,3)
    label(last.service+' / '+last.waiting,716,y+12,alert?R:last.left?M:C,17)
   })
   line([x(at)-1,95],[x(at)-1,326],W,1.5)
   const curr=snapshots[3]
   label('MLFQ   ·   已服务 '+curr.service+' 片   /   仍需 '+curr.left+' 片   /   已等 '+curr.waiting+' 片',400,360,boost?B:warning?R:M,16)
   const msg=lab?(boost?'每 8 片把仍在等待的 L 调到高队首，运行一片后再降级。':risk?'若短作业永远不断，下面三行的 L 都会一直等待。':'抵达间隙让出了 CPU，观察每行 L 何时收齐 8 片。'):['L 已在队中。S 从 0 时刻起每片来一个，恰好占满整核。','先来先服务，L 在首个 S 前面，前八片全归 L。','RR 到期先回队尾，再加新请求。老请求能逐渐向前。','每次选择，S 都只剩一片，L 还剩八片。','只要上层不断有活，低优先级队列永远没有机会。','同样的到达序列下，看蓝色标记给 L 带来的三个机会。'][j]
   return [msg,boost?B:warning?R:C,err]
  }}
 })
 register('os_lottery_stride',
  slider('count','总时间片',6,60,6)+button('seed','更换抽签样本')+button('loss','抽中连败样本',true)+button('normal','回到默认'),
  ()=>({count:30,seed:61}),k=>{
  const {C,B,Y,M,L,R,W,label,rect,line,bg,head,bar,pulse,charge,shakeAt,ease,ring}=k
  const ids='ABC',step=[60,30,20],colors=[C,Y,B]
  function run(seed,count){
   let x=seed,pass=[0,0,0]
   const actual=[0,0,0],fixed=[0,0,0]
   return Array.from({length:count},()=>{
    x=(Math.imul(1664525,x)+1013904223)>>>0
    const ticket=Math.floor(x/4294967296*6),lot=ticket===0?0:ticket<3?1:2
    const stride=pass.indexOf(Math.min(...pass))
    actual[lot]++;fixed[stride]++;pass[stride]+=step[stride]
    return {lot,stride,pass:[...pass],actual:[...actual],fixed:[...fixed],ticket}
   })
  }
  return {duration:10,act(s,id){
    if(id==='loss'){s.seed=45;s.count=30}
    if(id==='normal'){s.seed=61;s.count=30}
    if(id==='seed')s.seed=(s.seed+997)>>>0
   },paint(s,z,j,u,lab){
    const count=s.count,data=run(s.seed,count),rare=s.seed===45
    const t=lab?count*z/6:[ease(u),1+5*ease(u),6,6+3*u,9+3*u,12+18*ease(u)][j]
    const n=Math.min(count,Math.floor(t)),ev=data[n-1]||{pass:[0,0,0],actual:[0,0,0],fixed:[0,0,0]}
    const bad=rare&&n>=6&&!ev.actual[0],err=bad?(t-6)/3:-1
    const w=568/count
    bg(143+t*w,bad?160:230,bad?R:B)
    head('比例份额  /  A : B : C = 1 : 2 : 3','第 '+n+' / '+count+' 片   ·   种子 '+s.seed,bad?R:C)
    label('抽签池',34,85,M,15,'left')
    for(let i=0;i<6;i++){
     const id=i===0?0:i<3?1:2,x=156+i*44,c=colors[id],lit=i===ev.ticket
     rect(x-17,68,34,34,c+(lit?'62':'17'),7)
     label(ids[id],x,85,c,16)
     if(lit){ring(x,85,18,c,1.5);k.glow(x,85,21,c,.38)}
    }
    label(rare?'精选样本 · A 首次胜出在第 26 片':'每片重抽  /  票数保持不变',754,85,rare?R:M,15,'right')
    for(let row=0;row<2;row++){
     const y=row?200:134,counts=row?ev.fixed:ev.actual
     label(row?'Stride':'Lottery',33,y+13,row?B:bad?R:C,17,'left')
     for(let h=0;h<count;h++){
      const id=row?data[h].stride:data[h].lot,c=colors[id]
      const f=ease((t-h)*1.6)
      rect(139+h*w,y,w-2,27,L,3)
      if(f>0){
       rect(139+h*w,y,w-2,27,c+'a0',3)
       if(w>17)label(ids[id],139+(h+.5)*w-1,y+14,W,13)
      }
      if(h>0&&h%6===0)line([138+h*w,y-5],[138+h*w,y+33],M)
     }
     if(n)label(ids[row?ev.stride:ev.lot],747,y+13,colors[row?ev.stride:ev.lot],18)
     label('A / B / C    '+counts.join(' / '),139+(bad&&!row?shakeAt(err):0),y+45,bad&&!row?R:M,15,'left')
     label(row?'每片  +60 / +30 / +20':'长期期望  1/6、2/6、3/6',708,y+45,M,14,'right')
    }
    const next=ev.pass.indexOf(Math.min(...ev.pass))
    for(let i=0;i<3;i++){
     const x=29+250*i,c=colors[i],hot=i===next
     k.glass(x,275,236,91,c,hot?.93:.35)
     label(ids[i]+'   pass = '+ev.pass[i],x+17,301,c,17,'left')
     if(hot)label('下次',x+215,301,c,13,'right')
     bar(x+17,321,202,ev.pass[i]/Math.max(60,...ev.pass),c,5)
     label('步长 60 / '+(i+1)+' = '+step[i],x+17,346,M,14,'left')
     if(i===ev.stride&&n)charge(x+118,321,240,96,t-n,c)
    }
    const text=rare?(bad?'这是特意选出的样本。A 票数没有改变，却一直抽不中。':n>=26?'第 26 片才抽中 A。有限样本偏离期望并不违反概率。':'盯住 A 何时首次在上轨拿到时间片。'):lab?'上轨重抽，下轨选最小 pass。换种子不会改变下轨。':['六张票中 A 有一张、B 两张、C 三张。','彩票不补偿前几次连败，短窗口可能有明显偏差。','步长与票数成反比，票越多，跑一片后 pass 增加越少。','三者一直就绪。最小 pass 先跑，同值依 A、B、C 破平。','只给赢家加步长，观察 A B C C B C 的重复顺序。','每六片三人的 pass 恰好相等，步长调度的份额已经对齐。'][j]
    return [text,bad?R:C,err]
   }}
 })
 register('os_dining_lawyers',
  menu('rule','拿叉规则',['全员先取左叉','4 号反向','最多 4 人入座'])+button('fail','同时抓左叉',true)+button('order','打破对称')+button('limit','限流一席'),
  ()=>({rule:1}),k=>{
  const {C,Y,R,B,M,W,L,ring,label,rect,seat,pulse,head,panel,bg,line,charge,ease,shakeAt}=k
  const polar=(i,r)=>[237+r*Math.sin(i*2*Math.PI/5),218-r*Math.cos(i*2*Math.PI/5)]
  return {duration:11,act(s,id){
   if(id==='fail')s.rule=0;if(id==='order')s.rule=1;if(id==='limit')s.rule=2
  },paint(s,z,j,u,lab){
   const rule=lab?s.rule:z<3?0:1,t=lab?z:rule?(z-3)*2:z*2,dead=!rule&&t>=3.4
   const err=dead?(t-3.4)*(lab?11/6:1.5):-1,color=dead?R:rule===2?B:C
   // Both 0 and 4 request fork 0 under the asymmetric policy. Pick 0 for this interleaving.
   const first=lab?1.1:rule?.65:2.1,initial=rule?4:5
   const order=[3,2,1,0,4],p=rule?k.clamp((t-1.98)/4)*5:0,idx=Math.floor(p)
   const fin=rule?order.slice(0,idx):[],live=rule&&t>=1.98?order[idx]:null,v=p-idx
   const holder=Array(5).fill(null)
   if(t>=first)for(let i=0;i<initial;i++)if(!fin.includes(i))holder[i]=i
   if(rule===2&&idx>=1&&idx<5)holder[4]=4
   if(rule===1&&idx===4)holder[0]=4
   if(live!=null&&v>=.3){holder[(live+1)%5]=live;holder[live]=live}
   const center=live!=null&&v>=.3?'P'+live+' 进餐':dead?'互相等待':idx===5?'全部完成':'等待取叉'
   bg(237,218,color)
   head('哲学家就餐  /  五人各需两把叉',['全员先左','P4 先右','最多四席'][rule],color)
   ring(237,218,135,L,1.5);ring(237,218,91,L,1)
   for(let i=0;i<5;i++){
    const a=polar(i,135),b=polar((i+1)%5,135)
    if(dead){
     line(a,b,R+'88',1.7)
     pulse(a,b,((t-3.4)*1.7+i*.19)%1,R)
    }
    if(t>first&&holder[(i+1)%5]!=null&&holder[(i+1)%5]!==i&&i!==4)
     line(a,polar(i+.5,90),dead?R:Y,1.4,[4,5])
   }
   for(let i=0;i<5;i++){
    const home=polar(i-.5,91),owner=holder[i],a=owner==null?home:polar(owner+(i===owner?-.24:.24),102)
    const dt=owner==null?0:owner===i&&i<initial?(t-first)*2.9:owner===4&&rule===1&&i===0?(p-4)*5:owner===4&&rule===2&&i===4?(p-1)*5:(v-.3)*5
    const x=k.mix(home[0],a[0],ease(dt)),y=k.mix(home[1],a[1],ease(dt))
    const c=owner==null?M:dead?R:owner===live?C:Y
    if(owner!=null){line([x,y],polar(owner,135),c+'88',1.5);pulse(home,a,dt,c)}
    k.glass(x-18,y-14,36,28,c,.92,7);label('F'+i,x,y,c,14)
   }
   for(let i=0;i<5;i++){
    const [x,y]=polar(i,135),done=fin.includes(i),eat=i===live&&v>=.3
    const c=dead?R:eat?C:done?B:rule===2&&i===4&&idx===0?M:W
    const dx=dead?shakeAt(err+i*.018):0
    rect(x-24+dx,y-18,48,36,'#0c1d30',17);k.stroke(c,1.5)
    label('P'+i,x+dx,y,c,17)
    if(eat){ring(x,y,27,C,2,(v-.3)/.7);charge(x,y,60,48,(v-.3)*2,C)}
   }
   label(center,237,209,color,16);label(fin.length+' / 5',237,233,M,15)
   panel(460,74,312,294,'持有者与等待目标',color)
   for(let i=0;i<5;i++){
    const yy=141+41*i,owned=holder.flatMap((v,h)=>v===i?['F'+h]:[])
    const moving=i===live&&v>=.3,done=fin.includes(i),out=i===4&&rule===2&&idx===0
    const want=i===4&&rule===1?(owned.length?4:0):owned.length?(i+1)%5:i
    const desc=done?'已归还':moving?'进餐中':out?'门外等候':t<first?'申请 F'+want:'等 F'+want
    label('P'+i,490,yy,W,16);label(owned.join(' + ')||'—',581,yy,owned.length?Y:M,15)
    label(desc,748,yy,dead?R:moving?C:done?B:M,15,'right')
    line([478,yy+20],[754,yy+20],L)
   }
   label(dead?'环  0 → 1 → 2 → 3 → 4 → 0':fin.length?'完成  '+fin.join(' → '):rule===2?'门内仅有四人':'左叉 i  /  右叉 (i+1) mod 5',616,345,color,14)
   const text=dead?'人人都占有一把，又都等邻居的另一把。无人可以吃完归还。':!rule?'五人按同一顺序拿左叉。每一把都被占住了。':idx===5?'这一轮五人都已完成。没有死锁并不自动保证长期公平。':idx?'吃完归还两把，等待链从可运行的一端逐个解开。':rule===2?'P4 暂未入座，F4 留给 P3。有人完成后才让 P4 进入。':'P4 与 P0 都先要 F0，本轮由 P0 拿到。F4 留给 P3。'
   return [text,color,err]
  }}
 })
 register('os_rag_detect',
  menu('request','P2 请求',['不再申请','等 1 份 S'])+button('hold','P2 也等 S',true)+button('more','增补 1 份 R')+button('initial','恢复初始'),
  ()=>({request:0,extra:0}),k=>{
  const {C,Y,B,R,M,W,L,g,head,label,line,rect,ring,seat,pulse,charge,panel,bg,shakeAt,ease}=k
  const proc=[[242,102],[242,276],[91,329]],res=[[89,189],[396,189]]
  const alloc=[[1,0],[0,1],[1,0]],fmt=a=>'('+a.join(',')+')'
  function reduce(req,extra){
   let work=[extra,0],states=[{left:[0,1,2],work}]
   for(;;){
    const left=states.at(-1).left
    const pick=left.find(i=>req[i].every((n,h)=>n<=work[h]))
    if(pick===undefined)return states
    work=work.map((n,h)=>n+alloc[pick][h])
    states.push({left:left.filter(i=>i!==pick),pick,work})
   }
  }
  return {duration:9,act(s,id){
   if(id==='hold'){s.request=1;s.extra=0}
   if(id==='more')s.extra=1
   if(id==='initial'){s.request=0;s.extra=0}
   if(id==='request')s.extra=0
  },paint(s,z,j,u,lab){
   const req=[[0,1],[1,0],[0,+(lab?s.request:j===5)]],st=reduce(req,s.extra)
   const p=lab?z*3/6:k.clamp((z-2)/2.95)*3
   const index=Math.min(st.length-1,Math.floor(p)),{left,work}=st[index],pick=st[index+1]?.pick
   const fail=pick==null&&left.length>0,done=!left.length,tone=fail?R:done?C:Y
   const err=fail?(lab?z*1.5:u*3):-1,v=p-index
   bg(pick!=null?proc[pick][0]:240,201,tone)
   head('多实例资源图  /  检测当前等待',fail?'不可化简':done?'全部化简':'Work = '+fmt(work),tone)
   function edge(a,b,c,flow){
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
    const start=[a[0]+dx*36/d,a[1]+dy*36/d],end=[b[0]-dx*38/d,b[1]-dy*38/d]
    line(start,end,c,1.6)
    g.save();g.translate(...end);g.rotate(Math.atan2(dy,dx));g.beginPath()
    g.moveTo(1,0);g.lineTo(-10,-5);g.lineTo(-10,5);g.closePath();g.fillStyle=c;g.fill();g.restore()
    if(flow!=null)pulse(start,end,flow,c)
   }
   for(const i of left){
    const r=alloc[i][0]?0:1,cc=fail?R:C
    edge(res[r],proc[i],cc)
    if(i===2&&req[i][1]){
     const edgeColor=fail?R:Y
     line([121,329],[396,329],edgeColor,1.6);line([396,329],[396,296],edgeColor,1.6)
     edge([396,332],res[1],edgeColor,pick===i?v*2:null)
    }else if(req[i][1]||req[i][0])edge(proc[i],res[req[i][0]?0:1],fail?R:Y,pick===i?v*2:null)
    if(pick===i){
     pulse(proc[i],res[r],(v-.38)/.5,C,'归还')
     charge(res[r][0],res[r][1],94,79,(v-.82)*5,C)
    }
   }
   res.forEach(([x,y],i)=>{
    const n=i?1:2+s.extra
    k.glass(x-44,y-33,88,66,C,.95,10)
    label((i?'S':'R')+' × '+n,x,y-11,C,16)
    for(let h=0;h<n;h++){
     const x0=x+(h-(n-1)/2)*19
     ring(x0,y+13,6,M,1.5);if(h>=work[i])rect(x0-4,y+9,8,8,C,4)
    }
   })
   proc.forEach(([x,y],i)=>{
    const c=!left.includes(i)?M:fail?R:i===pick?C:W
    const dx=fail?shakeAt(err):0
    rect(x-30+dx,y-30,60,60,'#0d1e30',30);k.stroke(c,2)
    label('P'+i,x+dx,y-1,c,17)
    if(pick===i)ring(x,y,34,C,2.5,v)
   })
   label('实心 · 已分配',241,191,C,14)
   label('空心 · 可用',241,211,M,14)
   label('资源 → 进程  已分配',224,353,C,14)
   label('进程 → 资源  请求',378,353,Y,14)
   panel(468,71,306,298,'向量顺序  (R, S)',tone)
   label('进程    已持有    还请求',619,135,M,16)
   for(let i=0;i<3;i++){
    const y=169+i*39,c=i===pick?C:fail?R:!left.includes(i)?M:W
    if(i===pick)rect(481,y-16,279,32,C+'20',4)
    label('P'+i,518,y,c,16);label(fmt(alloc[i]),610,y,c,16)
    label(left.includes(i)?fmt(req[i]):'完成',714,y,c,16)
   }
   line([482,269],[759,269],L)
   label('Work = '+fmt(work),619,293,tone,19)
   label(fail?'没有请求向量 ≤ Work':done?'所有进程均可完成':'下一步  + '+fmt(alloc[pick])+'  →  '+fmt(st[index+1].work),619,322,W,15)
   label('已化简  '+(index?st.slice(1,index+1).map(e=>'P'+e.pick).join(' → '):'—'),619,349,M,15)
   const msg=fail?'三者都在等当前不可用的资源。没有进程能先归还，确认死锁。':done?'化简顺序存在，最初的环不足以证明多实例死锁。':!lab&&j<2?'P0 与 P1 构成环，但还要检查环外的 P2 能否归还 R。':'P'+pick+' 的请求不超过 Work，假设它完成，只加回原先持有量。'
   return [msg,tone,err]
  }}
 })
 register('os_addr_binding',
  menu('how','绑定时机',['编译时 · 绝对引用','装载时 · 重定位','运行时 · 基址寄存器'])+
  menu('target','搬到',['0x3000','0x4000','0x5000','0x6000','0x7000'])+
  button('omit','搬家不重定位',true)+button('repair','装载时修补')+button('map','更新基址寄存器'),
  ()=>({how:2,target:2,omit:false}),k=>{
  const {C,Y,R,B,W,L,M,panel,label,seat,bg,head,rect,line,bar,hex,charge,pulse,ease,shakeAt}=k
  return {duration:9,act(s,id){
   s.omit=id==='omit'
   if(id==='repair')s.how=1
   if(id==='map')s.how=2
  },paint(s,z,j,u,lab){
   const mode=lab?s.how:Math.floor(j/2),t=lab?z/3:z-mode*2
   const old=0x2000,base=(s.target+3)*4096,off=0x120,runtime=mode===2
   const fixed=mode===0||s.omit,moving=t>=.7&&t<1.22,moved=t>=1.22
   const failed=fixed&&moved,err=failed?(t-1.22)*(lab?4.5:3):-1
   const target=off+(moved&&!fixed?base:old),patch=mode===1&&!s.omit
   const tone=failed?R:runtime?B:mode===1?Y:C
   const sX=190,dX=607,actual=k.mix(sX,dX,ease((t-.7)/.52))
   bg(actual,262,tone)
   head(['编译时  /  固定布局','装载时  /  重定位记录','运行时  /  基址加偏移'][mode],moving?'暂停执行 · 复制映像':failed?'STALE ADDRESS':moved?'恢复执行':'映像内偏移 0x0120',tone)
   const code=runtime?hex(off):patch&&!moved?'待修补 + 0120':hex(target)
   panel(24,71,221,119,runtime?'CPU  /  逻辑地址':'指令中的地址字段',C)
   label(code,135,146,C,20)
   panel(289,71,221,119,runtime?'MMU  /  基址':mode===1?'装载器  /  修补':'固定引用',tone)
   label(runtime?'＋ '+hex(moved&&!fixed?base:old):mode===1?(s.omit?'跳过修补':hex(base)+' + 0120'):'无重定位记录',399,146,tone,18)
   panel(554,71,221,119,'访存  /  物理地址',tone)
   const paused=moving||patch&&!moved
   label(paused?'尚未访存':hex(target),664+shakeAt(err),146,paused?M:tone,20)
   line([245,132],[289,132],L,2);line([510,132],[554,132],L,2)
   if(!paused){
    const travel=(moved?t-1.22:t)*3.9
    pulse([246,132],[288,132],travel,C)
    pulse([510,132],[554,132],travel-1,tone)
   }
   const before=mode===1?'先前位置':'原位置'
   for(const [x,where,a] of [[sX,before,old],[dX,'目标位置',base]]){
    const occupied=!moving&&(moved?x===dX:x===sX),stale=failed&&x===sX
    k.glass(x-153,250,306,106,stale?R:occupied?C:M,occupied||stale?.92:.28)
    label(where+'  /  '+hex(a),x,272,occupied?W:stale?R:M,16)
    for(let i=0;i<12;i++)rect(x-132+22*i,295,19,19,stale?R+'44':L,3)
    label(stale?'旧址！'+hex(a+off):hex(a+off),x,336,stale?R:occupied?C:M,16)
   }
   for(let i=0;i<12;i++){
    const y=295-(moving?23*Math.sin(Math.PI*(t-.7)/.52):0)
    // The memory strip is schematic. Cell 9 stands for an offset of 9 × 32 bytes.
    rect(actual-132+22*i,y,19,19,i===9?Y:C+'92',3)
   }
   if(moving){
    pulse([sX,244],[dX,244],(t-.7)/.52,Y,'复制',-23)
    if(!fixed)charge(400,130,225,124,(t-.8)*2.3,Y)
   }else if(!paused){
    const x=(moved&&!failed?dX:sX)+75,progress=moved?(t-1.55)/.32:(t-.26)/.39
    line([664,191],[664,220],tone+'70',1.5)
    line([664,220],[x,220],tone+'70',1.5)
    line([x,220],[x,294],tone+'70',1.5)
    pulse([664,191],[x,294],progress,tone,'读',-28)
    charge(x,305,28,28,(progress-1)*3,tone)
   }
   const msg=failed?'搬动字节并不会改变旧地址。它可能读错数据，也可能触发异常。':moving?'暂停该程序，复制映像。新位置里的对象仍在偏移 0x0120。':runtime?'CPU 始终给出 0x0120，恢复前更新基址，此后每次访问由硬件相加。':patch?'装载器按记录修补绝对地址，使用新布局后再开始执行。':'固定地址只适合约定布局。原基址 0x2000 加 0x0120 得 0x2120。'
   return [msg,tone,err]
  }}
 })
 register('os_seg_table_calc',
  menu('seg','高两位',['00 · 段 0','01 · 段 1','10 · 段 2','11 · 段 3'])+
  slider('offset','低 14 位 / 十进制',0,16383,1)+
  '<label>十六进制偏移<input data-offset type="text" size="6" maxlength="6" value="0x0120" aria-label="十六进制偏移" spellcheck="false"></label>'+
  button('apply','代入')+button('last','末字节')+button('equal','越界 · 等于段长',true)+button('example','恢复示例'),
  ()=>({seg:1,offset:0x120,error:false}),k=>{
  const {C,Y,R,W,M,B,L,q,bg,panel,label,rect,head,bar,line,seat,pulse,charge,ease,shakeAt,hex}=k
  const table=[[0x1000,0x1000],[0x5000,0x0800],[0x8000,0x2000],[0xc000,0x1000]]
  const input=q('[data-offset]')
  return {duration:9,sync(s){if(!s.error)input.value=hex(s.offset)},
   act(s,id){
    s.error=false
    const lim=table[s.seg][1]
    if(id==='apply'){
     const source=String(input.value).trim()
     if(!/^(?:0x)?[0-9a-f]{1,4}$/i.test(source)||parseInt(source,16)>16383){s.error=true;return false}
     s.offset=parseInt(source,16)
    }
    if(id==='last')s.offset=lim-1
    if(id==='equal')s.offset=lim
    if(id==='example'){s.seg=1;s.offset=0x120}
   },paint(s,z,j,u,lab){
    const [base,lim]=table[s.seg],faultShot=!lab&&j===5,off=faultShot?lim:s.offset
    const va=s.seg*16384+off,bits=va.toString(2).padStart(16,'0'),out=off>=lim
    const checked=z>=3.5,fail=out&&checked,ready=z>=4.47&&!out
    const err=fail?(faultShot?u*3:(z-3.5)*1.5):-1,c=fail?R:ready?C:Y
    bg(205+s.seg*110,203,c)
    head('段表  /  16 位 · 按字节寻址','VA = '+hex(va),c)
    for(let i=0;i<16;i++){
     const x=68+41*i+(i>1?12:0),color=i<2?Y:C
     const f=ease((z-(i<2?0:.85))*2.9)
     rect(x,69,36,36,color+(f>.5?'28':'12'),6)
     label(bits[i],x+18,88,f>.5?color:W,19)
    }
    line([68,113],[145,113],Y,1.5)
    line([162,113],[773-41,113],C,1.5)
    label('段号 '+s.seg,106,133,Y,15)
    label('低 14 位  /  '+hex(off)+' = '+off,446,133,C,15)
    panel(25,161,338,206,'段号      base       limit（长度）',Y)
    const y=224+s.seg*37
    for(let i=0;i<4;i++){
     const active=s.seg===i&&z>=1.67,c0=active?Y:M
     const yy=224+37*i
     if(active)rect(37,yy-15,313,30,Y+'20',4)
     label(i,68,yy,c0,16);label(hex(table[i][0]),162,yy,c0,16)
     label(hex(table[i][1]),277,yy,c0,16)
    }
    panel(394,161,380,206,'先验界  /  再相加',c)
    const x=583+shakeAt(err)
    label(hex(off)+' < '+(z>=2.3?hex(lim):'limit')+' ？',x,229,checked?c:M,19)
    bar(430,254,306,off/lim,fail?R:C)
    label(!checked?'等待比较':fail?'SEGFAULT  /  不可访问':hex(base)+' + '+hex(off),x,289,checked?c:M,18)
    label(fail?'不生成物理地址':ready?'PA = '+hex(base+off):'PA = —',x,338,ready||fail?c:M,20)
    pulse([106,146],[66,y-5],(z-.94)/.73,Y,String(s.seg),-9)
    pulse([446,145],[580,207],(z-1.55)/.81,C)
    pulse([332,y],[412,222],(z-2.26)/.74,Y)
    charge(195,y,317,31,(z-1.67)*2,Y)
    if(checked&&!fail)pulse([354,y],[420,288],(z-3.5)/.68,C)
    if(ready)charge(583,338,190,44,(z-4.47)*2,C)
    const text=s.error?'请输入 0x0000～0x3FFF。显示仍保留上一次有效输入。':fail?'段长是字节数，最大合法偏移只有 '+hex(lim-1)+'。拒绝本次访问。':ready?'验界通过，物理地址为 '+hex(base)+' + '+hex(off)+' = '+hex(base+off)+'。':j<1?'取最高两位得到段号，剩余位暂不参与选表。':j<2?'用 0x3FFF 作掩码，低十四位是段内字节偏移。':'从选中行读取基址和长度。偏移必须严格小于长度。'
    return [text,s.error?R:c,err]
   }}
 })
})()
