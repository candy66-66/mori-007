// NightLab · OS 15–21
// The clock lives in the reader. Each frame can be rebuilt at an arbitrary time.
// Six shots share their parameters with the lab without mutating its controls.
;(() => {
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const button=(key,title,fault=false)=>'<button type="button" data-os15="'+key+'"'+(fault?' class="nFault"':'')+'>'+title+'</button>'
const slider=(name,min,max,step=1)=>'<label style="display:flex;gap:8px;align-items:center;flex:1 1 220px">'+name+
 ' <input type="range" data-os15-range min="'+min+'" max="'+max+'" step="'+step+'"><output></output></label>'
const bin=(n,k)=>n.toString(2).padStart(k,'0')
const hex=(n,k=1)=>'0x'+n.toString(16).toUpperCase().padStart(k,'0')
const precise=v=>Number(v.toFixed(3))
function mount(key,controls,build){
 function create(root,k){
  const canvas=root.querySelector('canvas'),buttons=[...root.querySelectorAll('[data-os15]')]
  const scale=root.querySelector('[data-os15-range]')
  const {rect,glass,label,g,stroke,glow,M,L,clamp,spring}=k
  let message='',entry=0,state
  function title(a,b,c=k.C){
   rect(22,17,5,24,c,2)
   label(a,39,29,k.W,20,'left')
   label(b,777,29,c,17,'right')
   rect(22,52,756,1,L,0)
  }
  function report(text,c=k.C){
   glass(20,380,760,46,c,.73,11)
   label(text,400,404,c,17)
   return text
  }
  function meter(x,y,width,ratio,col,h=9){
   rect(x,y,width,h,L,h/2)
   if(ratio>0)rect(x,y,Math.max(2,width*clamp(ratio)),h,col,h/2)
  }
  function segment(x,y,X,Y,c,w=1.5){
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);stroke(c,w)
  }
  function pin(x,y,c,r=4){
   glow(x,y,25,c,.45)
   rect(x-r,y-r,2*r,2*r,c,r)
  }
  function block(x,y,w,h,a,b,c,alpha=.73,size=19){
   glass(x-w/2,y-h/2,w,h,c,alpha,10)
   label(a,x,y-13,M,15)
   label(b,x,y+12,c,size)
  }
  function pop(x,y,u,less,draw){
   const z=less?1:.85+.15*spring(u)
   g.save();g.translate(x,y);g.scale(z,z);g.translate(-x,-y);draw();g.restore()
  }
  const scene=build({...k,title,report,meter,segment,pin,block,pop})
  function sync(){
   for(const el of buttons){
    const value=scene.selected(state,el.dataset.os15)
    if(value!==undefined){
     el.setAttribute('aria-pressed',String(value))
     if(!el.classList.contains('nFault')){
      el.style.borderColor=value?'var(--ice)':''
      el.style.color=value?'var(--ice)':''
     }
    }
   }
   if(scale){scale.value=state.value;scale.nextElementSibling.textContent=scene.describe(state)}
  }
  function duration(){return 3*(scene.length?scene.length(state):1)}
  function marks(){return list(Math.round(duration()/.75)+1,i=>i*.75)}
  function reset(){state=scene.initial();entry=0;sync()}
  function take(time){
   const i=Math.min(5,Math.floor(time/3))
   state=scene.shots[i]
   entry=(scene.length?time:time-3*i)
   sync()
  }
  function bind(cue,clock){
   function act(key,value){
    state=scene.update(state,key,value,clock?.()??0)
    sync()
    cue(scene.jump?scene.jump(state,key):0)
   }
   for(const el of buttons)el.onclick=()=>act(el.dataset.os15)
   if(scale)scale.oninput=()=>act('range',+scale.value)
  }
  function draw(time,lab,less){
   const idx=Math.min(lab?duration()/3-1:5,Math.floor(time/3)),t=time-3*idx
   const next=scene.paint(lab?state:scene.shots[idx],t,less,idx)
   if(message!==next){canvas.setAttribute('aria-label',next);message=next}
   return next
  }
  reset()
  return {draw,bind,take,reset,marks,duration,start:()=>entry}
 }
 create.controls=()=>controls
 NightLab.register(key,create)
}

// 15 · Each lit directory slot represents one allocated 4 KiB second-level table.
mount('os_pt_sparse_cost',
 slider('目录槽数',1,1024)+button('single','单级表')+button('ends','首尾各一页')+button('same','两页同册')+
 button('even','持平点')+button('pepper','破坏 · 撒胡椒面',true),
 ({bg,rect,glass,label,path,focus,meter,segment,alarm,shakeAt,pop,block,report,title,ease,ripple,C,Y,R,W,M,L,B})=>{
 const setup=(mode,value)=>({mode,value})
 const shots=[setup('single',2),setup('ends',2),setup('same',1),setup('even',1023),setup('pepper',1024),setup('ends',2)]
 function paint(s,t,less){
  const n=s.value,flat=s.mode==='single',bad=n===1024,edge=n===1023
  const cost=4*(1+n),delta=4096-cost
  const c=flat?B:bad?R:edge?Y:C
  const cells=less?n:Math.floor(ease((t+.1)/1.2)*n)
  const x=i=>48+i%32*8.6,y=i=>124+Math.floor(i/32)*6.65
  const dx=bad?shakeAt(t-.88):0
  bg(360,185,c)
  title(flat?'单级表   /   全部预留':'两级表   /   按需展开','32 位 VA    ·    4 KiB 页    ·    每项 4 B',c)
  glass(22,69,318,298,c,.63)
  label(flat?'1024 个连续区段':'一级目录    32 × 32 槽',181,94,W,17)
  for(let i=0;i<1024;i++){
   const j=n===2&&i===1023?1:n===2&&i===1?1023:i
   const used=j<cells
   rect(x(i)+dx,y(i),6.8,5.2,flat?(used?Y:B+'80'):used?c:L,1)
  }
  if(!flat){
   ripple(x(0),y(0),C,t*1.5)
   if(n===2)ripple(x(1023),y(1023),Y,(t-.8)*1.6)
  }
  label(flat?'每段 1024 项，空位也占空间':n===1?'两页共用一个二级表':n===2?'有效槽  0、1023':'已分配二级表   '+n+' 张',181,350,c,16)
  path(340,135,379,135,c,less?-1:t/1.4)
  glass(379,69,398,174,c,.57,14)
  label('单级成本',402,93,M,16,'left')
  label('4096 KiB  =  4 MiB',755,93,B,18,'right')
  meter(402,115,351,4096/4100,B,13)
  label('两级成本',402,158,M,16,'left')
  label('4 × (1 + '+n+')  =  '+cost+' KiB',755,158,flat?M:c,17,'right')
  meter(402,180,351,(less?cost:4*(1+cells))/4100,flat?M:c,13)
  segment(402+351*4096/4100,176,402+351*4096/4100,199,W,1)
  label('目录 4 KiB   +   二级表 '+4*n+' KiB',578,218,W,16)
  pop(578,305,t*1.4,less,()=>{
   block(471,305,182,93,'映射的数据页',n<=2?'2 页':n+' 页',Y,.72,21)
   block(680,305,192,93,'两级相对单级',delta===0?'成本持平':(delta>0?'节省 ':'多占 ')+Math.abs(delta)+' KiB',c,.86,19)
  })
  if(bad)alarm(t)
  if(!flat&&n<=2)focus(577,190,392,96,.8*(1-ease(t-1)),C)
  return report(flat?'2²⁰ 个虚拟页各占 4 B，单级页表固定为 4 MiB。':
   bad?'每隔 4 MiB 映射一页，1024 张二级表全开，还要多付一页目录。':
   edge?'1023 张二级表加一张目录，正好与单级表相等。':
   n===1?'两数据页同处一个 4 MiB 区域，只需一张目录和一张二级表。':
   n===2?'首尾两页分属两个区域，目录加两张二级表只占 12 KiB。':
   '每多碰一个目录槽，多开一张 4 KiB 表。数据页本身不计入页表成本。',c)
 }
 return {shots,initial:()=>shots[1],paint,describe:s=>s.value+' / 1024',
  selected:(s,k)=>s.mode===k,
  update:(s,k,v)=>k==='range'?setup(v===1?'same':v===2?'ends':v===1023?'even':v===1024?'pepper':'spread',v):shots.find(q=>q.mode===k)}
})

// 15 · Four 9-bit indices. Hash buckets deliberately collide on ASIDs 2 and 6.
mount('os_x64_inverted_pt',
 button('walk','四级遍历')+button('hash','倒排表反查')+button('swap','切换 ASID 2 / 6')+
 button('blind','破坏 · 只认桶首',true)+button('check','核对完整键'),
 ({bg,rect,label,glass,block,path,focus,ripple,alarm,glow,pop,pin,report,title,ease,shakeAt,C,Y,R,W,M,L,B})=>{
 const mode=(kind,asid=2)=>({kind,asid})
 const shots=['bits','top','leaf','bucket','blind','hash'].map(k=>mode(k))
 const entries=[['L4',1,'0x1008','0x3000'],['L3',2,'0x3010','0x7000'],['L2',3,'0x7018','0x9000'],['L1',4,'0x9020','0xB000']]
 function paint(s,t,less){
  const {kind,asid}=s,hashed=['hash','blind','bucket'].includes(kind),blind=kind==='blind'
  const head=asid===6,wrong=blind&&!head,c=wrong?R:hashed?Y:C
  bg(hashed?568:266,192,c)
  title(hashed?'倒排页表   /   哈希索引':'x86-64   /   低 48 位','VA   0x00000080806045A6',c)
  for(let i=0;i<5;i++){
   const x=22+145*i,w=i===4?176:139,col=i===4?Y:i%2?B:C
   rect(x,71,w,63,col+'1f',9)
   label(i===4?'偏移    12 位':entries[i][0]+'    9 位',x+w/2,89,col,15)
   label(i===4?bin(0x5a6,12):bin(i+1,9),x+w/2,117,W,18)
   if(!hashed&&kind==='bits')ripple(x+w/2,113,col,(t-i*.4)*1.6)
  }
  if(!hashed){
   const from=kind==='leaf'?2:0,max=kind==='bits'?0:kind==='top'?2:4
   const step=kind==='walk' ? .56 : 1.04
   const stage=less?max:Math.min(max,from+Math.floor(Math.max(0,t-.14)/step))
   for(let i=0;i<4;i++){
    const x=105+i*196,hot=i<stage,col=hot?C:M,dt=(t-.14)/step+from-i
    if(i<3)path(x+82,233,x+114,233,C,less||i>=max?-1:(dt-.68)*2)
    glass(x-82,181,164,102,col,hot ? .94 : .38,10)
    label(entries[i][0]+'   下标 '+(i+1),x,201,col,16)
    label(entries[i][2],x,231,hot?W:M,21)
    label('→ '+entries[i][3],x,261,hot?Y:M,17)
    if(i<max&&i>=from){
     path(91+i*145,135,x,181,C,less?-1:dt*2)
     ripple(x,235,C,dt-1)
    }
   }
   rect(23,143,146,28,'#0a1624',5)
   rect(387,143,389,28,'#0a1624',5)
   label('根表   0x1000',29,158,M,16,'left')
   label('每级 512 项   ·   表项地址 = 页首 + 8 × 下标',769,158,M,16,'right')
   glass(23,305,753,55,stage===4?Y:C,.63,12)
   label(stage===4?'页框  0xB000   +   偏移  0x5A6    →    0xB5A6':
    kind==='bits'?'索引    1   /   2   /   3   /   4     ·     页内偏移  0x5A6':
    '已读 '+stage+' 项   ·   下一张表页首 '+(stage?entries[stage-1][3]:'0x1000'),400,333,stage===4?Y:C,19)
   return report(kind==='bits'?'页内偏移不参与查表，其余 36 位每九位给出一个下标。':
    stage===4?'四次读表才到物理页框。若没有缓存，再读一次数据。':
    '用本级下标定位 8 字节表项。表项给出下一级表页的起点。',C)
  }
  const decided=kind!=='bucket'&&(less||t>=1.45)
  const picked=head||blind?0:1
  label('哈希示例    (ASID + VPN) mod 4    ·    页号末两位是 00',400,160,M,16)
  block(125,251,208,90,'完整查找键','('+asid+', 0x8080604)',C,.8,17)
  path(229,251,288,269,C,less?-1:t/.62)
  for(let i=0;i<4;i++){
   const y=200+i*35,tone=i===2?Y:M
   rect(288,y-13,93,27,tone+'28',5)
   label('桶 '+i,334,y,tone,16)
  }
  path(381,270,468,214,Y,less?-1:(t-.59)/.52,-12)
  path(381,270,468,299,B,less||kind!=='hash'||head?-1:(t-1.1)/.45,14)
  for(let i=0;i<2;i++){
   const y=214+i*85,chosen=decided&&picked===i,col=chosen?c:M
   const dx=chosen&&wrong?shakeAt(t-1.45):0
   glass(468+dx,y-31,305,62,col,chosen ? .98 : .42,9)
   label('ASID '+(i?2:6)+'    VPN 0x8080604',620+dx,y-10,chosen?W:M,16)
   label('物理框 '+(i?'0xB':'0x5'),620+dx,y+13,col,16)
   if(chosen)focus(620,y,315,71,1-ease(t-1.7),col)
  }
  if(wrong&&t>=1.45)alarm(t-1.45)
  label(!decided?'同一个桶   ·   两个候选':(wrong?'误选  ':'物理地址  ')+(picked?'0xB5A6':'0x55A6'),400,355,c,18)
  return report(wrong?'桶首属于 ASID 6，不能交给 ASID 2。哈希相同不代表映射相同。':
   !decided?'每个物理框登记映射键，哈希索引把查找范围缩到一个桶。':
   '核对地址空间与完整虚拟页号，页框号再与原偏移拼接。',c)
 }
 return {paint,shots,initial:()=>mode('walk'),
  update:(s,key)=>key==='walk'?mode('walk'):key==='swap'?mode('hash',8-s.asid):key==='blind'?mode('blind'):mode('hash',s.asid),
  selected:(s,key)=>key==='walk'?!['hash','bucket','blind'].includes(s.kind):key==='hash'?['hash','bucket'].includes(s.kind):
   key==='swap'?s.asid===6:key==='blind'?s.kind==='blind':undefined}
})

// 16 · The set index can be computed before translation only within the page offset.
mount('os_vipt_parallel',
 slider('页内偏移',0,4095)+button('orig','偏移 0xABC')+button('pip','串行 PIPT')+
 button('vip','并行 VIPT')+button('alias','比较两个别名')+button('wide','破坏 · 增至 128 组',true)+button('assoc','改为 64 组 16 路'),
 ({bg,glass,label,rect,segment,path,pop,block,pin,meter,glow,focus,ripple,report,title,ease,shakeAt,alarm,C,B,M,Y,R,W,L})=>{
 const config=(mode,value=0xABC)=>({mode,value})
 const shots=['pip','vip','offset','alias','wide','assoc'].map(mode=>config(mode))
 function paint(s,t,less){
  const {value:v,mode}=s,serial=mode==='pip',wide=mode==='wide',ways=mode==='assoc'?16:8
  const alias=['wide','alias','assoc'].includes(mode),set=v>>6,byte=v%64,other=set+(wide?64:0)
  const va=hex(0x4000+v),vb=hex(0x5000+v),pa=hex(0x8000+v)
  const tone=wide?R:serial?B:C
  bg(wide?467:306,198,tone)
  title(serial?'PIPT   /   串行查询':alias?'VIPT   /   同义地址':'VIPT   /   并行查询',
   (wide?128:64)+' 组  ×  '+ways+' 路  ×  64 B  =  '+((wide?128:64)*ways/16)+' KiB',tone)
  const start=serial?1.14:.1,tlb=less||t>1.05,candidates=less||t>start+.8
  const resolved=less||t>Math.max(1.05,start+.8)+.46
  const parts=[[24,217,'虚拟页号',alias?'4、5 → 框 8':'4 → 框 8',B],
   [249,258,'位 11 至 6    ·    组号',bin(set,6)+'  =  '+set,C],
   [515,262,'位 5 至 0    ·    行内字节',bin(byte,6)+'  =  '+byte,Y]]
  parts.forEach(([x,w,a,b,c])=>{
   rect(x,70,w,61,c+'20',9)
   label(a,x+w/2,87,c,15)
   label(b,x+w/2,114,W,18)
  })
  if(wide){
   const dx=shakeAt(t)
   rect(218+dx,70,22,61,R+'55',4)
   label('!',229+dx,100,R,19)
   segment(229,133,381,133,R,3)
   alarm(t)
  }
  if(!alias){
   path(134,131,134,177,B,less?-1:t/.68)
   path(380,131,380,177,C,less?-1:(t-start)/.75)
   if(serial)path(237,210,267,210,B,less?-1:(t-.9)/.48)
  }
  if(alias){
   const x=wide?346:351
   block(132,208,215,66,'读地址',va,C)
   block(132,300,215,66,'写地址',vb,Y)
   for(let i=0;i<2;i++){
    const y=208+92*i,col=wide&&i?R:i?Y:C
    path(240,y,288,y,col,less?-1:(t-i*.4)/.7)
    glass(288,y-33,133,66,col,.82,10)
    label('位 12 = '+i,x+4,y-11,M,15)
    label('组 '+(i?other:set),x+4,y+13,col,20)
    path(421,y,547,254,col,less?-1:(t-.77-i*.34)/.65,i?12:-12)
   }
   glass(547,200,222,109,tone,.94,12)
   label('同一物理地址',658,223,M,16)
   label(pa,658,255,W,22)
   label(wide?'两组选中    副本风险':'两次都查组 '+set,658,284,tone,16)
   label(wide?'索引需要 7 位，越过偏移边界':'页号不同，页内偏移完全相同',399,154,tone,16)
   label(wide?'7 + 6 = 13  >  12':'6 + 6 = 12    ·    每路恰好 4 KiB',400,358,tone,17)
   if(!wide)ripple(658,253,C,(t-1.62)*1.25)
   return report(wide?'位 12 来自虚拟页号。若无额外别名处理，组 '+set+' 和 '+other+' 可能各留一份。':
    ways===16?'保留 64 组，把八路扩为十六路。容量翻倍，索引仍在页内。':
     '两个虚拟页都映射到框 8，六位组号相同，物理标记也相同。',tone)
  }
  block(132,213,208,72,'TLB   ·   查翻译',tlb?'框 8   ·   允许读':'查询中',tlb?B:M)
  glass(267,177,226,72,candidates?C:M,.7,11)
  label('L1 候选   ·   组 '+set,380,196,M,16)
  for(let i=0;i<8;i++){
   const x=286+27*i,c=resolved&&i===3?Y:candidates?C:M
   rect(x-10,212,21,25,c+'34',4)
   label(candidates?[2,4,0,8,6,1,3,5][i]:'·',x,225,c,16)
  }
  path(132,249,599,247,B,less?-1:(t-1.04)/.58,32)
  path(493,214,599,214,C,less?-1:(t-start-.73)/.5)
  block(686,231,174,95,'物理标记 + 权限',resolved?pa:'等待两路',resolved?Y:M)
  if(resolved)ripple(687,238,Y,(t-Math.max(1.51,start+1.26))*1.6)
  for(let i=0;i<2;i++){
   const y=314+i*33,x=150+(serial&&i?207:0),off=i?start:0,c=i?C:B
   label(i?'L1 读组':'TLB 查询',30,y,c,16,'left')
   meter(x,y-6,i?164:200,less?1:(t-off)/.9,c,12)
  }
  label(serial?'先翻译，再读组':'两路并行起跑',768,331,tone,17,'right')
  if(mode==='offset')focus(513,101,540,72,.8*(1-ease(t-1.4)),C)
  return report(serial?'串行示意。先等物理地址到达，再索引 L1，最后检查标记。':
   '偏移 '+hex(v,3)+' 除以 64，选组 '+set+'、字节 '+byte+'。两路齐备且权限通过才交付。',tone)
 }
 return {paint,shots,initial:()=>shots[1],describe:s=>hex(s.value,3),
  selected:(s,k)=>k==='orig'?undefined:k===s.mode||k==='vip'&&s.mode==='offset',
  update:(s,k,v)=>k==='range'?config(s.mode,v):k==='orig'?config('vip'):config(k,s.value)}
})

// 16 · Snapshot the architectural state after each retirement boundary.
mount('os_precise_fault',
 button('good','从 0x124 重试')+button('early','破坏 · 退回 0x120',true)+button('late','破坏 · 跳到 0x128',true)+
 slider('补页后读数',3,32),
 ({bg,glass,rect,label,path,ripple,alarm,pop,pin,meter,focus,block,segment,shakeAt,title,report,C,Y,R,M,W,L,B})=>{
 function trace(mode,value){
  let count=6,reg=2,total=50
  const result=[]
  function save(pc,event,text,error=false){
   result.push({pc,count,reg,total,event,text,error})
  }
  save(0,'准备','计数器 6，寄存器仍为 2，总分 50。先确认三条指令的程序顺序。')
  count++
  save(1,'加一已提交','0x120 的效果已经可见，计数器为 7。')
  save(1,'加载缺页','0x124 读取 0x4050 缺页。保存故障 PC，寄存器与总分都不变。')
  const target=mode==='early'?0:mode==='late'?2:1,bad=target!==1
  save(target,'映射已补齐',bad?(target===0?'恢复位置过早，已提交的加一将被重做。':'越过了加载，累加将使用旧值 2。'):'内核修复映射。返回故障指令 0x124，不重做已经完成的加一。',bad)
  if(target===0){count++;save(1,'重复加一','重复执行 0x120，计数器被多加一次。',true)}
  if(target!==2){reg=value;save(2,'加载完成','0x124 读回 '+reg+'，现在才允许依赖它的加法提交。',bad)}
  total+=reg
  save(3,'检查输出',mode==='early'?'总分正确，计数器却变成了 8。退回太早也会出错。':
   mode==='late'?'总分变成 52，旧值 2 被当作新数据使用。':'只提交一次加一，最终计数器 7，总分 '+total+'。',bad)
  return {mode,value,result}
 }
 const sample=trace('good',11)
 function paint(s,t,less,j){
  const {result,value}=s,row=result[j],prev=result[Math.max(0,j-1)]
  const {pc,event,text,error}=row,trap=j===2,fix=j===3,end=pc===3
  const c=trap||error?R:fix?Y:C,p=less?1:t/1.2
  bg(144+Math.min(pc,2)*250,151,c)
  title('精确异常   /   提交边界',(j+1)+' / '+result.length+'    '+event,c)
  const pcs=['0x120','0x124','0x128','0x12C'],code=['计数器 + 1','r ← [0x4050]','总分 + r']
  for(let i=0;i<3;i++){
   const x=142+258*i,done=i<pc,active=i===pc
   const tone=active?c:done?(error&&(i===0&&row.count>7||i===1&&row.reg===2)?R:C):M
   if(i<2)path(x+110,126,x+148,126,done?C:M,less||prev.pc!==i||!done?-1:p)
   glass(x-110,81,220,99,tone,active ? .96 : .55,11)
   label(pcs[i],x,101,tone,18)
   label(code[i],x,130,W,19)
   label(active?(trap?'未提交 · 缺页':fix?'将从这里恢复':'下一条'):done?(tone===R?(i?'错误跳过':'重复提交'):'已提交'):'尚未提交',x,158,tone,16)
  }
  if(!end)focus(142+258*pc,130,231,112,.67,c)
  if(fix){
   path(400,180,142+258*pc,180,c,less?-1:t/1.33,36)
   ripple(142+258*pc,162,c,t/1.48-.88)
  }
  glass(26,224,748,60,c,.57,12)
  label('故障 PC    '+(j>=2?'0x124':'—'),45,254,M,17,'left')
  label('数据地址   0x4050',388,254,W,17)
  label((end?'结束 PC  ':'下一 PC  ')+pcs[pc],755,254,c,18,'right')
  const values=[['计数器','count'],['寄存器 r','reg'],['总分','total']]
  values.forEach(([a,key],i)=>{
   const expected=[7,value,50+value][i]
   const x=143+257*i,changed=prev[key]!==row[key],bad=(end||i===0)&&row[key]!==expected&&error
   const col=bad?R:changed?Y:C
   pop(x,332,p,less||!changed,()=>block(x,332,224,70,a,row[key]+(end?'   /   应为 '+expected:''),col,.77,19))
   if(changed)ripple(x,344,col,p-.62)
  })
  if(error||trap)alarm(t)
  return report(text,c)
 }
 return {paint,shots:Array(6).fill(sample),initial:()=>sample,length:s=>s.result.length,describe:s=>s.value+'',
  jump:()=>9,update:(s,k,v)=>trace(k==='range'?s.mode:k,v??s.value),selected:(s,k)=>s.mode===k}
})

// 17 · Frames contain clean pages in this model. The second list keeps the
// contents after a mapping has been invalidated, until its frame is reused.
mount('os_second_chance',
 ['A','B','C','D','E'].map(k=>button(k,'访问 '+k)).join('')+
 button('replay','重放 ABCDAAE')+button('drop','破坏 · 降级即回收',true)+button('normal','启用二次机会'),
 ({bg,rect,label,glass,path,ripple,alarm,pop,meter,pin,focus,ease,report,title,block,C,Y,R,M,W,B,L,mix})=>{
 const sample='ABCDAAE'
 function replay(sequence,drop){
  let active=[],cold=[],free=[1,2,3,4],reads=0,soft=0
  const snapshot=()=>({active:[...active],cold:[...cold],free:[...free],reads,soft})
  const events=[]
  for(const id of sequence){
   const before=snapshot(),a=active.find(e=>e.id===id),b=cold.find(e=>e.id===id)
   let entry=a||b,evicted,demoted
   if(!a){
    if(b){cold.splice(cold.indexOf(b),1);soft++}
    else{
     if(!free.length){evicted=cold.pop();free.push(evicted.frame)}
     entry={id,frame:free.shift()};reads++
    }
    active.unshift(entry)
    if(active.length>2){
     demoted=active.pop()
     if(drop)free.push(demoted.frame)
     else cold.unshift(demoted)
    }
   }
   const msg=a?id+' 活动命中，直接访问，队列次序保持不变。':
    b?id+' 的内容仍在框 '+entry.frame+'。恢复映射并提回活动队首，免去一次读盘。':
    evicted?'回收候补尾页 '+evicted.id+'，把框 '+entry.frame+' 交给 '+id+'。'+demoted.id+' 降到候补队首。':
    drop&&demoted?'过早释放 '+demoted.id+' 所在的框。若它很快回来，就要再读一次盘。':
    '从空闲队列取框 '+entry.frame+' 装入 '+id+'。'+(demoted?demoted.id+' 撤销映射，原框仍保留内容。':'')
   events.push({before,after:snapshot(),id,entry,demoted,evicted,type:a?'活动命中':b?'软缺页':'读盘',msg})
  }
  return {sequence,drop,events}
 }
 const current=replay(sample,false)
 function paint(s,t,less,index){
  const i=index===0?(!less&&t<1.35?0:1):index+1
  const e=s.events[i],{entry,after,before,type}=e
  const time=index===0?(i?t-1.35:t)*2:t
  const u=less?1:ease((time-.15)/1.13),done=u>=1
  const c=s.drop?R:type==='读盘'?Y:C
  bg(275,159,c)
  title('二次机会队列   /   '+type,'访问 '+e.id+'    '+(i+1)+' / '+s.events.length,c)
  const first=Math.max(0,Math.min(i-7,s.sequence.length-16))
  for(let j=first;j<Math.min(s.sequence.length,first+16);j++){
   const x=42+(j-first)*39,col=j===i?c:j<i?C:M
   rect(x-16,65,32,31,j===i?col:col+'21',6)
   label(s.sequence[j],x,81,j===i?'#091421':col,18)
  }
  label('队首 → 队尾',774,81,M,15,'right')
  const x=(r,j)=>r===2?180+j*91:220+j*184
  const y=r=>140+81*r
  const colors=[C,B,Y]
  for(let r=0;r<3;r++){
   const col=s.drop&&r===1?R:colors[r]
   label(['活动队列','二次机会','Free List'][r],24,y(r)-10,col,17,'left')
   label(['映射有效',s.drop?'已禁用':'撤映射留数据','空闲页框'][r],24,y(r)+13,M,14,'left')
   const w=r===2?82:171
   for(let j=0;j<(r===2?4:2);j++){
    rect(x(r,j)-w/2,y(r)-26,w,52,L+'86',9)
    label('—',x(r,j),y(r),M,18)
   }
  }
  const position=(state,f)=>{
   for(const [r,row] of [state.active,state.cold,state.free].entries()){
    const j=row.findIndex(a=>(a.frame??a)===f)
    if(j>=0)return {x:x(r,j),y:y(r),r,id:row[j].id}
   }
  }
  const blocks=[]
  for(const f of [1,2,3,4]){
   const a=position(before,f),b=position(after,f),moving=a.x!==b.x||a.y!==b.y
   const chosen=f===entry.frame
   const col=chosen?c:colors[b.r]
   let px=mix(a.x,b.x,u),py=mix(a.y,b.y,u)
   if(e.evicted&&chosen){
    const m=u<.42?u/.42:(u-.42)/.58
    px=u<.42?mix(a.x,x(2,0),m):mix(x(2,0),b.x,m)
    py=u<.42?mix(a.y,y(2),m):mix(y(2),b.y,m)
    if(!less&&!done)path(a.x,a.y,x(2,0),y(2),Y,u/.42)
   }else if(moving&&chosen)py+=Math.sin(u*Math.PI)*-25
   if(moving&&!done)path(a.x,a.y,b.x,b.y,col,u)
   const state=u<.52?a:b
   const w=state.r===2?79:158
   blocks.push({chosen,paint:()=>{
    const released=e.evicted&&chosen&&u>.32&&u<.52
    glass(px-w/2,py-24,w,48,col,chosen ? .99 : .56,9)
    label(state.id&&!released?state.id+'   ·   框 '+f:'框 '+f,px,py,col,18)
    if(chosen)ripple(px,py,col,(time-1.22)*1.8)
   }})
  }
  blocks.sort((a,b)=>a.chosen-b.chosen).forEach(b=>b.paint())
  const snapshot=done?after:before
  block(644,147,257,72,'累计读盘',snapshot.reads+' 次',Y)
  block(644,233,257,72,'候补提回',snapshot.soft+' 次',s.drop?R:C)
  label('物理框总数   4',644,300,M,16)
  label(s.drop?'撤销后立即归还':e.evicted?'候补尾页 → 空闲 → 复用':'只对干净页建模',400,356,c,17)
  if(s.drop)alarm(time)
  return report(e.msg,c)
 }
 return {paint,shots:Array(6).fill(current),initial:()=>current,length:s=>s.sequence.length-1,
  selected:(s,k)=>k==='drop'?s.drop:k==='normal'?!s.drop:undefined,
  update:(s,k,v,time)=>{
   if(k==='replay')return current
   if(k==='drop'||k==='normal')return replay(s.sequence,k==='drop')
   const used=Math.min(s.sequence.length,Math.floor(time/3)+2)
   return replay(s.sequence.slice(0,used)+k,s.drop)
  },
  jump:(s,k)=>k==='replay'?0:(s.sequence.length-2)*3}
})

// 17 · Defensive model only. Display abstract visibility, not an exploit
// or a channel for querying real processes, data, or device timing.
mount('os_meltdown_kpti',
 button('shared','共享映射')+button('risk','破坏 · 受影响的旧模型',true)+
 button('split','启用 KPTI')+button('enter','受控进入内核')+button('back','返回用户态'),
 ({bg,rect,glass,label,path,ripple,glow,focus,segment,report,title,alarm,pop,pin,ring,meter,block,C,B,Y,R,M,W,L,ease,clamp})=>{
 const states=['shared','pending','risk','split','enter','back']
 function paint(mode,t,less){
  const index=states.indexOf(mode),isolated=index>=3,switching=index>=4
  const risk=mode==='risk',pending=mode==='pending',warn=risk||pending
  const switched=less||t>1.35
  const kernel=switching&&(mode==='enter'?switched:!switched)
  const c=warn?R:kernel?Y:C
  bg(365,214,c)
  title('Meltdown 与 KPTI   /   隔离边界',isolated?'两套映射    ·    KPTI':'共享内核映射    ·    教学模型',c)
  const active=kernel?1:0
  const coords=[150,650]
  for(let j=0;j<2;j++){
   const x=coords[j],lit=active===j,nokernel=!j&&isolated
   const tone=lit?c:M
   glass(x-127,72,254,197,tone,lit ? .95 : .38)
   label(j?'内核视图':'用户视图',x,97,tone,18)
   const cards=j?['内核代码与数据','必要的入口页','用户映射']: [nokernel?'大部分内核映射移除':'内核映射 · 禁止用户读','必要的入口页','用户映射']
   for(let i=0;i<3;i++){
    const col=i===0?j?Y:nokernel?M:warn?R:Y:i===1?B:C
    const y=139+46*i
    rect(x-111,y-17,222,34,col+(nokernel&&!i?'0f':'28'),7)
    label(cards[i],x,y,col,16)
    if(!i&&nokernel)segment(x-110,y-18,x+110,y-18,M,1)
   }
   if(!isolated&&j===1)label('同一张表，特权不同',x,287,M,15)
  }
  if(switching){
   const enter=mode==='enter',x=enter?277:523,d=enter?1:-1
   path(x,184,x+246*d,184,B,less?-1:t/1.38)
   label(enter?'入口切换页表':'恢复精简页表',400,142,B,17)
   if(switched)ripple(coords[active],185,c,(t-1.35)*.8)
  }else{
   path(277,139,374,139,warn?R:M,less?-1:t/.93)
   rect(379,105,5,69,isolated?C:R,3)
   if(!isolated&&warn)glow(379,139,50,R,.36)
   label(isolated?'翻译不可用':'权限阻止提交',400,204,c,18)
   label(isolated?'用户表无该映射':'架构状态受保护',400,231,M,15)
   if(isolated)focus(150,139,231,47,.84*(1-ease(t-1.2)),C)
  }
  if(switching)label(kernel?'内核态':'用户态',400,226,c,19)
  const status=kernel?'按内核权限执行':isolated?'无该内核映射':'越权读取不提交'
  block(193,333,340,71,'架构结果',status,isolated?c:B,.85,17)
  const state=risk?'可能残留可观察痕迹':pending?'推测效果有待确认':kernel?'正常内核访问':isolated?'隔开这条风险路径':'不能仅由权限位判断'
  block(607,333,340,71,'微架构状态',state,c,.85,17)
  if(risk)alarm(t)
  return report([
   '用户态可见页表中含内核映射，权限位禁止普通用户读取。',
   '受影响的旧处理器中，推测执行产生的内部变化可能先于权限检查完成。',
   '异常阻止架构提交，微架构变化却可能保留。图中不读取任何内存。',
   'KPTI 精简用户页表，移除大部分内核映射，仅保留必要入口等。',
   '经受控入口切换到内核页表。内核以相应权限处理请求。',
   '返回前恢复用户页表。额外切换可能增加翻译开销。'
  ][index],c)
 }
 return {paint,shots:states,initial:()=>states[3],update:(s,k)=>k,selected:(s,k)=>s===k}
})

// 18 · All rates are effective single-direction GB/s. The shared bus is
// assigned the same 4 GB/s capacity as the narrow uplink for comparison.
mount('os_pcie_topology',
 slider('每盘 GB/s',1,4)+button('one','共享总线 · 单盘')+button('bus','共享总线 · 双盘')+
 button('direct','PCIe 独立直连')+button('narrow','破坏 · 共挤 ×4 上行',true)+button('widen','扩为 ×8 上行'),
 ({bg,label,rect,glass,path,segment,ring,meter,alarm,ripple,focus,glow,title,report,pop,pin,block,clamp,ease,C,Y,R,M,W,B,L})=>{
 const make=(mode,value=3)=>({mode,value})
 const shots=['one','bus','direct','narrow','widen','sum'].map(k=>make(k))
 function paint(s,t,less){
  const {mode,value}=s,one=mode==='one',bus=mode==='bus'||one,links=mode==='direct'
  const narrow=mode==='narrow'
  const wanted=value*(one?1:2),capacity=bus||narrow?4:8
  const delivered=Math.min(wanted,capacity),blocked=delivered<wanted,share=delivered/(one?1:2)
  const c=blocked?R:bus?Y:C
  const active=less?0:Math.floor(t*2)%2
  const tt=less?-1:(t*1.7)%1.45
  bg(429,187,c)
  title(bus?'共享总线   /   逐次仲裁':links?'PCIe   /   独立通路':'PCIe   /   交换上行',
   '设备需求 '+wanted+' GB/s    内存收到 '+delivered+' GB/s',c)
  const ys=[119,238]
  for(let i=0;i<2;i++){
   const y=ys[i],off=one&&i,held=bus&&!one&&active!==i
   const tone=off?M:held?Y:i?B:C
   glass(20,y-47,164,95,tone,off ? .34 : .78,12)
   label('SSD '+(i?'乙':'甲'),102,y-22,tone,17)
   label(off?'空闲':(bus?(held?'等待':'占用'):'×4')+'   '+value+' GB/s',102,y+4,off?M:W,16)
   meter(38,y+27,128,off?0:share/4,tone,8)
   if(bus){
    path(184,y,306,y,tone,off||held?-1:tt)
    path(306,y,306,180,tone,off||held?-1:tt-.34)
    pin(306,y,tone,3)
   }else{
    path(184,y,links?574:316,y,tone,tt)
    label('×4',244,y-18,tone,16)
    if(!links)path(316,y,365,180,tone,tt<0?-1:tt-.24)
   }
  }
  if(bus){
   rect(296,178,282,4,c,2)
   path(306,180,574,180,c,tt)
   label('共享带宽   4 GB/s',439,144,W,18)
   label('当前服务   '+(one||!active?'甲':'乙'),439,219,c,17)
   if(!one)label('轮流占用   ·   均分示意',405,264,M,15)
  }else if(!links){
   block(368,180,116,90,'PCIe','交换机',C,.93,18)
   const w=capacity===8?8:4
   rect(426,180-w/2,148,w,c+'65',w/2)
   path(426,180,574,180,c,tt)
   label('×'+capacity+' 上行',499,147,c,16)
   label(capacity+' GB/s',499,212,W,16)
   if(blocked){
    for(let j=0;j<4;j++)rect(431+17*j,174,11,12,R+'c0',3)
    focus(500,181,142,46,.95*(1-ease(t-1.46)),R)
   }
  }else{
   label('独立 ×4 链路并发',375,174,C,17)
   label('假设内存侧带宽足够',374,201,M,15)
  }
  glass(574,71,205,214,c,.87,13)
  label('根复合体 / 内存',676,97,M,17)
  for(let i=0;i<2;i++){
   const y=134+i*42
   label(i?'乙':'甲',596,y,M,16)
   meter(622,y-4,87,i&&one?0:share/4,i?B:C)
   label(one&&i?0:share,744,y,W,18)
  }
  label('平均每盘   GB/s',676,207,M,15)
  label(delivered+' GB/s',676,251,c,23)
  if(!less)ripple(575,180,c,tt-.66)
  const elapsed=less?2:Math.min(2,t)
  glass(21,302,757,62,c,.6,11)
  label('累计 '+elapsed.toFixed(1)+' s',41,333,M,16,'left')
  meter(175,326,300,elapsed*delivered/16,c,13)
  label(precise(elapsed*delivered).toFixed(1)+' GB   /   2 s 共 '+2*delivered+' GB',755,333,W,17,'right')
  if(blocked)alarm(t)
  return report(one?'只有一块盘发起请求，单盘速率没有超过总线容量。':
   bus?(blocked?'两盘轮流使用同一组线，合计受限于 4 GB/s。':'总线仍需仲裁，当前总需求没有超过 4 GB/s。'):
   links?'两条点到点路径可以同时传输。此处假设根端和内存不再限速。':
   blocked?'两条下行各有四个通道，共用上行却只有四个通道，合计最多 4 GB/s。':
   '上行容量 '+capacity+' GB/s，设备合计 '+wanted+' GB/s。两秒最多传 '+2*delivered+' GB。',c)
 }
 return {paint,shots,initial:()=>shots[3],describe:s=>s.value+' GB/s',
  selected:(s,k)=>k===s.mode||(k==='widen'&&s.mode==='sum'),
  update:(s,k,v)=>k==='range'?make(s.mode,v):make(k,s.value)}
})

// 18 · Compare fixed-cost periodic checks with amortized interrupt service.
// A CPU demand above 100% represents backlog, not attainable utilization.
mount('os_poll_vs_irq',
 slider('每秒完成项',1000,1000000,1000)+button('slow','慢设备')+button('edge','收支相同')+
 button('burst','破坏 · 每项都中断',true)+button('batch','每 8 项中断')+button('poll','定时轮询')+button('irq','逐项中断'),
 ({bg,glass,label,rect,segment,meter,pop,pin,glow,path,report,title,ripple,alarm,focus,ease,block,clamp,C,B,Y,M,R,W,L})=>{
 const make=(mode,value)=>({mode,value})
 const shots=[make('poll',1000),make('irq',1000),make('irq',50000),make('irq',800000),make('batch',800000),make('poll',800000)]
 const pct=v=>precise(v)+'%'
 const commas=v=>v.toLocaleString('en-US')
 function paint(s,t,less){
  const f=s.value,work=f*.2/1e4
  const fixed=[10,f*2/1e4,f*2/8/1e4]
  const active=['poll','irq','batch'].indexOf(s.mode),need=fixed[active]+work
  const full=need>=100,hot=need>100
  const c=full?R:active===0?C:Y
  const f0=less?1:ease(t/1.28)
  bg(515,141+active*66,c)
  title('完成通知   /   一核预算','每秒 '+commas(f)+' 项    ·    消费 0.2 µs / 项',c)
  const x=190,w=437
  label('通知方式',27,79,M,16,'left')
  rect(140,73,14,12,Y,3);label('固定开销',162,79,M,15,'left')
  rect(242,73,14,12,C,3);label('消费开销',264,79,M,15,'left')
  label('一核 100%',x+w*100/220,79,W,15)
  label('总需求',743,79,M,16,'right')
  const limit=x+w*100/220
  for(let i=0;i<3;i++){
   const y=127+i*68,sum=fixed[i]+work,col=sum>=100?R:active===i?c:M
   glass(21,y-29,757,57,col,active===i ? .92 : .35,10)
   label(['定时轮询','逐项中断','每 8 项中断'][i],37,y-10,active===i?W:M,17,'left')
   label(['每 1 µs 问一次','每项付 2 µs','每批付 2 µs'][i],37,y+12,M,14,'left')
   const fw=w*fixed[i]/220*f0,sw=w*work/220*f0
   rect(x,y-9,w,18,L,5)
   if(fw>0)rect(x,y-9,fw,18,Y,2)
   if(sw>0)rect(x+fw,y-9,sw,18,C,2)
   if(fw+sw>w*100/220)rect(limit,y-9,fw+sw-w*100/220,18,R+'93',2)
   segment(limit,y-21,limit,y+20,W,1.5)
   label(pct(sum),752,y,col,20,'right')
   if(i===active&&f0<1)pin(x+fw+sw,y,col,4)
  }
  const actions=active===0?1e6:f/(active===1?1:8)
  const amount=active===0?'0.1':'2'
  label(commas(actions)+' 次/s  ×  '+amount+' µs    +    消费 '+pct(work)+'    =    '+pct(need),400,317,W,17)
  label(hot?'过载   ·   每秒缺少 '+precise((need-100)*10)+' ms 核时间':
   full?'已无任何调度余量':active===2?'凑满八项才通知   ·   首项还要等后七项':
   (f===50000?'逐项通知与定时轮询的固定成本都为 10%':'剩余预算   '+pct(100-need)),400,351,c,17)
  if(full)alarm(t)
  else focus(400,127+68*active,764,63,.75*(1-ease(t-1.1)),c)
  return report(hot?'超过一核的服务预算，队列会增长。可合并中断或改用定时轮询。':
   active===2?'批量摊薄固定成本，低到达率下还要考虑等待凑批的额外延迟。':
   f===50000?'每秒五万次中断各用 2 µs，与一百万次检查各用 0.1 µs 相等。':
   active===0?(f<50000?'定时检查即使没有新完成项也要消耗 10% 的一核时间。':'定时检查摊平通知成本。该模型假设每次检查可收齐已完成项。'):
   '低完成率下只在收到通知时付费，给其他任务留下更多处理时间。',c)
 }
 return {shots,initial:()=>shots[1],paint,describe:s=>commas(s.value)+'/s',
  selected:(s,k)=>k==='slow'?s.value===1000:k==='edge'?s.value===50000:k==='burst'?s.mode==='irq'&&s.value===800000:s.mode===k,
  update:(s,k,v)=>k==='slow'?shots[1]:k==='edge'?shots[2]:k==='burst'?shots[3]:
   k==='range'?make(s.mode,v):make(k,s.value)}
})
})()

