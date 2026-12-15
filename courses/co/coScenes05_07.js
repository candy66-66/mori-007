// CS 61C • deterministic film frames and local lab state
const btn=(id,text,bad=false)=>'<button data-act="'+id+'" class="'+(bad?'nFault':'')+'">'+text+'</button>'
const menu=(id,name,options)=>'<label>'+name+'<select data-v="'+id+'">'+options.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
const range=(id,name,min,max)=>'<label>'+name+'<input type="range" data-v="'+id+'" min="'+min+'" max="'+max+'"><output></output></label>'
const hex=(v,n=2)=>(v>>>0).toString(16).toUpperCase().padStart(n,'0')
function install(name,html,initial,build){
 const factory=(root,k)=>{
  const {g,C,Y,L,R,M,W,glass,rect,label,path,ripple,ease,mix,spring,glow,chip,focus}=k
  function panel(x,y,w,h,s,c=C){
   glass(x,y,w,h,c,.68);label(s,x+w/2,y+20,c,16);rect(x+12,y+38,w-24,1,L,0)
  }
  function fly(text,x,y,X,Z,u,c=C,w=72,arc=-22){
   if(u<0||u>1.45)return
   path(x,y,X,Z,c,u,arc)
   const v=ease(u)
   g.save();g.translate(mix(x,X,v),mix(y,Z,v)+arc*Math.sin(v*Math.PI))
   const size=.76+.24*spring(u*3);g.scale(size,size);g.globalAlpha=1-ease((u-1)*3)
   chip(0,0,text,c,w);g.restore()
   ripple(X,Z,c,(u-.94)*3)
  }
  function active(x,y,w,h,u,c=C){
   glow(x,y,58,c,.22);focus(x,y,w,h,.65*Math.sin(Math.PI*k.clamp(u)),c)
  }
  const spec=build({...k,panel,fly,active})
  let o,seek
  const fields=[...root.querySelectorAll('[data-v]')]
  function sync(){
   spec.sync?.(o,root)
   for(const e of fields){e.value=o[e.dataset.v];if(e.type==='range')e.nextElementSibling.value=e.value}
   for(const b of root.querySelectorAll('.nFault'))b.setAttribute('aria-pressed',String(o.bad===b.dataset.act))
  }
  function reset(){o=initial();sync()}
  function act(id,v){
   if(v!==undefined)o[id]=v
   o.bad=''
   spec.change?.(o,id)
   sync();seek(0)
  }
  reset()
  return {reset,take:reset,duration:()=>6,start:()=>0,marks:()=>[0,1,2,3,4,5,6],
   bind(cue){
    seek=cue
    for(const e of fields)e.oninput=()=>act(e.dataset.v,+e.value)
    for(const b of root.querySelectorAll('[data-act]'))b.onclick=()=>act(b.dataset.act)
    if(spec.tap){
     const cv=root.querySelector('canvas');cv.style.cursor='pointer'
     cv.onclick=e=>{
      const r=cv.getBoundingClientRect(),i=spec.tap((e.clientX-r.left)*800/r.width,(e.clientY-r.top)*440/r.height)
      if(i==null)return
      if(root.querySelector('.labDeck').hidden)root.querySelector('[data-mode=lab]').click()
      act(spec.tapField||'bit',i)
     }
    }
   },
   draw(t,lab){
    const s=lab?o:initial(),z=lab?t:t/3,j=Math.min(5,Math.floor(z)),u=z-j
    const [msg,warn=false,dt=t]=spec.draw(s,j,u,z,lab)
    if(warn)k.alarm(dt)
    rect(14,384,772,43,'#0c1d31',10);label(msg,400,406,warn?R:C,16)
    return msg
   }}
 }
 NightLab.register(name,Object.assign(factory,{controls:()=>html}))
}

install('co_mem_zones',btn('normal','正常调用')+btn('dangling','返回局部变量地址',true)+btn('uaf','free 后继续读写',true),()=>({bad:''}),k=>{
 const {C,Y,M,L,R,W,panel,bg,rect,label,glass,fly,ease,active,shakeAt}=k
 return {change(o,id){o.bad=id==='normal'?'':id},draw(o,j,u,z){
  const local=o.bad==='dangling',freed=o.bad==='uaf',fault=!!o.bad&&j>=4,c=fault?R:C
  const h=68*(ease(z-1)-ease(z-4)),d=local?0:68*(ease(z-2)-ease(z-(freed?4:5)))
  bg(220,j<2?106:216,c)
  panel(16,13,400,358,'虚拟地址    /    高 → 低',c)
  panel(432,13,352,358,'调用记录    /    '+(j<1?'main':j<4?'make()':local&&j===5?'next()':'main'),Y)
  const block=(y,h,s,col)=>{if(h<1)return;glass(36,y,360,h,col,.85);if(h>32)label(s,216,y+h/2,col,16)}
  block(62,45,'Stack ↓     main    /    0x8000',Y)
  block(108,h,local?'int local = 42   @ 0x7FF0':j<2?'int *p   /   未赋值':'int *p = 0x2010    @ 0x7FF0',Y)
  block(252-d,d,'Heap ↑    42   @ 0x2010',C)
  block(255,48,'Static    /    make 调用计数 '+(j?1:0),M)
  block(305,49,'Code    /    main · make · next',M)
  if(local&&j===5)block(108,68*ease(u*2),'next   /   local = 99    @ 0x7FF0',R)
  const addr=local?'0x7FF0':'0x2010'
  label('main.result',608,88,M,17)
  k.chip(608+shakeAt(fault?z-4:-1),139,j<3||j===3&&u<.55?'—':fault?'失效地址':j===5?'已释放':addr,c,184)
  if(j===1)fly('call',474,211,214,142,u,Y)
  if(j===2)fly(local?'&local':'42',472,177,217,local?141:218,u,C,90)
  if(j===3)fly(addr,215,141,608,139,u*1.4,C,116)
  if(j===4&&!fault)k.path(608,159,217,218,C,u*1.36)
  if(fault&&j===5&&!local)block(184,68,'UAF   /   已归还，禁止写入',R)
  if(fault&&j===5)fly(local?'读 ?':'写 !',607,140,218,local?141:217,u*1.55,R)
  const ops=['main()','make()',local?'int local = 42;':'p = malloc(...);  *p = 42;',local?'return &local;':'return p;',freed?'free(result);':'返回 main',local?'next();  // 复用栈槽':freed?'*result = 7;  // 错误':'free(result);']
  label(ops[j],609,205,W,16)
  label(fault?(local?'旧栈帧已经结束':'堆对象已归还'):['准备调用','进入新帧',local?'只保存局部值':'malloc 成功','复制地址','free 完成'][j],609,259,c,19)
  label(fault?'不能再解引用':j===4?'调用者持有堆地址':j===5?'堆对象已经结束':'地址副本 ≠ 对象副本',609,312,M,16)
  active(608,139,203,60,u,c)
  return [fault?(local?'悬空指针 · 下次调用可复用旧位置，99 只是示例':'释放后访问 · 释放操作终止了目标的生命周期'):'栈帧随调用退场，堆对象按释放约定退场',fault,z-4]
 }}
})

