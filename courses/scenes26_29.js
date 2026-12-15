// The reader supplies the 18-second playhead and requestAnimationFrame.
// Render directly from time so that seeking never duplicates a delivery.
const button=(id,text,bad=false)=>`<button data-act="${id}" class="${bad?'nFault':''}">${text}</button>`
const menu=(...a)=>'<label>模式<select data-key="mode">'+a.map((s,i)=>`<option value="${i}">${s}</option>`).join('')+'</select></label>'
const slider=k=>`<label>${k}<input data-key="${k}" min="1" max="5" type="range"></label>`
function install(name,html,defaults,build){
 function factory(root,k){
  const {C,Y,R,W,M,L,glass,rect,label,mix,ease,spring,focus,path,ripple,alarm,clamp}=k
  let o,seek,clock
  const fields=[...root.querySelectorAll('[data-key]')]
  function sync(){
   fields.forEach(e=>e.value=o[e.dataset.key])
   root.querySelectorAll('[data-act^="r:"]').forEach(e=>e.setAttribute('aria-pressed',String(o.read.includes(+e.dataset.act.slice(2)))))
  }
  function reset(){o=structuredClone(defaults);sync()}
  function panel(x,y,w,h,title,c=C){
   glass(x,y,w,h,c,.7);label(title,x+w/2,y+23,c,17);rect(x+12,y+43,w-24,1,L,0)
  }
  function fly(x,y,X,Z,u,c=C,text='',arc=-18){
   if(u<0||u>1.4)return
   path(x,y,X,Z,c,u,arc)
   if(text&&u<=1){
    const v=ease(u)
    label(text,mix(x,X,v),mix(y,Z,v)+arc*Math.sin(Math.PI*v)-16,W,16)
   }
  }
  const spec=build({...k,panel,fly})
  function bind(cue,get){
   seek=cue;clock=get
   function apply(key,val){
    if(val!==undefined)o[key]=val
    o.bad=key==='bad'
    const start=spec.change?.(o,key,clock())??0
    sync();seek(start)
   }
   for(const el of fields)el.oninput=()=>{
    if(el.value!==''&&el.validity.valid)apply(el.dataset.key,+el.value)
   }
   for(const b of root.querySelectorAll('[data-act]'))b.onclick=()=>apply(b.dataset.act)
  }
  function draw(t,lab,less){
   const v=lab?t: t/3
   const time=less&&v>0?Math.ceil(v*2)/2:v
   const n=Math.min(5,Math.floor(time)),u=clamp(time-n)
   k.bg(400,185,C)
   const [msg,bad,area]=spec.paint(time,lab?o:null,n,u)
   const c=bad?R:C
   if(area)focus(...area,.84*Math.sin(u*Math.PI),c)
   if(bad)alarm(u*1.1)
   rect(18,380,764,44,bad?'#491828':'#0c1d31')
   label(msg,400,402,c,16)
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  reset()
  return {draw,bind,reset,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1,2,3,4,5,6]}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

install('nfs_vs_afs',menu('NFS','AFS')+button('read','写回并重新打开')+button('bad','未过期立即读',true),{mode:0},
 ({panel,chip,label,fly,C,Y,R,W})=>({
 change(o,key){if(key==='bad')o.mode=0},
 paint(t,o){
  const afs=o?o.mode===1:t>=3,v=o?t/2:afs?t-3:t
  const stale=!afs&&v>=1&&v<2.65
  const changed=v>=.7,invalid=afs&&v>=1.75&&v<2.65
  label(afs?'AFS   /   Close-to-Open':'NFS   /   属性核对',400,27,W,21)
  panel(272,55,256,106,'文件服务器')
  chip(400,126,changed?'v2':'v1',C,108)
  for(const i of [0,1]){
   const x=155+i*490,c=i&&stale?R:i&&invalid?Y:C
   panel(x-122,224,244,136,'客户端 '+(i?'B':'A')+' · 本地缓存',c)
   chip(x,296,i?(invalid?'失效':v>=2.65?'v2':'v1'):'v2',c)
   label(i?(v>=2.65?'新版已到达':afs?'回调登记':'属性缓存'):changed?'已写回':'本地编辑',x,339,c,15)
  }
  fly(155,224,333,160,v/.7,C,afs?'close':'write')
  if(afs)fly(475,160,645,224,(v-1)/.75,Y,'Callback')
  else fly(645,224,475,160,(v-1.85)/.4,Y,'核对属性')
  fly(475,160,645,224,(v-2.25)/.4,C,'v2')
  return [stale?'服务器已更新 · B 命中旧版本 v1':invalid?'回调只撤销旧副本，下次打开再取数据':v>=2.65?'B 已取得 v2':changed?'服务器已收到 v2':'A 修改本地副本',stale,[645,292,244,136]]
 }
}))

install('net_encap',button('run','正常转发')+button('bad','TTL 仅剩 1',true),{},
 ({label,glass,rect,fly,chip,C,B,Y,W,R,M,spring})=>({
 paint(time,o){
  const t=o?.bad?Math.min(time,4):time,hop=Math.max(0,Math.min(2,Math.floor(t)-3)),bad=o?.bad&&t>=4
  const mac=['A → R1 入','R1 出 → R2 入','R2 出 → B'][bad?0:hop]
  label('应用数据   /   逐层封装',400,29,W,19)
  ;['READ  /team/a','TCP   50120 → 2049','IPv4   目的 169.229.60.83','Ethernet   '+mac].forEach((s,i)=>{
   const c=[C,B,Y,W][i],y=56+i*50
   if(t<i)return
   const w=(250+i*130)*spring(Math.min(1,(t-i)*2+.35))
   glass(400-w/2,y,w,41,c,.8);label(s,400,y+20,c,17)
  })
  const x=[83,295,505,717]
  x.forEach((v,i)=>{
   if(i<3)rect(v+44,305,121,2,M,0)
   chip(v,305,['A','R1','R2','B'][i],bad&&i===1?R:C,83)
  })
  if(t>=3&&!bad)fly(x[hop]+43,305,x[hop+1]-43,305,(t-3-hop)*1.24,Y,'帧')
  label(t<3?'物理层将帧编码成比特信号':'TTL = '+(o?.bad?bad?0:1:64-hop),400,353,W)
  return [bad?'R1 扣减 TTL 后为零，停止转发':t<3?'每加一层头部，上一层整体成为载荷':'本跳 MAC   '+mac+'     /     目标 IP 不变',bad]
 }
}))

install('tcp_window',menu('滑动窗口','停等')+button('ok','无丢包')+button('bad','半路丢弃 2 号包！',true),{mode:0},
 ({panel,rect,label,fly,glass,focus,C,M,R,W,Y,B,clamp,spring})=>({
 paint(t,o){
  const stop=o?.mode===1,loss=!o||o.bad
  const events=[]
  for(let i=1;i<=5;i++){
   const send=!stop&&!loss?(i-1)*.24:stop?(i-1)*1.05+(loss&&i>2 ? .8 : 0):[0,.36,1.55,2.27,3.04][i-1]
   events.push({id:i,send,lost:i===2&&loss})
  }
  if(loss)events.push({id:2,send:stop?1.85:4.16})
  const duration=stop ? .49 : .52
  const arrived=new Set()
  let ack=1,base=1,dup=0
  panel(18,24,764,105,stop?'停等   /   窗口 1':'滑动窗口   /   窗口 5')
  panel(18,252,764,113,'接收端   /   乱序暂存与连续交付')
  label('DATA  →',84,163,C,15);label('←  ACK',84,222,Y,15)
  rect(155,163,550,1,M,0);rect(155,222,550,1,M,0)
  for(const e of events.sort((a,b)=>a.send-b.send)){
   const dt=(t-e.send)/duration
   if(e.lost){
    if(dt>=0&&dt<.5)fly(155,163,705,163,dt,R,'2',0)
    if(dt>=.5&&dt<1.6)label('× 2',430,155,R,23)
    continue
   }
   if(dt<1)fly(155,163,705,163,dt,C,''+e.id,0)
   if(dt<1)continue
   arrived.add(e.id)
   while(arrived.has(ack))ack++
   fly(705,222,155,222,dt-1,Y,'ACK='+ack,0)
   if(dt>=2){if(base===ack)dup++;base=ack}
  }
  for(let i=1;i<=6;i++){
   const x=62+i*76
   for(const row of [0,1]){
    const y=row?317:91
    const c=row?i<ack?C:arrived.has(i)?Y:M:i<base?C:i<base+(stop?1:5)?B:M
    glass(x-28,y-18,56,36,c,.82)
    label(String(i),x,y,c,18)
   }
  }
  label('起点 '+base,652,92,W)
  label('ACK='+ack,652,317,Y)
  const fault=loss&&base<6&&t>=(stop?1.3:.62)&&ack<=2
  return [base===6?'ACK=6 已返回，窗口滑到 6，五段均已交付':fault?stop?'停等没有后续段，等待超时补发 2':'重复 ACK=2 × '+dup+(dup===3?'   快速重传 2':'   缺口挡住交付'):'已连续接收 '+(ack-1)+' 段   /   发送端已确认 '+(base-1)+' 段',fault,[62+76*base,91,64,44]]
 }
}))

install('tcp_congestion',button('run','开启 AIMD')+button('bad','关掉拥塞控制疯狂发包',true),{},
 ({g,rect,label,stroke,glow,ripple,C,R,Y,W,M,L,mix})=>({
 paint(t,o){
  const off=o?.bad,x=t*3,i=Math.floor(x),v=x-i
  let w=1,limit=8,drops=0,good=0
  const points=[]
  for(let j=0;j<=19;j++){
   const loss=Math.max(0,w-11)
   points.push([w,limit,loss])
   if(j<=i){drops+=loss;good+=Math.min(w,Math.max(0,11-loss))}
   if(off)w=Math.min(48,w*2)
   else if(loss){limit=Math.floor(w/2);w=limit}
   else w=w<limit?w*2:w+1
  }
  const [cur,th,lost]=points[i],scale=off?5:19,c=lost?R:C
  label('cwnd / MSS',97,30,W)
  label('门限 '+(off?'关闭':th)+'   ·   窗口 '+cur+'   ·   累计丢段 '+drops,480,30,c)
  for(const n of [0,4,8,12]){
   const y=315-n*scale
   rect(60,y,525,1,L,0);label(n+'',34,y,M,14)
  }
  if(!off)rect(60,315-th*scale,525,1,Y,0)
  const X=60+x*29,Z=315-mix(cur,points[i+1][0],v)*scale
  g.beginPath()
  for(let j=0;j<=i;j++)g.lineTo(60+j*29,315-points[j][0]*scale)
  g.lineTo(X,Z);stroke(c,2.4);glow(X,Z,25,c,.7);rect(X-4,Z-4,8,8,W,4)
  if(lost)ripple(X,Z,R,v)
  label('RTT   '+i,316,346,M)
  label('瓶颈队列',687,72,c)
  for(let j=0;j<11;j++)rect(635,293-j*19,104,14,j<cur?c:L,3)
  label('有效段 '+good,687,340,W,16)
  return [off&&lost?'队列溢出 · 重传挤占出口，有效吞吐趋零（简化模型）':lost?'三次重复确认 · 恢复后窗口减半':cur<th?'慢启动 · 每轮近似翻倍':'拥塞避免 · 每轮增加一段',!!lost]
 }
}))

// Ephemeral signing key, fixed lesson payloads, no external data.
const proofs=[]
async function prepare(){
 const api=globalThis.crypto.subtle,enc=new TextEncoder()
 const pair=await api.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify'])
 const alg={name:'ECDSA',hash:'SHA-256'}
 const sig=await api.sign(alg,pair.privateKey,enc.encode('score=80'))
 for(const text of ['score=80','score=81']){
  const b=enc.encode(text)
  const bytes=new Uint8Array(await api.digest('SHA-256',b))
  proofs.push({text,hash:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),ok:await api.verify(alg,pair.publicKey,sig,b)})
 }
}
prepare().catch(()=>{proofs.failed=true})
install('crypto_verify',button('run','验证原文')+button('bad','中途改动 1 个字符',true),{},
 ({panel,chip,label,rect,fly,C,R,W,M,Y})=>({
 paint(t,o){
  const changed=o?.bad&&t>=3.5,proof=proofs[+!!changed]
  const bad=t>=5&&proof&&!proof.ok
  label('SHA-256   /   ECDSA P-256',400,32,W,20)
  for(let i=0;i<2;i++){
   const x=165+i*470,c=i&&bad?R:C,z=i?proof:proofs[0]
   panel(x-140,70,280,265,i?'接收者 · 公钥':'发送者 · 私钥',c)
   if(i&&t<4)continue
   chip(x,153,z?.text||'…',c)
   if(z&&t>=1){
    label(z.hash.slice(0,16)+'…',x,203,c,17)
    for(let j=0;j<32;j++)rect(x-110+j*7,229,5,20,parseInt(z.hash[j],16)&1?c:M+'40',1)
   }
   label(i?t<5?'重算摘要':bad?'验签失败':z?.ok?'验签通过':'等待结果':t>=2?'签名完成':'原始消息',x,293,c)
  }
  if(t>=2)label('原签名',400,244,Y,16)
  fly(305,170,495,170,t-3,changed?R:C,changed?'81':'80')
  return [!proof?proofs.failed?'浏览器未提供可用的 Web Crypto':'准备临时密钥':bad?'数据已被篡改 · 新消息无法通过原签名':t>=5?'签名有效 · 显示摘要前缀，验证使用完整消息':'私钥留在发送端，正文与签名一起传输',bad,[t<3?165:635,202,280,265]]
 }
}))

const dist=(a,b)=>(b-a+64)%64
function lookup(key,joined,fast){
 const ids=[4,8,15,20,32,35,44,...(joined?[50]:[]),58]
 const owner=x=>ids.find(n=>n>=x%64)??4
 const fingers=n=>[1,2,4,8,16,32].map(d=>owner(n+d))
 const route=[4]
 while(route.at(-1)!==owner(key)){
  const n=route.at(-1),next=owner(n+1)
  const jump=fast&&fingers(n).reverse().find(z=>dist(n,z)>0&&dist(n,z)<=dist(n,key))
  route.push(jump||next)
 }
 return {ids,route,fingers}
}
install('chord_ring',menu('后继逐跳','Finger Table')+'<label>Key <input data-key="key" type="number" min="0" max="63"></label>'+
 button('find','查询')+button('join','新节点 50 加入环')+button('bad','远跳表失效',true),
 {mode:0,key:37,joined:false},
 ({g,label,chip,path,ring,rect,glow,stroke,C,R,W,Y,M,B,clamp,spring,fly})=>{
 const pos=(n,r=134)=>[218+r*Math.sin(n*Math.PI/32),196-r*Math.cos(n*Math.PI/32)]
 return {change(o,key){o.join=key==='join';if(o.join)o.joined=true},
 paint(t,o){
  const key=o?.key??37,join=o?.join,added=o?.joined&&(!join||t>=1)
  const fast=o?o.mode&&!o.bad:t>=3
  const {ids,route,fingers}=lookup(key,added,fast)
  const v=clamp(o?join?(t-3)/3:t/6:t<3?t/3:(t-3)/3)*(route.length-1)
  const i=Math.floor(v),here=route[i]
  ring(218,196,134,M,1)
  for(let j=0;j<64;j++)rect(...pos(j),2,2,M,1)
  if(join){
   g.beginPath();g.arc(218,196,134,44*Math.PI/32-Math.PI/2,50*Math.PI/32-Math.PI/2);stroke(Y,5)
   for(let j=0;j<6;j++)fly(...pos(58),...pos(50),t-1-j*.16,Y,''+(45+j),j*7)
  }
  for(let j=0;j<route.length-1&&j<=i;j++)path(...pos(route[j]),...pos(route[j+1]),C,j===i?(v-i)*1.2:-1,fast?-12:0)
  for(const n of ids){
   const [x,y]=pos(n),c=n===here?C:n===50?Y:W
   if(n===here)glow(x,y,30,C,.65)
   rect(x-5,y-5,10,10,c,5);label(''+n,...pos(n,160),c,16)
  }
  ring(...pos(key,116),6,Y,3)
  label('K '+key,218,196,Y,19)
  label(fast?'Finger Table · O(log N)':'后继 · O(N)',585,48,W,20)
  chip(585,102,'当前 '+here+'   /   '+i+' 跳',C,245)
  fingers(here).forEach((z,j)=>label('+'+(1<<j)+'  →  '+z,585,153+29*j,fast?C:M,17))
  label(join?'58 → 50   ·   (44, 50]':'负责节点  '+route.at(-1),585,346,Y)
  return [join?'只有键 45 至 50 从节点 58 迁往 50':o?.bad?'远跳不可用，依靠后继链仍能抵达':'Key '+key+'   /   '+route.join(' → '),o?.bad]
 }}
})

install('quorum_rw',slider('W')+slider('R')+[1,2,3,4,5].map(n=>button('r:'+n,'读 '+n)).join('')+
 button('run','写入再读取')+button('bad','W=2，R=2 · 错开',true),
 {W:3,R:3,read:[3,4,5]},
 ({label,glass,chip,fly,rect,C,Y,W,M,R})=>({
 change(o,key){
  if(key==='bad'){o.W=o.R=2;o.read=[4,5]}
  if(key==='R')o.read=[5,4,3,2,1].slice(0,o.R)
  if(key.startsWith('r:')){
   const i=+key.slice(2)
   if(!o.read.includes(i))o.read=[...o.read.slice(1),i]
   else o.read=o.read.filter(x=>x!==i).concat(i)
  }
 },
 paint(t,o){
  const demo=!o&&t>=4,w=o?.W??(demo?2:3),read=o?.read??(demo?[4,5]:[3,4,5])
  const v=o?t:demo?(t-4)*3:t*1.5
  const hit=read.some(n=>n<=w),bad=v>=4.8&&!hit
  label('N = 5     W = '+w+'     R = '+read.length+'     最少交集 '+Math.max(0,w+read.length-5),400,32,W)
  chip(400,85,'写入 v2',C,162)
  for(let i=1;i<=5;i++){
   const x=400+(i-3)*147,newer=i<=w&&v>=2.15,sel=read.includes(i)&&v>=3
   const c=sel?newer?C:Y:M
   glass(x-62,156,124,112,c,.88)
   label('节点 '+i,x,180,c,16)
   label(newer?'v2':'v1',x,215,newer?C:W,24)
   label((newer?'写 ':'')+(sel?'读':''),x,246,c,15)
   if(i<=w)fly(400,105,x,156,(v-.9)/1.25,C)
   if(sel)fly(x,268,400,312,(v-3.55)/1.25,newer?C:Y)
  }
  chip(400,335,v<4.8?'读集合 '+read.join(' '):hit?'取最大版本 v2':'旧值 v1',bad?R:C,290)
  return [bad?'读写集合错开 · 读到过期旧值 v1':v<3?'等待写确认 · 前 W 台更新':'读取 '+read.join('、')+'   /   '+(hit?'交集非空':'未命中写集合'),bad]
 }
}))

install('mapreduce_spark',menu('MapReduce','Spark RDD')+button('run','执行词频统计')+button('bad','中途杀死 2 号 Worker！',true),{mode:0},
 ({panel,label,glass,chip,fly,focus,C,Y,W,M,R,B})=>({
 paint(t,o){
  const spark=o?o.mode===1:t>=4,fail=o?o.bad:t>=4
  const v=o?t:t>=4?2+2*(t-4):t*1.5
  const dead=fail&&v>=2&&v<3.6
  label(spark?'Spark   /   RDD 血缘':'MapReduce   /   本地中间文件',400,30,W,20)
  for(const [i,s] of ['输入分片','Map · Worker','Shuffle','Reduce'].entries())label(s,[114,337,525,684][i],79,M,16)
  for(let j=0;j<3;j++){
   const y=139+j*91,down=j===1&&dead
   const counts=[[1,1],[2,0],[0,1]][j]
   glass(21,y-32,186,64,B)
   label(['the quick brown fox','the fox ate the mouse','how now brown cow'][j],114,y,W,14)
   fly(207,y,253,y,v,C)
   glass(253,y-32,166,64,down?R:C,.85)
   label(down?'× W2':fail&&j===1&&v>=3.6?'备用 · 分区 2':'W'+(j+1),336,y-12,down?R:W,16)
   if(v>=1&&!down){
    label('the ×'+counts[0],298,y+12,C,14)
    label('brown ×'+counts[1],374,y+12,Y,14)
   }
   if(down)fly(114,y,336,y,(v-2.5)/1.1,Y,spark?'血缘重算':'重跑 Map',-39)
   for(let m=0;m<2;m++)for(let l=0;l<counts[m];l++){
    const start=fail?3.65:2
    fly(419,y,601,178+105*m,(v-start-j*.13-l*.22)/(fail?1:1.9),m?Y:C,'1',l*35-15)
   }
  }
  for(let i=0;i<2;i++)chip(684,178+105*i,(i?'brown':'the')+'  '+(v>=5.25?(i?2:3):'…'),i?Y:C,163)
  return [dead?spark?'W2 缓存丢失 · 只沿第二条血缘重建':'W2 本地文件消失 · 重新执行第二份 Map':v>=5.25?'归约完成   the = 3    brown = 2':v<2?'三份输入并行映射，只跟踪两个词':'按键洗牌 · 相同单词汇入同一归约器',dead,dead?[336,230,166,64]:null]
 }
}))