// OS 19–21 · All counters, paths and decisions project from the reader clock.
;(() => {
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const total=a=>a.reduce((v,n)=>v+n,0)
const fmt=n=>Number(n.toFixed(2)).toString()
const button=(k,name,fault=false)=>'<button type="button" data-os19="'+k+'"'+(fault?' class="nFault"':'')+'>'+name+'</button>'
const range=(name,lo,hi,step=1)=>'<label>'+name+' <input data-p19 type="range" min="'+lo+'" max="'+hi+'" step="'+step+'"> <output></output></label>'
const buttons=(keys,names)=>keys.map((v,i)=>button(v,names[i])).join('')
const ink='#091627'

function install(key,html,build){
 function create(root,kit){
  const {g,C,W,L,rect,glass,label,glow,alarm,spring,clamp,stroke}=kit
  const actions=Array.from(root.querySelectorAll('[data-os19]'))
  const slider=root.querySelector('[data-p19]'),canvas=root.querySelector('canvas')
  const line=(x,y,X,Y,c=L,w=1)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);stroke(c,w)}
  function header(title,stat,tone=C){
   rect(22,18,5,22,tone,2)
   label(title,39,30,W,20,'left')
   label(stat,778,30,tone,18,'right')
   line(23,53,777,53)
  }
  function pop(x,y,t,draw){
   const s=quiet?1:.84+.16*spring(clamp(t))
   g.save();g.translate(x,y);g.scale(s,s);g.translate(-x,-y);draw();g.restore()
  }
  function dot(x,y,c,r=4){
   glow(x,y,r*4,c,.4)
   rect(x-r,y-r,2*r,2*r,c,r)
  }
  function tip(msg,col=C){
   glass(20,382,760,44,col,.78,11)
   label(msg,400,405,col,17)
   return msg
  }
  const sim=build({...kit,line,header,pop,dot,tip})
  const length=sim.seconds||4
  let model,entry=0,quiet=false,last=''
  function sync(){
   for(const b of actions){
    const k=b.dataset.os19,on=sim.selected(model,k)
    if(on!==undefined){
     b.setAttribute('aria-pressed',String(on))
     if(!b.classList.contains('nFault')){
      b.style.color=on?'var(--ice)':''
      b.style.borderColor=on?'var(--ice)':''
     }
    }
    if(sim.disabled)b.disabled=sim.disabled(model,k)
   }
   if(slider){
    slider.value=model.value
    slider.nextElementSibling.textContent=sim.readout(model)
   }
  }
  function reset(){model=sim.initial();entry=0;sync()}
  function take(t){
   const shot=Math.min(5,Math.floor(t/3))
   model=sim.film(shot)
   entry=(t-shot*3)*length/3
   sync()
  }
  function bind(cue){
   function act(k,v){model=sim.change(model,k,v);entry=0;sync();cue(0)}
   for(const b of actions)b.onclick=()=>act(b.dataset.os19)
   if(slider)slider.oninput=()=>act('range',Number(slider.value))
  }
  function draw(t,lab,less){
   const shot=Math.min(5,Math.floor(t/3)),local=lab?t*3/length:t-shot*3
   const s=lab?model:sim.film(shot)
   quiet=less
   const msg=sim.paint(s,local,quiet)
   if(sim.danger(s))alarm(local)
   if(last!==msg){canvas.setAttribute('aria-label',msg);last=msg}
   return msg
  }
  reset()
  return {reset,take,bind,draw,start:()=>entry,duration:()=>length,
   marks:()=>sim.marks?sim.marks(model,length):series(7,i=>i*length/6)}
 }
 create.controls=()=>html
 NightLab.register(key,create)
}