const blank=()=>({size:8,fit:0,target:0,blocks:[{at:0,len:128,n:0}],msg:'空闲 128 B · 含块头',mark:0})
function allocate(o,n){
 const need=8+Math.ceil(n/8)*8
 let candidates=o.blocks.filter(b=>!b.n&&b.len>=need)
 if(o.fit)candidates.sort((a,b)=>a.len-b.len)
 const b=candidates[0]
 if(!b){o.bad='fail';o.msg='需要连续 '+need+' B · 没有合适空闲块';return}
 const i=o.blocks.indexOf(b),left=b.len-need
 if(left>=16){o.blocks.splice(i+1,0,{at:b.at+need,len:left,n:0});b.len=need}
 b.n=n;o.target=o.mark=b.at;o.msg='请求 '+n+' B · 整块 '+b.len+' B · 返回偏移 +'+(b.at+8)
}
function release(o,at){
 const b=o.blocks.find(x=>x.at===at&&x.n)
 if(!b){o.msg='没有可释放的块';return}
 b.n=0
 for(let i=o.blocks.length-1;i>0;i--){
  const a=o.blocks[i-1],b=o.blocks[i]
  if(!a.n&&!b.n){a.len+=b.len;o.blocks.splice(i,1)}
 }
 o.mark=o.blocks.find(b=>at>=b.at&&at<b.at+b.len).at
 o.target=o.blocks.find(b=>b.n)?.at??0
 o.msg='释放 +'+(at+8)+' · 检查两侧，合并相邻空闲块'
}
function heapAction(o,act){
 if(act==='alloc')allocate(o,o.size)
 if(act==='free')release(o,o.target)
}
function preset(fault,steps){
 const a=blank()
 for(let i=0;i<Math.min(8,steps);i++)allocate(a,8)
 if(fault==='frag'){
  for(let i=8;i<Math.min(12,steps);i++)release(a,(i-8)*32)
  if(steps>=13)allocate(a,24)
 }else{
  a.blocks.forEach(b=>{if(b.n)b.lost=true})
  a.target=0
 }
 return a
}
function demo(step){
 const a=blank()
 if(step>=1)allocate(a,8)
 if(step>=2)allocate(a,24)
 if(step>=3)allocate(a,8)
 if(step>=4)release(a,16)
 if(step>=5)release(a,48)
 return a
}
install('co_heap_alloc',menu('fit','策略',['First-Fit','Best-Fit'])+range('size','请求 B',1,120)+btn('alloc','malloc')+menu('target','返回地址',[])+btn('free','free')+btn('leak','只申请不归还',true)+btn('frag','制造外部碎片',true),blank,k=>{
 const {C,Y,M,L,W,R,label,bg,rect,panel,fly,active,ease,shakeAt}=k
 const X=a=>40+a*5.625
 return {sync(o,root){
  const sel=root.querySelector('[data-v=target]')
  sel.replaceChildren(...o.blocks.filter(x=>x.n&&!x.lost).map(b=>new Option('+'+(b.at+8),b.at)))
  root.querySelector('[data-act=free]').disabled=!sel.length
 },change(o,id){
  o.prev=null
  if(id==='leak'||id==='frag'){
   Object.assign(o,preset(id,13),{bad:id,size:id==='frag'?24:8})
   o.msg=id==='leak'?'丢失所有起点 · 已占 128 B，无法正常归还':'空闲 64 B · 最大连续 16 B · 申请 24 B 需 32 B，失败'
  }else if(id==='alloc'||id==='free'){
   o.prev=o.blocks.map(b=>({...b}))
   heapAction(o,id)
  }else if(id==='target'){
   o.mark=o.target;o.msg='准备释放返回地址 +'+(o.target+8)+' · 对应块头 +'+o.target
  }else{
   const need=8+8*Math.ceil(o.size/8)
   o.msg=(o.fit?'最佳适配':'首次适配')+' · 请求 '+o.size+' B，需整块 '+need+' B · 点击 malloc'
  }
 },draw(o,j,u,z,lab){
  const fault=o.bad,burst=fault==='leak'||fault==='frag'
  let cur=o,prev=o.prev,dt=z*1.45,alarmTime=z
  if(!lab){
   cur=demo(j);prev=j?demo(j-1).blocks:null;dt=u*1.5
  }else if(burst){
   const count=fault==='frag'?13:8,progress=z*count/5
   const step=Math.min(count,Math.floor(progress)+1)
   cur=preset(fault,step)
   prev=preset(fault,step-1).blocks
   dt=(progress-step+1)*1.25
   alarmTime=z-5*(count-1)/count
   if(step===count)cur.msg=o.msg
   else if(fault==='leak')cur.msg='丢失第 '+step+' 个起点 · 这块空间仍计入已用'
  }
  const bad=!!cur.bad||fault==='leak'
  const empty=cur.blocks.filter(b=>!b.n),money=empty.reduce((s,b)=>s+b.len,0)
  const area=cur.blocks.find(b=>b.at===cur.mark)
  bg(X(cur.mark),169,bad?R:C)
  panel(14,12,772,355,'HEAP   /   128 B      ·      条纹块头 8 B      ·      对齐 8 B',bad?R:C)
  label('整块长度 / B',107,78,M,15)
  label('已占 '+(128-money)+' B',682,78,W,15)
  rect(206,73,390,8,L,4)
  const used=prev?prev.reduce((s,b)=>s+(b.n?b.len:0),0):128-money
  const fill=k.mix(used,128-money,ease(dt))
  if(fill>0)rect(206,73,390*fill/128,8,bad?R:C,4)
  const y=144+(bad?shakeAt(alarmTime):0)
  const paint=blocks=>{
   for(const b of blocks){
    const x=X(b.at),w=b.len*5.625-3,c=b.lost||bad&&!b.n?R:b.n?C:Y
    rect(x,y,w,71,c+'32',5)
    for(let i=0;i<8;i++)rect(x+3+i*5,y+6,2,58,c,1)
    label(b.len,x+w/2,119,c,17)
    label(b.lost?'丢失':b.n||'空',x+44+(w-44)/2,y+36,W,14)
    label('+'+b.at,x+14,237,M,12)
    if(b.n&&!b.lost)label('+'+(b.at+8),x+62,237,C,12)
   }
  }
  if(prev&&dt<1){
   paint(prev)
   const cut=40+720*ease(dt)
   k.g.save();k.g.beginPath();k.g.rect(38,99,cut-38,149);k.g.clip()
   rect(37,99,728,150,'#0e1d2e',0);paint(cur.blocks);k.g.restore()
   k.glow(cut,180,47,bad?R:C,.4);rect(cut,131,2,92,bad?R:C,0)
  }else paint(cur.blocks)
  if(area)active(X(area.at+area.len/2),180,area.len*5.625,80,dt,bad?R:area.n?C:Y)
  const link=empty.map(b=>'+'+b.at).join(' → ')||'∅'
  label('空闲表     '+link,400,285,Y,16)
  label('总空闲 '+money+' B     /     最大 '+Math.max(0,...empty.map(b=>b.len))+' B',400,331,W,18)
  if(bad)for(let n=0;n<8;n++)k.ripple(X(n*16+8),180,R,alarmTime*2-n*.13)
  if(!bad&&prev)fly('头',400,76,X(cur.mark)+22,175,dt,Y,46)
  return [cur.msg,bad,Math.max(0,alarmTime)]
 }}
})

