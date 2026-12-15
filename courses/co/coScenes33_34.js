// CS 61C · 33–34. Frames are projections of the reader clock, including on rewind.
;(() => {
const button=(key,text,fault=false)=>
 '<button type="button" data-co="'+key+'"'+(fault?' class="nFault"':'')+'>'+text+'</button>'
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const cores=[0,1]
const ink='#081725'

function install(key,controls,build){
 function factory(root,k){
  const buttons=[...root.querySelectorAll('[data-co]')]
  const gap=root.querySelector('[data-gap]')
  const canvas=root.querySelector('canvas')
  const {label,glass,rect,C,W,L}=k
  function title(left,right,c=C){
   rect(21,16,4,23,c,2)
   label(left,37,28,W,19,'left')
   label(right,778,28,c,17,'right')
  }
  function caption(text,c=C){
   glass(18,381,764,46,c,.72,12)
   label(text,400,405,c,17)
   return text
  }
  function meter(x,y,w,f,c,h=9){
   rect(x,y,w,h,L,h/2)
   if(f>0)rect(x,y,w*k.clamp(f),h,c,h/2)
  }
  const scene=build({...k,title,caption,meter})
  function sync(){
   for(const b of buttons){
    const active=scene.pressed(b.dataset.co)
    if(active!==undefined)b.setAttribute('aria-pressed',String(active))
   }
   if(gap){
    gap.value=scene.gap()
    gap.nextElementSibling.textContent=gap.value+' B'
   }
  }
  function bind(cue){
   function choose(key,value){
    scene.change(key,value)
    sync()
    cue(0)
   }
   for(const b of buttons)b.onclick=()=>choose(b.dataset.co)
   if(gap)gap.oninput=()=>choose('gap',Number(gap.value))
  }
  let entry=0,last='',reduced=false
  function reset(){entry=0;scene.reset();sync()}
  function take(t){entry=scene.take(t,reduced);sync()}
  function draw(t,lab,less){
   reduced=less
   const message=scene.paint(t,lab,less)
   if(last!==message){canvas.setAttribute('aria-label',message);last=message}
   return message
  }
  reset()
  return {bind,draw,reset,take,start:()=>entry,duration:scene.duration,marks:scene.marks}
 }
 factory.controls=()=>controls
 NightLab.register(key,factory)
}

// t0 holds the old lock word. t2 holds an SC status, never the old word.
function lockTrace(mode,a){
 const b=1-a,blind=mode==='blind'
 const steps=mode==='split'?
  [[a,'lw'],[b,'lw'],[a,'sw'],[b,'sw']]:
  mode==='amo'?
  [[a,'swap'],[b,'swap'],[a,'release'],[b,'swap'],[b,'release']]:
  [[a,'lr'],[b,'lr'],[b,'sc'],[a,'sc'],...(blind?[]:[[b,'release'],[a,'lr'],[a,'sc']])]
 const cpu=cores.map(()=>({t0:'–',t2:'–',flag:false,inside:false,status:'等待发射',op:'li t1, 1'}))
 let word=0
 const snapshot=()=>({word,cpu:cpu.map(x=>({...x}))})
 return steps.map(([id,op])=>{
  const before=snapshot(),self=cpu[id],peer=cpu[1-id]
  const who='核 '+id+' ',other='核 '+(1-id)+' '
  let msg
  if(op==='lw'||op==='lr'){
   self.flag=op==='lr'
   self.t0=word
   self.op=self.flag?'lr.w.aq t0, (s0)':'lw t0, 0(s0)'
   self.status=self.flag?'已建立保留':'通过零值检查'
   msg=self.flag?(self.t2===1?who+'重新执行 lr.w，建立新保留。':who+'读到 0 并建立保留，另一核仍可访问锁。'):
    peer.t0===0?'两核都通过 bnez 检查，锁字依然是 0。':who+'读到 0，检查与写入之间仍有空隙。'
  }else if(op==='sw'){
   self.op='sw t1, 0(s0)'
   word=1;self.inside=true
   msg=peer.inside?'两次 sw 都写 1，两核却同时进入临界区，互斥失效。':who+'写 1 入场。'+other+'寄存器里的旧值仍是 0。'
  }else if(op==='swap'){
   self.op='amoswap.w.aq t0, t1, (s0)'
   self.t0=word;word=1
   self.inside=self.t0===0
   self.status='旧值为 1 · 自旋'
   msg=self.inside?who+'原子地写 1 并取回旧值 0，获得锁。':who+'换回的是 1，bnez 跳回重试。'
  }else if(op==='sc'){
   self.op='sc.w t2, t1, (s0)'
   self.t2=self.flag?0:1
   if(self.flag){
    word=1;self.inside=true
    msg=peer.flag?who+'写入成功，t2 = 0。'+other+'的保留失效。':who+'这次 sc.w 返回 0，成功写 1 并进入临界区。'
    if(peer.flag){peer.flag=false;peer.status='保留失效'}
   }else{
    self.inside=blind
    self.status='失败 · 跳回 lr.w'
    msg=blind?'忽略非零状态会误入临界区。失败的 sc.w 并没有写入。':
     who+'的 sc.w 返回 1，未写内存。非零即失败，须从 lr.w 重试。'
   }
   self.flag=false
  }else{
   self.op='amoswap.w.rl x0, x0, (s0)'
   word=0;self.inside=false;self.status='已释放'
   msg=who+'用 .rl 发布临界区的写入，清零锁字。'
  }
  if(self.inside)self.status='临界区内'
  return {before,after:snapshot(),msg,id,op}
 })
}

install('co_riscv_amo',
 button('split','破坏 · 拆成 lw / sw',true)+button('amo','amoswap.w 互斥')+
 button('lr','lr.w / sc.w 重试')+button('flip','核 1 先读')+
 button('blind','破坏 · 忽略 sc 失败',true),
 ({g,bg,rect,stroke,glass,label,path,glow,ripple,shakeAt,ease,mix,alarm,title,caption,C,Y,R,B,M,W})=>{
 const films=['split','amo','lr'].map(key=>lockTrace(key,0))
 // Hold the failed SC on screen and finish on the successful retry.
 function filmClock(part,t){
  if(part!==2)return t*films[part].length/6
  if(t<2.7)return t/.9
  if(t<4.2)return 3+(t-2.7)/1.5
  return Math.min(films[2].length,4+(t-4.2)/.6)
 }
 const names={split:'普通读写',amo:'原子交换',lr:'保留与条件写',blind:'漏检 SC 状态'}
 const shot=t=>Math.min(2,Math.floor(t/6))
 let mode,first,run
 function set(key,id){mode=key;first=id;run=lockTrace(key,id)}
 const duration=()=>run.length*1.5
 function flag(x,y,armed,fall){
  const c=armed?C:fall<1?R:M
  g.save();g.translate(x,y)
  if(!armed)g.rotate(ease(fall)*Math.PI*.46)
  rect(-2,-22,3,25,c,1)
  g.beginPath();g.moveTo(0,-22);g.lineTo(16,-17);g.lineTo(0,-11)
  g.closePath();g.fillStyle=c;g.fill()
  g.restore()
 }
 function paint(t,lab,less){
  const part=shot(t),kind=lab?mode:['split','amo','lr'][part]
  const trace=lab?run:films[part],clock=lab?t/1.5:filmClock(part,t-part*6)
  const index=Math.min(trace.length-1,Math.floor(clock))
  const {before,after,id,op,msg}=trace[index],p=less?1:clock-index
  const landed=p>=.42,state=landed?after:before
  const broken=state.cpu.every(x=>x.inside),reserve=kind==='lr'||kind==='blind'
  const fail=op==='sc'&&after.cpu[id].t2!==0
  const c=broken||fail?R:op==='release'?B:C
  bg(id?630:170,155,c)
  title(names[kind]+'   /   '+(index+1)+' · '+trace.length,'s0 = 0x55550000     t1 = 1',c)
  for(const i of cores){
   const x=i?640:160,cur=state.cpu[i],old=before.cpu[i],hot=i===id
   const fallen=old.flag&&!cur.flag&&!hot
   const tone=broken||fallen||cur.status==='保留失效'||(hot&&fail)?R:cur.inside?C:hot?Y:M
   glass(x-140,61,280,180,tone,(hot||cur.inside) ? .98 : .5)
   label('CORE '+i,x-118,89,tone,18,'left')
   label(cur.status,x+118,89,tone,16,'right')
   rect(x-128,110,256,38,hot?tone+'22':'#0b1729',7)
   label(hot?after.cpu[i].op:cur.op,x,130,hot?W:M,16)
   label('t0  '+cur.t0,x-74,171,W,19)
   label('t2  '+cur.t2,x+67,171,reserve&&cur.t2===1?R:reserve?W:M,19)
   if(reserve){
    flag(x-75,218,cur.flag,fallen?(p-.42)*3:1)
    label(cur.flag?'保留有效':cur.status==='保留失效'?'保留被打断':'无有效保留',x+22,210,tone,16)
    if(fallen)ripple(x-75,209,R,(p-.42)*2)
   }else{
    label(cur.status==='已释放'?'.rl → 清零':cur.t0==='–'?'等待读锁字':cur.t0===1?'bnez → 重试':'bnez → 不跳转',x,211,hot?W:M,16)
   }
   path(i?501:299,151,i?457:343,151,hot?c:M,hot?p/.42:-1)
  }
  const lock=state.word,accent=broken?R:lock?Y:C
  const dx=broken?shakeAt(p-.42):0
  glow(400,154,92,accent,.23)
  g.beginPath();g.arc(400+dx,134-(lock?0:14),25,Math.PI,2*Math.PI);stroke(accent,6)
  rect(372+dx,126,6,19,accent,2)
  if(lock)rect(422+dx,130,6,13,accent,2)
  glass(350+dx,139,100,62,accent,1)
  label(lock,400+dx,171,accent,34)
  label(lock?'已上锁':'空闲',400,225,accent,16)
  ripple(400,162,c,(p-.42)*2)
  const occupied=state.cpu.filter(x=>x.inside).length
  glass(268,260,264,106,broken?R:occupied?C:M,.94)
  label('临界区    '+occupied+' / 1',400,284,broken?R:W,18)
  for(const i of cores){
   const x=i?640:160,X=i?459:341,from=before.cpu[i].inside,to=after.cpu[i].inside
   const f=mix(+from,+to,ease((p-.42)*3)),pos=mix(x,X,f)
   const tone=broken?R:state.cpu[i].inside?C:i?B:Y
   path(x,328,X,328,tone)
   if(f>0)glow(pos,328,48,tone,.32)
   rect(pos-39,310,78,36,tone,10)
   label('核 '+i,pos,328,ink,17)
  }
  if(broken)alarm((p-.42)*2)
  return caption(landed?msg:'核 '+id+'   /   '+after.cpu[id].op,c)
 }
 return {paint,reset:()=>set('amo',0),duration,
  marks:()=>[0,...series(run.length,i=>i*1.5+1.2),duration()],
  take(t){const s=shot(t);set(['split','amo','lr'][s],0);return filmClock(s,t-s*6)*1.5},
  change(key){if(key==='flip')set(mode,1-first);else set(key,first)},
  pressed:key=>key==='flip'?!!first:key===mode}
})

// Same 32 updates in each run. A locked update takes two model ticks,
// a private one takes one. Each reduction tick consumes a row of four bins.
function schedule(mode,hot){
 const priv=mode==='private',serial=!priv&&(mode==='coarse'||hot)
 const period=priv?1:2,n=priv?12:serial?64:16
 const four=fn=>series(4,fn),zero=()=>four(()=>0)
 const jobs=four(i=>series(8,j=>hot?0:(i+j)%4))
 const done=zero(),bins=zero(),rows=four(zero)
 const frames=series(n+1,t=>{
  const merge=priv&&t>=8&&t<n
  const active=four(i=>t<n&&!merge&&(!serial||i===Math.floor(t/period)%4))
  const frame={t,merge,active,done:[...done],bins:[...bins],rows:rows.map(r=>[...r])}
  if(merge)bins.forEach((_,b)=>bins[b]+=rows[t-8][b])
  else if((t+1)%period===0)active.forEach((a,i)=>{
   if(!a)return
   const target=priv?rows[i]:bins
   target[jobs[i][done[i]]]++
   done[i]++
  })
  return frame
 })
 return {mode,hot,priv,serial,period,n,frames,jobs}
}

install('co_lock_granularity',
 button('coarse','全表一把粗锁')+button('fine','按桶分段细锁')+
 button('private','私有数组 + 归并')+button('hot','破坏 · 全部写 B0',true),
 ({bg,label,glass,rect,path,ripple,alarm,title,caption,meter,C,B,Y,W,L,M,R})=>{
 const names={coarse:'全表一把锁',fine:'每桶一把锁',private:'私有数组'}
 const film=[schedule('coarse',false),schedule('fine',false),schedule('fine',true),schedule('private',false)]
 const palette=[C,B,Y,'#9de5b4']
 const pos=t=>t<6?[0,Math.min(1,t/5.6)]:t<9?[1,Math.min(1,(t-6)/2.7)]:t<12?[2,Math.min(1,(t-9)/2.7)]:
  [3,t<15?(t-12)*2/9:2/3+(t-15)/9]
 let run
 function paint(t,lab,less){
  const [shot,u]=pos(t),plan=lab?run:film[shot]
  const {n,period,hot,mode,priv,serial,frames,jobs}=plan
  const time=Math.min(n,lab?t*4:u*n),tick=Math.floor(time)
  const {merge,active,done,bins,rows}=frames[tick],end=tick===n
  const p=less?1:(time%period)/period
  const tone=hot?R:serial?Y:C
  const waiting=active.filter((a,i)=>!a&&done[i]<8).length
  bg(serial?150:550,175,tone)
  title(names[mode]+(hot?'   /   热点 B0':'   /   轮转四桶'),'已用 '+tick+' / '+n+' 拍    ·    模型',tone)
  label('核心',52,70,M,15)
  if(priv){
   for(let j=0;j<4;j++)label('B'+j,118+j*72,70,M,15)
  }else label('每核 8 次更新  ·  格内为桶号',223,70,M,15)
  label('状态',386,70,M,15)
  label('进度',447,70,M,15)
  label('共享数组   /   累计写入',666,70,M,15)
  for(let i=0;i<4;i++){
   const y=108+i*55,row=merge&&i===tick-8
   const color=active[i]||row?palette[i]:done[i]===8?M:R
   glass(19,y-22,468,44,color,(active[i]||row) ? .95 : .48,10)
   rect(30,y-14,48,28,color+'26',7)
   label('C'+i,54,y,color,17)
   label(done[i]+'/8',447,y,W,17)
   const target=jobs[i][done[i]]
   if(priv){
    for(let j=0;j<4;j++){
     const x=118+j*72,lit=row||j===target
     rect(x-29,y-14,58,28,lit?color+'40':L,6)
     label(rows[i][j],x,y,lit?W:M,17)
    }
    label(merge?i<tick-8?'已并':row?'归并':'待并':end?'已并':'本地',386,y,color,15)
   }else{
    for(let j=0;j<8;j++){
     const x=104+j*34,lit=j===done[i]
     rect(x-14,y-14,28,28,j<done[i]?palette[i]+'44':lit?color+'44':L,6)
     label(jobs[i][j],x,y,lit?color:j<done[i]?W:M,15)
     if(lit&&active[i])meter(x-13,y+11,26,p,color,3)
    }
    label(active[i]?'持锁':done[i]===8?'完成':'等待',386,y,color,15)
   }
   if(row){
    for(let j=0;j<4;j++)path(488,y,579,108+j*55,palette[i],p*1.4)
   }else if(active[i]&&!priv){
    path(488,y,579,108+target*55,color,p*1.4)
    ripple(580,108+target*55,color,(p-.7)*3)
   }
   const busy=merge||!priv&&active.some((a,j)=>a&&jobs[j][done[j]]===i)
   const col=hot&&i===0?R:busy?C:M
   glass(580,y-22,200,44,col,busy ? .95 : .42,10)
   label('B'+i,609,y,col,17)
   meter(636,y-4,83,bins[i]/(hot?32:8),col)
   label(bins[i],749,y,W,20)
  }
  const msg=end?'完成 32 次更新':merge?'并行归并第 '+(tick-7)+' 行':priv?'4 核本地更新':
   '持锁 '+active.filter(Boolean).length+' 核    等待 '+waiting+' 核'
  label(msg,21,317,tone,17,'left')
  label(priv?'本地 1 拍 / 次   +   归并 4 拍':'计入加锁与释放   ·   2 拍 / 次',777,317,M,16,'right')
  const times=[64,hot?64:16,12]
  for(let i=0;i<3;i++){
   const x=21+i*258,lit=['coarse','fine','private'][i]===mode
   label(['粗锁','细锁','私有'][i],x,355,lit?tone:M,16,'left')
   meter(x+44,350,123,times[i]/64,M+'66')
   if(lit&&time>0)rect(x+44,350,123*time/64,9,tone,4)
   label(times[i]+' 拍',x+225,355,lit?W:M,16,'right')
  }
  if(hot)alarm(t)
  return caption(priv?(merge||end?'四个桶并行累加，每拍取一个核的私有数组，四拍归并完成。':
   '先在各核的私有数组累加，八拍后再归并到共享数组。'):
   mode==='coarse'?'每次只放行一个核，即使写不同桶也要排队。':
   hot?'四核争用同一把桶锁，耗时回到 64 拍。':'四核每轮各写一桶，四把锁可同时持有。',tone)
 }
 return {paint,reset:()=>{run=film[0]},duration:()=>run.n/4,marks:()=>series(run.n+1,i=>i/4),
  take(t){const [s,p]=pos(t);run=film[s];return p*run.n/4},
  change(key){run=key==='hot'?schedule('fine',!run.hot):schedule(key,false)},
  pressed:key=>key==='hot'?run.hot:key===run.mode}
})

// Write-back, write-allocate MESI. A dirty intervention updates memory here.
// Values in I are retained only to illustrate why the tag must be checked.
function cold(){
 return {tag:['I','I'],data:[null,null],mem:20,latest:20,tx:0,inv:0,count:0}
}
function access(before,command,drop=false){
 const i=+command[1],j=1-i,write=command[0]==='w'
 const tag=[...before.tag],data=[...before.data]
 const src=tag[i],peer=tag[j],miss=src==='I',shared=peer!=='I'
 const bus=miss?(write?'BusRdX':'BusRd'):write&&src==='S'?'BusUpgr':''
 const flush=miss&&peer==='M',invalidate=write&&shared&&!drop
 const after={...before,tag,data,count:before.count+1,tx:before.tx+(bus?1:0),inv:before.inv+(invalidate?1:0)}
 if(flush)after.mem=before.data[j]
 if(miss)data[i]=after.mem
 if(write){
  if(invalidate)tag[j]='I'
  tag[i]='M'
  // The experiment supplies successive store operands, not an atomic increment.
  data[i]=after.latest=before.latest+20
 }else if(miss){
  tag[i]=shared?'S':'E'
  if(shared)tag[j]='S'
 }
 const stale=data[i]!==after.latest
 const summary=drop?'漏发失效':stale?'错误命中':flush?'脏行回写':invalidate?(miss?'独占取行':'权限升级'):
  bus==='BusRd'?(shared?'共享读':'独占读'):bus?'取得写权':src==='E'&&write?'静默升级':'本地命中'
 const who='核 '+i+' ',other='核 '+j+' '
 let msg
 if(drop)msg='跳过失效，'+other+'仍持有可读的旧副本。'
 else if(stale)msg=who+'错误命中 '+data[i]+'，最新值应为 '+after.latest+'。恢复失效后再对照。'
 else if(!bus)msg=write?(src==='E'?'E → M 已有独占权，静默写入 ':'M 已有写权，直接改为 ')+data[i]+'。':
  who+'本地命中 '+data[i]+'，不产生总线请求。'
 else if(write)msg=(flush?other+'交出脏行并回写 '+after.mem+'。':src==='S'?'本地已有数据，只需升级权限。':'写未命中，先取整行。')+
  (invalidate?other+'失效，':'')+who+'写入 '+data[i]+'。'
 else msg=(flush?other+'提供最新值并回写，':shared?'第二个读者到来，':'没有其他副本，')+
  (shared?'两份都变为 S。':'本核进入 E。')+who+'读到 '+data[i]+'。'
 return {i,j,write,miss,bus,flush,invalidate,drop,stale,summary,before,after,msg}
}
function busTrace(fault=false){
 let state=cold()
 const ops=['r0','r1','w0','r1','w1','w0']
 return ops.slice(0,fault?4:6).map((command,index)=>{
  const event=access(state,command,fault&&index===2)
  state=event.after
  return event
 })
}

install('co_mesi_bus',
 button('r0','Core 0 读')+button('w0','Core 0 写')+button('r1','Core 1 读')+button('w1','Core 1 写')+
 button('fault','破坏 · 回放漏发失效',true)+button('repair','对照 · 恢复失效'),
 ({bg,glass,rect,ring,chip,label,glow,path,ripple,alarm,title,caption,C,B,Y,M,W,L,R})=>{
 const film=busTrace(),badFilm=busTrace(true)
 const color={M:Y,E:C,S:B,I:M},name={M:'独享脏行',E:'独享干净',S:'共享只读',I:'无效'}
 const cx=[151,649],commit=.72
 let start,run,bad
 function reset(){start=cold();run=[];bad=false}
 function take(t,reduced){
  reset()
  const step=Math.min(5,Math.floor(t/3)),ev=film[step]
  start=reduced||t/3-step>=commit?ev.after:ev.before
  return 0
 }
 function change(key){
  if(key==='fault'||key==='repair'){
   bad=key==='fault';start=cold();run=bad?badFilm:film.slice(0,4)
  }else{
   // A new command serializes after the previous one even during its pulse.
   // Never allow a corrupted demonstration state into the normal machine.
   if(bad)reset()
   if(run.length)start=run[run.length-1].after
   run=[access(start,key)]
  }
 }
 function paint(t,lab,less){
  const list=lab?run:film,z=lab?t/2:t/3
  const step=Math.min(list.length-1,Math.floor(z)),ev=list[step]
  const p=less?1:z-step,done=p>=commit
  const state=ev?(done?ev.after:ev.before):start
  const {i,j,bus,write,miss,flush,invalidate,drop,stale,summary,before,after}=ev||{}
  const broken=drop||stale
  const c=broken?R:write?Y:C
  const op=ev?'#'+after.count+'   CORE '+i+(write?'   写入 '+after.data[i]:'   读取 x'):'等待访存指令'
  bg(ev?cx[i]:400,152,c)
  title(op,'MESI   /   x @ 0x5000',c)
  for(const id of cores){
   const x=cx[id],s=state.tag[id],v=state.data[id],active=id===i
   const error=s!=='I'&&v!==state.latest
   const tone=error?R:color[s]
   glass(x-131,59,262,145,tone,(active||error) ? .96 : .6)
   label('CORE '+id+'   /   L1',x-112,84,W,17,'left')
   label(error?'陈旧副本':name[s],x+112,84,tone,16,'right')
   glow(x-73,134,47,tone,.25)
   ring(x-73,134,28,tone,2.5)
   label(s,x-73,135,tone,32)
   label(v===null?'空槽':'x = '+v,x+38,134,s==='I'?M:error?R:W,23)
   if(s==='I'&&v!==null)rect(x-7,132,90,3,R,1)
   const side=!ev?'就绪':active?'本核':bus?'窥探':'静默'
   const move=ev?before.tag[id]+' → '+after.tag[id]:s
   label(side+'    '+move,x,181,tone,16)
   if(ev&&before.tag[id]!==after.tag[id])ripple(x-73,134,tone,(p-commit)*3.6)
  }
  chip(400,103,bus||'无总线请求',c,179)
  label(summary||'选择读或写',400,147,c,18)
  label(ev?(write?'写权限':'读权限')+(done?'已确认':'检查中'):'写回式缓存',400,177,M,15)
  // Request, broadcast, dirty response, fill/ack. State changes at commit.
  const rail=248
  rect(47,rail-4,706,8,L,4)
  const beam=bus?(write?R:C):M
  for(const id of cores){
   const req=bus&&id===i
   path(cx[id],204,cx[id],rail,req?beam:M,req?p/.13:-1)
   ring(cx[id],rail,7,bus?beam:M,2)
  }
  path(400,rail,400,291,M,flush?(p-.39)/.13:-1)
  if(bus){
   path(cx[i],rail,cx[j],rail,beam,drop?-1:(p-.13)/.23)
   if(!drop)path(cx[j],rail,cx[j],204,beam,(p-.36)/.1)
   if(flush||invalidate)path(cx[j],rail,cx[i],rail,flush?B:Y,(p-.46)/.18)
   else if(miss){
    path(400,291,400,rail,B,(p-.39)/.1)
    path(400,rail,cx[i],rail,B,(p-.49)/.15)
   }
   if(!drop)path(cx[i],rail,cx[i],204,B,(p-.64)/.08)
   if(invalidate)ripple(cx[j],205,R,(p-.46)*3)
  }else if(ev)ripple(cx[i],134,c,p*1.4)
  label(drop?'×  Invalidate 丢失':invalidate?'Invalidate → 核 '+j:'共享窥探总线',400,225,broken||invalidate?R:M,16)
  if(drop)rect(397,239,6,18,R,2)
  glass(268,291,264,76,state.mem===state.latest?C:Y,.75)
  label('主存   /   0x5000',400,312,M,16)
  label(state.mem+(state.mem===state.latest?'   已同步':'   等待写回'),400,342,state.mem===state.latest?C:Y,21)
  if(flush)ripple(400,317,B,(p-.55)*2.3)
  label('总线请求',136,310,M,16)
  label(state.tx,136,344,B,25)
  label('有效副本失效次数',664,310,M,16)
  label(state.inv,664,344,state.inv?R:M,25)
  if(broken)alarm(p*1.5)
  const msg=!ev?'选择任意核读写。下一次写入 '+(state.latest+20)+'，重置回到 I / I。':
   done?ev.msg:broken?'观察未被作废的旧副本。':
   !bus?'本核已有所需权限，其他核不参与。':bus+'   /   '+summary+'，等待事务完成。'
  return caption(msg,c)
 }
 return {paint,reset,take,change,pressed:key=>key==='fault'?bad:undefined,
  duration:()=>2*Math.max(1,run.length),
  marks:()=>run.length?[0,...series(run.length,i=>2*i+1.8),2*run.length]:[0,2]}
})

// Warm start: C1 owns the packed line. One ownership handoff plus update
// costs two ticks. Independent M hits take one tick per core in parallel.
install('co_false_sharing',
 '<label>计数器间距 <input type="range" data-gap min="4" max="64" step="4" value="4"> <output>4 B</output></label>'+
 button('pad','64 B 填充对齐 · 拆成两行')+button('pack','破坏 · 挤回同一行',true),
 ({bg,rect,glass,label,glow,path,ripple,alarm,shakeAt,mix,ease,title,caption,meter,C,B,M,R,W,L})=>{
 let gap,from
 const duration=()=>from===gap?8:9
 function reset(){gap=from=4}
 function take(t){
  reset()
  if(t<9)return Math.min(8,t*8/8.5)
  gap=64
  return t-9
 }
 function change(key,value){
  from=gap
  gap=key==='pad'?64:key==='pack'?4:value
 }
 function packet(x,y,c,second=-1){
  glow(x,y,58,c,.34)
  rect(x-64,y-14,128,28,'#0e1d31',6)
  for(let i=0;i<16;i++)rect(x-62+i*7.8,y-11,6.5,22,i===0||i===second?c:c+'60',2)
 }
 function paint(t,lab,less){
  const offset=lab?gap:t<9?4:64,prev=lab?from:4
  const local=lab?t:t<9?Math.min(8,t*8/8.5):t-9
  const slide=prev===offset?0:1,settling=local<slide&&!less
  const u=settling?ease(local):1
  const time=Math.max(0,Math.min(32,(local-slide)*4))
  const split=offset===64,span=split?1:2,n=Math.floor(time/span)
  const end=time>=32,f=less||end?0:time/span-n
  const owner=1-n%2,next=1-owner
  const count=split?[n,n]:[Math.ceil(n/2),Math.floor(n/2)]
  const c=split?C:R
  bg(split?400:mix(650,150,owner?f:1-f),114,c)
  title((settling?'重新布局':split?'独占两行':'同一行')+'   /   间距 '+offset+' B',
   '预热后   '+Math.floor(time)+' / 32 拍',c)
  for(const id of cores){
   const x=id?673:127,cpu=id?B:C
   const owned=split||owner===id
   const tone=settling?M:owned?cpu:R
   const shake=!settling&&!split&&n>0&&!owned?shakeAt(f*.72)*.5:0
   glass(x-107+shake,57,214,112,tone,.85)
   label('CORE '+id,x-87,82,W,16,'left')
   label(settling?'预热':owned?'M · 可写':'I · 失效',x+88,82,tone,16,'right')
   label('cnt['+id+']',x-87,130,cpu,20,'left')
   label(count[id],x+56,130,tone,31)
   if(n>0&&!end&&owned)ripple(x+56,130,tone,f*2)
  }
  if(settling){
   label('重排后从零计数',400,94,W,18)
   label('先预热，再计 32 拍',400,134,M,16)
  }else if(split){
   label('两核同时本地写',400,73,C,17)
   packet(316,112,C);packet(484,112,B)
   label('行 0',316,151,C,16);label('行 1',484,151,B,16)
  }else{
   label(end?'最后持有者  C'+owner:'C'+next+' 请求写权   /   C'+owner+' 将失效',400,73,R,17)
   const x=owner?495:305,X=800-x
   path(x,113,X,113,R,end?-1:f)
   packet(mix(x,X,ease(f)),113,R,offset/4)
   label('64 B 整行移交',400,152,W,16)
  }
  const cellX=idx=>174+idx*37
  label('字节偏移',78,193,M,15)
  for(let i=0;i<16;i++)label('+'+(i*4),cellX(i),193,M,14)
  for(const row of cores){
   const y=229+row*46,tone=!row||split?c:M
   label(row?'0x1040':'0x1000',78,y,tone,18)
   rect(149,y-20,604,40,tone+'25',8)
   for(let i=0;i<16;i++)rect(cellX(i)-16,y-15,32,30,L,5)
  }
  function tile(x,y,id){
   const tone=id?B:C
   glow(x,y,31,tone,.45)
   rect(x-16,y-15,32,30,tone,5)
   label('['+id+']',x,y,ink,16)
  }
  tile(cellX(0),229,0)
  // Route the moving word around cnt[0] when it changes rows.
  const dx=split?ease(2*u-1):prev===64?ease(2*u):u
  const dy=split?ease(2*u):ease(2*u-1)
  tile(mix(cellX(prev%64/4),cellX(offset%64/4),dx),
   229+46*mix(+(prev===64),+split,dy),1)
  label('有效写入',33,321,M,16,'left')
  label(count[0]+count[1],66,354,W,24)
  label('失效次数',166,321,M,16,'left')
  label(split?0:n,199,354,c,24)
  label('模型吞吐（次 / 拍）',312,321,M,16,'left')
  meter(313,348,203,split?1:.25,c,12)
  label(split?'2.0':'0.5',571,354,c,23)
  label('相对紧排',702,321,M,16)
  label(split?'4×':'1×',702,354,c,27)
  if(!split&&!settling)alarm(local-slide)
  return caption(settling?'两个计数器各占 4 B。观察 cnt[1] 是否跨过 64 B 边界。':
   split?'各自持有 M 行，每拍共完成两次写入。模型吞吐是紧排时的 4 倍。':
   '相距 '+offset+' B，仍在同一行。两核交替写，模型每次移交并更新用两拍。',c)
 }
 return {paint,reset,take,change,duration,gap:()=>gap,pressed:key=>key==='pad'?gap===64:gap===4,
  marks(){const n=gap===64?32:16;return [0,...series(n,i=>duration()-8+(i+1)*8/n)]}}
})

// Additional clock-driven labs. Each control starts a fresh deterministic run.
// A seek always samples an event trace, so stepping back cannot mutate a core.
function bench(controls, initial, build){
 const html=controls.map(([key,str,,fault])=>button(key,str,fault)).join('')
 return [html,k=>{
  const {label,stroke,rect,glow,alarm,ease,R}=k
  const tag=(x,y,width,str,c,size=16)=>{
   rect(x-width/2,y-15,width,30,c+'22',7)
   stroke(c+'6a',1)
   label(str,x,y,c,size)
  }
  function scan(dt,lab,less){
   if(less||dt<0||dt>1.1)return
   if(lab){alarm(dt);return}
   const x=800*ease(dt/1.1)
   glow(x,210,178,R,.19)
   rect(x,0,1.6,440,R+'77',0)
  }
  const scene=build({...k,tag,scan})
  let state
  const reset=()=>{state={...initial}}
  function change(key){
   const spec=controls.find(c=>c[0]===key)
   Object.assign(state,typeof spec[2]==='function'?spec[2](state):spec[2])
  }
  const duration=()=>scene.length||9
  return {reset,change,pressed:key=>{
   const spec=controls.find(c=>c[0]===key)
   if(typeof spec[2]==='function')return undefined
   return Object.entries(spec[2]).every(([key,v])=>state[key]===v)
  },take(){reset();return 0},duration,
  marks:()=>scene.marks||series(7,j=>duration()*j/6),
  paint:(t,lab,less)=>scene.paint(t,lab,less,state)}
 }]
}

// RVWMO examples, not a claim of a specific microarchitecture's pipeline.
// Events represent global memory order for aligned assembly accesses.
// d/f are stores, D/F loads. Even with only w,w, a load can go first.
install('co_mem_fence',...bench([
 ['both','双端 fence',{w:true,r:true}],
 ['writer','仅写端',{w:true,r:false}],
 ['reader','仅读端',{w:false,r:true}],
 ['none','破坏 · 移除两端 fence',{w:false,r:false},true]
],{w:true,r:true},({bg,title,caption,glass,tag,label,path,rect,glow,ring,focus,ripple,scan,shakeAt,spring,clamp,C,Y,W,B,R,M,L})=>{
 const names={d:'写 data',f:'写 flag',F:'读 flag',D:'读 data'}
 const row={d:123,f:237,F:123,D:237}
 function example(w,r){
  const order=w?(r?'dfFD':'DdfF'):'fFDd'
  const s={data:0,flag:0,rd:null,rf:null}
  const ops=[...order].map(action=>{
   const before={...s}
   if(action==='d')s.data=42
   if(action==='f')s.flag=1
   if(action==='D')s.rd=s.data
   if(action==='F')s.rf=s.flag
   return {action,before,after:{...s}}
  })
  return {w,r,ops}
 }
 const variants=[[example(false,false),example(false,true)],[example(true,false),example(true,true)]]
 function paint(t,lab,less,s){
  const run=lab?variants[+s.w][+s.r]:t<9?variants[0][0]:variants[1][1]
  const {w,r,ops}=run, u=lab?t:t<9?t:t-9
  const times=w&&r?[0,1.55,3.32,5.97,8.6]:w?[0,2,4,6.3,8.6]:[0,3.22,5.16,6.32,8.6]
  const index=[1,2,3].filter(i=>u>=times[i]).length
  const {action,before,after}=ops[index]
  const raw=clamp((u-times[index])/(times[index+1]-times[index]))
  const p=less?1:raw,arrived=p>=.72
  const {data,flag,rd,rf}=arrived?after:before
  const result=rf===1&&rd!==null, bad=result&&rd!==42
  const stale=action==='D'&&after.rd===0
  const c=bad||stale?R:action.toLowerCase()==='f'?Y:C
  const dest=action==='d'||action==='D'?123:237
  const send=action===action.toLowerCase()
  bg(bad?652:400,dest,c)
  title('RVWMO   /   消息发布',w&&r?'双端排序':w?'仅读端缺屏障':r?'仅写端缺屏障':'无屏障 · 一种允许的次序',w&&r?C:Y)
  glass(20,57,217,225,B,.7)
  glass(300,57,200,225,c,.86)
  glass(563,57,217,225,bad?R:B,.7)
  label('核 0   写端',128,81,B,17)
  label('内存可见值',400,81,W,17)
  label('核 1   读端',671,81,B,17)
  for(const op of ['d','f','F','D']){
   const x=op===op.toLowerCase()?128:671
   const text={d:'data ← 42',f:'flag ← 1',F:'f ← flag',D:'d ← data'}[op]
   const hot=action===op
   tag(x,row[op],178,text,hot?c:W,18)
   if(hot)focus(x,row[op],187,41,1-clamp(raw*2.5),c)
  }
  for(const i of cores){
   const x=i?671:128,active=i?r:w,col=active?C:M
   rect(x-90,179,180,2,col+'99',1)
   rect(x-62,164,124,32,'#0b1827',7)
   label(active?(i?'fence r,r':'fence w,w'):'无屏障',x,180,col,17)
  }
  for(const [y,key,value,col] of [[123,'data',data,C],[237,'flag',flag,Y]]){
   const hot=y===dest
   const pulse=!less&&hot&&arrived?1-spring((raw-.72)*4):0
   tag(400,y,166,key+' = '+value,col,19+3*pulse)
   if(hot&&arrived)ripple(433,y,col,(raw-.72)*3.8)
  }
  label('初始均为 0',400,180,M,15)
  path(send?237:500,send?row[action]:dest,send?300:563,send?dest:row[action],c,p/.72)
  label('可见次序',73,318,M,15)
  ops.forEach((op,i)=>{
   const text=names[op.action]
   const shown=i<index||i===index&&arrived
   tag(180+i*108,318,98,shown?text:'·',i===index?c:shown?W:M,15)
  })
  const dx=bad&&!less?shakeAt((raw-.72)*1.6):0
  tag(670+dx,318,207,'f = '+(rf??'—')+'   d = '+(rd??'—'),bad?R:result?C:B,18)
  label('两侧按程序顺序排列   ·   下方按一种全局访存顺序推进',400,360,M,15)
  if(bad)scan(u-(w?7.956:5.995),lab,less)
  return caption(bad?'旗标已为 1，寄存器 d 却是旧值 0。后来写入 42 也不会重做这次读。':
   result?'两道屏障配合，看到 flag = 1 之后再读 data，结果只能是 42。':
   w&&!r?'写端排好顺序，读端仍可提前取 data，留下旧值 0。':
   !w?'写端缺少 w,w 顺序约束，flag 可以先于 data 被观察到。':
   index<2?'fence w,w 让写 data 排在写 flag 之前。':'fence r,r 让读 flag 排在读 data 之前。',bad?R:result?C:c)
 }
 return {paint,marks:[0,1.4,3,4.9,6.3,7.95,9]}
}))

// One round-robin lock transaction per beat. Three beats in the critical
// section and three outside it. Jitter depends on core and beat for replay.
function contention(n,backoff){
 const wait=Array(n).fill(0),retry=Array(n).fill(0),wins=Array(n).fill(0)
 let owner=-1,ready=0,turn=0,failed=0,done=0
 return series(64,t=>{
  const release=owner>=0&&ready<=t
  const req=wait.map((u,i)=>owner===i?release:t>=u)
  const id=series(n,i=>(turn+i)%n).find(i=>req[i])??-1
  const action=id<0?'idle':id===owner?'drop':owner<0?'won':'lost'
  const before={active:owner,req,time:wait.map(u=>Math.max(0,u-t)),failed,done,wins:wins.slice()}
  if(action==='won'){owner=id;ready=t+4;retry[id]=0}
  if(action==='drop'){owner=-1;done++;wins[id]++;wait[id]=t+4}
  if(action==='lost'){
   failed++
   const span=1<<Math.min(5,3+retry[id]++)
   wait[id]=t+1+(backoff?1+((id*12+t*6)%span):0)
  }
  if(id>=0)turn=(id+1)%n
  return {id,action,owner,before,failed,done,wins:wins.slice()}
 })
}
install('co_backoff_spinlock',...bench([
 ...[2,4,8].map(n=>['n'+n,n+' 核',{n}]),
 ['delay','指数退避',{delay:true}],
 ['storm','破坏 · 忙等重试',{delay:false},true]
],{delay:true,n:8},({bg,glass,rect,label,tag,path,glow,ripple,scan,meter,focus,title,caption,clamp,C,B,Y,W,R,M,L})=>{
 const runs=new Map([2,4,8].map(n=>[n,[contention(n,false),contention(n,true)]]))
 const colors={idle:M,lost:R,won:Y,drop:C}
 const status={idle:'总线空闲',won:'获得锁',drop:'释放锁',lost:'TAS 失败'}
 function paint(t,lab,less,state){
  const delay=lab?state.delay:t>=9,n=lab?state.n:8
  const u=lab?t:delay?t-9:t,clock=clamp(u/(lab?15.6:8.5))*64
  const all=runs.get(n),run=all[+delay],index=Math.min(63,Math.floor(clock))
  const {id,action,before,owner,wins}=run[index],p=less?1:clock-index
  const arrived=p>=.78,used=index+Number(arrived)
  const holder=arrived?owner:before.active,col=colors[action]
  const busy=before.req.filter(Boolean).length
  const actionStr=(id<0?'':'C'+id+'  ')+status[action]
  const tone=delay?C:R
  bg(400,170,tone)
  title(n+' 核 TAS   /   '+(delay?'指数退避':'每拍重试'),'第 '+(index+1)+' / 64 拍   ·   轮转仲裁',tone)
  const step=742/n
  const x=i=>29+step*(i+.5)
  const rail=185
  rect(31,rail-3,738,6,L,3)
  for(let i=0;i<n;i++){
   const active=i===id,held=holder===i,b=before.req[i],wait=before.time[i]
   const c=active?col:held?C:b?Y:M,X=x(i)
   const labelState=active?(action==='drop'?'释放':action==='won'?'得锁':'失败'):
    held?(b?'待解锁':'锁内'):b?'排队':'等 '+wait
   const w=Math.min(134,step-8)
   glass(X-w/2,56,w,101,c,active?.96:held?.85:.38,12)
   label('C'+i,X,77,c,17)
   label(labelState,X,106,held||active?W:c,16)
   label('完成 '+(arrived?wins:before.wins)[i],X,135,M,14)
   path(X,158,X,rail,c,active?p/.26:-1)
   if(active){
    path(X,rail,400,rail,c,(p-.26)/.33)
    path(400,rail,400,205,c,(p-.59)/.19)
    ripple(400,219,c,(p-.78)*4)
   }
  }
  if(!delay)scan(u-.62,lab,less)
  label('总线请求  '+busy+' / '+n,26,222,busy>3?R:W,17,'left')
  tag(400,222,206,holder===-1?'锁空闲':'持有者   C'+holder,holder===-1?B:C,18)
  label(actionStr,774,222,col,17,'right')
  const data=used?run[used-1]:{failed:0,done:0}
  for(let i=0;i<64;i++){
   const c=i<used?colors[run[i].action]:L
   rect(24+i*11.8,250,9.9,17,c,2)
  }
  label('红 · 失败 '+data.failed,24,292,R,15,'left')
  label('金 · 拿锁     青 · 解锁 '+data.done+'     灰 · 空闲',400,292,W,15)
  label('已执行 '+used+' 拍',774,292,M,15,'right')
  for(const i of cores){
   const x=23+i*388,hot=+delay===i,c=hot?tone:M
   const frame=all[i][63]
   glass(x,310,365,59,c,hot?.9:.32,11)
   label((i?'退避':'忙等')+' 64 拍',x+13,329,c,16,'left')
   label('解锁 '+frame.done+' 次  /  失败 '+frame.failed+' 次',x+349,329,hot?W:M,15,'right')
   meter(x+13,348,338,frame.done/13,c,6)
   if(hot&&u>7.8&&!lab)focus(x+182,339,368,61,clamp((u-7.8)*2),c)
  }
  return caption(delay?
   (used===64?'退避减少重复请求。收益取决于竞争程度，不能保证每核等待一样久。':
    '失败后在 8、16、32 拍的窗口内错开重试，给解锁留出机会。'):
   '每拍只受理一笔事务。不断失败的 TAS 与解锁共享总线，持锁者也要排队。',tone)
 }
 return {length:16,marks:series(65,i=>i===64?16:(i*15.6/64)),paint}
}))

// Two single-writer addresses. A read of 0 must precede the only store of 1.
// Program-order W→R edges close a cycle exactly for forbidden SC 0 / 0.
install('co_coh_vs_cons',...bench([
 ['weak','弱序',{mode:'weak',pair:'00'}],
 ['sc','顺序一致 SC',{mode:'sc',pair:'11'}],
 ['fence','两端 fence w,r',{mode:'fence',pair:'11'}],
 ['one','对照 · 一新一旧',{pair:'01'}],
 ['zeros','破坏 · 强塞双零',s=>({mode:s.mode==='weak'?'sc':s.mode,pair:'00'}),true],
 ['stale','破坏 · 同址读倒退',{pair:'xx'},true]
],{mode:'weak',pair:'00'},({g,title,caption,bg,path,ripple,label,rect,stroke,ring,tag,scan,focus,glass,clamp,C,Y,R,B,W,M})=>{
 const names={weak:'弱序 RVWMO',sc:'顺序一致 SC',fence:'双端 fence w,r'}
 // Trace the dependency arrows without adding ordering edges to the weak example.
 function arrow(x,y,X,Y,c,f){
  path(x,y,X,Y,c,f)
  const angle=Math.atan2(Y-y,X-x)
  g.save();g.translate(X,Y);g.rotate(angle)
  g.beginPath();g.moveTo(-10,-5);g.lineTo(0,0);g.lineTo(-10,5);stroke(c,2);g.restore()
 }
 function regression(t,mode,lab,less){
  const steps=['X 初始为 0','核 0 写 1','核 1 读 1','核 1 又读 0']
  const index=Math.min(3,Math.floor(t/2)),phase=t/2-index
  const broken=t>=6
  bg(broken?680:122+index*186,183,broken?R:B)
  title('同址检验   /   唯一一次改写',names[mode],B)
  label('两次读都访问 X。两次读之间，没有任何写 0 的操作。',400,84,W,17)
  for(let i=0;i<4;i++){
   const x=118+188*i,cur=index===i,c=i>index?M:i===3?R:i===1?Y:C
   if(i)arrow(x-110,178,x-78,178,c,cur?phase*2:-1)
   glass(x-77,128,154,100,c,cur?.94:.5)
   label(steps[i],x,152,c,17)
   label([0,1,1,0][i],x,198,c,28)
   if(cur)ripple(x,196,c,(phase-.4)*2)
  }
  if(broken){
   focus(682,178,162,108,1-clamp(t-6.35),R)
   scan(t-6,lab,less)
  }
  tag(400,286,388,broken?'同址次序矛盾   ·   三种模型都拒绝':'核 1 的观察不能倒退',broken?R:C)
  label('此处另做一次实验，只看地址 X，Y 没有参与。',400,343,M,16)
  return caption(broken?'先读到唯一的新写入，再读回初值，违背单地址一致性。':
   '同一核连续读同一地址，假定普通对齐访问，且没有第三次写入。',broken?R:C)
 }
 function paint(t,lab,less,state){
  const mode=lab?state.mode:t<9?'weak':t<12?'sc':'fence'
  const pair=lab?state.pair:t<12?'00':'11'
  if(pair==='xx')return regression(t,mode,lab,less)
  const ordered=mode!=='weak',cycle=ordered&&pair==='00'
  const u=lab?t:t<9?t:t<12?t-9+6:t-12
  const okTime=lab?6:t<12?6:3
  const show=u>=okTime
  const left=+pair[1],right=+pair[0],tone=cycle&&show?R:ordered?C:Y
  bg(400,185,tone)
  title('Coherence  /  Consistency',names[mode],tone)
  const visible=ordered&&!cycle?u>=1.5:u>=3
  const pts=[[267,117],[533,117],[533,248],[267,248]]
  const ops=['A   写 X = 1','B   读 Y = '+(visible?right:'?'),'C   写 Y = 1','D   读 X = '+(visible?left:'?')]
  for(let j=0;j<2;j++){
   const top=!j,x=top?267:533,X=top?533:267,y=top?117:248
   const c=ordered?cycle?R:C:M
   label('核 '+j+'   /   程序次序',400,top?69:296,W,16)
   if(ordered)arrow(x+(top?78:-78),y,X+(top?-78:78),y,c,cycle?(u-6)*1.15-j*1.5:(u-.35)*.86)
   else{
    g.save();g.setLineDash([4,6]);g.beginPath()
    g.moveTo(345,y);g.lineTo(455,y);stroke(M,1.2);g.restore()
   }
   label(mode==='fence'?'fence w,r':ordered?'保序':'可放宽',400,y+(top?-20:21),c,15)
   const v=j?right:left,color=j?Y:B
   const Xcol=j?533:267,src=(j?1-v:v)?142:223
   const lit=visible?color:M
   if(visible)arrow(Xcol,src,Xcol,365-src,cycle?R:color,cycle?(u-6)*1.15-(j?.75:2.25):(u-(ordered?1.5:3))*.85-j*.45)
   const col=j?702:98
   glass(col-74,127,148,111,lit,visible?.84:.38)
   label((j?'Y':'X')+'   同址顺序',col,151,lit,15)
   const order=j?(right?'C → B':'B → C'):(left?'A → D':'D → A')
   label(visible?order:'待判定',col,184,lit,20)
   label(visible?'单独成立':'初始为 0',col,216,visible?C:M,15)
  }
  pts.forEach(([x,y],i)=>{
   const c=i===0||i===3?B:Y
   glass(x-76,y-24,152,48,c,.83,10)
   label(ops[i],x,y,c,17)
   if(i%2&&visible)ripple(x,y,c,(u-(ordered&&!cycle?1.5:3))*.9)
  })
  const verdict=cycle?'闭环':ordered?'可排序':'跨址放宽'
  label(visible?verdict:'X = Y = 0',400,183,tone,18)
  const order=pair==='00'?'B → C → D → A':pair==='01'?'A → B → C → D':'A → C → B → D'
  const witness=cycle?'A → B → C → D → A   /   出现环':order+'   /   一种可行顺序'
  tag(400,344,527,show?witness:visible?'分别检查 X 与 Y 的读写关系':'初始 X、Y 都为 0，仅各写一次 1',tone,17)
  if(cycle&&show)scan(u-6,lab,less)
  if(!show&&visible&&u<5.8)focus(right?702:98,183,156,119,1-clamp(u-4.5),right?Y:B)
  return caption(!visible?'上排核 0 写 X 再读 Y，下排核 1 写 Y 再读 X。横向只约束本核。':
   !show?'读到初值，读要排在该地址的写之前。读到新值则相反。':
   cycle?'加入两条写后读约束就形成环。两个 0 无法同时出现在这种模型下。':
   !ordered&&pair==='00'?'同址约束均满足。缺少两条跨地址保序边时，双零可以成立。':
   '图中没有环。按下方次序排列各次访存，就能得到对应读数。',tone)
 }
 return {paint,marks:[0,1.5,3,4.5,6,7.5,9]}
}))

// Eight dependent cache misses. One remote access includes both link trips.
// The constants isolate locality; no contention or overlapping misses here.
install('co_smp_vs_numa',...bench([
 ['uma','SMP / UMA',{numa:false}],
 ['numa','NUMA',{numa:true}],
 ['near','就近放置',{numa:true,count:0}],
 ['minus','远端 −1',s=>({numa:true,count:Math.max(0,s.count-1)})],
 ['plus','远端 +1',s=>({numa:true,count:Math.min(8,s.count+1)})],
 ['far','破坏 · 全部跨路',{numa:true,count:8},true]
],{numa:true,count:4},({title,bg,glass,label,tag,scan,rect,path,ring,glow,ripple,caption,meter,clamp,focus,C,B,W,R,Y,M,L})=>{
 // Interleave remote references rather than permanently clustering them.
 function plan(numa,n){
  let ns=0
  const rows=series(8,i=>{
   const remote=numa&&Math.floor(n*(i+1)/8)>Math.floor(n*i/8)
   const cost=!numa?80:remote?140:60,start=ns
   ns+=cost
   return {i,remote,cost,start,end:ns}
  })
  return {rows,ns}
 }
 const local=series(9,n=>plan(true,n)),bus=plan(false,0)
 function paint(t,lab,less,s){
  const uma=lab?!s.numa:t<6
  const n=uma?0:lab?s.count:t>=12&&t<15?8:0
  const {rows,ns}=uma?bus:local[n]
  const u=lab?t:t<6?t:t<12?t-6:t<15?t-12:t-15
  const nsNow=Math.min(ns,lab?u*125:ns*u/(t<12?5.6:2.72))
  const completed=rows.filter(row=>row.end<=nsNow).length
  const {i,remote,start,cost}=rows[Math.min(7,completed)]
  const q=less?1:(nsNow-start)/cost
  const far=n===8,c=uma?B:far?R:remote?Y:C
  bg(uma?400:remote?612:188,180,c)
  title(uma?'SMP   /   均匀访问总线':'NUMA   /   双路共享地址空间',
   '串行读取   '+completed+' / 8     ·    '+Math.floor(nsNow)+' ns',c)
  function endpoint(x,y,str,tone,w=144){
   glass(x-w/2,y-22,w,44,tone,.84,10)
   label(str,x,y,tone,17)
  }
  if(uma){
   const y=145
   rect(62,y-4,676,8,L,4)
   for(let j=0;j<4;j++){
    const x=112+192*j
    const active=i%4===j
    endpoint(x,82,'核心 '+j,active?B:M)
    path(x,104,x,y,active?B:M,active?q/.14:-1)
    ring(x,y,6,active?B:M)
   }
   const src=112+192*(i%4)
   path(src,y,400,y,B,(q-.14)/.21)
   path(400,y,400,204,B,(q-.35)/.15)
   path(400,204,400,y,C,(q-.5)/.15)
   path(400,y,src,y,C,(q-.65)/.21)
   path(src,y,src,104,C,(q-.86)/.14)
   label('共享总线',109,179,M,15)
   endpoint(400,226,'共享主存   ·   80 ns',B,283)
   label('各核轮流访问',681,218,W,16)
   label('不计排队',681,240,M,15)
  }else{
   const src=194,dst=606
   for(let j=0;j<2;j++){
    const x=j?dst:src
    const col=j?remote?c:B:C
    glass(x-166,54,332,205,col,!j||remote?.82:.32)
    label('节点 '+j,x-146,78,col,16,'left')
    label(j?'远端':'发起端',x+142,78,col,16,'right')
    endpoint(x,116,j?'内存控制器 1':'核心 0',col,185)
    endpoint(x,218,j?'内存 1':'内存 0',col,200)
    const selected=j===+remote
    path(x-19,138,x-19,196,col,selected?remote?(q-.28)/.22:q/.5:-1)
    path(x+19,196,x+19,138,col,selected?remote?(q-.5)/.22:(q-.5)/.5:-1)
    if(selected&&!less)ripple(x,218,col,(q-.5)*2)
    label(j?'140 ns':'60 ns',x+88,168,selected?c:M,15)
   }
   path(287,105,513,105,remote?c:M,remote?q/.28:-1)
   path(513,127,287,127,remote?c:M,remote?(q-.72)/.28:-1)
   label('跨路互联',400,80,remote?c:M,15)
   if(remote)glow(400,116,56,c,.28)
   if(far)scan(u-.24,lab,less)
   if(!lab&&u<.8)focus(remote?606:194,156,340,213,1-clamp(u*1.25),c)
  }
  let left=20
  rows.forEach((row,j)=>{
   const width=row.cost*.53,tone=uma?B:row.remote?far?R:Y:C
   rect(left,283,width-3,28,L,5)
   const part=clamp((nsNow-row.start)/row.cost)
   if(part>0)rect(left,283,(width-3)*part,28,tone+'64',4)
   label(row.remote?'远':uma?'M':'近',left+(width-3)/2,297,j<=i?W:M,14)
   left+=width
  })
  label('时间轴  /  ns',774,295,M,15,'right')
  label(uma?'8 × 80':(8-n)+' × 60 + '+n+' × 140',22,345,W,18,'left')
  tag(395,345,204,'合计 '+ns+' ns',c,18)
  label('平均 '+ns/8+' ns / 次',776,345,W,17,'right')
  return caption(uma?'四核轮流访问同一主存，各次延迟相同。这里假设没有总线排队。':
   far?'所有请求都要跨路。远端的 140 ns 已包含互联往返时间。':
   n?'每把一次远端读改为本地读，就在本例中省下 80 ns。':
   '把数据放在请求核心所在节点，八次访问都不必经过跨路互联。',c)
 }
 return {length:9,paint,marks:[0,1,2,3,4,5,6,7,8,9]}
}))
})()