// With a finite queue, stop as soon as the last request is served.
// SCAN turns at a physical end; C-SCAN charges the whole non-service return.
const diskNames=['FIFO','SSTF','SCAN','C-SCAN']
const queue=[90,48,55,12,70]
function diskPath(head,sign,mode){
 const stops=[],add=(pos,event='io')=>stops.push({pos,event})
 if(!mode)queue.forEach(q=>add(q))
 else if(mode===1){
  const left=queue.slice()
  let at=head
  while(left.length){
   const j=left.reduce((i,p,k)=>Math.abs(p-at)<Math.abs(left[i]-at)?k:i,0)
   at=left.splice(j,1)[0];add(at)
  }
 }else{
  const ahead=queue.filter(q=>(q-head)*sign>=0).sort((a,b)=>sign*(a-b))
  const behind=queue.filter(q=>(q-head)*sign<0).sort((a,b)=>sign*(a-b))
  ahead.forEach(q=>add(q))
  if(behind.length){
   const edge=sign===1?99:0
   add(edge,'end')
   if(mode===3)add(99-edge,'return')
   else behind.reverse()
   behind.forEach(q=>add(q))
  }
 }
 let at=head,sum=0
 for(const step of stops){
  step.prev=at;step.delta=Math.abs(step.pos-at);step.base=sum
  sum+=step.delta;at=step.pos
 }
 return {stops,sum}
}
install('os_disk_sched_all',
 range('起始磁道',0,99)+buttons(['0','1','2','3'],diskNames)+button('rev','改向低编号')+
 button('fault','破坏 · 漏算循环回程',true)+button('fix','恢复计费'),
 ({g,C,Y,B,R,W,M,L,glass,label,rect,bg,header,path,line,dot,pop,tip,ease,mix,clamp,ripple,focus})=>{
 const build=(mode,value=50,sign=1,fault=false)=>({
  mode,value,sign,fault,plans:diskNames.map((_,i)=>diskPath(value,sign,i))})
 const shots=[build(-1),build(0),build(1),build(2),build(3),build(3,50,1,true)]
 function paint(s,t,less){
  const {mode,value,sign,fault,plans}=s,overview=mode<0
  const plan=plans[Math.max(0,mode)],stops=plan.stops
  const hue=[B,C,Y,'#b89dff'],col=fault?R:overview?C:hue[mode]
  const X=h=>63+h*4.21,dy=218/(overview?5:stops.length)
  const clock=less?stops.length:clamp((t-.12)/2.53)*stops.length
  const idx=Math.min(stops.length-1,Math.floor(clock)),step=stops[idx]
  const f=ease(clock-idx),now=overview?value:mix(step.prev,step.pos,f)
  const wrap=stops.findIndex(o=>o.event==='return')
  const debit=fault&&wrap>=0?99:0
  const missed=debit*(idx>wrap?1:idx===wrap?f:0)
  const cost=Math.round(step.base+step.delta*f-missed)
  bg(X(now),190,col)
  header('磁臂调度   /   '+(overview?'请求入队':diskNames[mode]),
    '起点 '+value+'    '+(sign>0?'向 99 扫描':'向 0 扫描'),col)
  label('到达顺序',29,76,M,16,'left')
  queue.forEach((h,i)=>{
   const active=overview?less||t>i*.32:stops.slice(0,Math.floor(clock)).some(a=>a.event==='io'&&a.pos===h)
   const x=145+i*71
   rect(x-26,63,52,26,active?col+'3b':L,7)
   label(h,x,77,active?col:W,17)
  })
  label('总移动距离   /   磁道',655,77,M,16)
  glass(21,100,497,268,col,.48,12)
  for(const mark of [0,20,40,60,80,99]){
   const x=X(mark)
   label(mark,x,119,M,15)
   line(x,132,x,357,L)
  }
  const y0=137
  dot(X(value),y0,C)
  if(overview){
   queue.forEach((h,i)=>{
    const y=y0+(i+1)*dy
    if(less||t>i*.32){
     path(43,y,X(h),y,B,less?-1:(t-i*.32)*1.4)
     dot(X(h),y,Y);label(h,X(h)+12,y,Y,16,'left')
    }
   })
   label('起点 '+value,X(value)+16,y0+4,C,15,'left')
  }else{
   stops.forEach((a,i)=>{
    const y=y0+i*dy,x=X(a.prev),x2=X(a.pos),tone=a.event==='return'?(fault?R:Y):a.event==='end'?M:col
    g.save();if(a.event==='return')g.setLineDash([6,5])
    line(x,y,x2,y+dy,tone+'45',2)
    if(i<=idx)line(x,y,mix(x,x2,i<idx?1:f),y+dy*(i<idx?1:f),tone,2.8)
    g.restore()
    if(i<=idx){
     const targetX=i<idx?x2:X(now),targetY=i<idx?y+dy:y+dy*f
     if(i===idx){
      path(x,y,x2,y+dy,tone,less?-1:clock-idx)
      dot(targetX,targetY,W,5);ripple(x2,y+dy,tone,(f-.72)*3)
     }else dot(x2,y+dy,tone)
    }
   })
   stops.forEach((a,i)=>{
    const right=a.pos>76,x2=X(a.pos),y=y0+(i+1)*dy
    const note=a.event==='return'?(fault?'漏计 99':'回程 99'):a.event==='end'?'端点 '+a.pos:String(a.pos)
    const w=a.event==='io'?26:72
    const x=x2+(right?-1:1)*(w/2+9)
    rect(x-w/2,y-10,w,20,'#101e30ed',5)
    label(note,x,y,i+1<=clock?(a.event==='return'&&!fault?Y:col):M,15)
   })
  }
  const max=Math.max(...plans.map(p=>p.sum))
  plans.forEach(({sum},i)=>{
   const y=128+i*55,hot=i===mode,c=hot?col:hue[i]
   const error=fault&&i===3
   if(hot)glass(530,y-23,246,51,c,.76,10)
   label(diskNames[i],547,y-6,hot?c:W,17,'left')
   label(error?'误计 '+(sum-debit)+' / '+sum:sum,761,y-6,c,18,'right')
   rect(547,y+10,214,7,L,4)
   rect(547,y+10,214*sum/max,7,error?R+'65':c+'99',4)
   if(hot){
    rect(547,y+10,214*cost/max,7,col,4)
    if(error)rect(547+214*(sum-debit)/max,y+7,2,13,W,1)
   }
  })
  pop(651,350,t*2,()=>label(overview?'每次走过的距离相加':(fault?'错误累计  ':'累计移动  ')+cost+' 道',651,349,col,18))
  if(fault)focus(653,296,248,54,1-ease(t/1.8),R)
  return tip(overview?'五个请求已排好。横轴是磁道号，向下逐步记录磁臂位置。':
   fault?'回程不接单也要移动 99 道。漏计会把 '+plan.sum+' 道误报为 '+(plan.sum-debit)+' 道。':
   ['按到达次序处理。每段都取距离的绝对值，往返不能相抵。','每次从新位置挑最近的请求，等距按到达先后选择。',
    '沿指定方向服务，若身后仍有请求，先到物理端点再折返。','只在一个方向接单。到端点后空程返回另一端，再继续服务。'][mode],col)
 }
 return {paint,film:i=>shots[i],initial:()=>shots[2],seconds:6,readout:s=>String(s.value),
  selected:(s,k)=>k==='rev'?s.sign<0:k==='fault'?s.fault:k==='fix'?!s.fault:s.mode===+k,
  danger:s=>s.fault,marks:(s,n)=>{
   const count=s.mode<0?6:s.plans[s.mode].stops.length
   return [0,...series(count-1,i=>n*(.12+2.53*(i+1)/count)/3),n]
  },
  change(s,k,v){
   if(k==='fault')return build(3,50,1,true)
   const sign=k==='rev'?-s.sign:s.sign,head=k==='range'?v:s.value
   const mode=/^\d$/.test(k)?+k:s.mode<0?2:s.mode
   const next=build(mode,head,sign)
   next.fault=s.fault&&mode===3&&k!=='fix'&&next.plans[3].stops.some(a=>a.event==='return')
   return next
  }}
})