install('co_generic_mem',menu('mode','操作',['memmove 右移','memmove 左移','交换两行'])+btn('wrong','重叠误用 memcpy · 前向覆盖',true),()=>({mode:0}),k=>{
 const {C,Y,R,M,L,W,glass,bg,rect,fly,label,panel,active}=k
 return {change(o,id){if(id==='wrong'){o.mode=0;o.bad=id}},draw(o,j,u,z,lab){
  const swap=o.mode===2,bad=!!o.bad,arr=[...'ABCDEFGH'],X=i=>85+i*90
  bg(X(j),162,bad?R:C)
  panel(14,15,772,352,swap?'generic_swap    /    临时格保存一字节':bad?'前向循环示例    /    重叠调用没有结果保证':'memmove    /    先保全尚未读出的字节',bad?R:C)
  function row(a,y,i,c){
   a.forEach((s,n)=>{const x=X(n);glass(x-36,y-27,72,54,n===i?c:M,n===i?1:.3);label(s,x,y,n===i?c:W,19)})
  }
  if(swap){
   const b=[...'12345678'],f=Math.min(7.999,z*8/6),i=Math.floor(f),v=(f-i)*3
   for(let n=0;n<i;n++)[arr[n],b[n]]=[b[n],arr[n]]
   const save=arr[i],other=b[i]
   if(v>=1.85)arr[i]=other
   if(v>2.84)b[i]=save
   row(arr,108,i,C);row(b,298,i,Y)
   const temp=X(i<4?6:1)
   k.chip(temp,203,v>.8?'tmp '+save:'tmp',Y,112)
   if(v<1)fly(save,X(i),108,temp,203,v,Y,48)
   else if(v<2)fly(other,X(i),298,X(i),108,v-1,C,48)
   else fly(save,temp,203,X(i),298,v-2,Y,48)
   return ['列 '+i+' · '+['暂存上格','下格写入上格','暂存值写回下格'][Math.floor(v)]]
  }
  const left=o.mode===1,src=left?2:0,dst=left?0:2
  const f=Math.max(0,z-(lab?0:1)),cur=Math.min(4,Math.floor(f)),v=f-cur
  const idx=i=>left||bad?i:4-i
  for(let i=0;i<cur;i++)arr[dst+idx(i)]=arr[src+idx(i)]
  const a=src+idx(cur),b=dst+idx(cur),value=arr[a]
  if(v>.76)arr[b]=value
  for(let i=0;i<8;i++)label(i,X(i),95,M,14)
  rect(X(src)-35,122,430,3,C,1);label('源',X(src)+180,142,C,14)
  row(arr,201,a,C)
  rect(X(dst)-35,261,430,3,bad?R:Y,1)
  label('目标   '+arr.slice(dst,dst+5).join(' '),X(dst)+180,291,bad?R:Y,18)
  if(lab||j)fly(value,X(a),201,X(b),201,v*1.28,bad?R:Y,52,-42)
  active(X(b),201,76,58,v,bad?R:Y)
  label('读 ['+a+']    →    写 ['+b+']',400,334,W,17)
  return [bad?'旧 C 在第一笔就丢失 · 这只是前向循环的一种结果':left?'向低地址搬 · 从头开始，原来源不会被抢先覆盖':'向高地址搬 · 先复制尾部，目标应为 ABCDE',bad]
 }}
})

install('co_func_ptr',menu('cmp','比较器',['整数升序','整数降序','结构体 · 高分在前'])+btn('overflow','return x − y 溢出',true),()=>({cmp:0}),k=>{
 const {C,Y,M,R,W,L,bg,rect,glass,fly,label,active,ease,shakeAt,path,chip}=k
 const P=n=>150+250*n,X=n=>115+190*n
 const seq=[0,1,2,0,1,0]
 return {
  tap(x,y){if(y>=20&&y<=88)return [0,1,2].find(n=>Math.abs(x-P(n))<112)},
  tapField:'cmp',
  change(o,id){if(id==='overflow'){o.bad=id;o.cmp=0}},
  draw(o,j,u,z){
   const bad=!!o.bad,students=o.cmp===2
   const a=(bad?[-2147483648,1,0,2]:students?[73,95,82,89]:[7,2,9,3]).map((v,i)=>({v,id:'ABCD'[i]}))
   // Deterministic adjacent comparisons illustrate one possible callback order.
   function compare(i){
    const x=a[i].v,y=a[i+1].v
    return bad?(x-y)|0:Math.sign(x-y)*(o.cmp?-1:1)
   }
   for(let n=0;n<j;n++){
    const i=seq[n]
    if(compare(i)>0)[a[i],a[i+1]]=[a[i+1],a[i]]
   }
   const i=seq[j],r=compare(i),swap=r>0
   const wrong=bad&&Math.sign(r)!==Math.sign(a[i].v-a[i+1].v)
   const v=swap?ease((u-.65)/.32):0,c=wrong?R:C,pos=P(o.cmp)
   bg(pos,80,c)
   ;['升序  /  int','降序  /  int','分数  /  Student'].forEach((s,n)=>{
    const x=P(n),on=o.cmp===n
    glass(x-112,20,224,62,on?c:M,on?1:.23)
    label(s,x,44,on?c:M,16)
    label([bad?'x − y':'x < y  →  −1','x > y  →  −1','a.score > b.score  →  −1'][n],x,66,on?W:M,13)
   })
   active(pos,51,230,66,u*1.7,c)
   path(320,153,pos-25,82,Y,u/.36)
   path(pos+25,82,480,153,c,(u-.35)/.28)
   glass(137,151,526,74,c,.72)
   label('qsort   ·   cmp(&a['+i+'], &a['+(i+1)+'])      '+(j+1)+' / 6',400,171,M,15)
   const result=r>0?'> 0   交换':r<0?'< 0   保留':'= 0   等价'
   label(a[i].v+'   vs   '+a[i+1].v+'     →     '+(u<.56?'等待回调':result),400+shakeAt(wrong?u-.56:-1),202,c,17)
   for(let n=0;n<4;n++){
    label('['+n+']',X(n),362,M,14)
    if(n===i||n===i+1)path(X(n),279,340+120*(n-i),225,Y,u/.2)
    rect(X(n)-60,341,120,2,n>3-(j>=5?2:j>=3?1:0)?C:L,1)
   }
   a.forEach(({id,v:num},n)=>{
    const side=n===i?1:n===i+1?-1:0
    const x=X(n)+side*190*v,y=296+side*29*Math.sin(v*Math.PI)
    chip(x,y,(students?id+' · ':'')+num,side?c:M,168)
   })
   if(u<.35)fly('call',320,153,pos-25,82,u/.33,Y,68)
   else fly(r>0?'+':r<0?'−':'0',pos+25,82,480,153,(u-.35)/.25,c,48)
   if(swap)k.ripple(X(i+1),296,c,(u-.92)*9)
   return [bad?(wrong?'数学差越界 · 截断低 32 位后符号颠倒，C 不保证回绕':'故障回放 · 最小整数已被误排到后面，检查首对比较'):'点选顶部卡片切换规则   ·   库只关心符号，实际比较顺序可不同',bad,wrong?u:z]
  }}
})

