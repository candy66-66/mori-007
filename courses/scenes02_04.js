// Each frame is derived from the playhead. Lab actions append reversible snapshots.
const button=(key,text,alert=false)=>`<button data-do="${key}" class="${alert?'nFault':''}" aria-pressed="false">${text}</button>`
const select=(key,title,items)=>`<label>${title}<select data-field="${key}">${items.map((x,i)=>`<option value="${i}">${x}</option>`).join('')}</select></label>`
const range=(key,title,max,v)=>`<label>${title}<input type="range" min="0" max="${max}" value="${v}" data-field="${key}"><input aria-label="${title}数值" data-num="${key}" type="number" min="0" max="${max}" value="${v}"></label>`
function install(name,html,build){
 function factory(root,kit){
  const {g,C,Y,R,M,W,L,label,glass,rect,path,ease,spring,mix,ripple}=kit
  function panel(x,y,w,h,title,c=C){
   glass(x,y,w,h,c,.66)
   label(title,x+w/2,y+24,c,17)
   rect(x+12,y+44,w-24,1,L,0)
  }
  function beam(x,y,X,Y1,c,u,arc=0){
   path(x,y,X,Y1,c,u,arc);ripple(X,Y1,c,(u-.93)*2.3)
  }
  function move(text,x,y,X,Y1,u,c=C,w=112){
   if(u<0||u>1.4)return
   beam(x,y,X,Y1,c,u,-28)
   const v=ease(u)
   kit.chip(mix(x,X,v),mix(y,Y1,v)-28*Math.sin(v*Math.PI),text,c,w)
  }
  function foot(text,c=C){rect(20,380,760,44,'#0c1d31');label(text,400,402,c,17)}
  const spec=build({...kit,panel,beam,move,foot})
  const fields=[...root.querySelectorAll('[data-field]')],buttons=[...root.querySelectorAll('[data-do]')]
  let opts={},frames=[],seek,clock,lastTime=0
  const span=spec.span||1.4
  function sync(){
   for(const el of fields){
    let key=el.dataset.field;el.value=opts[key]
    const number=root.querySelector('[data-num="'+key+'"]')
    if(number)number.value=opts[key]
   }
   for(const el of buttons)el.setAttribute('aria-pressed',String(!!opts[el.dataset.do]))
  }
  function reset(){opts={...spec.defaults};frames=[spec.initial?.()||{}];lastTime=0;sync()}
  function index(t){return Math.min(frames.length-1,Math.max(0,Math.ceil(t/span-1e-5)))}
  function apply(key,value){
   const i=index(clock())
   if(spec.event){
    frames=frames.slice(0,i+1)
    const next=spec.event(frames[i],key,opts,value)
    if(Array.isArray(next)){frames=next.slice();lastTime=0}
    else if(next){frames.push(next);lastTime=i*span}
    else lastTime=0
   }else{
    spec.action?.(opts,key,value)
    lastTime=0
   }
   sync();seek(lastTime)
  }
  function bind(cue,get){
   seek=cue;clock=get
   for(const el of fields){
    const key=el.dataset.field
    const set=v=>{opts[key]=+v;apply(key,+v)}
    el.oninput=()=>set(el.value)
    const number=root.querySelector('[data-num="'+key+'"]')
    if(number){
     number.oninput=()=>{if(number.value!==''&&number.validity.valid)set(number.value)}
     number.onchange=()=>set(Math.min(+number.max,Math.max(0,Math.trunc(+number.value))))
    }
   }
   for(const b of buttons)b.onclick=()=>apply(b.dataset.do)
  }
  function duration(){return spec.event?Math.max(1,frames.length-1)*span:spec.length||6}
  function draw(t,lab,less){
   const i=index(t),u=i?(t-(i-1)*span)/span:0
   const msg=spec.render(t,lab,opts,frames[i],u,frames[Math.max(0,i-1)])
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  reset()
  return {draw,reset,bind,duration,take(){reset()},start:()=>0,marks:()=>spec.event?frames.map((_,i)=>i*span):[0,1,2,3,4,5,6]}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

install('fetch_vcpu',button('step','执行一条指令')+button('switch','手动切换 A / B')+button('lose','漏存寄存器 R1',true),
({bg,panel,rect,label,chip,move,beam,foot,alarm,C,Y,R,M,W,L})=>{
 const initial=()=>({id:0,pc:[0,0],reg:[0,0],sum:[null,null],op:'',failed:false})
 const ins=['LOAD a','ADD b','STORE sum','HALT'],args=[[19,23],[7,4]]
 function execute(prev,key,lose){
  const s=structuredClone(prev),a=s.id
  s.op=key
  if(key==='switch'){
   s.id=1-a
   if(lose)s.reg[s.id]=s.reg[a]
  }else{
   const i=s.pc[a]
   if(i===0)s.reg[a]=args[a][0]
   if(i===1)s.reg[a]+=args[a][1]
   if(i===2){s.sum[a]=s.reg[a];s.failed=s.sum[a]!==args[a][0]+args[a][1]}
   if(i<3)s.pc[a]++
  }
  return s
 }
 const sequence=[initial()]
 for(const key of ['step','step','switch','step','switch','step'])sequence.push(execute(sequence.at(-1),key,false))
 return {initial,span:2,defaults:{lose:false},event(s,k,o){
  if(k==='lose'){o.lose=!o.lose;return {...s,op:'mode'}}
  return execute(s,k,o.lose)
 },render(t,lab,o,state,u,prev){
  if(!lab){let n=Math.min(5,Math.floor(t/3));prev=sequence[n];state=sequence[n+1];u=(t-n*3)/3}
  const swap=state.op==='switch',lost=lab&&o.lose,pc=prev.pc[prev.id],a=prev.id
  const live=u<.75?prev:state,id=live.id,who=id?'B':'A',bad=live.failed
  bg(swap?520:340,200,bad?R:swap?Y:C)
  panel(20,25,202,330,'内存  /  '+who,C)
  ins.forEach((s,i)=>{
   const y=101+i*51,sel=i===live.pc[id]
   if(sel)rect(31,y-19,180,38,'#165364')
   label(i+'   '+s,45,y,sel?C:M,18,'left')
  })
  label('a = '+args[id][0]+'   b = '+args[id][1],121,299,W)
  label('sum = '+(live.sum[id]??'—'),121,331,bad?R:C)
  panel(279,52,220,274,'CPU  /  '+who,swap?Y:C)
  const values=[live.pc[id],swap?'—':ins[pc],live.reg[id],id?'0x6ff0':'0x7ff0']
  ;['PC','IR','R1','SP'].forEach((key,i)=>{
   label(key,301,128+i*42,M,17,'left');label(values[i],479,128+i*42,i===2&&lost?R:W,18,'right')
  })
  const phase=swap?(u<.5?'保存现场':'装入现场'):state.op!=='step'?'等待指令':u<.3?'Fetch · 取指':u<.6?'Decode · 译码':'Execute · 执行'
  label(phase,389,298,Y,17)
  for(let j=0;j<2;j++){
   const y=24+177*j
   panel(557,y,223,155,'TCB / '+(j?'B':'A'),j===id?C:Y)
   label('PC  '+live.pc[j]+'    R1  '+(lost&&j!==id?'丢失':live.reg[j]),668,y+73,lost&&j!==id?R:W,18)
   label('SP   '+(j?'0x6ff0':'0x7ff0'),668,y+105,M,17)
   label(j===id?'运行中 · 镜像':'已暂停',668,y+133,j===id?C:M,15)
  }
  if(swap){
   const save=u<.5,j=save?a:1-a,v=save?u*2:(u-.5)*2
   move('PC '+state.pc[j]+' · R1 '+(lost?'×':state.reg[j]),save?390:666,save?192:102+j*177,save?666:390,save?102+j*177:192,v,lost?R:Y,161)
  }else if(state.op==='step'){
   beam(220,101+pc*51,280,170,C,u*3)
   if(pc===2)beam(279,212,190,330,bad?R:Y,(u-.54)*2.6)
  }
  if(bad)alarm((u-.72)*4)
  const note=bad?'错误写回 · 寄存器被覆盖':lost?'故障已开 · 切换将沿用另一线程的 R1':swap?'恢复 PC、R1、SP 后才能继续':'A 的目标 42　 /　 B 的目标 11'
  foot(note,bad||lost?R:C)
  return who+' · PC '+values[0]+'，R1 = '+values[2]+'，sum = '+(live.sum[id]??'未写回')+'。'+note
 }}
})

install('bb_translate',select('proc','进程',['A','B'])+range('addr','虚拟地址',511,100)+select('width','宽度',['1 B','4 B'])+button('force','用户态强行改写 Base',true),
({bg,panel,rect,label,chip,beam,move,foot,alarm,shakeAt,ease,C,Y,R,M,W,L})=>({
 defaults:{proc:0,addr:100,width:0,force:false},
 action(o,k){o.force=k==='force'?!o.force:false},
 render(t,lab,o){
  const j=lab?o.proc:+(t>=6&&t<12),addr=lab?o.addr:t>=12?254:100,w=(lab?o.width:t>=12)?4:1
  const base=j?4000:1000,z=lab?t:Math.min(6,t-Math.min(2,Math.floor(t/6))*6),force=lab&&o.force,ok=addr<=256-w&&!force
  const color=ok?C:R,y=315-Math.min(255,addr)*.84,dy=ok?0:shakeAt(z-2)
  bg(393,200,color);panel(18,18,208,345,'虚拟空间 · '+(j?'B':'A'),C)
  ;['Stack ↓','空闲','Heap ↑','Data','Code'].forEach((s,i)=>{rect(61,91+i*45,135,43,i===1?L:'#164254',4);label(s,128,112+i*45,i===1?M:C)})
  label('255',39,96,M,14);label('0',40,313,M,14)
  rect(57,y,145,3,color);label('地址 '+addr+'　读 '+w+' B',122,341,color,16)
  panel(275+dy,53,244,282,'MMU  /  权限检查',ok?Y:R)
  label('Base = '+base,397,127,Y,20);label('0 ≤ '+addr+'    ✓',397,176,C)
  label(addr+' + '+w+' ≤ 256  '+(addr+w<=256?'✓':'×'),397,214,addr+w<=256?C:R,17)
  chip(397,281,force?'特权违规':ok?'＋ '+base:'越界拦截',color,157)
  panel(570,18,211,345,'物理地址',Y)
  for(let i=0;i<2;i++){
   let b=i?4000:1000,h=i?217:88
   rect(584,h,182,98,i===j?'#2f3841':'#142237');label((i?'B':'A')+' ['+b+','+(b+256)+')',675,h+23,i===j?Y:M,16)
   if(i===j&&ok&&z>3.45){rect(590,h+37+addr/256*53,40,3,C);rect(720,h+37+addr/256*53,40,3,C);label(base+addr,675,h+61,W,21)}
  }
  if(force){move('改 Base',150,185,294,124,z/2,R);beam(294,124,144,115,R,(z-2)/1.4)}
  else{beam(195,y,275,175,C,z/1.7);if(ok)beam(519,280,603,149+j*129,Y,(z-2)/1.65);else beam(275,215,200,y,R,(z-2)/1.3)}
  if(!ok&&z>2)alarm(z-2)
  const result=force?'特权违规 · Base 没有改变':ok?base+' + '+addr+' = '+(base+addr)+'　物理区间 ['+(base+addr)+', '+(base+addr+w)+')':'拒绝 · 最后一个合法起点是 '+(256-w)
  foot(result,color);return result
 }
}))
install('io_overlap',range('wait','等盘 ms',12,8)+select('mode','执行方式',['顺序','单核并发','双核并行'])+button('busy','忙等不阻塞',true),
({bg,panel,rect,label,chip,beam,foot,alarm,ease,mix,ring,C,Y,R,M,W,L})=>({
 defaults:{wait:8,mode:1,busy:false},action(o,k){if(k==='busy')o.busy=!o.busy},
 render(t,lab,o){
  const mode=lab?o.mode:Math.min(2,Math.floor(t/6)),w=lab?o.wait:8,busy=lab&&o.busy
  const z=lab?t:t-mode*6,overhead=lab&&mode===1&&w===0?.4:0
  const serial=mode===0||busy&&mode===1,begin=serial?w+2:0
  const startB=Math.max(begin+w,mode===2?0:w+2+overhead),total=startB+2
  const now=total*ease(z/5.65),c=busy?R:Y,cols=[135,400,665]
  bg(400,133,busy?R:C)
  ;['RUNNING · 运行','READY · 就绪','BLOCKED · 阻塞'].forEach((s,i)=>panel(cols[i]-115,18,230,111,s,[C,M,Y][i]))
  for(let i=0;i<2;i++){
   const start=i?begin:0,calc=i?startB:w,end=calc+2
   const lane=now<start?1:now<start+w?(busy?0:2):now<calc?1:0
   const x=cols[lane]+(i?42:-42)
   if(now<end){
    const offset=i?42:-42,run=cols[0]+offset,ready=cols[1]+offset,blocked=cols[2]+offset
    const slide=(a,b,v,col)=>{if(v>=0&&v<=1.4)beam(a,94,b,94,col,v);return mix(a,b,ease(v))}
    let at=x
    if(now>=start&&w&&!busy){
     const age=now-start,span=Math.min(.45,w/2)
     if(age<w)at=slide(run,blocked,age/span,Y)
     else if(calc>start+w){
      at=now<calc?slide(blocked,ready,(age-w)/.42,M):slide(ready,run,(now-calc)/.42,C)
     }else at=slide(blocked,run,(age-w)/.42,C)
    }else if(i&&lane===0&&mode!==2)at=slide(ready,run,(now-(busy&&w?start:calc))/.42,C)
    chip(at,94,i?'B':'A',lane===2?Y:lane===0?C:M,61)
   }
   const pos=v=>104+v/Math.max(total,2)*650,y=238+i*62
   label(i?'B':'A',49,y,W,22)
   rect(104,y-17,650,34,L)
   if(now>start&&w)rect(pos(start),y-17,pos(Math.min(start+w,now))-pos(start),34,c,5)
   if(now>calc)rect(pos(calc),y-17,pos(Math.min(end,now))-pos(calc),34,C,5)
   if(w>=2&&now>start+w*.7)label((busy?'忙等 ':'I/O ')+w,pos(start+w/2),y,'#091729',16)
   if(now>=end-.05)label('2',pos(calc+1),y,'#091729',15)
   if(now>=end)label('✓',79,y,C,16)
  }
  for(let i=0;i<(mode===2?2:1);i++){rect(28+i*38,151,30,30,C,4);rect(32+i*38,155,22,22,L,2)}
  label(mode===2?'2 核':'1 核',130,168,W)
  ring(200,167,16,Y);ring(200,167,5,Y);label('磁盘',247,168,Y)
  label(['顺序','并发','并行'][mode]+'   '+now.toFixed(1)+' / '+total+' ms',756,167,C,21,'right')
  for(let i=0;i<=4;i++)label((total*i/4).toFixed(1),104+i*162.5,348,M,15)
  rect(104+650*now/total,208,2,115,W)
  const s=busy&&mode===1?'A 忙等占核 · B 到 '+begin+' ms 才能提交请求':overhead?'计算 4 ms ＋ 切换 0.4 ms':'相对顺序执行节省 '+(2*w+4-total)+' ms'
  if(busy)alarm(z)
  foot(s,busy?R:C);return '总耗时 '+total+' ms。'+s+(busy&&mode===2?'。两个核分别空转，仍能同时等待。':'')
 }
}))

install('dual_stack',button('A','线程 A 走一步')+button('B','线程 B 走一步')+button('shared','把 s 改成 static',true)+button('early','删掉 pthread_join',true),
({bg,panel,rect,label,chip,beam,foot,alarm,shakeAt,spring,ease,C,Y,R,M,W,L})=>{
 const initial=()=>({ip:[0,0],s:[0,0],shared:0,out:[0,0],turn:-1})
 function advance(old,i,shared){
  const a=structuredClone(old);a.turn=i
  if(a.ip[i]>=4)return a
  const step=++a.ip[i]
  if(step===2)a.s[i]=i?5:2
  if(step===3)a.s[i]=(shared?a.shared:a.s[i])+(i?6:3)
  if(shared&&[2,3].includes(step))a.shared=a.s[i]
  if(step===4)a.out[i]=shared?a.shared:a.s[i]
  return a
 }
 const seq=[0,0,1,1,0,0,1,1]
 function series(shared){let a=[initial()];for(const i of seq)a.push(advance(a.at(-1),i,shared));return a}
 const normal=series(false),broken=series(true)
 return {initial,defaults:{shared:false,early:false},span:1.5,
 event(s,key,o){
  if(key==='shared'||key==='early'){
   o.shared=key==='shared'&&!o.shared;o.early=key==='early'&&!o.early
   return o.shared?broken:[initial(),initial()]
  }
  if(o.early||s.ip.every(n=>n===4)){o.early=false;s=initial()}
  return advance(s,+(key==='B'),o.shared)
 },
 render(t,lab,o,s,u,prev){
  const shared=lab&&o.shared,early=lab&&o.early
  if(!lab){
   const a=normal,f=t/2.1,n=Math.min(7,Math.floor(f))
   u=Math.min(1,f-n);s=a[n+1];prev=a[n]
  }
  const j=s.turn,v=u>.48?s:prev,finished=v.ip.every(n=>n===4),total=v.out[0]+v.out[1]
  bg(j?590:190,250,shared||early?R:C)
  label('共享代码   /   pair_sum(p)',24,26,W,18,'left')
  ;['进入函数','s = p[0]','s += p[1]','return s'].forEach((l,i)=>{
   const x=26+192*i;rect(x,51,174,48,L);label(l,x+87,75,W,17)
  })
  for(let i=0;i<2;i++){
   if(!s.ip[i])continue
   const x=64+94*i+192*(Math.max(prev.ip[i],1)-1+(s.ip[i]-Math.max(prev.ip[i],1))*ease(u))
   label(i?'B ▲':'A ▲',x,112,i?Y:C,15)
  }
  glassRow()
  function glassRow(){
   rect(22,131,756,64,'#122a40')
   label('共享区    data = [2, 3, 5, 6]',40,163,C,18,'left')
   label(shared?'static s = '+v.shared:'out = ['+v.out.join(', ')+']',638,163,shared?R:W,18)
  }
  for(let i=0;i<2;i++){
   const x=22+i*386,c=i?Y:C,ip=s.ip[i],active=i===j
   panel(x,209,370,152,(i?'B':'A')+' 的栈  ↓',c)
   const extent=ip===0?0:ip===1&&active?spring(u):ip===4?(active?1-ease(u):0):1
   if(extent>.02){
    rect(x+13,263,344,86*extent,'#1b354c',7)
    if(extent>.55){
     label('p = &data['+(2*i)+']    RA = worker'+(i?'B':'A'),x+185,285,W,17)
     label(shared?'s → 共享区':'局部 s = '+(v.ip[i]>=2?v.s[i]:'—'),x+185,325,shared?R:c,18)
    }
   }else label(ip===4?'已返回 '+s.out[i]:'等待调用',x+185,304,M)
   if(active&&ip>1)beam(ip===4||shared?x+185:230,ip===4||shared?307:163,ip===4||shared?620:x+185,ip===4||shared?163:310,shared?R:c,u*1.35)
  }
  if(early||shared&&s.ip[0]===2&&s.ip[1]===2)alarm(u)
  const msg=early?'主线程抢先读到 0 + 0，未等待工作线程':finished?'汇合结果  '+v.out.join(' + ')+' = '+total:shared?'两人都在改同一格 static s':'join 等待两个返回值'
  foot(msg,early||shared?R:C);return msg+'。'+(shared?'这里只展示一种交错，真实 C 数据竞争的结果没有保证。':'A 与 B 的栈独立。')
 }}
})
install('kernel_stack',button('cross','重新跨界')+button('unsafe','共用用户栈 · 伪造 SP = 0x0',true),
({bg,panel,rect,label,chip,beam,foot,alarm,shakeAt,ripple,ease,mix,C,Y,R,M,W,L})=>({
 defaults:{unsafe:false},action(o,k){o.unsafe=k==='unsafe'&&!o.unsafe},
 render(t,lab,o){
  const z=lab?t:t/3,bad=lab&&o.unsafe,halt=bad&&z>=1.5
  const change=ease((z-1)/.8)-ease((z-5)/.75),enter=bad?0:change,c=halt?R:enter?Y:C
  bg(mix(200,605,enter),182,c)
  const shift=bad?shakeAt(z-1.5):0
  panel(23+shift,36,310,310,'用户栈  /  USER',bad?R:C)
  panel(465,36,310,310,'受保护内核栈',Y)
  rect(397+shift,38,4,315,c);label('权限边界',399,22,c,15)
  for(let j=0;j<3;j++){
   rect(42,97+j*65,271,56,L);rect(484,97+j*65,271,56,L)
  }
  label('main() · 局部变量',178,124,W)
  label('read() · 用户返回点',178,189,C)
  const trap=bad?0:ease((z-1.6)/.7)-ease((z-4.8)/.65),handler=bad?0:ease((z-2.5)/.55)-ease((z-4)/.6)
  if(trap>0){
   rect(484,97,271,56*trap,'#66442c')
   if(trap>.65)label('PC 0x4010   SP 0x7ff0',620,125,Y,17)
  }
  if(handler>0){
   rect(484,162,271,56*handler,'#4c4033')
   if(handler>.6)label('sys_read · 局部变量',620,190,Y,17)
  }
  if(!bad){beam(311,185,484,122,Y,(z-1)*1.35);beam(484,122,311,185,C,(z-4.9)*1.45)}
  chip(mix(178,619,enter)+shift,292-31*handler,bad?'SP = 0x0':enter>.5?'SP · 内核':'SP 0x7ff0',bad?R:c,177)
  if(halt){alarm(z-1.5);ripple(172,283,R,z-1.5)}
  const msg=halt?'KERNEL PANIC  /  栈指针被污染':bad?'故障模型 · 入口继续相信用户的 SP':z<1?'用户调用 read()':z<2.5?'切栈，保存用户 PC 和 SP':z<4?'内核使用自己的栈帧':z<5?'处理函数返回，弹出工作帧':'恢复用户现场，回到 read 之后'
  foot(msg,c);return msg
 }
}))

install('fork_exec_tree',select('mode','进程路径',['标准流程','不 wait · 父先跑','不 wait · 子先跑','忘记 fork · 直接 exec','fork 失败'])+button('direct','Shell 忘了 fork',true)+button('fail','fork 返回 −1',true),
({g,bg,panel,rect,label,chip,beam,foot,alarm,shakeAt,ripple,spring,ease,mix,C,Y,R,M,W,L})=>({
 defaults:{mode:0},action(o,k){
  if(k==='direct'||k==='fail')o.mode=o.mode===(k==='direct'?3:4)?0:k==='direct'?3:4
  o.direct=o.mode===3;o.fail=o.mode===4
 },
 render(t,lab,o){
  const mode=lab?o.mode:0,z=lab?t:t/3,direct=mode===3,fail=mode===4,race=mode===1||mode===2
  const child=!direct&&!fail&&z>=1,exec=z>=(direct?1.5:2.6),exit=z>=4.4,reaped=!race&&z>=5.2
  bg(exec?585:163,148,direct||fail?R:C)
  function card(x,pid,title,ret,score,st,c){
   panel(x,36,288,212,'PID '+pid+'   /   '+title,c)
   label('代码段    '+title,x+144,111,W)
   label('score    '+score,x+144,149,M)
   chip(x+144,188,ret,c,166)
   label(st,x+144,229,c,16)
  }
  if(child)beam(305,139,490,139,Y,(z-1)*1.32,-50)
  const lost=direct&&exec
  card(22+(fail?shakeAt(z-1):0),40,lost?'ls':'Shell',direct?'无 fork':z<1?'调用 fork':fail?'ret = −1':'ret = 73',lost?'已替换':'8',lost?exit?'会话结束':'原 Shell 已消失':fail&&z>=1?'创建失败':child&&!race&&z>1.9&&!reaped?'waitpid 阻塞':'命令解释器',lost||fail&&z>=1?R:C)
  if(child&&!reaped){
   const x=mix(25,489,spring((z-1)/.95))
   g.save();g.globalAlpha=ease((z-1)/.5)
   card(x,73,exit?'退出记录':exec?'ls':'Shell',exit?'status = 0':exec?'exec 成功':'ret = 0',exit?'已释放':exec?'已替换':z>2?'9':'8',exit?'僵尸 · 待回收':exec?'新程序运行':'独立副本',exit?R:Y)
   g.restore()
   if(exec){const a=ease((z-2.6)/.83);rect(490,37+207*a,284,2,Y);ripple(632,128,Y,z-2.65)}
  }else label(reaped&&child?'PID 73 已回收':fail&&z>=1?'没有子进程':'等待创建',638,139,M,20)
  if(child&&reaped)beam(489,148,310,148,C,(z-5.2)/.55)
  rect(22,265,756,95,'#081323')
  label('$ ls',41,290,C,18,'left')
  let terminal=fail&&z>=1?'fork: error     $':direct?exit?'main.c   [会话结束]':exec?'main.c':'':mode===1?(z<2?'':z<4?'$':'$  main.c'):z<4?'':(mode===2&&z>4.6||mode===0&&reaped)?'main.c    $':'main.c'
  label(terminal,41,330,W,21,'left')
  if((direct||fail)&&z>=(direct?1.5:1))alarm(z-(direct?1.5:1))
  const msg=fail?'检查失败分支 · 不存在 PID 73':direct?'只有 PID 40，exec 成功后没有旧 Shell 可返回':race?'先后取决于调度，父进程未回收退出状态':'父进程等 73 号孩子结束，再给出提示符'
  foot(msg,race||direct||fail?R:C);return msg
 }
}))

install('io_layers',button('put','逐字输出')+button('newline','换行 ↵')+button('flush','fflush')+button('raw','切换 FILE* / write')+button('clone','缓冲未刷新直接 fork',true),
({bg,panel,rect,label,chip,beam,foot,alarm,shakeAt,ripple,ease,mix,C,Y,R,M,W,L})=>{
 const initial=()=>({buffer:'',out:'',calls:0,raw:false,n:0})
 function apply(prev,key){
  const s={...prev,op:key,byte:'',flushed:'',dup:false}
  if(key==='raw')s.raw=!s.raw
  if(key==='clone'){
   if(!s.buffer){s.buffer='Hi';s.raw=false}
   s.dup=true;s.flushed=s.buffer;s.out+=s.buffer.repeat(2);s.calls+=2;s.buffer=''
  }else{
   if(key==='put'||key==='newline'){
    s.byte=key==='newline'?'↵':'HELLO'[s.n++%5]
    if(s.raw)s.flushed=s.byte
    else s.buffer+=s.byte
   }
   if(key==='flush'||key==='raw'||s.buffer.length===5||key==='newline'&&!s.raw){s.flushed=s.buffer;s.buffer=''}
   if(s.flushed){s.out+=s.flushed;s.calls++}
  }
  return s
 }
 function script(raw){const a=[{...initial(),raw}];for(let i=0;i<5;i++)a.push(apply(a.at(-1),i===4?'newline':'put'));return a}
 const buffered=script(false),direct=script(true)
 return {initial,span:2.1,event(s,key,o){const next=apply(s,key);o.raw=next.raw;return next},
 render(t,lab,o,s,u,prev){
  if(!lab){
   const seq=t<9?buffered:direct,z=t<9?t:t-9,i=Math.min(4,Math.floor(z/1.65))
   prev=seq[i];s=seq[i+1];u=ease((z-i*1.65)/1.58)
  }
  const clone=s.dup,c=clone?R:s.raw?Y:C
  bg(300+u*300,200,c)
  panel(18,48,147,213,'C 程序',C);label(s.raw?'write':'fputc',92,134,C,19);chip(92,199,s.byte||'·',C,70)
  panel(202,48,282,213,s.raw?'绕过 FILE*':'FILE*  /  行缓冲',c)
  const buf=clone?s.flushed:u<.32?prev.buffer:u<.76&&s.flushed&&!s.raw?s.flushed:s.buffer
  function cells(text,y,col){
   for(let j=0;j<5;j++){rect(220+50*j,y,44,43,L,6);label(text[j]||'·',242+50*j,y+22,col,21)}
  }
  cells(clone&&u>.59?'':buf,116,c)
  if(clone)cells(u>.86?'':buf,mix(116,192,ease(u*2)),R)
  else label(s.raw?'每个字节单独提交':'容量 5 B · 换行即提交',343,216,M,16)
  rect(529,59,3,223,Y);label('内核边界',530,31,Y,16)
  panel(577,48,205,213,'内核 I/O',Y)
  const calls=clone?prev.calls+Number(u>.59)+Number(u>.86):u>.74?s.calls:prev.calls
  label(calls,679,152,c,40);label('次 write',680,212,M)
  if(!s.raw&&s.byte)beam(162,154,222,138,C,u*3)
  if(s.flushed)beam(s.raw?162:480,138,578,138,c,(u-.3)*2.35,-22)
  if(clone){beam(480,213,578,168,R,(u-.49)*2.45);if(u>.6)alarm((u-.6)*3)}
  rect(20,291,760,69,'#101e30')
  label('终端',65,325,M)
  const out=clone&&u>.59&&u<.86?prev.out+s.flushed:u>(clone?.86:.74)?s.out:prev.out
  label(out.slice(-39)||'等待字节…',135+(clone?shakeAt(u-.86):0),325,clone?R:W,21,'left')
  const msg=clone?'复制了两份 “'+s.flushed+'” · 两次正常退出各刷新一次':s.raw?'直接 write  ·  仍经过内核，文件写入仍可能有页缓存':'行缓冲  ·  满 5 字节、换行或 fflush 才提交'
  foot(msg,c);return msg+'。累计 '+calls+' 次。'
 }}
})