// A paced pipeline starts jobs one bottleneck period apart. Four independent
// servers run whole jobs. The plot counts actual completions in a finite batch.
const systems=['串行','流水线','四服务台']
install('os_io_pipeline_par',
 range('请求数',4,20)+buttons(['0','1','2'],systems)+button('fault','破坏 · 第三段翻倍',true)+button('fix','恢复均衡'),
 ({C,Y,B,R,W,M,L,g,bg,rect,line,label,glass,tip,header,glow,dot,pop,ease,clamp,ripple,focus})=>{
 const make=(mode,value=12,fault=false,first=false)=>({mode,value,fault,first})
 const film=[make(0),make(1,12,false,true),make(1),make(2),make(1,12,true),make(1)]
 function paint(s,t,less){
  const {value:n,mode,fault,first}=s
  const stages=[2.5,2.5,fault?5:2.5,2.5],len=total(stages),period=Math.max(...stages)
  const ends=[n*len,len+(n-1)*period,Math.ceil(n/4)*len]
  const rates=[1000/len,1000/period,4000/len]
  const colors=[B,fault?R:C,Y],col=colors[mode]
  const limit=ends[mode],elapsed=(first?len:limit)*(less?1:clamp((t-.1)/2.55))
  const endAt=(j,i)=>j===0?(i+1)*len:j===1?len+i*period:len*(1+Math.floor(i/4))
  const done=series(n,i=>endAt(mode,i)).filter(x=>x<=elapsed).length
  bg(165+elapsed/limit*333,155,col)
  header('I/O 组织   /   '+systems[mode],fmt(elapsed)+' / '+fmt(limit)+' ms    完成 '+done+' / '+n,col)
  label(mode===2?'独立服务台':'处理阶段',28,79,M,16,'left')
  label('首件 '+fmt(len)+' ms',276,79,W,16)
  label('稳态 '+fmt(rates[mode])+' 次/秒',514,79,col,16,'right')
  label('累计完成量 / 件',656,79,M,16)
  const X=v=>113+v/limit*395,y=i=>121+i*44
  for(let j=0;j<4;j++){
   glass(21,y(j)-18,500,37,j===2&&fault&&mode!==2?R:L,.46,7)
   label(mode===2?'台 '+(j+1):'段 '+(j+1),33,y(j),j===2&&fault&&mode!==2?R:M,16,'left')
   if(mode!==2)label(fmt(stages[j]),104,y(j),W,15,'right')
  }
  for(let i=0;i<n;i++){
   let at=mode===0?i*len:mode===1?i*period:Math.floor(i/4)*len
   for(let j=0;j<4;j++){
    const left=X(at),w=X(at+stages[j])-left,r=y(mode===2?i%4:j)
    const c=fault&&j===2?R:[C,B,Y,'#9de5b4'][i%4]
    rect(left,r-11,Math.max(.7,w-.8),22,c+'29',2)
    if(at<elapsed){
     const u=Math.min(1,(elapsed-at)/stages[j])
     rect(left,r-11,Math.max(.7,w-.8)*u,22,c,2)
     if(w>25&&u>.72)label(i+1,left+w/2,r,ink,14)
    }
    at+=stages[j]
   }
  }
  const head=X(elapsed)
  line(head,99,head,277,W,1.6);dot(head,99,col,3)
  for(const p of [0,.5,1])label(fmt(limit*p),X(limit*p),293,M,14,p===0?'left':p===1?'right':'center')
  label('ms',51,293,M,14)
  const x=a=>562+195*a/(n*len),v=b=>266-151*b/n
  for(const m of [0,n]){line(562,v(m),757,v(m),L);label(m,555,v(m),M,14,'right')}
  line(562,115,562,266,M)
  label('0',562,288,M,14);label(fmt(n*len)+' ms',764,288,M,14,'right')
  for(const j of [0,2,1]){
   const tone=colors[j]
   g.beginPath();g.moveTo(x(0),v(0))
   for(let i=0;i<n;i++){
    const a=x(endAt(j,i));g.lineTo(a,v(i));g.lineTo(a,v(i+1))
   }
   g.lineTo(x(n*len),v(n));g.strokeStyle=tone;g.lineWidth=mode===j?2.7:1.7;g.stroke()
   dot(x(ends[j]),v(n),tone,3)
  }
  dot(x(elapsed),v(done),col,5)
  if(done>0&&done<n)ripple(x(elapsed),v(done),col,(elapsed-endAt(mode,done-1))/period)
  systems.forEach((name,j)=>{
   const xx=22+j*254,c=colors[j]
   glass(xx,310,246,58,c,j===mode ? .95 : .38,10)
   label(name,xx+12,329,j===mode?c:W,16,'left')
   label(fmt(ends[j])+' ms',xx+230,329,c,17,'right')
   label('稳态 '+fmt(rates[j])+' 次/秒',xx+12,352,M,15,'left')
  })
  if(fault&&mode!==2)focus(270,y(2),502,41,1-ease(t/2),R)
  return tip(fault?(mode===1?'第三段变成 5 ms。流水线每 5 ms 最多发出一件，批次用时 '+fmt(ends[1])+' ms。':
   '第三段变成 5 ms。每件用时增至 12.5 ms，'+systems[mode]+'稳态吞吐为 '+fmt(rates[mode])+' 次/秒。'):
    first?'第一件必须走完四段，10 ms 后才离开。不同颜色代表不同请求。':
    ['一件跑完四段才开始下一件。右图三条阶梯表示同批请求的完成进度。',
    '同色任务穿过四段。填满后每 2.5 ms 再交一件，有限批次还要计入启动。',
    '每台独自跑完四段，每 10 ms 可成批交付四件。右图阶梯一次跳四格。'][mode],col)
 }
 return {paint,film:i=>film[i],initial:()=>film[2],seconds:6,danger:s=>s.fault,readout:s=>s.value+' 件',
  selected:(s,k)=>k==='fault'?s.fault:k==='fix'?!s.fault:s.mode===+k,
  change:(s,k,v)=>make(k==='fault'?1:/^\d$/.test(k)?+k:s.mode,k==='range'?v:s.value,k==='fault'||k!=='fix'&&s.fault)}
})