install('co_endian_align',menu('endian','排列',['小端','大端'])+btn('sort','重排字段 ⇄ 原序')+btn('wire','用相反字节序读',true),()=>({endian:0,sort:false}),k=>{
 const {C,Y,R,M,W,L,bg,glass,label,rect,panel,fly,ease,mix,active}=k
 return {change(o,id){o.reorder=id==='sort';o.pack=id==='endian';if(o.reorder)o.sort=!o.sort;if(id==='wire')o.bad=id},draw(o,j,u,z,lab){
  const big=lab?o.endian:j>=2,sort=lab?o.sort:j>=5,bad=!!o.bad
  const v=lab?(o.pack?z/1.6:1.5):j===0?-1:j===1||j===2?u:1.5
  bg(388,sort?305:130,bad?R:C)
  panel(14,12,772,199,'0x12345678   /   '+(big?'大端':'小端')+'     ·     '+(bad?'误读 0x78563412':'按地址递增'),bad?R:C)
  const bytes=['12','34','56','78']
  bytes.forEach((s,n)=>{
   const dest=big?n:3-n,x=145+dest*170,r=v*4.5-n
   label(s,310+n*60,76,Y,17)
   glass(x-67,111,134,53,bad?R:C,.68)
   label('0x100'+dest,x,187,M,14)
   if(r>=.85)label(s,x,137,bad?R:C,21)
   fly(s,310+n*60,76,x,137,r,bad?R:C,56,-14)
  })
  panel(14,224,772,146,sort?'int b · char a · char c    /    8 B':'char a · int b · char c    /    12 B',Y)
  const f=lab&&o.reorder?ease(z*1.6):!lab&&j===5?ease(u*1.3):1
  const old='a···bbbbc···',neo='bbbbac··',str=sort?neo:old
  ;[...str].forEach((s,i)=>{
   const from=sort?[4,5,6,7,0,8,9,10][i]:[4,1,2,3,0,1,2,3,5,9,10,11][i]
   const x=65+61*mix(s==='·'?i:from,i,f),c=s==='·'?R:s==='b'?C:Y
   rect(x-27,287,54,41,c+(s==='·'?'25':'45'),6);label(s==='·'?'填':s,x,307,c,16);label(i,65+i*61,347,M,12)
  })
  return [bad?'相同的四格换了一套权重，数值已经改变':sort?'6 B 成员 + 2 B 尾部填充 · 步长 8 B':'6 B 成员 + 3 B 内部填充 + 3 B 尾部填充 · 步长 12 B',bad]
 }}
})

install('co_bit_ops',menu('mode','运算',['提取','置位','清零','异或','逻辑右移','左移','算术右移'])+range('pos','起点 / 移位',0,31)+range('width','宽度',1,32)+btn('sign','负数右移',true)+btn('paren','漏括号 x & 1 == 0',true),()=>({word:182,mode:0,pos:2,width:3}),k=>{
 const {C,Y,R,L,M,W,bg,rect,label,glow,active,shakeAt}=k
 return {tap(x,y){if(x>=32&&x<768&&y>=65&&y<=125)return 31-Math.floor((x-32)/23)},
 sync(o,root){
  const w=root.querySelector('[data-v=width]')
  w.max=32-o.pos;w.disabled=o.mode>=4
 },
 change(o,id){
  if(id==='bit')o.word=(o.word^(1<<o.bit))>>>0
  if(id==='sign'){o.word=(-9)>>>0;o.pos=1;o.mode=4;o.bad=id}
  if(id==='paren'){o.word=6;o.pos=0;o.width=1;o.mode=0;o.bad=id}
  o.width=Math.min(o.width,32-o.pos)
 },draw(o,j,u,z,lab){
  const mode=lab?o.mode:Math.max(0,j-1),x=o.word,p=o.pos,m=((2**o.width-1)<<p)>>>0
  const bad=!!o.bad,paren=o.bad==='paren',sign=o.bad==='sign',c=bad?R:C
  const r=[(x&m)>>>p,x|m,x&~m,x^m,x>>>p,x<<p,x>>p][mode]>>>0
  const middle=paren?Number((x&1)===0):sign?x>>p:mode===2?~m:mode>=4?p:m
  const v=lab?z/2:u,X=n=>43+23*(31-n)
  bg(X(p),191,c)
  const row=(n,y,title,color)=>{
   label(title+'     0x'+hex(n,8),400,y-43,color,16)
   for(let b=0;b<32;b++){
    const on=n>>>b&1,q=X(b),highlight=(sign&&b===31||paren&&b===0)&&y>94
    rect(q-10,y-21,20,42,on?color+'44':L,3)
    if(highlight)rect(q-9,y+22,18,2,R,0)
    label(on,q,y,on?color:M,16)
    if(y===94)label(b,q,131,M,11)
   }
  }
  row(x,94,'输入  /  点击翻位',C)
  row(middle,206,paren?'正确   (x & 1) == 0':sign?'算术右移   −5':mode===2?'反掩码':mode>=4?'移动距离':'掩码',Y)
  row(paren?x&Number(1===0):r,322,paren?'错误   x & (1 == 0)':sign?'逻辑右移   2147483643':['提取','置一','清零','翻转','逻辑右移','左移','算术右移'][mode],c)
  const gap=mode===5?p:mode>=4||mode===0?-p:0
  const lo=mode<4?p:mode===5?0:p,hi=mode<4?p+o.width-1:mode===5?31-p:31
  if(mode<4&&!bad)active((X(p)+X(hi))/2,206,o.width*23,49,v,Y)
  // Route only the bits that survive the shift. The result remains readable while paused.
  for(let b=lo;b<=hi;b++){
   const d=b+gap,progress=(v-.28*(hi-b)/Math.max(1,hi-lo))*2
   if(progress<0||progress>1.5)continue
   const x0=X(b),x1=X(d)
   if(b===hi||b===lo||hi-lo<5)k.path(x0,117,x1,297,c,progress)
   if(progress<=1){
    const t=k.ease(progress),xx=k.mix(x0,x1,t),yy=k.mix(117,297,t)
    rect(xx-9,yy-10,18,20,'#10263b',4)
    label((yy>228?r>>>d:x>>>b)&1,xx,yy,c,14)
   }
  }
  if(bad){const q=X(sign?31:0);glow(q+shakeAt(z),322,38,R,.5);k.ripple(q,322,R,z-.3)}
  return [paren?'漏括号会先算 1 == 0，得到 0 · 偶数 6 也进不了分支':sign?'原数 −9   /   复制符号位得到 −5，补零会变成正数':mode<4?'字段 ['+(p+o.width-1)+':'+p+']   ·   无符号结果 '+r:'移位 '+p+' 列   ·   无符号 '+r+'    /    补码 '+(r|0),bad]
 }}
})


