(()=>{
const btn=(k,t,f=false)=>'<button data-do="'+k+'" class="'+(f?'nFault':'')+'">'+t+'</button>'
const controls=(...a)=>a.map(x=>btn(...x)).join('')
const field=(k,t,min,max,step=1,type='range')=>'<label>'+t+' <input data-field="'+k+'" type="'+type+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
const G='#68efb3'
function install(name,html,init,act,paint){
 function factory(root,k){
  const {g,bg,rect,label,glass,focus,spring,alarm,path,ripple,shakeAt,C,M,W,R}=k
  const fields=[...root.querySelectorAll('[data-field]')]
  let o
  function sync(){for(const el of fields)el.value=o[el.dataset.field]}
  function reset(){o={...init};sync()}
  reset()
  function bind(cue,get){
   function change(key,val){
    if(val!==undefined)o[key]=val
    act(o,key,get());sync();cue(0)
   }
   for(const el of fields){
    el.oninput=()=>{if(el.value!==''&&el.validity.valid)change(el.dataset.field,+el.value)}
    el.onchange=sync
   }
   for(const b of root.querySelectorAll('[data-do]'))b.onclick=()=>change(b.dataset.do)
  }
  function draw(t,lab,less){
   const p=Math.min(5.99999,lab?t:t/3),i=Math.floor(p),u=p-i
   bg(110+p*100,195,C)
   function beam(x,y,X,Z,v,c=C,a=0){
    path(x,y,X,Z,c,v,a)
    ripple(X,Z,c,(v-.97)*2.8)
   }
   function card(x,y,w,title,val,c=C,v=-1){
    const live=v>=0&&v<1
    const dy=live&&!less?10*(1-spring(v*2)):0
    glass(x-w/2,y-32+dy,w,64,c,live?.96:.55)
    label(title,x,y-12+dy,M,15);label(String(val),x,y+12+dy,c,17)
    if(live)focus(x,y+dy,w+6,70,Math.sin(v*Math.PI)*.8,c)
   }
   function end(msg,bad=false,v=u){
    if(bad&&v>=0){
     alarm(v)
     if(!lab&&!less&&v<1){rect(v*800,0,3,440,R+'88',0);k.glow(v*800,190,200,R,.2)}
    }
    rect(16,381,768,45,'#102137')
    label(msg,400+(bad?shakeAt(v):0),404,bad?R:W,17)
    return msg
   }
   const msg=paint({...k,lab,o,p,i,u,t,card,beam,end,less})
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  return {draw,reset,bind,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1,2,3,4,5,6]}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

install('queue_explosion',field('load','利用率 u (%)',20,98)+field('cv','服务时长波动 C',0,3,.1)+controls(['one','单台'],['two','两独立队列'],['pool','合并双服务台 · C=1'],['rush','突发积压 98%',true]),
 {load:20,cv:1,mode:'one'},(o,k)=>{
 if(k==='rush')o.load=98
 if(['one','two','pool'].includes(k))o.mode=k
 if(k==='cv'&&o.mode==='pool')o.mode='two'
 if(o.mode==='pool')o.cv=1
},({o,lab,p,i,u,t,g,C,Y,R,W,M,L,label,glass,rect,card,beam,end,ease,mix,glow,stroke})=>{
 const levels=[20,75,90,98,80,80],a=(lab?o.load:mix(levels[Math.max(0,i-1)],levels[i],ease(u*1.6)))/100
 const mode=lab?o.mode:['one','one','one','one','two','pool'][i],pool=mode==='pool',two=mode!=='one',cv=lab?o.cv:1
 const wait=x=>20*(pool?x*x/(1-x*x):x/(1-x)*(1+cv)/2)
 const q=wait(a),rate=50*a*(two?2:1),n=rate*q/1000,hot=a>.850001,c=hot?R:C
 card(132,51,228,'利用率 u · C = '+cv,(100*a).toFixed(0)+' %',c,u)
 card(398,51,244,'平均等待 Tq',q.toFixed(1)+' ms',c)
 card(664,51,235,'平均排队 Lq',n.toFixed(2)+' 个',Y)
 glass(18,102,377,258,c);glass(409,102,373,258,C)
 label(pool?'合队 · 两台共享':two?'分队 · 随机均分':'单队 · 单台设备',206,129,W,18)
 const lane=(y,count)=>{
  const fill=Math.min(12,Math.ceil(count))
  for(let j=0;j<12;j++){
   const x=270-17*j
   rect(x,y-13,13,26,j<fill?c:L,4)
   if(j<fill&&hot)glow(x,y,22,R,.18)
  }
  for(let j=0;j<3;j++)beam(29,y,270-17*fill,y,((t*(.5+a)+j*.31)%1)*1.4,c,-8)
 }
 if(mode==='two'){lane(192,n/2);lane(263,n/2)}else lane(226,n)
 for(let j=0;j<(two?2:1);j++){
  const y=two?192+j*71:226
  beam(285,pool?226:y,327,y,t%1*1.4,c)
  kDisk(349,y,j)
 }
 function kDisk(x,y,j){glass(x-22,y-22,44,44,c);label('S'+(j+1),x,y,c,17)}
 label('λ '+rate.toFixed(1)+'/s · 每队最多示意 12 格',206,320,M,15)
 const X=x=>458+290*x,Z=x=>309-150*wait(x)/wait(.98)
 label('Tq (ms)  /  '+wait(.98).toFixed(0)+' ms 峰值',594,130,M,16)
 for(let j=0;j<4;j++)rect(456,159+50*j,292,1,L,0)
 for(let j=0;j<=4;j++)label(j*25+'%',X(j/4),333,M,13)
 for(let j=0;j<98;j++){
  g.beginPath();g.moveTo(X(j/100),Z(j/100));g.lineTo(X((j+1)/100),Z((j+1)/100));stroke(j>=85?R:C,3)
 }
 rect(X(a),Z(a),2,310-Z(a),c+'88',0);glow(X(a),Z(a),28,c,.65);rect(X(a)-5,Z(a)-5,10,10,W,5)
 return end((hot?'积压警报 · ':'')+'W = '+(q+20).toFixed(1)+' ms    /    L = λW = '+(rate*(q+20)/1000).toFixed(2)+'    /    '+(pool?'M/M/2':'每台 M/G/1'),hot,lab?p:u)
})

install('fs_layers',controls(['cold','冷启动'],['warm','内核目录 / inode 缓存'],['drop','缓存全部失效',true]),
 {mode:'cold'},(o,k)=>o.mode=k,({lab,o,p,i,u,card,label,beam,end,C,M,Y,W,R})=>{
 const warm=lab?o.mode==='warm':i===5,drop=lab&&o.mode==='drop'
 const z=warm?(lab?p:u*1.5):p
 const count=warm?Number(z>=.7):Math.min(5,Math.floor(z+.3))
 label('open("/home/a.txt")    →    read(fd, …)',400,32,W,21)
 const nodes=[['根目录块','home → 81'],['子目录 inode','#81 → 块 77'],['子目录块','a.txt → 42'],['文件 inode','#42 → 块 96'],['正文数据块','hello!']]
 const xy=[[120,132],[400,132],[680,132],[680,278],[400,278]]
 nodes.forEach(([h,v],j)=>{
  const [x,y]=xy[j],cached=warm&&j<4,a=warm?j===4?z:2:z-j,c=cached?G:a<0?M:j===4?Y:C
  card(x,y,196,h,v,c,a)
  label(cached?'缓存命中':a>=.7?'已读盘':'等待',x,y+49,c,15)
  if(j&&!warm){const [X,Z]=xy[j-1],dx=Math.sign(x-X)*99,dy=Math.sign(y-Z)*34
   beam(X+dx,Z+dy,x-dx,y-dy,a/.7,c)}
 })
 if(warm)beam(120,168,300,278,z/.7,G,20)
 card(120,278,194,'累计读盘',count+' 次',drop?R:Y)
 return end((warm?'目录与 inode 命中 · open 0 次':'根 inode 驻留 · open 4 次')+'    /    正文未缓存 · read 1 次',drop,p)
})

const nodeName=j=>'S'+(j+1)
function election(o,k,time){
 const prev=electState(o,time)
 if(k==='heal'&&o.mode==='split'){
  o.lead=prev.winner;o.term=prev.term;o.mode='heal';return
 }
 o.lead=prev.winner;o.term=prev.term;o.mode=k==='heal'?'normal':k
 const ids=[0,1,2,3,4].map(j=>(j+o.lead)%5)
 o.side=ids.slice(0,2)
 o.delays=ids.map(()=>150+Math.floor(Math.random()*151))
 o.order=ids.slice(k==='split'?2:1).sort((a,b)=>o.delays[a]-o.delays[b])
}
function electState(o,p){
 const vote=['kill','split'].includes(o.mode),won=vote&&p>=3.35
 return {winner:won?o.order[0]:o.lead,term:o.term+Number(won)}
}
install('raft_election',controls(['kill','⚡ 杀死当前 Leader',true],['split','恢复节点并制造网络脑裂（2 vs 3 分区）',true],['heal','愈合网络']),
 {mode:'normal',lead:0,term:3,side:[0,1],order:[1,2,3,4],delays:[260,155,247,286,199]},election,
 ({o,lab,p,i,u,t,label,beam,ring,glass,rect,glow,focus,end,C,Y,W,R,M,B})=>{
 const film=[
  ['normal',0,3,0],['kill',0,3,u*2],['kill',0,3,2+u*2],['normal',1,4,u],
  ['split',1,4,u*5],['heal',3,5,u*3]
 ]
 const [mode,lead,term,z]=lab?[o.mode,o.lead,o.term,p]:film[i]
 const side=lab?o.side:[1,2],delays=lab?o.delays:[262,155,247,174,269]
 const split=mode==='split',kill=mode==='kill',heal=mode==='heal',election=split||kill
 const order=lab?o.order:split?[3,0,4]:[1,2,3,4],candidate=order[0],voting=election&&z>=2,won=voting&&z>=3.35
 const leader=won?candidate:lead,old=side[0],tone=split||kill&&!won?R:C
 const pts=Array.from({length:5},(_,j)=>[251+176*Math.sin(j*2*Math.PI/5),192-135*Math.cos(j*2*Math.PI/5)])
 const link=(a,b,v,c)=>{
  const [x,y]=pts[a],[X,Z]=pts[b],r=50/Math.hypot(X-x,Z-y)
  beam(x+r*(X-x),y+r*(Z-y),X-r*(X-x),Z-r*(Z-y),v,c)
 }
 if(split){
  const [a,b]=side.map(j=>pts[j]);link(side[0],side[1],z%1*1.4,C)
  glow((a[0]+b[0])/2,(a[1]+b[1])/2,153,R,.23)
 }
 if(voting&&!won)order.slice(1,3).forEach((j,h)=>{
  link(candidate,j,(z-2)*2.5,Y)
  if(z>=2.4)link(j,candidate,(z-2.4-h*.3)/.65,G)
 })
 if(!election||won)pts.forEach((_,j)=>{
  if(j!==leader&&!(kill&&j===lead)&&!(split&&side.includes(j)))link(leader,j,(t%1)*1.3,C)
 })
 pts.forEach(([x,y],j)=>{
  const small=split&&side.includes(j),dead=kill&&j===lead,waiting=heal&&side.includes(j)&&z<.7
  const isLead=waiting?j===old:small?j===lead:!dead&&j===leader&&(!election||won)
  const running=voting&&!won&&j===candidate
  const local=term-Number(waiting)+Number(voting&&!small&&!dead&&(j===candidate||z>=2.4))
  const c=dead?R:small?Y:isLead?C:running?Y:B
  const timer=election&&!small&&!dead&&!voting?1-z/2*delays[candidate]/delays[j]:1-(t%1)*50/delays[j]
  if(isLead)glow(x,y,82,c,.29)
  glass(x-51,y-36,102,72,c,.85,22)
  if(!dead&&!isLead)ring(x,y,48,c,2,timer)
  label(nodeName(j)+' · T'+local,x,y-13,c,16)
  label(dead?'离线':isLead?'Leader':running?'Candidate':'Follower',x,y+12,dead?R:W,15)
  if(running)focus(x,y,118,91,.9,Y)
 })
 glass(497,26,282,327,tone)
 const votes=won?3:voting?1+Number(z>=3.05):0
 label(split?'网络分区  2 | 3':kill?'主节点停机':heal?'分区愈合':'健康集群',638,61,tone,21)
 label(split?side.map(nodeName).join(' + ')+' · 2/5':kill?nodeName(lead)+' 心跳中止':'心跳间隔 50 ms',638,115,W)
 label(split?'旧主无法提交':election?'等待随机超时':'超时范围 150–300 ms',638,151,split?R:M,16)
 label(election?nodeName(candidate)+' · '+delays[candidate]+' ms':'当前任期 '+term,638,201,Y,19)
 label(election?votes+' / 3 票':'多数派 ≥ 3',638,248,G,23)
 label(won||!election?nodeName(leader)+' 可提交新写入':voting?'RequestVote':'等待选举',638,310,W,17)
 return end(split?'小区最多两票 · 大区'+(won?'已选出 '+nodeName(leader):'正在等待新主'):heal?'旧主看到更高任期，退回 Follower':won?'新主当选，立即发送心跳':kill?'剩余四台仍需三票':'青色心跳重置跟随者的选举计时器',split||kill&&!won,z)
})

install('raft_log',controls(['write','客户端写入并修复'],['check','落后节点请求投票'],['unsafe','允许日志落后的节点强行当选',true]),
 {mode:'write'},(o,k)=>o.mode=k,({o,lab,p,i,u,rect,label,beam,glass,focus,end,C,Y,R,M,W})=>{
 const mode=lab?o.mode:'write',test=mode!=='write',bad=mode==='unsafe',loss=bad&&p>=3
 const ack=test?3:Math.min(3,i),committed=ack===3
 const base='abc',tail='pqrs',rows=['abc','abc','abc','abc','abc']
 if(test){
  for(let j=2;j<5;j++)rows[j]=loss&&p>=j-2+3?'abcX':'abcd'
  if(bad&&p>=2)rows[0]=rows[1]='abcX'
 }else{
  rows[0]=rows[1]=base+tail
  for(let j=2;j<5;j++)rows[j]=base+(i>=4?'def':j-2<ack?'d':'')
  if(i===5)for(let j=0;j<2;j++)rows[j]=base+'def'.slice(0,Math.floor(u*5))
 }
 label(test?'第 5 任期 · S1 只有前三格':'第 4 任期 · AppendEntries',215,30,W,19)
 label(loss?'已提交记录被覆盖':committed?'d  ·  Committed':'d  ·  '+ack+' / 3 份',604,30,loss?R:committed?G:Y,19)
 for(let h=0;h<7;h++)label('#'+(h+1),202+87*h,68,M,15)
 rows.forEach((r,j)=>{
  const y=110+j*56
  label(nodeName(j)+(j===(bad&&p>=2?0:2)?' Leader':''),80,y,W,16)
  for(let h=0;h<7;h++){
   const x=202+h*87,a=r[h],term=h<2?1:h===2?2:a==='X'?5:'pqrs'.includes(a)?3:4
   const c=!a?M:a==='X'?R:h<3||term===4&&committed?G:term===3?Y:C
   rect(x-38,y-24,76,48,c+(a?'25':'09'),7)
   if(a){label('T'+term,x,y-10,c,13);label(a,x,y+10,c,18)}
  }
 })
 if(!test&&i>=1&&i<=3)beam(463,222,463,222+(i-1)*56,u*1.5,C,25)
 if(!test&&i===4)focus(202+(4-Math.floor(u*3))*87,138,84,110,1,Y)
 if(!test&&i===5)beam(376,222,637,110,u*1.4,G,-20)
 if(bad&&p>=2)beam(463,110,463,334,(p-2)/3,R)
 return end(test?bad?loss?'共识灾难 · 已确认的 d 被 X 抹去':'违规模拟 · 跳过日志资格检查':'S3、S4、S5 拒绝 · S1 至多两票，保留 d':['前三格相同 · 黄色旧尾巴从未提交','S3 先持久化 d','S4 确认 · 仍缺一票','三份落稳 · 客户端收到成功','e、f 也已提交 · 回退到 #3 / T2','删除冲突后缀，补齐 d、e、f'][i],bad,p-3)
})

const fatCluster=j=>1024*Math.floor(j/1000)+2+(29+137*j)%1000
function indirect(n){
 if(n<12)return []
 if(n<1036)return [n-12]
 if(n<1049612)return [Math.floor((n-1036)/1024),(n-1036)%1024]
 const k=n-1049612
 return [Math.floor(k/1048576),Math.floor(k/1024)%1024,k%1024]
}
install('inode_locator',field('n','逻辑块号',0,1074790411,1,'number')+
 controls(...[5,12,1036,2061].map(n=>[String(n),String(n)]),['ext','FAT / Ext3'],['cache','索引已缓存 ⇄ 冷启动'],['tiny','NTFS 小文件内嵌'],['run','NTFS Extent'],['break','FAT 提前断链',true]),
 {n:5,mode:'ext',warm:false},(o,k)=>{
 if(k==='cache')o.warm=!o.warm
 else if(k==='n'||!isNaN(+k)){if(k!=='n')o.n=+k;o.mode='ext'}
 else{o.mode=k;if(k==='break'&&o.n<2)o.n=5}
},({o,lab,i,u,p,card,label,glass,beam,end,ease,C,Y,R,M,W})=>{
 const n=lab?o.n:[5,12,1036,2061,2061,2061][i],warm=lab?o.warm:i===4
 const mode=lab?o.mode:i===5?'run':'ext',v=lab?p/6:u,fail=mode==='break'
 const idx=indirect(n),levels=idx.length
 if(mode==='tiny'||mode==='run'){
  const tiny=mode==='tiny',base=100*Math.floor(n/100),off=n-base
  label('NTFS   /   MFT 记录已在内存',400,42,C,22)
  card(147,162,224,'文件记录',tiny?'小文件 · 64 B':'逻辑块 '+n,C,v*3)
  card(412,162,220,tiny?'驻留数据属性':'区间起点 · 长 100',tiny?'hello!':base+' → 9000',Y,v*3-1)
  card(664,162,210,tiny?'记录内读取':'目标簇',tiny?'直接返回':9000+off,G,v*3-2)
  beam(259,162,302,162,v*3,C);beam(522,162,559,162,v*3-1,Y)
  label(tiny?'属性与正文同在一条记录内':n+' − '+base+' = '+off+'     /     9000 + '+off+' = '+(9000+off),400,286,W,19)
  return end(tiny?'独立小文件示例 · 额外读盘 0 次':'示例区间在 MFT 内 · 正文读盘 1 次')
 }
 label('逻辑块 '+n+'   /   '+(warm?'索引驻留':'冷启动')+'   /   不计文件头',400,29,W,19)
 glass(16,55,768,139,fail?R:Y)
 const target=fail?1:n,hops=Math.floor(target*ease(v*1.32)),start=Math.max(0,hops-4)
 label('FAT   ·   已追 '+hops+' / '+n+' 跳',40,80,Y,17,'left')
 label(fail?'链尾过早':(warm?0:Math.ceil(n/1000))+' 表块 + 1 正文',755,80,fail?R:W,16,'right')
 for(let j=0;j<5&&start+j<=target;j++){
  const x=106+147*j,k=start+j,c=k===hops?Y:M
  label('#'+k,x,117,M,14)
  label(k<=hops?String(fatCluster(k)):'…',x,151,c,17)
  if(j)beam(x-96,150,x-51,150,k===hops?(v*12)%1:k<hops?2:-1,c)
 }
 glass(16,208,768,155,C)
 label('Ext3  ·  '+['直接','一级间接','二级间接','三级间接'][levels],40,232,C,17,'left')
 label((warm?0:levels)+' 索引 + 1 正文 = '+(warm?1:levels+1)+' 次',754,232,G,17,'right')
 const list=[levels?'inode':'直接 ['+n+']',...idx.map(x=>'['+x+']'),'数据块']
 list.forEach((a,j)=>{
  const gap=596/(list.length-1),x=102+j*gap,z=v*list.length-j
  card(x,302,130,j===0?'文件头':j===list.length-1?'正文':warm?'缓存命中':'第 '+j+' 层',a,z<0?M:C,z)
  if(j)beam(x-gap+65,302,x-65,302,z+1,C)
 })
 return end(fail?'FAT[168] 提前结束 · 目标不可达，停止读取':levels?n+' − '+[0,12,1036,1049612][levels]+' = '+(n-[0,12,1036,1049612][levels])+'    /    1024 进制下标 '+idx.join(' → '):'直接指针定位正文 · FAT 仍需沿链访问 '+n+' 次',fail,p)
})

const fresh={a:true,b:false,c:false,open:false,action:''}
function linkChange(s,k){
 s.action=k
 if(k==='b'&&s.a)s.b=true
 if(k==='c')s.c=true
 if(k==='open'&&(s.a||s.b))s.open=true
 if(k==='a'||k==='all')s.a=false
 if(k==='all'||k==='delB')s.b=false
 if(k==='close')s.open=false
 if(k==='demo')Object.assign(s,{a:false,b:false,c:true,open:true})
 if(k==='test')Object.assign(s,{a:false,b:true,c:true,open:true})
}
install('links_delete',controls(['b','建硬链接 b'],['c','建软链接 c → a'],['open','打开文件'],['a','删除原文件名 a',true],['delB','删除 b'],['demo','演示打开时删光硬链接'],['close','close'],['test','重演 b 与 c 分流',true]),
 fresh,linkChange,({o,lab,i,u,p,label,card,beam,end,rect,glass,focus,C,Y,M,W,R})=>{
 const s=lab?o:{a:i<3,b:i>=1&&i<4,c:i>=2,open:i>=2&&i<5}
 const refs=+s.a + +s.b,alive=refs||s.open,dangling=s.c&&!s.a,v=lab?p:u*1.6
 label('目录项',120,30,M,18);label('文件对象',409,30,M,18);label('存储',673,30,M,18)
 for(let j=0;j<3;j++){
  const key='abc'[j],y=87+97*j,on=s[key],c=!on?M:j===2?dangling?R:Y:C
  card(120,y,176,key,on?j===2?'路径 a':'inode 42':'无目录项',c,on?v:-1)
  if(on&&j<2)beam(208,y,295,139,v,c)
 }
 if(s.c){
  beam(32,281,32,87,v,dangling?R:Y,-12)
  if(dangling)label('×',32,87,R,27)
 }
 glass(295,75,224,133,alive?C:M)
 label('inode 42',407,101,alive?C:M,19)
 label('refcnt   = '+refs,407,143,W,18)
 label('open_cnt = '+Number(s.open),407,178,W,18)
 if(alive)beam(519,139,578,139,v,G)
 card(674,139,192,'数据块 96',alive?'hello!':'已释放',alive?G:M,v)
 card(407,281,224,'进程 fd 3',s.open?'仍引用 42':'未打开',s.open?C:M)
 if(s.open)beam(407,249,407,208,v,C)
 card(674,281,192,'沿路径 c 查找',dangling?'悬空链接':s.c?'hello!':'未创建',dangling?R:M)
 if(dangling)focus(674,281,200,72,.8,R)
 label(s.b?'b → hello!':refs?'a → hello!':s.open?'fd 3 → hello!':'无引用',400,351,alive?G:M,19)
 return end(!alive?'硬链接和打开引用均为零 · 数据块可回收':!refs?'没有名字仍可经 fd 读取 · 等待最后一次 close':dangling?'c 找不到 a · b 仍指向原 inode':'硬链接增加 refcnt · 软链接保存目标路径',dangling&&!s.a&&(lab?s.action==='a'||s.action==='test':i===3),v)
})
})()