// M/G/1 under Poisson arrivals and FCFS. C denotes the squared coefficient
// of variation. Above capacity there is no stationary waiting-time point.
const queueKinds=['固定','指数','长短混合']
install('os_mm1_vs_mg1',
 range('利用率',10,110)+buttons(['0','1','2'],queueKinds)+button('high','逼近 98%')+
 button('fault','破坏 · 负载超出容量',true)+button('fix','恢复 80%'),
 ({g,C,Y,B,R,W,M,L,label,line,rect,glass,bg,header,tip,glow,dot,pop,ripple,clamp,ease,mix,focus})=>{
 const make=(mode,value=80,from=value)=>({mode,value,from})
 const shots=[make(0),make(1),make(2),make(2,98,80),make(2,105,98),make(2,80,105)]
 const cs=[0,1,1.5],labels=['M/D/1','M/M/1','M/G/1'],moments=[400,800,1000]
 const wait=(rho,j)=>10*(1+cs[j])*rho/(1-rho)
 function paint(s,t,less){
  const {mode,value,from}=s
  const u=less?value:Math.round(mix(from,value,ease(t/1.55))),rho=u/100
  const bad=u>=100,colors=[C,B,Y],tone=bad?R:colors[mode]
  const x=p=>75+340*p,y=w=>292-189*Math.log10(1+w/10)/Math.log10(301)
  bg(x(rho),147,tone)
  header(labels[mode]+'   /   '+queueKinds[mode]+'服务时间','到达 '+fmt(u/2)+' 次/秒   负载 '+u+'%',tone)
  label('平均排队 ms   /   压缩刻度',25,77,M,16,'left')
  label('平均服务 20 ms',452,77,W,16,'right')
  for(const w of [0,10,40,100,500,3000]){
   label(w,64,y(w),M,14,'right')
   line(75,y(w),449,y(w),L)
  }
  rect(x(1),103,x(1.1)-x(1),190,R+'22',0)
  line(x(1),103,x(1),293,R,1.3)
  for(const a of [0,25,50,75,100])label(a+'%',x(a/100),312,a===100?R:M,14)
  for(let j=0;j<3;j++){
   const c=colors[j]
   g.beginPath();g.moveTo(x(0),y(0))
   for(let n=1;n<=500;n++){
    const r=n/500
    const w=wait(r,j)
    g.lineTo(x(r),y(Math.min(3000,w)))
    if(w>=3000)break
   }
   g.strokeStyle=c;g.lineWidth=mode===j?3:1.5;g.stroke()
  }
  const xx=x(rho)
  line(xx,101,xx,292,tone,1.6)
  if(!bad)for(let j=0;j<3;j++){
   const yy=y(wait(rho,j)),c=colors[j]
   dot(xx,yy,c,mode===j?5:3)
   if(j===mode)ripple(xx,yy,c,(t-.65)*.9)
  }
  if(bad){
   glass(130,152,232,78,R,.82)
   label('没有有限稳态',246,176,R,20)
   label('服务能力 50 次/秒',246,206,W,16)
  }
  glass(470,68,308,133,tone,.58,12)
  label('C = '+cs[mode],487,93,tone,18,'left')
  label('二阶矩 '+moments[mode]+' ms²',760,93,W,16,'right')
  if(mode===0){
   for(let i=0;i<7;i++)rect(495+i*38,130,31,27,C,4)
   label('每次都用 20 ms',624,180,M,16)
  }else if(mode===1){
   for(let i=0;i<31;i++){
    const h=43*Math.exp(-i/7)
    rect(493+i*8.4,158-h,7,h,B,1)
   }
   label('指数密度    时长向右增加',624,180,M,15)
  }else{
   for(let i=0;i<7;i++){
    const h=i===6?44:6
    rect(495+i*38,158-h,31,h,i===6?Y:C,2)
   }
   label('10 ms 占 6/7     80 ms 占 1/7',624,180,M,15)
  }
  for(let j=0;j<3;j++){
   const yy=227+j*36,c=bad?R:colors[j]
   if(j===mode)rect(471,yy-16,306,32,c+'23',7)
   label(queueKinds[j],487,yy,c,16,'left')
   label(bad?'无稳态':'等 '+fmt(wait(rho,j))+' ms',760,yy,c,17,'right')
  }
  glass(22,327,756,42,tone,.59,11)
  label('Wq = ρ × 20 × (1+C) / [2 × (1−ρ)]',38,349,W,16,'left')
  pop(667,349,t*2,()=>label(bad?'公式失效':'响应 '+fmt(wait(rho,mode)+20)+' ms',755,349,tone,17,'right'))
  return tip(bad?'利用率达到或超过 100%，随机到达下不能用稳态公式计算平均等待。':
   '保持平均服务 20 ms。'+queueKinds[mode]+'服务的平均排队为 '+fmt(wait(rho,mode))+' ms，再加服务时间才是响应。',tone)
 }
 return {paint,film:i=>shots[i],initial:()=>shots[1],danger:s=>s.value>=100,readout:s=>s.value+'%',
  selected:(s,k)=>k==='fault'?s.value>=100:k==='high'?s.value===98:k==='fix'?s.value===80:s.mode===+k,
  change:(s,k,v)=>make(/^\d$/.test(k)?+k:s.mode,k==='range'?v:k==='fault'?105:k==='high'?98:k==='fix'?80:s.value,
    k==='range'?v:s.value)}
})