// CO 05 · frame boundaries and allocation identities. Absolute addresses,
// frame sizes and the choice to move a block are illustrative.
;(()=>{
 const mint='#77ebb2',ink='#061629'
 const address=x=>'0x'+hex(x,4)
 install('co_stack_frame_life',range('value','局部变量 c',1,99)+btn('safe','按值返回')+
  btn('escape','返回 c 的地址',true),()=>({value:42,bad:''}),k=>{
  const {bg,glass,label,rect,path,fly,ripple,focus,glow,panel,shakeAt,ease,clamp,mix,C,B,Y,W,M,L,R}=k
  return {change(o,id){o.bad=id==='escape'?'escape':''},draw(o,j,u,z){
   const escape=o.bad==='escape',fault=escape&&z>=3.75
   // Stop at the first invalid read. There is no model of later C execution.
   const phase=fault?3:j,depth=phase<3?phase+1:5-phase
   const c=fault?R:phase<3?C:mint,top=0x8000-16*depth
   const A=['fooA','fooB','fooC'],values=[10,20,o.value],locals=['a','b','c'],tones=[C,B,Y]
   const previous=phase<3?depth-1:depth+1
   const f=phase<3?ease(u*2.4):fault?1:ease((u-.3)*2.6)
   const level=mix(previous,depth,f)
   bg(512,114+level*81,c)
   label('栈帧寿命   /   向低地址增长',21,29,W,19,'left')
   label('SP → '+address(f<.5?0x8000-16*previous:top)+'      每帧 16 B',778,29,c,17,'right')
   panel(17,57,331,310,'调用链   /   示例伪代码',B)
   panel(362,57,421,310,'内存   /   顶部为高地址',c)
   const source=[
    'fooA:  a = 10','return a + fooB()',
    'fooB:  b = 20',escape?'return b + *fooC()':'return b + fooC()',
    'fooC:  c = '+o.value,escape?'return &c':'return c'
   ]
   const active=fault?3:[0,2,4,5,3,1][phase]
   for(let i=0;i<6;i++){
    const x=i%2?73:37,y=122+33*i
    if(i===active)rect(30,y-14,305,28,c+'25',5)
    label(source[i],x,y,i===active?c:i%2?M:W,17,'left')
   }
   const out=phase<3?'进入 '+A[phase]:fault?'访问已失效对象':escape?'尝试传出 &c':'传回 '+(o.value+[0,20,30][phase-3])
   label(out,182+(fault?shakeAt(z-3.75):0),332,c,18)
   for(let i=0;i<4;i++){
    const y=111+i*75
    label(address(0x8000-16*i),409,y,M,14)
    rect(449,y,312,1,L,0)
    if(i===3)break
    const h=clamp(level-i)*68,col=tones[i]
    if(h>.5){
     rect(452,y+4,302,h,col+'35',7)
     if(h>45){
      label(A[i]+'()',469,y+25,col,17,'left')
      label(locals[i]+' = '+values[i],727,y+25,W,18,'right')
      label(i+1===depth?'本层活动':'仍存活 · 暂停',469,y+52,M,14,'left')
      label('局部量 @ '+address(0x7ff0-16*i),727,y+52,M,14,'right')
     }
    }else if(phase>=3&&i>=depth){
     label(fault&&i===2?'c 已失效   /   禁止再读':'帧已撤销   ·   可重用',605,y+36,fault?R:M,16)
    }
   }
   const sy=111+75*level
   glow(452,sy,26,c,.5);rect(450,sy-1,309,3,c,1)
   if(phase<3)fly('call',316,122+33*active,508,146+75*phase,u*1.68,C,63,-17)
   else if(!fault){
    const val=o.value+[0,20,30][phase-3]
    fly(escape?'&c':String(val),610,146+depth*75,320,122+33*active,u*2.39,c,66,-24)
    ripple(455,111+75*depth,c,(u-.66)*2.8)
   }else{
    path(313,221,467,293,R,(z-3.75)*1.4)
    focus(607,295,313,69,.85,R)
   }
   return [fault?'fooC 返回后，c 的生命周期结束。再经旧地址取值属于未定义行为。':
    escape&&j===3?'复制地址不能延续目标对象的生命周期。':
    ['示例入口 SP 为 0x8000。fooA 将它减去 16，为自己的局部量留出空间。','调用 fooB 暂停了 fooA，上一帧中的 a 仍存活。','进入第三层，a、b 和 c 同时存活，分别属于不同的调用。','先复制返回值，再撤销 fooC 的栈帧。原槽无需清零。','fooB 在自己的帧中用 b 加上刚收到的值，再归还空间。','最后 fooA 加上 a，返回 '+(o.value+30)+'，栈指针恢复到入口。'][j],fault,z-3.75]
  }}
 })

 install('co_realloc_move',range('count','目标元素数',5,8)+btn('same','原地扩容')+
  btn('move','搬家复制')+btn('alias','用旧别名',true)+btn('fail','分配失败',true),
  ()=>({count:8,mode:'move',bad:''}),k=>{
   const {bg,rect,panel,glass,path,label,fly,focus,glow,ripple,shakeAt,ease,clamp,mix,C,Y,B,R,M,L,W}=k
   return {change(o,id){
    if(id!=='count')o.mode=id
    if(o.mode==='fail'||o.mode==='alias')o.bad=o.mode
   },draw(o,j,u,z,lab){
    const mode=lab?o.mode:j<2?'same':j===5?'fail':'move'
    const same=mode==='same',fail=mode==='fail',alias=mode==='alias'
    const t=lab?z/6:j===0?0:j===1?.32+u*.68:j===2?u*.27:j===3?.27+u*.44:j===4?.71+u*.29:u
    const done=t>=.71,changed=done&&!fail,stale=changed&&alias
    const warn=stale||fail&&done,tone=warn?R:done?mint:C
    const size=o.count*4,target=same?'0x2000':'0x3000'
    const title=fail?'独立试验 · 分配失败':same?'相邻空间空闲':alias?'搬迁后误用别名':'相邻空间已占用'
    bg(387,186,tone)
    label('tmp = realloc(p, '+size+');',21,28,W,19,'left')
    label(title,778,28,tone,17,'right')
    const slot=(x,name,val,c)=>{
     glass(x-114,58,228,67,c,.7)
     label(name,x,76,M,14);label(val,x,103,c,18)
    }
    slot(141,'所有者 p',changed?target:'0x2000',changed?mint:B)
    slot(400,'返回值 tmp',done?fail?'NULL':target:'等待返回',tone)
    slot(659,'扩容前 alias = p',changed?'旧别名已失效':'0x2000',changed?R:Y)
    const X=i=>154+i*77
    const showNew=!same&&!fail&&t>.24
    const row=(base,y,top)=>{
     label(base,77,y,top?B:C,17)
     for(let i=0;i<8;i++){
      const old=top&&i<4,occupied=top&&i>=4&&!same
      const moved=changed&&!same
      const copied=t>=.39+i*.075
      const fresh=top?same&&changed&&i<o.count:showNew&&i<o.count
      const numeric=old&&!moved||!top&&fresh&&i<4&&copied
      const value=occupied?'占用':numeric?String((i+1)*10):old&&moved?'已释放':fresh?i<4?'…':'?':'空闲'
      const color=occupied?Y:numeric?top&&!changed?B:mint:fresh?C:M
      const x=X(i)
      rect(x,y-23,70,46,color+(fresh||numeric?'39':'1a'),6)
      label(value,x+35,y,color,16)
      if(i<4&&numeric&&(!top||changed&&same))ripple(x+35,y,mint,(t-(top?.71:.39+i*.075))*8)
     }
    }
    row('0x2000',181,true)
    row('0x3000',283,false)
    if(!same&&!fail){
     for(let i=0;i<4;i++){
      const a=X(i)+35
      fly(String(10*(i+1)),a,204,a,259,(t-.24-i*.075)/.15,mint,52,0)
     }
     label(changed?'旧分配寿命结束':'保留前 16 B',614,232,changed?Y:C,16)
    }else if(same){
     path(X(3)+35,232,X(o.count-1)+35,232,C,(t-.25)/.46,-4)
     label('地址可不变',249,232,M,15)
    }else label('分配器无法提供新的连续块',455,231,Y,16)
    if(stale){
     path(659,126,297,157,R,(t-.71)*5,6)
     focus(305,181,313,58,.83,R)
    }else if(changed){
     path(290,96,255,96,mint,(t-.71)*6)
     focus((X(0)+X(o.count-1)+70)/2,same?181:283,o.count*77+4,57,.68,mint)
    }
    const msg=stale?'*alias   →   旧对象已失效，禁止解引用':done?fail?'tmp == NULL    ·    保留原 p 和原有 16 B':
     'p = tmp    ·    新块 '+size+' B，新增元素 ? 尚未初始化':
     t<.24?'初始 4 个 int   ·   16 B，alias 与 p 指向同一块':'等待分配器返回，不提前覆盖 p'
    label(msg,400+(warn?shakeAt((t-.71)*5):0),346,tone,17)
    return [stale?'成功后旧对象的生命周期已结束，不能再通过扩容前保存的指针访问。':
     fail?'请求大小非零。若返回 NULL，原分配仍然有效，可继续使用或释放。':
     changed?same?'即使地址数字不变，扩容成功也应使用返回的新指针，并重建别名。':
     '成功后先用 tmp 更新 p。原来的别名已失效，新增部分需初始化。':
     !lab&&j===0?'先把返回值存入临时变量，以免分配失败时丢失唯一的原指针。':
     same?'分配器可能利用相邻空闲区。是否原地扩容不能由调用者保证。':
     '重新从 16 B 开始。相邻空间被占用，这次分配器搬迁并保留原内容。',warn,(t-.71)*5]
   }}
 })
})()


