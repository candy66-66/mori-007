// Unit 2. All motion is derived from the reader clock, including manual replays.
;(()=>{
const button=(id,title,bad=false)=>`<button data-op="${id}" class="${bad?'nFault':''}" aria-pressed="false">${title}</button>`
function install(kind,modes,fault,make,manual=false){
 const controls=()=> (modes.length?'<label>方案 <select data-case>'+modes.map((s,i)=>`<option value="${i}">${s}</option>`).join('')+'</select></label>':'')+
 (manual?button('A','A 走一步')+button('B','B 走一步'):'')+button('restart','从头开始')+button('fault',fault,true)
 function factory(root,k){
  const {g,rect,label,glass,chip,path,ripple,mix,ease,spring,focus,C,Y,M,W,L,R}=k
  const choice=root.querySelector('[data-case]'),bad=root.querySelector('[data-op=fault]')
  let mode=0,failed=false,cue,clock
  function panel(x,y,w,h,title,col=C,on=true){
   g.save();g.globalAlpha=on?1:.58
   glass(x,y,w,h,col,on?.82:.32)
   label(title,x+w/2,y+22,on?col:M,16)
   rect(x+12,y+41,w-24,1,L,0);g.restore()
  }
  function fly(s,x,y,X,V,u,c=C,w=70,bend=-20){
   if(u<0||u>1.45)return
   path(x,y,X,V,c,u,bend)
   const p=ease(u)
   g.save();g.translate(mix(x,X,p),mix(y,V,p)+bend*Math.sin(Math.PI*p))
   const a=.8+.2*spring(u*3)-.18*ease((u-.85)*2)
   g.scale(a,a);g.globalAlpha=1-ease((u-1)*2.3);chip(0,0,s,c,w);g.restore()
  }
  function bar(x,y,w,h,f,c){
   rect(x,y,w,h,L,5)
   if(f>0)rect(x,y,w*Math.min(1,f),h,c,5)
  }
  function spot(x,y,w,h,u,col=C){focus(x,y,w,h,Math.sin(Math.PI*k.clamp(u)),col)}
  const lab=make({...k,panel,fly,bar,spot})
  function reset(){failed=false;mode=0;if(choice)choice.value='0';bad.setAttribute('aria-pressed','false');lab.clear?.(0)}
  function run(key){
   if(key==='A'||key==='B'){
    const start=lab.step(mode,key==='A'?0:1,clock(),failed)
    failed=false;bad.setAttribute('aria-pressed','false');cue(start);return
   }
   failed=key==='fault'&&(!failed||manual)
   if(failed&&lab.force!=null)mode=lab.force
   if(choice)choice.value=String(mode)
   bad.setAttribute('aria-pressed',String(failed))
   lab.clear?.(mode,failed)
   cue(0,!manual||failed)
  }
  function bind(seek,get){
   cue=seek;clock=get
   if(choice)choice.onchange=()=>{mode=+choice.value;run('choose')}
   for(const el of root.querySelectorAll('[data-op]'))el.onclick=()=>run(el.dataset.op)
  }
  const duration=()=>lab.length?.()||18
  function draw(t,live){
   const [message,col=C]=lab.paint(t,live,live?mode:0,live&&failed)
   rect(18,380,764,45,'#0c1d31')
   label(message,400,403,col,16)
   return message
  }
  reset()
  return {bind,draw,reset,take:reset,start:()=>0,duration,marks:()=>lab.marks?.()||[0,3,6,9,12,15,18]}
 }
 NightLab.register(kind,Object.assign(factory,{controls}))
}

install('io_lifecycle',[],'用 CPU 死循环轮询等磁盘',k=>{
 const {bg,panel,rect,ring,chip,fly,bar,path,alarm,label,spot,ease,mix,shakeAt,C,Y,M,W,R,L}=k
 return {paint(t,lab,m,bad){
  const polling=bad&&t>=6&&t<13.5
  const x=[100,298,496,694],stage=Math.min(5,Math.floor(t/3))
  const cpu=polling?R:t>=6&&t<15?Y:C
  bg(mix(108,690,ease(t/6))-540*ease((t-11)/5),t<6?75:255,cpu)
  const tiles=['用户线程甲','系统调用','文件系统','设备驱动']
  for(let i=0;i<4;i++){
   const active=t>=i*1.45&&(t<(i+1)*1.45||i===3&&t<12)||i===0&&t>=15
   panel(x[i]-85,18,170,100,tiles[i],i?Y:C,active)
   label(['read(3, …)','检查 FD 3','缓存未命中','提交读请求'][i],x[i],88,active?W:M,16)
   if(i)path(x[i-1]+60,65,x[i]-60,65,Y,(t-(i-1)*1.45)/1.35)
   if(active&&t<6)spot(x[i],68,174,104,t/1.45-i,Y)
  }
  panel(16,152,240,206,'CPU  /  单核',cpu)
  panel(282,152,226,206,'调度队列',bad?R:C,!polling)
  panel(534,152,246,206,'磁盘   →   内存',Y,t>=4.4)
  const work=Math.max(0,Math.min(t,15)-6)-(bad?Math.max(0,Math.min(t,13.5)-6):0)
  const dx=polling?shakeAt(t-6):0
  ring(136+dx,253,44,L,7)
  ring(136+dx,253,44,cpu,6,polling?1: .56+.32*Math.sin(t*2))
  label(polling?'100%':t<6||t>=15?'甲':'乙',136+dx,252,cpu,24)
  label('乙完成 '+Math.floor(work*10)+' 次计算',136,327,W,16)
  ;['等待','就绪'].forEach((s,i)=>{
   rect(295,208+i*74,199,55,L);label(s,328,235+i*74,M,15)
  })
  const ready=t<6||polling||t>=15?'乙':t>=13.5?'甲':'—'
  label(ready,426,309,polling?R:C,20)
  label(!bad&&t>=6&&t<13.5?'甲':'—',426,235,Y,20)
  path(694,118,670,207,Y,(t-4.5)/1.5)
  if(!bad)fly('甲',136,253,426,235,(t-5)/1,Y)
  if(!bad)fly('乙',426,309,136,253,(t-6)/1.4,C)
  const dma=ease((t-8.4)/3.6)
  label('DMA   '+Math.round(dma*100)+'%',655,223,Y,18)
  for(let j=0;j<8;j++){
   rect(550+j*27,252,22,28,dma*8>=j+1?C:L,4)
   if(t>=8.4&&t<=12.6)path(570,302,561+j*27,265,C,(t-8.4-j*.38)/.8,-18)
  }
  label(t<6?'等待请求':t<12?'块  07':bad?'轮询发现完成':'IRQ · 完成中断',655,327,t>=12?R:M,16)
  if(!bad){
   path(540,315,170,241,R,(t-12)/.85,-122)
   fly('甲',426,235,426,309,(t-12.7)/.8,Y,60,0)
  }
  if(!bad)fly('甲',426,309,136,253,(t-14)/1,C)
  else fly('甲',136,253,136,253,t-14,C,70,-48)
  if(bad)fly('乙',426,309,136,253,(t-13.5)/.5,C)
  fly('4 B',647,266,99,89,(t-15)/2.4,C,82,-58)
  if(polling)alarm((t-6)%2.6)
  const note=['甲进入内核，先检查访问方式和用户缓冲区','缺少文件页，驱动接手这次读请求','甲睡眠，乙使用同一颗核执行计算','DMA 传输时，乙继续运行','完成通知到达，甲恢复就绪，仍要等调度','甲继续执行，read 返回 4 个字节'][stage]
  return [polling?'不可抢占的轮询占满单核 · 乙没有前进':bad&&stage===4?'甲发现设备完成，结束轮询并让出 CPU':note,polling?R:cpu]
 }}
})

install('tcp_stream',['三批 · HE / LLO↵O / K↵','合并 · 一次全到','两批 · 按行','四批 · 2 / 2 / 2 / 3'],'不设缓冲，按每次 read 交付',k=>{
 const {bg,panel,rect,label,fly,alarm,ripple,shakeAt,spot,C,Y,M,L,R,W}=k
 const wire='HELLO↵OK↵',groups=[[2,5,2],[9],[6,3],[2,2,2,3]]
 return {paint(t,lab,m,bad){
  const sizes=groups[m],span=12/sizes.length
  const starts=m===0?[3,6,12]:sizes.map((_,i)=>3+i*span)
  const i=Math.max(0,starts.filter(s=>s<=t).length-1),u=(t-starts[i])/(m===0?3:span)
  const before=sizes.slice(0,i).reduce((a,b)=>a+b,0),batch=wire.slice(before,before+sizes[i])
  let pos=0,buffer='',lines=[]
  for(let j=0;j<=i;j++){
   if(j===i&&u<.68)break
   const part=wire.slice(pos,pos+sizes[j]);pos+=sizes[j]
   if(bad)lines.push(part)
   else{
    buffer+=part
    if(j<i||u>=(m===0&&i===1?1.28:.96)){
     const parts=buffer.split('↵');buffer=parts.pop();lines.push(...parts)
    }
   }
  }
  const error=bad&&lines.some(l=>!['HELLO↵','OK↵'].includes(l))
  bg(150+500*k.ease(u),190,error?R:C)
  panel(20,16,760,107,'TCP   /   发送顺序不变，颜色标出两次 write',C)
  function cells(s,x,y,capacity){
   for(let j=0;j<capacity;j++){
    rect(x+j*43,y,38,38,L,6)
    label(s[j]||'',x+j*43+19,y+19,s[j]==='↵'?Y:W,19)
   }
  }
  for(let j=0;j<9;j++){
   const x=138+j*59,c=j<6?C:Y
   rect(x,68,51,40,j>=before&&j<before+sizes[i]&&t>=3?c:L,6)
   label(wire[j],x+25,88,j>=before&&j<before+sizes[i]&&t>=3?'#081927':c,22)
  }
  panel(20,150,433,207,bad?'read 返回值 · 无暂存':'当前连接 · 暂存区',bad?R:C)
  panel(474,150,306,207,'交付记录   /   '+lines.length,error?R:Y)
  label(t<3?'等待第一次 read':'read '+(i+1)+'   '+batch,237,218,Y,17)
  cells(bad&&u>=.68?batch:buffer,43,248,9)
  label(bad?'每批直接当作一行':'保留尾部 '+buffer.length+' 字节',237,326,bad?R:M,16)
  lines.forEach((s,j)=>label((j+1)+'   '+s,625+(error?shakeAt((u-.68)*3):0),216+j*37,error?R:W,17))
  fly(batch,165+before*59,87,228,264,u/.68,C,Math.max(80,batch.length*15+25))
  if(bad||batch.includes('↵')){
   const v=(u-(m===0&&i===1&&!bad ? .94 : .68))/.32
   k.path(424,268,535,220+Math.max(0,lines.length-1)*37,error?R:Y,v,-22)
   if(error&&v>=0)alarm(v)
  }
  spot(627,254,310,211,(u-.68)*2,error?R:Y)
  return [error?'读入边界冒充行尾 · '+lines.join('  /  '):bad?'当前分批恰好可能对齐，换一种拆法验证':'本批最多 '+sizes[i]+' B   ·   ↵ 才结束一行   ·   已交付 '+lines.length+' 行',error?R:C]
 }}
})

install('server_arch',['串行接待','每连接一个线程','线程池 · 两位工人'],'突发请求无限开线程',k=>{
 const {bg,panel,rect,label,chip,bar,fly,spot,ease,mix,alarm,shakeAt,C,Y,M,W,L,R}=k
 return {force:1,paint(t,lab,m,bad){
  const mode=lab?m:Math.min(2,Math.floor(t/6)),phase=lab?t/18:(t-mode*6)/6
  const end=[12,8,8][mode],now=end*ease(phase*1.15)
  const starts=[[0,8,10],[0,0,0],[0,0,2]][mode],cost=[8,2,2]
  const count=bad?3+Math.floor(21*ease(t/6)):[1,3,2][mode],over=count>8
  bg(190+now*40,180,over?R:C)
  panel(18,16,765,238,['串行 / 一位工人','独立线程','固定线程池'][mode]+'     '+now.toFixed(1)+' s',over?R:C)
  for(let i=0;i<3;i++){
   const y=98+58*i,x=187+starts[i]*37,w=cost[i]*37,c=i===0?Y:C
   const f=(now-starts[i])/cost[i],waiting=f<0
   label(['A  慢请求','B  短请求','C  短请求'][i],91,y,c,16)
   bar(x,y-12,w,24,Math.max(0,f),c)
   label(waiting?'排队':f>=1?'已完成':'工人 '+(mode===0?1:mode===2&&i===2?2:i+1),705,y,waiting?M:c,16)
   if(!waiting&&f<1)k.ring(x+w*f,y,6,W,2)
   if(starts[i])fly(i===1?'B':'C',705,y,x,y,(now-starts[i]+.5)/.5,c,48)
  }
  for(let i=0;i<=12;i+=2)label(i+'s',187+i*37,72,M,13)
  rect(187+now*37,84,2,150,W,0)
  panel(18,269,765,95,'线程栈预算   /   '+count+' 个申请  ·  8 个槽',over?R:Y)
  const dx=over?shakeAt(t-2):0
  for(let j=0;j<8;j++){
   const x=38+j*76
   rect(x+dx,323,65,26,j>=count?L:over?R:Y,5)
   if(j<count)label('T'+(j+1),x+32+dx,336,'#081725',14)
   if(bad&&j>=3)k.ripple(x+32,335,R,(t-6*Math.acos(1-2*(j-2)/21)/Math.PI)*2)
  }
  label(over?'超出 '+(count-8):'剩余 '+(8-count),708,336,over?R:M,16)
  if(over){alarm((t-2)%3);spot(400,317,770,100,(t%3)/3,R)}
  return [bad?'只看最先三位的时间线 · 突发建线程，超预算的请求无法分配栈':[
   '串行   A 先占 8 秒，C 到第 10 秒才开始',
   '三条线程   B 和 C 在第 2 秒同时完成',
   '两个工人   C 等待 B 释放工人，完成时刻为第 4 秒'][mode],over?R:C]
 }}
})

install('fd_alias',['fork 继承','子进程重新 open','pipe 单向管道'],'管道忘了关写端',k=>{
 const {bg,panel,rect,label,path,fly,chip,alarm,shakeAt,ease,mix,spot,C,Y,M,L,R,W}=k
 return {force:2,paint(t,lab,m,bad){
  const mode=lab?m:t<9?0:t<12?1:2
  const z=lab?t/3:mode===0?t/1.5:mode===1?(t-9)*2:t-12
  bg(145+510*ease(z/5),196,bad?R:C)
  if(mode===2){
   const refs=Number(z<2.6)+Number(bad),empty=z>=4||z<1.6
   panel(16,45,188,286,'写端   /   P[1]',Y,z<3||bad)
   panel(226,45,346,286,'内核缓冲   /   FIFO',C)
   panel(594,45,188,286,'读端   /   P[0]',C)
   label('子进程',110,126,M,16);chip(110,169,z<2.6?'写 AB':'已关闭',z<2.6?Y:M,135)
   label('父进程副本',110,230,M,16);chip(110,275,bad?'仍然打开':'已关闭',bad?R:M,135)
   label('写端引用  '+refs,399,129,bad?R:Y,19)
   for(let j=0;j<5;j++){
    rect(261+j*57,172,49,55,L)
    if(!empty&&j<2)label('AB'[j],285+j*57,199,C,24)
   }
   label('存量   '+(empty?0:2)+' B',399,274,C)
   label(z<4?'等待 AB':'已读 AB',688,147,W,18)
   const c=bad?R:C
   chip(688+(bad?shakeAt(z-4.7):0),238,z<4.7?'read':bad?'阻塞':'EOF · 0',z<4.7?M:c,143)
   fly('AB',110,170,312,202,(z-.45)/1.15,Y)
   fly('AB',312,202,688,143,(z-2.85)/1.15,C)
   if(bad&&z>=4.7){path(110,290,687,240,R,z-4.7,64);alarm(z-4.7)}
   return [z<4?'先读走缓冲中的字节，再判断流是否结束':bad?'父进程保留写端 · 空管道仍可能有数据，读者继续等':'没有写端，也没有剩余数据 · 再读返回 0',c]
  }
  const own=mode===1,child=z>=2,got=z>=4.4,parent=z>=5.55
  const offset=z<1?0:parent?(own?4:6):!own&&got?4:2
  panel(16,22,190,330,'进程 FD 表',C)
  panel(282,22,230,330,'打开文件描述',Y)
  panel(589,22,193,330,'同一 inode',C)
  const main=own?128:187
  chip(111,120,'父  FD 3',C,146)
  if(child)chip(111,258,'子  FD 3',Y,146)
  label(z<1?'尚未读':parent?own?'AB → CD':'AB → EF':'读到 AB',111,166,W,16)
  label(got?own?'读到 AB':'读到 CD':child?'准备读取':'等待 fork',111,305,M,16)
  function record(y,id,off,n,col){
   rect(298,y-42,198,84,L)
   label(id+'   引用 '+n,397,y-18,M,15)
   label('偏移  '+off,397,y+15,col,21)
  }
  record(main,'OFD 1',offset,child&&!own?2:1,C)
  if(own&&child)record(260,'OFD 2',got?2:0,1,Y)
  path(185,120,299,main,C,z<2?z:z-4.5)
  if(child)path(185,258,299,own?260:main,Y,z-2)
  path(495,main,610,178,C,z<2?z:z-4.5)
  if(child&&own)path(495,260,610,202,Y,z-2)
  for(let j=0;j<6;j++){
   const x=601+28*j
   rect(x,164,25,44,L,4);label('ABCDEF'[j],x+12,186,W,17)
   label(j,x+12,222,M,13)
  }
  label(offset===6?'EOF':'▼',offset===6?752:613+28*offset,144,C,15)
  if(own&&child)label('▲',613+(got?56:0),246,Y,15)
  label('文件内容不变',685,292,M,16)
  fly('AB',645,184,112,120,z,C)
  fly(own?'AB':'CD',680,180,111,258,z-3.4,Y)
  fly(own?'CD':'EF',710,185,111,120,z-4.55,C)
  spot(397,main,205,90,z-2,Y)
  return [own?'重开得到新记录 · 子进程从 0 开始，父进程仍从 2 继续':'复制 FD 引用 · 一份偏移记录，由先后两次读取共同推进',own?Y:C]
 }}
})

install('thread_root',[],'在自己的栈上直接 free',k=>{
 const {bg,panel,rect,chip,fly,path,label,bar,alarm,spot,ease,mix,spring,shakeAt,C,Y,M,W,L,R}=k
 return {paint(t,lab,m,bad){
  const z=t/3,crash=bad&&z>=4,dx=crash?shakeAt(t-12):0
  const sp=ease(z-2)-(!bad?ease((z-4.6)*2):0)
  const spx=mix(125,402,sp),spy=mix(265,318,sp)
  bg(spx,spy,crash?R:C)
  panel(17,24,213,328,'创建者  /  A',C,sp<1)
  panel(252+dx,24,300,328,'新线程 B   /   栈 ↓',crash?R:Y,z>.25&&z<5.65)
  panel(574,24,210,328,'TCB   /   B',Y)
  label('ThreadFork()',124,106,W,17)
  rect(37,146,173,52,L)
  label(z<2?'创建中':z<4.6||bad?'join 等待':'取得结果 42',124,172,C,16)
  label(z<2?'准备现场':crash?'无法唤醒':z<4.6?'已阻塞':'已就绪',124,311,M,16)
  const rows=['ret   →   ThreadRoot','R2    ·    arg = 21','R1    ·    work()','work(21)  →  42']
  for(let j=0;j<4;j++){
   const entered=j===3?(z-3.35)*3:(z-.84-j*.27)*3
   const popped=j===3?z>=4:z>=2.25+(2-j)*.32
   const y=105+56*j
   rect(271,y-22,262,44,L)
   if(entered>=0){
    const collapse=crash?ease((z-4)*2.4-j*.12):!bad?ease((z-5.2)*2.4):0
    k.g.save();k.g.globalAlpha=(1-collapse)*(popped&&!crash?.38:1)
    label(rows[j],402+dx+(1-spring(entered))*35,y+collapse*65,crash?R:j===3?C:Y,17)
    k.g.restore()
   }
  }
  label(z<.45?'分配中':'已登记栈顶',680,108,Y,16)
  label('SP = 0x8F00',680,154,M,16)
  label(crash?'栈已失效':z<2?'READY':z<4?'RUNNING':'FINISHED',680,210,crash?R:C,17)
  label(!bad&&z>=4.4?'result = 42':'result = —',680,271,W,17)
  path(676,170,506,217,Y,z-1)
  fly('ret',123,116,402,105,(z-.52)*1.7,Y)
  fly('ThreadRoot',405,105,678,207,(z-2.8)*2,Y,150)
  if(z>=4&&!bad)fly('42',679,270,124,171,(z-4.28)*1.45,C)
  if(crash){alarm(t-12);chip(402+dx,183,'FAULT  /  活动栈已释放',R,254)}
  else spot(401,188,306,335,(z-1)/2,Y)
  chip(spx+dx,spy,crash?'SP · 悬空':sp>.5?'SP · B':'SP · A',crash?R:C,120)
  return [crash?'模拟崩溃 · free 允许栈内存被复用，继续使用它的行为未定义':[
   '先有栈和控制块，再把线程交给调度器','按恢复顺序预填寄存器和返回地址','切换 SP · 从 B 的初始栈恢复寄存器','ret 跳到 ThreadRoot，再调用 work(21)','保存结果 42 · 唤醒 join 的等待者','处理器回到安全的栈，回收 B 的旧栈'][Math.min(5,Math.floor(z))],crash?R:C]
 }}
})

// Each click performs exactly one observation, decision, or mutation.
// An observation and removal of a note must remain separate scheduling points.
install('too_much_milk',['#1 先查再贴',' #2 先贴再查','#3 不对称等待','#4 互斥锁'],'触发最坏交错',k=>{
 const {bg,panel,rect,chip,fly,path,label,alarm,ripple,shakeAt,spot,ease,mix,C,Y,M,W,L,R}=k
 const blank=()=>({pc:[0,0],note:[false,false],milk:0,owner:-1,logs:[[],[]],who:-1,action:''})
 function advance(old,m,i){
  const s=structuredClone(old),j=1-i,p=s.pc[i]
  const go=(a,n=p+1)=>{s.pc[i]=n;s.action=a;s.who=i;s.logs[i].push(a);return s}
  if(p===9)return s
  if(m===3&&p===0){
   if(s.owner===j)return go('等锁',0)
   s.owner=i;return go('获得锁',2)
  }
  if(m===0&&p===0)return s.milk||s.note[j]?go('已有奶或条',9):go('空，决定买')
  if(m===0&&p===1){s.note[i]=true;return go('贴条',3)}
  if(p===0){s.note[i]=true;return go('贴条')}
  if(p===1){
   if(!s.note[j])return go('对方无条')
   if(m===2&&i===0)return go('等待 B 撤条',1)
   return go('决定退出',4)
  }
  if(p===2)return s.milk?go('已有奶',4):go('冰箱空，买')
  if(p===3){s.milk++;return go('放回牛奶')}
  if(m===3){s.owner=-1;return go('释放锁',9)}
  s.note[i]=false;return go('撤条',9)
 }
 const orders=['ABABABAB','ABABAB','ABABBAAAA','ABAAABBB']
 function play(m){
  const list=[blank()]
  for(const id of orders[m])list.push(advance(list.at(-1),m,+(id==='B')))
  return list
 }
 const films=orders.map((_,i)=>play(i)),span=1.25
 let history=[blank()]
 return {
  clear(m,bad){history=bad?films[m].slice():[blank()]},
  length:()=>Math.max(1,history.length-1)*span,
  marks:()=>history.map((_,i)=>i*span),
  step(m,i,clock,replaying){
   if(replaying)history=history.slice(0,Math.ceil(clock/span)+1)
   const n=Math.min(history.length-1,Math.ceil(clock/span-1e-7))
   history=history.slice(0,n+1)
   const s=history[n]
   if(s.pc[i]===9)return n*span
   history.push(advance(s,m,i));return n*span
  },
  paint(t,lab,m,bad){
   const mode=lab?m:t<6?0:t<12?1:t<15?2:3
   const list=lab?history:films[mode],max=list.length-1
   const time=lab?t/span:((t-[0,6,12,15][mode])/(mode<2?6:3))*max*1.08
   const index=Math.min(max,Math.floor(time)),prev=list[index],next=list[Math.min(index+1,max)]
   const u=index===max?1:time-index,s=u>=.6?next:prev,who=next.who
   const done=s.pc.every(p=>p===9),fail=s.milk>1||done&&!s.milk
   const age=(time-(mode===0?5.6:max-.4))*(lab?span:.8)
   const dx=fail?shakeAt(age):0
   bg(who===0?135:who===1?665:400,185,fail?R:who===1?Y:C)
   for(let j=0;j<2;j++){
    const x=j?559:15,col=j?Y:C
    panel(x,20,226,338,'室友 '+(j?'B':'A')+'   /   '+(s.pc[j]===9?'结束':who===j?'行动中':'待命'),col,who===j||done||who<0)
    const logs=s.logs[j]
    logs.slice(-5).forEach((a,r)=>{
     const y=92+r*43,last=r===Math.min(logs.length,5)-1
     rect(x+16,y-17,194,34,last?L:'#102034',7)
     label(String(Math.max(1,logs.length-4)+r).padStart(2,'0'),x+39,y,M,13)
     label(a,x+126,y,last?col:M,15)
    })
    if(!logs.length)label('尚未行动',x+113,157,M,17)
    const hint=mode===3?['申请锁','','查牛奶','放牛奶','释放锁']:mode===0?['检查','贴条','','放牛奶','撤条']:['贴条','看对方','查牛奶','放牛奶','撤条']
    label(s.pc[j]===9?'✓ 完成':'下一步  '+hint[s.pc[j]],x+113,326,col,16)
   }
   panel(258+dx,20,284,338,'方案 #'+(mode+1)+'    /    冰箱',fail?R:C)
   if(mode===3)chip(400,110,s.owner<0?'LOCK · 空闲':'LOCK · '+(s.owner?'B':'A'),s.owner<0?M:Y,192)
   else for(let j=0;j<2;j++){
    const x=276+j*130
    rect(x,79,117,66,s.note[j]?(j?Y:C):L,6)
    label('Note '+(j?'B':'A'),x+58,101,s.note[j]?'#091625':M,16)
    label(s.note[j]?'门上有条':'空',x+58,126,s.note[j]?'#091625':M,14)
   }
   rect(278,166,244,128,'#091421',12)
   for(let j=0;j<2;j++){
    const x=331+j*134+dx,c=s.milk>j?(j?R:C):L
    rect(x-15,185,30,24,c,4);rect(x-31,204,62,72,c,12)
    label('MILK',x,240,s.milk>j?'#081625':M,15)
   }
   label('库存   '+s.milk+' / 1',400,326,fail?R:W,19)
   if(index<max&&who>=0){
    const x=who?669:126,to=mode===3&&next.action!=='放回牛奶'?400:next.action==='放回牛奶'?331+prev.milk*134:334+who*130
    const y=next.action==='放回牛奶'?235:115,col=who?Y:C
    path(x,190,to,y,col,u*1.55,-32)
    if(['贴条','放回牛奶','获得锁'].includes(next.action))fly(next.action==='放回牛奶'?'奶':next.action,x,190,to,y,u*1.55,col,90)
    spot(x,189,228,342,u,col)
   }
   if(fail&&age>=0)alarm(age)
   return [fail?s.milk>1?'安全性失败 · 两人先后兑现了各自的购买决定':'本轮无人购买 · 重复相同交错便会活锁':done?'完成 · 恰好一瓶，检查和购买之间没有第二个人闯入':s.who<0?'选择一位室友开始，或重放最坏交错':(s.who?'B':'A')+'   /   '+s.action+'    ·    当前 '+s.milk+' 瓶',fail?R:C]
  }
 }
},true)
})()