// One large continuous file, with separately allocated 1 KiB notes.
// Count only tail space, not directories or index blocks.
install('os_file_size_law',range('便签份数',1,99)+button('count','按文件抽样')+button('bytes','按字节抽样')+
 buttons(['1','4','16'],['块 1 KiB','块 4 KiB','块 16 KiB'])+button('fault','破坏 · 块放大到 64 KiB',true)+button('fix','恢复 4 KiB'),
 ({C,Y,B,R,W,M,L,rect,label,line,bg,glass,tip,header,pop,clamp,ease,mix,focus,dot,ripple})=>{
 const make=(block,sample='block',value=99)=>({block,sample,value})
 const shots=[make(4,'files'),make(4,'count'),make(4,'bytes'),make(4),make(64),make(1)]
 function paint(s,t,less){
  const {block,sample,value:n}=s
  const large=10240,bytes=sample==='bytes',bad=block===64,compare=sample==='block'
  const waste=n*(block-1),num=n/(n+1),part=n/(n+large)
  const color=bad?R:bytes?Y:C
  bg(bytes?600:160,156,color)
  header('文件大小分布   /   '+(compare?'按块分配':bytes?'按字节抽样':sample==='count'?'按文件抽样':'两种长度'),
   '便签 '+n+' × 1 KiB     视频 1 × 10 MiB',color)
  glass(21,70,276,298,C,.54,13)
  label('一格代表一份文件',159,94,M,16)
  for(let i=0;i<100;i++){
   const x=54+i%10*23,y=120+Math.floor(i/10)*22
   const isBig=i===99,live=i<n||isBig,tint=isBig?Y:C
   const f=less||sample!=='files'?1:ease(t*1.5-i/100)
   const size=(live?17:9)*(.55+.45*f)
   rect(x-size/2,y-size/2,size,size,live?tint+(f>.8?'d8':'49'):L,3)
   if(isBig){
    dot(x,y,Y,4)
    if(bytes)ripple(x,y,Y,t*.72)
   }else if(live)rect(x-4,y-4,7,1.6,ink+'aa',1)
  }
  label('便签 '+n+' 份',46,348,C,16,'left')
  label('视频 1 份',272,348,Y,16,'right')
  const left=338,span=416
  function strip(y,title,p,hot,delay){
   const u=less?1:ease((t-delay)*1.3)
   if(hot)glass(316,y-26,462,71,color,.64,10)
   label(title,left,y,hot?W:M,17,'left')
   label('便签 '+fmt(p*100)+'%',573,y,C,16,'right')
   label('视频 '+fmt((1-p)*100)+'%',753,y,Y,16,'right')
   rect(left,y+15,span,14,L,4)
   const progress=span*u,w=span*p
   if(progress>0)rect(left,y+15,Math.min(w,progress),14,C,3)
   if(progress>w)rect(left+w,y+15,progress-w,14,Y,3)
  }
  strip(97,'文件数',num,sample==='count',0)
  strip(177,'总字节',part,bytes,.2)
  glass(316,232,462,136,color,compare ? .93 : .47,12)
  label('单张便签占用一块',338,255,M,16,'left')
  label('块长 '+block+' KiB',754,255,color,17,'right')
  rect(left,273,span,20,bad?R+'9c':B+'59',4)
  rect(left,273,span/block,20,C,3)
  if(block>1)label('块尾空闲 '+(block-1)+' KiB',left+span*(1+1/block)/2,284,W,14)
  else label('1 KiB 全部用于正文',left+span/2,284,ink,14)
  label('便签合计浪费',338,316,M,15,'left')
  label('视频数据块数',754,316,M,15,'right')
  pop(406,342,t*2,()=>label(waste+' KiB',338,342,bad?R:C,19,'left'))
  label(large/block+' 块',754,342,Y,19,'right')
  if(sample==='count'||bytes)focus(546,bytes?185:105,465,76,1-ease(t*.55),bytes?Y:C)
  return tip(bad?'64 KiB 块只装 1 KiB 正文，每张浪费 63 KiB。这里不计索引和目录。':
   compare?'块越小，便签的尾部空闲越少，同一部视频也会被切成更多数据块。':
   bytes?'按字节等概率抽样，视频占 '+large+' / '+(large+n)+'，约 '+fmt((1-part)*100)+'%。':
   sample==='count'?'按文件等概率抽样，抽到便签的概率是 '+n+' / '+(n+1)+'。':
   '青色便签只有 1 KiB，金色视频有 10 MiB。分别按个数和字节统计。',color)
 }
 return {paint,initial:()=>shots[1],film:i=>shots[i],readout:s=>s.value+' 份',danger:s=>s.block===64,
  selected:(s,k)=>k==='fault'?s.block===64:k==='fix'?undefined:k==='bytes'||k==='count'?s.sample===k:s.block===+k,
  change:(s,k,v)=>k==='range'?make(s.block,s.sample,v):
   k==='count'||k==='bytes'?make(s.block===64?4:s.block,k,s.value):
   make(k==='fault'?64:k==='fix'?4:+k,'block',s.value)}
})