// CO 06 · follow the object a write actually targets, then determine
// which allocations the selected destruction policy may release.
;(()=>{
 const mint='#79efbd',ink='#071628'
 function card(k,x,y,width,title,value,foot,c){
  k.glass(x-width/2,y-55,width,110,c,.72)
  k.label(title,x,y-32,k.M,15)
  k.label(value,x,y,c,20)
  k.label(foot,x,y+32,k.W,15)
 }
 install('co_double_ptr',range('num','写入 **pp',10,99)+btn('assign','改指针')+btn('pop','删除头结点')+
  btn('copy','只改形参副本',true),()=>({num:42,mode:'assign',bad:''}),k=>{
  const {bg,rect,glass,path,fly,label,focus,ripple,glow,shakeAt,C,B,R,Y,M,L,W}=k
  return {change(o,id){
   o.mode=id==='num'?'assign':id
   o.bad=o.mode==='copy'?'copy':''
  },draw(o,j,u,z,lab){
   const list=lab?o.mode!=='assign':j>=3
   const time=lab?z/2:z-(list?3:0)
   const stage=Math.min(2,Math.floor(time)),p=time-stage
   const copy=o.mode==='copy',wrote=time>=1.56,done=time>=2.5
   const fault=copy&&done,c=fault?R:copy?Y:C
   bg(428,164,c)
   label(list?'Node **   /   删除首节点':'int **   /   两次解引用',20,29,W,19,'left')
   label(list?copy?'错误示例   ·   仅改局部副本':'前提   head 非空，节点来自堆':'地址与整数分开追踪',779,29,c,16,'right')
   if(!list){
    const update=done,xValue=wrote?o.num:7
    card(k,109,177,171,'int **pp','0x200','保存 &p',B)
    card(k,393,177,181,'int *p   @ 0x200',update?'0x104':'0x100',update?'指向 y':'指向 x',C)
    card(k,685,119,178,'int x   @ 0x100',String(xValue),wrote?'已写入':'初始值',update?M:mint)
    card(k,685,248,178,'int y   @ 0x104','9',update?'新目标':'初始值',update?mint:M)
    path(196,176,301,176,B,time*2.2)
    path(484,160,596,119,update?L:mint,update?-1:(time-.38)*2.1,-9)
    path(484,200,596,248,update?mint:L,update?(time-2.5)*3:-1,10)
    label('*pp',247,151,B,17);label('**pp',536,update?260:109,mint,16)
    if(stage===1)fly(String(o.num),394,176,688,119,p*1.78,Y,54,-24)
    if(stage===2)fly('&y',598,248,396,177,p*2,Y,55,22)
    if(wrote)ripple(685,119,mint,(time-1.56)*2.4)
    if(update)focus(393,177,192,121,.89,C)
    const line=['int *p = &x;    int **pp = &p;','**pp = '+o.num+';','*pp = &y;'][stage]
    glass(19,317,762,50,c,.54)
    label(line,225,342,W,18);label('**pp = '+(update?9:xValue)+'    x = '+xValue+'    y = 9',593,342,c,17)
    return [[
     'pp 存放 p 的地址。先到指针槽 p，再按 p 中的地址找到整数 x。',
     '两次解引用到达整数。写入改变 x，p 自己仍保存 0x100。',
     '一次解引用到达指针槽。改写 p 后，x 保持原值，下一次 **pp 读 y。'
    ][stage]]
   }
   const moved=wrote&&!copy
   const head=fault?'悬空':moved?'&B':'&A'
   card(k,106,151,170,'调用者 head',head,fault?'禁止访问':moved?'已更新':'原头指针',fault?R:C)
   card(k,382,151,171,'节点 A',done?'已释放':'next = &B',done?'寿命结束':'数据 7',done?M:Y)
   card(k,690,151,168,'节点 B','next = NULL','数据 9',mint)
   if(!done)path(467,153,605,153,mint,time*1.5)
   if(moved){
    path(190,104,609,103,mint,(time-1.54)*2.24,-36)
    ripple(106,151,mint,(time-1.56)*2)
   }else path(191,150,296,150,fault?R:C,fault?(time-2.5)*2:time*2.4)
   if(fault){
    rect(284,127,4,45,R,2)
    focus(106,151,177,121,.9,R)
   }
   glass(20,243,760,118,c,.69)
   label(copy?'形参 Node *local':'形参 Node **link',148,271,M,16)
   label(copy?wrote?'&B':'&A':'&head',148,319,c,20)
   label('old',360,271,M,16);label(done?'失效':time>.64?'&A':'—',360,319,done?M:Y,19)
   label('函数中的操作',596,271,M,16)
   const line=stage===0?copy?'old = local;':'old = *link;':stage===1?copy?'local = old->next;':'*link = old->next;':'free(old);'
   label(line,596+(fault?shakeAt(time-2.5):0),319,c,17)
   if(stage===0)fly('&A',383,180,360,319,p*1.56,Y,50,0)
   if(stage===1)fly('&B',475,167,copy?148:106,copy?319:152,p*1.8,mint,56,38)
   if(stage===2)fly('free',360,312,383,183,p*2,done?M:R,59,0)
   return [fault?'释放 A 后，调用者的 head 仍指向旧对象，不能再经它读取节点。':
    copy?'形参只有首地址的副本，给副本赋值无法更新调用者的 head。':
    ['把 &head 传给函数，用 old 暂存将要删除的节点。','先读出 A 的后继，再经 *link 把地址写进调用者的 head。','头指针已经改指 B，现在才能安全地释放原首节点 A。'][stage],fault,time-2.5]
  }}
 })

 install('co_generic_list',menu('kind','数据类型',['int 42','字符串 61C'])+btn('borrow','借用')+btn('own','接管')+
  btn('wrong','误释放借用对象',true)+btn('leak','漏释放拥有的数据',true),
  ()=>({kind:0,mode:'borrow',bad:''}),k=>{
   const {bg,glass,panel,label,rect,glow,path,focus,ripple,fly,shakeAt,C,B,R,Y,M,L,W}=k
   return {change(o,id){
    if(id!=='kind')o.mode=id
    if(['wrong','leak'].includes(o.mode))o.bad=o.mode
   },draw(o,j,u,z,lab){
    const own=lab?['own','leak'].includes(o.mode):j>=3
    const str=lab?o.kind===1:own
    const t=lab?z/2:z%3+(z===6?3:0),s=Math.min(2,Math.floor(t)),p=t-s
    const wrong=o.mode==='wrong',leak=o.mode==='leak'
    const invalid=wrong&&t>=1.52,drop=own&&!leak&&t>=1.52
    const released=!invalid&&t>=2.57
    const lost=released&&leak,bad=invalid||lost
    const c=bad?R:own?Y:C
    const address=own?'0x3000':'0x7F00',value=str?'"61C"':'42'
    const action=own?leak?'错误 · 跳过销毁':'free(n->data);':wrong?'free(n->data);':'跳过借用数据'
    bg(419,177,c)
    label('Node   /   void *data + Node *next',19,28,W,18,'left')
    label(own?'节点接管唯一所有权':'借用调用者的局部对象',778,28,c,17,'right')
    panel(18,62,301,200,'堆节点 n   @ 0x2000',released?M:B)
    panel(476,62,306,200,own?'堆对象   @ '+address:'调用者栈帧   @ '+address,drop?M:c)
    if(released)label('节点已释放',169,177,M,21)
    else{
     label('data',81,144,M,16);label(drop?'失效':address,218,144,drop?M:C,20)
     label('next',81,204,M,16);label('NULL',218,204,W,20)
     rect(39,177,257,1,L,1)
    }
    if(!released&&!drop){
     path(272,144,477,144,c,t*1.62,-16)
     label('void *',399,167,c,17)
     label('只保存地址',398,197,M,14)
    }
    if(drop)label('数据已释放',629,176,M,20)
    else{
     label((str?'char[4]':'int')+'    '+value,629,137,W,18)
     const cells=str?['6','1','C','\\0']:['2A','00','00','00']
     for(let i=0;i<4;i++){
      const x=516+i*58
      rect(x,158,52,37,c+'39',6)
      label(cells[i],x+26,177,c,17)
     }
     label(lost?'失去最后引用':invalid?'非堆地址   /   UB':str?'含终止字符':'4 B 小端示意',629,229,c,16)
    }
    const event=invalid?'非法 free，停止推演':s===0?'n->data = source;':s===1?action:'free(n);'
    glass(18,279,764,86,c,.71)
    label(event,210+(bad?shakeAt(t-1.52):0),322,c,17)
    const live=invalid?'未定义':lost?'泄漏 1 块':(released?0:1)+(own&&!drop?1:0)+' 块'
    label('仍分配的堆内存',547,322,M,15);label(live,704,322,bad?R:mint,17)
    if(s===1&&(wrong||own&&!leak))fly('free',226,315,619,222,p*1.92,wrong?R:Y,65,-28)
    if(s===2&&!invalid)fly('free',225,308,171,202,p*1.78,Y,63,0)
    if(invalid||lost)focus(628,161,313,211,.82,R)
    else if(released)ripple(170,167,mint,(t-2.57)*2.4)
    const read=str?'(char *)n->data':'*(int *)n->data'
    return [invalid?'借来的对象在调用者栈上。把它传给 free 会触发未定义行为。':
     lost?'只释放节点丢失了唯一的数据地址，仍有一块堆内存无法归还。':
     s===0?'本例按约定用 '+read+' 读取；void * 本身没有类型标签。':
     own?leak?'这个节点接管了数据，却漏掉销毁步骤。':drop?'先销毁数据，再释放节点。若有后继，释放前必须先保存 next。':
     '本例数据由堆分配，原持有者移交所有权后不再释放。':
     released?'借用模式只释放节点。调用者的局部对象仍然存活。':
     '借用数据由外部管理，节点消失之前，外部必须保证数据仍存活。',
     bad,lost?t-2.57:t-1.52]
   }}
  })
})()