// A and B are two possible voter sets, not two votes in the same term.
const nodes=series(5,i=>i)
const seats=bits=>nodes.filter(i=>(bits>>i)&1)
function row(prefix){
 return nodes.map(i=>button(prefix+i,prefix+' · S'+(i+1))).join('')
}
install('os_raft_quorum',
 button('five','五节点')+button('four','四节点')+button('tie','制造 2 : 2 平票')+
 button('fault','破坏 · 两票就通过',true)+button('fix','恢复严格多数')+
 '<span style="flex-basis:100%"></span>'+row('A')+'<span style="flex-basis:100%"></span>'+row('B'),
 ({C,B,Y,R,M,L,W,bg,glass,header,pop,path,focus,line,label,tip,rect,glow,ripple,ring,clamp,ease})=>{
 const make=(n,a,b,bad=false,show=true)=>({n,a,b,bad,show})
 const shots=[make(5,7,0),make(5,7,28,false,false),make(5,7,28),make(4,7,14),make(4,3,12),make(4,3,12,true)]
 function paint(s,t,less){
  const {n,a,b,bad,show}=s
  const q=bad?2:Math.floor(n/2)+1,A=seats(a),D=seats(b),both=seats(a&b)
  const passA=A.length>=q,passB=D.length>=q,valid=passA&&passB
  const failure=valid&&!both.length,overlap=both.map(i=>'S'+(i+1)).join(' ')
  const color=bad?R:valid?Y:C
  bg(413,184,color)
  header('多数派相交   /   '+n+' 台固定成员',(bad?'错误门槛  ':'严格多数  ')+q+' / '+n,color)
  const X=i=>197+i*(519/(n-1))
  for(const j of [0,1]){
   const y=j?248:103,on=j?passB:passA,c=j?B:C,count=j?D.length:A.length
   glass(22,y-35,111,70,on?c:M,.72,12)
   label((j?'B':'A')+'   '+count+' 票',77,y-11,c,18)
   label(on?bad?'错误通过':'达到门槛':'票数不足',77,y+14,on?bad?R:W:M,15)
   const active=j?b:a
   line(133,y,752,y,L,2)
   for(let i=0;i<n;i++){
    const hit=!!(active>>i&1),x=X(i),win=(a&b)>>i&1
    if(hit)path(x,y,x,176,c,less?-1:(t-.15*i-.15*j)*1.15)
    pop(x,y,t*1.7-i*.1,()=>{
     rect(x-34,y-19,68,38,hit?c:L,12)
     if(hit){
      line(x-21,y,x-17,y+5,ink,2.5)
      line(x-17,y+5,x-9,y-5,ink,2.5)
     }
     label('S'+(i+1),x+(hit?8:0),y,hit?ink:M,17)
    })
    if(hit&&win&&show)ripple(x,y,c,(t-.15*i-.15*j-1)*1.4)
   }
  }
  label('交集',76,176,M,17)
  for(let i=0;i<n;i++){
   const x=X(i),shared=show&&!!(a&b&(1<<i)),tone=shared?Y:L
   if(shared)glow(x,176,55,Y,.36)
   ring(x,176,22,tone,2.4)
   rect(x-18,158,36,36,shared?'#493728':'#091523',18)
   label(shared?'S'+(i+1):show?'–':'?',x,176,shared?Y:M,16)
  }
  glass(22,293,756,74,color,.58,10)
  label('任意两组过线者至少重合',40,315,M,15,'left')
  label('2 × '+q+' − '+n+' = '+(2*q-n)+' 台',40,343,color,20,'left')
  line(326,304,326,356,L)
  label('当前 A ∩ B',349,315,M,15,'left')
  label(!show?'待核对':overlap||'空集',349,343,bad?R:both.length?Y:W,18,'left')
  label(failure?'两个组都通过':!valid?'尚未同时过线':'两组均过线',757,315,bad?R:W,16,'right')
  label('成员总数 '+n+' 台',757,344,M,16,'right')
  if(both.length===1&&show)focus(X(both[0]),175,85,225,1-ease(t/2.5),Y)
  return tip(failure?'错误门槛允许互不相交的两组各自通过。恢复三票后，两组都不能单独决定。':
   bad?'四台的多数必须有三票。即使本次恰好相交，两票门槛仍不能保证安全。':
   !b?'先圈出第一组成员。切换 B 组各台服务器，寻找最小交集。':
   !show?'同列代表同一台服务器。现在比较两个可能的投票集合。':
   valid?'两组都达标，共享 '+both.length+' 台。还需持久化投票、校验日志新旧等规则。':
   '任一组没过门槛就不能据此宣布成功。失联没有改变配置中的成员总数。',color)
 }
 return {paint,film:i=>shots[i],initial:()=>shots[2],danger:s=>s.bad,
  selected:(s,k)=>k==='fault'?s.bad:k==='five'?s.n===5:k==='four'?s.n===4:k==='tie'?s.a===3&&s.b===12&&!s.bad:
   /^[AB]/.test(k)?!!((k[0]==='A'?s.a:s.b)&(1<<Number(k[1]))):undefined,
  disabled:(s,k)=>/^[AB]/.test(k)&&Number(k[1])>=s.n,
  change(s,k){
   if(k==='five')return shots[2]
   if(k==='four')return shots[3]
   if(k==='tie')return shots[4]
   if(k==='fault')return shots[5]
   if(k==='fix')return make(s.n,s.a,s.b)
   const b=1<<Number(k[1])
   return make(s.n,k[0]==='A'?s.a^b:s.a,k[0]==='B'?s.b^b:s.b,s.bad)
  }}
})

// A client request ID is part of the replicated deterministic input.
// The first KV write is committed on S1..S3. On a lost reply S2 wins a
// subsequent term, commits the retry on S2..S5 and applies the prefix.
const kv={id:'A#7',op:'x + 1',kind:'inc'}
const takeA={id:'A#8',op:'申请 L',kind:'ask'}
const takeB={id:'B#1',op:'申请 L',kind:'ask'}
const release={id:'A#9',op:'释放 L',kind:'free'}
function apply(log,dedup){
 const cache=new Map(),waiting=[]
 let count=0,owner='–',result='待提交',reused=false
 for(const cmd of log){
  const who=cmd.id[0]
  reused=dedup&&cache.has(cmd.id)
  if(reused){result=cache.get(cmd.id);continue}
  if(cmd.kind==='inc')result='x = '+(++count)
  if(cmd.kind==='ask'){
   if(owner==='–'){owner=who;result='授予 '+who}
   else {waiting.push(who);result=who+' 已排队'}
  }
  if(cmd.kind==='free'){
   if(owner!==who)result='拒绝释放'
   else {owner=waiting.shift()||'–';result='已交给 '+owner}
  }
  cache.set(cmd.id,result)
 }
 return {count,owner,wait:waiting.join(',')||'空',result,reused,cache}
}
const rsmKeys=['add','loss','retry','fault','take','wait','release','again']
const rsmModes=['加一','回复丢失','换主并重试','重复执行','申请锁','等待入队','移交锁','重试释放']
install('os_raft_rsm_kv',
 button('add','A#7 加一')+button('loss','丢失回复')+button('retry','换主后同号重试')+
 button('fault','破坏 · 关闭去重',true)+button('take','A#8 申请锁')+
 button('wait','B#1 排队')+button('release','A#9 释放')+button('again','重试 A#9')+button('fix','恢复去重'),
 ({C,B,Y,R,W,L,M,bg,glass,header,rect,path,tip,label,line,pop,ripple,focus,clamp,ease,glow})=>{
 const make=(i,pending=false)=>({i,pending})
 const film=[make(0,true),make(1),make(2),make(3),make(5),make(7)]
 const logs=[[kv],[kv],[kv,kv],[kv,kv],[takeA],[takeA,takeB],[takeA,takeB,release],[takeA,takeB,release,release]]
 function paint(s,t,less){
  const {i,pending}=s,commands=logs[i],dedup=i!==3,lock=i>=4
  const term=i===2||i===3?2:1,leader=term-1
  const tail=commands.length-1,cmd=commands[tail],bad=i===3,lost=i===1
  const u=less?3:t
  const saved=pending?Math.min(2,1+Math.floor(u/.97)):lost?Math.min(3,2+Math.floor(u/1.1)):
   Math.min(term===2?4:lock?5:3,1+Math.floor(u/.55))
  const committed=!pending&&saved>=3,played=committed&&u>=1.45
  const applied=tail+Number(played),data=apply(commands.slice(0,applied),dedup)
  const level=bad||lost?R:lock?Y:C
  bg(425,140,level)
  header('复制状态机   /   '+(lock?'锁 L':'键值 x')+'   /   '+rsmModes[i],
   '任期 '+term+'   主节点 S'+(leader+1),level)
  glass(22,70,186,66,C,.64,12)
  label('客户端 '+cmd.id[0],115,90,M,15)
  label(cmd.id+'  '+cmd.op,115,114,W,18)
  glass(314,70,172,66,level,.92,12)
  label('领导者 S'+(leader+1),400,90,M,15)
  label('持久化 '+saved+' / 5',400,114,committed?C:Y,18)
  glass(593,70,184,66,lost||bad?R:B,.7,12)
  label(lost?'回包在途中丢失':'回复客户端',685,90,M,15)
  label(!played?'等待应用':lost?'×  超时':data.result,685,114,lost||bad?R:W,18)
  path(208,103,314,103,C,less?-1:u/.48)
  path(486,103,lost?540:593,103,lost?R:B,less?-1:(u-1.55)/.85)
  if(lost)label('×',548,103,R,28)
  label('副本',54,159,M,15)
  for(let j=0;j<4;j++)label('索引 '+(j+1),137+j*80,159,M,15)
  label('已应用',460,159,M,15)
  for(const node of nodes){
   const y=190+37*node,off=term===2&&node===0
   const arrived=node>=leader&&node<leader+saved
   const prev=lock?tail:term===2&&node<=2?1:0
   // A successful retry includes any missing earlier entries as well.
   const have=arrived?commands.length:prev
   const executed=arrived&&played?applied:prev
   const tone=off?M:node===leader?Y:arrived?C:L
   if(node===leader)rect(20,y-17,473,34,Y+'13',6)
   label('S'+(node+1)+(off?' 离线':node===leader?' 主':''),54,y,off?M:node===leader?Y:W,15)
   for(let j=0;j<4;j++){
    const x=137+j*80,seen=j<have,hot=arrived&&j===tail
    const color=off?M:seen?hot&&!committed?Y:bad&&hot?R:C:L
    rect(x-36,y-14,72,28,seen?color+'33':L+'77',6)
    label(seen?commands[j].id:'·',x,y,seen?color:M,16)
    if(hot)ripple(x,y,color,(u-(node-leader)*.55)*1.7)
   }
   label(executed,460,y,off?M:executed===commands.length?C:M,17)
  }
  glass(509,148,268,218,level,.6,13)
  label('主节点状态',527,174,M,16,'left')
  label(!committed?'复制中':played?'已应用':'已提交',758,174,committed?C:Y,16,'right')
  line(526,191,759,191,L)
  if(lock){
   label('锁持有者',527,218,M,16,'left')
   label(data.owner,742,218,Y,24)
   label('等待队列',527,258,M,16,'left')
   label(data.wait,742,258,W,19)
  }else{
   label('计数 x',530,238,W,19,'left')
   pop(701,237,(u-1.46)*2.2,()=>label(data.count,701,238,bad&&played?R:C,48))
  }
  line(526,284,759,284,L)
  label(!dedup?'去重失效':played&&data.reused?'命中已保存结果':'复制的请求记录',527,306,!dedup?R:M,16,'left')
  label(!dedup?'同一条命令会重做':cmd.id+'   '+(data.cache.get(cmd.id)||'尚未登记'),643,340,!dedup?R:Y,17)
  if(played&&data.reused)focus(644,326,266,78,1-ease((u-1.7)/1.3),Y)
  return tip(pending?'先等持久化。五台中只有两份确认，不能提前应用 x + 1。':
   ['当前任期内多数落盘后提交，再应用一次加法并记住 A#7 的结果。',
    'A#7 已经生效，但回复丢失。客户端超时不代表操作没有执行。',
    'S2 接任。重试条目再次提交，状态机识别 A#7，只返回第一次的结果。',
    '故意跳过去重。两条日志都合法提交，同一笔加法却被执行两次。',
    '从空锁开始新的独立实验。A#8 提交并应用后，锁归 A。',
    'A 持锁时 B#1 只能入队。确认排队不等于已经得到锁。',
    'A#9 释放，状态机取出队首 B。每个副本按相同次序更新。',
    'A#9 再次到达，查出上次回复。B 仍然持锁，无须再执行释放。'][i],level)
 }
 return {paint,film:i=>film[i],initial:()=>make(0),seconds:5,
  danger:s=>s.i===3||s.i===1,selected:(s,k)=>k==='fix'?undefined:rsmKeys[s.i]===k,
  change:(s,k)=>make(k==='fix'?(s.i>=4?7:2):rsmKeys.indexOf(k))}
})
})()