// CO 07 · explicit uint32_t masks; this order defines numeric bit positions,
// independent of host endianness and compiler-specific C bit-field layout.
;(()=>{
 const mint='#78eab9',ink='#0a1728'
 const channels=['状态','R','G','B'],names=['flags','r','g','b']
 const pack=([f,r,g,b])=>((f<<24)|(r<<16)|(g<<8)|b)>>>0
 const word=x=>'0x'+hex(x,8)
 install('co_bitfield_pack',names.map((id,i)=>range(id,channels[i],0,255)).join('')+range('fresh','新 G',0,255)+
  btn('pack','打包')+btn('replace','只更新 G')+btn('or','不清旧 G 直接或',true),
  ()=>({flags:165,r:18,g:52,b:86,fresh:8,mode:'pack',bad:''}),k=>{
   const {g,bg,rect,glass,label,path,glow,focus,ripple,shakeAt,ease,mix,clamp,C,B,M,Y,R,W,L}=k
   return {change(o,id){
    if(['or','replace','pack'].includes(id))o.mode=id
    if(id==='fresh'&&o.mode==='pack')o.mode='replace'
    if(o.mode==='or')o.bad='or'
   },draw(o,j,u,z,lab){
    const update=lab?o.mode!=='pack':j===5,unsafe=o.mode==='or'
    const start=names.map(s=>o[s]),original=pack(start)
    const cleaned=(original&0xffff00ff)>>>0
    const result=((unsafe?original:cleaned)|(o.fresh<<8))>>>0
    const actual=(result>>>8)&255,wrong=unsafe&&actual!==o.fresh
    const progress=lab?z/6:u,step=lab?update?5:Math.min(4,j):j
    const clear=update&&!unsafe&&progress>.29&&progress<.55,done=update&&progress>=.55
    const shown=done?result:clear?cleaned:original
    const tone=wrong?R:update?mint:C
    const colors=[Y,'#ff998d',mint,B],xs=i=>118+i*188
    bg(395,170,tone)
    label('uint32_t   /   四个 8 位字段',21,27,W,19,'left')
    label(step<3?'按位权定位':word(shown),777,27,tone,20,'right')
    for(let i=0;i<4;i++){
     const x=xs(i),shift=24-8*i,color=colors[i],v=start[i],part=(shown>>>shift)&255
     const live=step>=(i<2?1:2),local=update?progress*3:z-(i<2?1:2)
     glass(x-88,58,176,64,color,.73)
     label(channels[i]+'   '+v+'  /  0x'+hex(v),x,77,color,16)
     label((v>>>0).toString(2).padStart(8,'0'),x,103,W,17)
     path(x-64,123,x-64,177,live?color:L,live?local*1.45:-1)
     label(shift?'<< '+shift:'原位',x+5,150,live?color:M,15)
     for(let b=0;b<8;b++){
      const xx=x-88+b*22,bit=(part>>(7-b))&1
      const conflict=done&&wrong&&i===2&&((part^o.fresh)>>(7-b)&1)
      const col=conflict?R:color
      rect(xx,179,19,39,live&&bit?col:L,4)
      label(live?bit:'·',xx+9.5,199,!live?M:bit?ink:col,16)
      if(live&&bit)ripple(xx+10,200,col,(local-.46-b*.036)*2.5)
     }
     label('['+(shift+7)+':'+shift+']   '+(live?'0x'+hex(part):'—'),x,239,live?color:M,16)
     if((step===1&&i<2)||(step===2&&i>=2)||(i===2&&step>=4))focus(x,201,185,110,.72,wrong?R:color)
    }
    glass(18,269,763,101,tone,.61)
    const rgb='#'+hex(shown&0xffffff,6)
    rect(35,285,111,50,rgb,8)
    label(rgb,90,353,W,15)
    let code=['uint32_t flags, r, g, b;','(flags << 24) | (r << 16)','(g << 8) | b',
     word(original&0xffff0000)+' | '+word(original&0xffff),'(w >> 8) & 0xFFu   =   '+o.g,
     unsafe?'w | ('+o.fresh+'u << 8)':'(w & 0xFFFF00FFu) | ('+o.fresh+'u << 8)'][step]
    label(code,466,299,W,17)
    const line=update?'原 G '+o.g+'   →   目标 '+o.fresh+'   /   当前 '+((shown>>>8)&255):
     step===4?'第 15~8 位移动到最低字节':step===3?'合并结果   '+word(shown):'位编号从右端 0 到左端 31'
    label(line,466+(wrong?shakeAt(progress*6-3.3):0),343,tone,17)
    return [wrong?'只做 OR 无法清掉旧的 1。红格是本应清零却仍然置位的比特。':
     unsafe?'这组输入恰好没有旧的 1 需要清除，换一个目标值再试。':
     update?'先用 0xFFFF00FFu 清空绿色字段，再写入新值。其余三个字节保持不变。':
     ['最高字节保存状态，下面三组决定色块。字段顺序由协议定义。','先转换成无符号 32 位数。状态左移 24 位，红色左移 16 位。','绿色左移 8 位。蓝色保留在最低八位，不与其他字段重叠。','各字段占用的比特互不重叠，按位或即可拼成一个 32 位字。','先右移，再与 0xFFu 相与，抹去来自高位的其他字段。'][step],
     wrong&&done,progress*6-3.3]
   }}
  })

 const items=['Alice','Bob','Cara']
 install('co_adt_opaque',menu('layout','私有实现',['仅 head','head 加 size'])+
  range('count','头插次数',1,3)+btn('api','调用公开接口')+btn('head','调用者直读 list->head',true)+
  btn('size','调用者 sizeof(*list)',true),()=>({layout:0,count:3,bad:''}),k=>{
   const {bg,rect,glass,label,path,fly,panel,focus,ripple,glow,shakeAt,clamp,ease,C,B,M,Y,W,L,R}=k
   return {change(o,id){o.bad=['head','size'].includes(id)?id:''},draw(o,j,u,z,lab){
    const bad=!!o.bad,inside=!!o.layout,attempt=o.bad==='head'?'list->head':'sizeof(*list)'
    const c=bad?R:C
    const declared=bad||j>0
    const added=bad||j<3?0:j===3?Math.min(o.count,Math.floor((u+.06)*o.count)):o.count
    const gone=j===5?Math.min(o.count,Math.floor(u*1.25*o.count)):0
    const live=added-gone,closed=j===5&&u>.92
    bg(398,190,c)
    label('ADT   /   不透明链表',20,27,W,19,'left')
    label(bad?'调用者编译失败':closed?'资源已归还':'两个翻译单元   ·   同一接口',776,27,c,17,'right')
    panel(16,53,364,175,'linkedlist.h   /   公开',C)
    panel(417,53,365,175,'linkedlist.c   /   私有',B)
    const api=['typedef struct _linked_list','        linked_list_t;','linked_list_t *list_create(void);','/* add_front, print, free */']
    const impl=['struct _linked_list {','    node_t *head;',inside?'    size_t size;':'','};']
    for(let i=0;i<4;i++){
     const y=113+i*29
     label(api[i],31,y,i===2?C:W,15,'left')
     label(declared?impl[i]:i===1?'此处才定义结构成员':'',437,y,declared?i===2?Y:W:M,15,'left')
    }
    if(!bad&&j<2)focus(j?599:198,141,373,184,.8,j?B:C)
    path(381,139,416,139,B,j===1?u*1.5:-1)
    const list=items.slice(0,live).reverse()
    const line=bad?attempt+';':['#include "linkedlist.h"','linked_list_t *list;','list = list_create();',
     'list_add_front(list, "'+items[Math.min(o.count-1,Math.floor(u*o.count))]+'");','list_print(list);','list_free(list);'][j]
    glass(16,241,767,52,c,.49)
    label('list_demo.c',35,267,M,16,'left')
    label(line,437+(bad?shakeAt(z-.32):0),267,c,17)
    if(bad){
     path(313,241,313,220,R,z*2.8)
     rect(230,227,169,3,R,1)
     label('不完整类型   /   无法从头文件获得布局',400,338,R,19)
     return [o.bad==='head'?'没有结构定义，调用者不能访问 head。应通过公开的函数操作链表。':
      '调用者知道指针类型的大小，但 sizeof(*list) 需要完整的结构定义。',true,z-.32]
    }
    if(j<2)label(j?'只有实现文件能按完整类型计算对象大小。':'前置声明足以让调用者声明指针。',400,339,M,17)
    else if(closed)label('字符串、节点和链表本体均已释放',400,341,mint,18)
    else{
     label(inside?'head  n='+live:'head',72,338,Y,16)
     for(let i=0;i<=live;i++){
      const x=204+163*i,col=i===live?M:i===0?mint:C
      path(x-99,338,x-62,338,col,j===4?u*4-i:u*2)
      glass(x-61,315,122,45,col,.64)
      label(i<live?list[i]:'NULL',x,338,col,17)
     }
     if(j===3&&added>0)ripple(204,338,mint,(u*o.count+.06*o.count)%1)
     if(j===5&&gone<o.count)glow(204,338,35,Y,.35)
    }
    return [['头文件只声明结构标签和公开接口，调用者可以保存并传递指针。',
     '实现文件包含头文件并补全结构，增加私有计数器不改变这里的调用方式。',
     '创建函数分配链表对象并置空 head，本例沿分配成功的路径演示。',
     '每次复制字符串，令新节点指向原来的首节点，再更新 head。',
     '打印只需调用 list_print。头插使遍历结果与插入顺序相反。',
     '先保存后继，再释放字符串和节点，最后释放链表对象。'][j]]
   }}
  })
})()

