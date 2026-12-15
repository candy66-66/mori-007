;(function(){
const btn=(id,s,bad=false)=>`<button data-do="${id}" class="${bad?'nFault':''}">${s}</button>`
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const bits=n=>n.toString(2).padStart(4,'0')
function install(name,html,initial,change,paint){
 function factory(root,k){
  const {g,C,Y,R,W,M,L,glass,label,rect,glow,spring,clamp,path,focus,bg}=k
  let o,cue,clock
  const buttons=[...root.querySelectorAll('[data-do]')],inputs=[...root.querySelectorAll('[data-field]')]
  function sync(){
   for(const b of buttons)b.setAttribute('aria-pressed',String(!!o[b.dataset.do]))
   for(const e of inputs){e.value=o[e.dataset.field];e.nextElementSibling.textContent=bits(+e.value)}
  }
  function reset(){o={...initial};sync()}
  function event(key){
   const start=change(o,key,clock())??0
   sync();cue(start)
  }
  function bind(fn,get){
   cue=fn;clock=get
   for(const b of buttons)b.onclick=()=>event(b.dataset.do)
   for(const e of inputs)e.oninput=()=>{o[e.dataset.field]=+e.value;event(e.dataset.field)}
  }
  function draw(t,lab,less){
   const n=Math.min(5,Math.floor(t/3)),u=(t-3*n)/3
   function head(a,b,c=C){
    bg(400,170,c);glass(18,13,764,52,c,.65)
    label(a,38,39,W,19,'left');label(b,761,39,c,17,'right')
   }
   function card(x,y,w,a,b,c=C,h=86){
    glass(x-w/2,y-h/2,w,h,c,.72)
    label(a,x,y-16,M,15);label(b,x,y+14,c,18)
   }
   function beam(x,y,X,Z,v,c=C,arc=0){
    path(x,y,X,Z,c,v,arc)
    if(v>=.95&&v<1.35)k.ripple(X,Z,c,(v-.95)*2.5)
   }
   function spot(x,y,w,h,c=C,v=u){
    focus(x,y,w,h,.75*clamp(spring(v*5)),c)
   }
   function end(s,bad=false){
    if(bad&&!less){
     const x=800*((t/1.6)%1)
     glow(x,214,210,R,.3);rect(x,0,2,440,R+'88',0)
    }
    glass(18,380,764,45,bad?R:C,.7)
    label(s,400,403,bad?R:W,16)
    return s
   }
   const msg=paint({...k,head,card,beam,spot,end,t,n,u,less,lab},o)
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  reset()
  const duration=()=>o.length||18
  return {draw,bind,reset,take:reset,start:()=>0,duration,marks:()=>seq(duration()+1,i=>i)}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

const empty={disk:'A',page:'',reads:0,op:'map'}
function cacheStep(s,op){
 let {disk,page,reads}=s
 if(op==='read')op=page?'hit':'fault'
 if(op==='fault'){reads++;page=disk}
 if(op==='write')page=disk==='A'?'B':'A'
 if(op==='sync'&&page)disk=page
 if(op==='off')page=''
 return {disk,page,reads,op,lost:op==='off'&&s.page&&s.page!==s.disk}
}
const film=[empty]
for(const op of ['fault','hit','write','off','write','sync'])film.push(cacheStep(film.at(-1),op))
install('cache_mmap',btn('read','访问 p[5000]')+btn('write','写入新版')+btn('sync','fsync 同步')+btn('off','⚡ 断电并重启',true)+btn('loss','写完未调 fsync 突然断电',true),
 {state:empty,length:2},(o,key)=>{
 let s=o.state
 if(key==='loss'){s=cacheStep(empty,'write');key='off'}
 o.prev=s;o.state=cacheStep(s,key)
},({head,card,beam,spot,end,label,rect,glow,t,n,u,lab,C,Y,M,R,W,g,ease,less},o)=>{
 const idx=n===5?5+Number(u>=.5):n
 const v=lab?t/2:n===5?u*2-(idx-5):u
 const a=lab?o.prev||empty:film[Math.max(0,idx-1)],b=lab?o.state:film[idx]
 const op=b.op,cut=op==='off',s=v<(cut?.22:.62)?a:b,dirty=s.page&&s.page!==s.disk
 const bad=cut&&v>=.22&&b.lost
 head('mmap   /   MAP_SHARED','读盘 '+s.reads+' 次   ·   页 1 + 904',bad?R:C)
 const rows=[['用户数组','p[5000]',s.page||'等待访问'],['内核页缓存','Page 1',s.page||'空'],['持久存储','文件偏移 5000',s.disk]]
 const active=op==='sync'?2:op==='hit'?0:1
 rows.forEach(([name,addr,value],i)=>{
  const y=120+i*100,c=i===1&&dirty?Y:i===2?W:C
  card(224,y,400,name,addr,c,77)
  card(600,y,354,['数组值',dirty?'Dirty = 1':'Dirty = 0','磁盘版本'][i],value,c,77)
  if(i===1&&dirty)glow(600,y,90,Y,less?.15:.24+.14*Math.sin(10*t))
 })
 spot(400,120+active*100,770,87,bad?R:C,v)
 if(op==='fault'){beam(456,320,456,220,v*2.4);beam(456,220,456,120,(v-.38)*2.4)}
 if(op==='hit')beam(456,220,456,120,v*1.6)
 if(op==='write'||op==='sync'){const y=op==='write'?120:220;beam(456,y,456,y+100,v*1.6,Y)}
 if(cut&&!less&&v>.22){
  const p=ease((v-.22)*1.6)
  g.save();g.globalAlpha=1-p
  for(let i=0;i<36;i++)rect(510+i*5+Math.sin(i)*60*p,225-(70+i%7*22)*p,5,6,Y,1)
  g.restore()
 }
 return end(({map:'映射就绪，尚未触页',fault:'缺页 → 读入页缓存 → 补页表并重试',hit:'命中已有映射，本次不读盘',write:'写入返回，磁盘尚未更新',sync:'同步结束后，磁盘与文件页一致',off:bad?'脏页丢失，重启后只剩 '+s.disk:'重启保留盘上版本 '+s.disk})[op],bad)
})

const drives=['D0','D1','D2','P']
install('raid5_xor',drives.slice(0,3).map(d=>`<label>${d}<input data-field="${d}" type="range" min="0" max="15"><span></span></label>`).join('')+drives.map((d,i)=>btn('drop'+i,'⚡ 掉盘 '+d)).join('')+btn('double','同时拔掉两块盘',true)+btn('back','恢复阵列'),
 {D0:11,D1:6,D2:12,lost:[],length:4},(o,key)=>{
 if(key.startsWith('drop'))o.lost=[+key.at(-1)]
 else if(key==='double')o.lost=[0,1]
 else if(key==='back')o.lost=[]
},({head,card,beam,spot,end,label,glass,rect,t,n,u,lab,C,Y,M,R,W,L,spring},o)=>{
 const data=lab?[o.D0,o.D1,o.D2]:[11,6,12]
 const xor=a=>a.reduce((p,x)=>p^x,0)
 const values=[...data,xor(data)],lost=lab?o.lost:[[],[],[1],[1],[3],[0,1]][n]
 const live=values.filter((_,i)=>!lost.includes(i)),bad=lost.length===2
 const v=lab?t/4:n===2?u*.1:n===3?.1+u*.9:u
 const z=Math.min(4,v*4.8),j=Math.min(3,Math.floor(z)),target=lost[0]??3
 const x=i=>106+i*196
 head('RAID 5    /    单条带','缺失 '+lost.length+' 块   ·   位 '+(3-j),bad?R:C)
 drives.forEach((d,i)=>{
  const gone=lost.includes(i),c=gone?R:i===3?Y:C
  glass(x(i)-87,83,174,120,c,.8)
  label(d+'   '+(gone?'离线':'在线'),x(i),107,c,17)
  for(let a=0;a<4;a++){
   const X=x(i)-57+38*a
   rect(X-16,133,32,49,j===a?c:L,6)
   label(gone?'?':bits(values[i])[a],X,158,j===a?'#071427':W,20)
  }
  if(!gone&&(lost.length||i!==3))beam(x(i),204,400,269,(z-j)*1.35,i%2?Y:C)
 })
 const out=bits(xor(lost.length?live:data))
 const result=bad?'? ? ? ?':out.slice(0,Math.floor(z)).padEnd(4,'·').split('').join(' ')
 card(400,310,360,bad?'D0 ⊕ D1 = '+out:drives[target]+'  /  XOR',result,bad?R:Y)
 if(!bad){
  spot(400,310,376,96,Y,v)
  label((lost.length?live:data).map(x=>bits(x)[j]).join(' ⊕ ')+' = '+out[j],113,308,C,17)
  label(z>=4?'已还原':'逐位计算',679,308,Y,17)
 }
 return end(bad?'每列一条方程，两个未知位，无法唯一重建':drives[target]+' = '+drives.filter((_,i)=>i!==target).join(' ⊕ ')+'    ｜    相同位异或为 0',bad)
})

const stages=['开始','正文','日志','Commit','位图','inode','目录','清日志']
install('journal_crash',btn('wal','WAL 日志')+btn('plain','无日志')+btn('run','重新开始')+btn('cut','⚡ 瞬间拔电源并重启',true),
 {wal:true,length:7},(o,key,t)=>{
 if(key==='cut'){
  o.stop=Math.min(7,Math.floor(t));o.length=o.stop+5;o.cut=true;return o.stop
 }
 if(key!=='run')o.wal=key==='wal'
 o.plain=!o.wal;o.cut=false;o.length=7
},({head,card,beam,spot,end,label,rect,glass,t,lab,C,Y,R,M,W,L,clamp},o)=>{
 const wal=!lab||o.wal,stop=lab?o.cut?o.stop:Infinity:4
 const clock=lab?t:t/3,step=Math.min(Math.floor(clock),stop),age=lab?t-stop:(clock-stop)*2.5
 const crash=age>=0,redo=crash&&wal&&step>=3&&step<7
 const partial=!wal&&step>=4&&step<6,broken=partial&&crash
 const copied=redo?Math.min(3,Math.max(0,Math.floor(age-1))):0
 const clear=step===7||crash&&(redo?age>=5:age>=1)
 const log=wal&&!clear&&step>=2,commit=log&&step>=3
 head(wal?'WAL   /   T42':'直接写正式区',crash?age<1?'断电':'重启  ·  '+(redo?clear?'恢复完成':'Redo':broken?'结构损坏':'检查结束'):'已完成 '+step+' / 7',broken||crash&&age<1?R:C)
 for(let i=1;i<=7;i++){
  const skip=!wal&&[2,3,7].includes(i),x=22+(i-1)*109
  rect(x,81,102,35,skip?L:i<=step?C:'#143448',6)
  label(skip?'跳过':i+' '+stages[i],x+51,99,skip?M:i<=step?'#061625':W,14)
 }
 card(117,177,190,'数据块 9',step?'正文':'空闲',step?C:M)
 card(494,177,563,'持久日志',log?'位图 ← 1    42 → 9    note → 42    '+(commit?'✓ Commit':'待提交'):wal?'空':'未启用',commit?Y:M)
 const X=i=>142+i*258
 for(let i=0;i<3;i++){
  const ok=step>=4+i||copied>i
  card(X(i),313,237,['正式位图','inode 42','目录'][i],ok?['9 已占用','指向块 9','note → 42'][i]:'未更新',broken?R:ok?C:M)
  if(redo&&age>=1&&age<4||!crash&&step>=3&&step<6){
   const p=redo?age-1:clock-3
   if(Math.floor(p)===i){
    beam(370+115*i,220,X(i),271,p-i,Y)
    spot(X(i),313,246,95,Y,p-i)
   }
  }
 }
 if(!crash&&step<3)beam(217,177,276,177,clock-step)
 const note=broken?step===4?'孤儿块 9 已分配，没有节点引用':'孤儿 inode 42 无目录入口':crash?age<1?'断电，保留已完成的持久写入':redo?clear?'重做完成，正式区完整后清日志':'已提交，依次重放三项赋值，可重复执行':step>=6?'正式区已完整，保留 note':'无有效提交，正式区无新文件':step===7?'创建完成':wal?'每步结束才算落盘，可以随时断电':'无日志，位图或节点写完时断电会泄漏资源'
 return end(note,broken||crash&&age<1)
})

install('e2e_transfer',btn('flip','路由器内存翻转 1 比特',true)+btn('check','开启端到端校验')+btn('skip','只做逐跳校验')+btn('clean','恢复正常链路'),
 {flip:false,check:false,length:12},(o,key)=>{
 if(key==='flip'||key==='clean')o.flip=key==='flip'
 else o.check=key==='check'
 o.skip=!o.check
},({head,card,beam,spot,end,label,rect,t,lab,C,Y,M,W,R},o)=>{
 const z=lab?t/2:t/3,flip=!lab||o.flip,check=lab?o.check:z>=4
 const retry=flip&&check&&z>=5,done=retry&&z>=5.96
 const p=retry?(z-5)*3.15:Math.min(3,z),corrupt=flip&&z>=1.2
 const wrong=corrupt&&!done,arrived=z>=3,detected=wrong&&arrived&&check
 const x=i=>97+202*i
 head('文件传输   /   3 跳',check?'应用校验开启':'仅链路校验',check?C:Y)
 ;['发送应用','路由缓存 A','路由缓存 B','接收应用'].forEach((s,i)=>{
  const err=i>0&&corrupt&&(!retry||p<i)
  const value=i>z?'等待':err?'01000000':'01000001'
  card(x(i),177,156,s,value,err?Y:C,100)
  if(i){
   beam(x(i-1)+78,175,x(i)-78,175,p-i+1,C)
   label('链路 '+i+(z>=i?' ✓':' …'),x(i)-101,99,z>=i?C:M,16)
  }
 })
 const j=Math.min(3,Math.floor(p))
 spot(x(j),177,165,111,wrong?Y:C,p-j)
 card(199,306,347,'原文件校验和','65',C)
 card(599,306,347,check?'接收端复算':'实际字节值 · 未核对',arrived?wrong?'64':'65':'等待',wrong?R:C)
 if(detected&&!retry)beam(598,253,198,253,z-4,R,-19)
 return end(done?'重传成功，65 = 65，交付文件':retry?'请求重传，重新从源端读取':detected?'64 ≠ 65，拒绝交付并请求重传':arrived?wrong?'三跳全通过，错误文件已被接收':'文件完整到达':corrupt?'首跳之后缓存最低位翻转，下一跳重新计算链路校验':'从源文件读取一个字节，逐跳传输',wrong&&arrived)
})

install('two_phase_commit',btn('yes','全员 YES 提交')+btn('no','B 投 NO 全局撤销')+btn('down','协调者收到全员 YES 后突然宕机！',true)+btn('recover','恢复协调者'),
 {yes:true,length:12},(o,key)=>{
 if(key==='recover'){if(o.down){o.recover=true;return 8}return 0}
 for(const id of ['yes','no','down','recover'])o[id]=id===key
},({head,card,beam,spot,end,label,glass,rect,glow,t,lab,C,Y,R,W,M,less},o)=>{
 const z=lab?t/2:t/3,down=!lab||o.down,no=lab&&o.no
 const restart=down&&(lab?o.recover&&z>=4:z>=5)
 const blocked=down&&z>=3&&!restart
 const vote=z>=1,decision=restart||!down&&z>=3
 const prog=restart?(z-(lab?4:5))*(lab?1:2):z-3
 const applied=decision&&prog>=1,ack=decision&&prog>=1.8
 const result=no||down?'ABORT':'COMMIT'
 const c=blocked?R:decision&&result==='ABORT'?Y:C
 head('2PC   /   T7',blocked?'协调者离线':ack?'ACK × 3':decision?'第二阶段 · 通知决定':'第一阶段 · 投票',c)
 card(400,121,390,'协调者   /   持久日志',decision?result+(ack?'   ✓ 已确认':''):blocked?'无决定   × 离线':z<2?'等待投票':z<2.92?'收票中':no?'YES · NO · YES':'YES × 3',c)
 for(let i=0;i<3;i++){
  const x=148+i*252,reject=no&&i===1
  const locked=vote&&!applied&&!reject
  const tone=blocked?(less||Math.sin(t*7)>0?R:Y):reject?Y:locked?Y:C
  const state=applied?result:vote?reject?'ABORT':'READY':'INIT'
  const v=decision?prog:z
  const up=decision?v>=1:v>=2
  const a=305+i*95
  if(up)beam(x,239,a,164,decision?v-1:v-2,tone)
  else beam(a,164,x,239,v,tone)
  label(blocked?'UNCERTAIN':decision?applied?'ACK':result:vote?reject?'NO':'YES':'Prepare',x,205,tone,16)
  glass(x-116,240,232,123,tone,.74)
  label('参与者 '+'ABC'[i],x,262,W,16)
  rect(x-97,280,194,34,'#081727',7)
  label('LOG   '+state,x,297,tone,17)
  label(locked?'锁定资源':'无锁',x,339,tone,16)
  if(blocked)glow(x,296,103,tone,less?.12:.19+.1*Math.sin(t*6))
 }
 if(blocked)spot(400,300,758,138,R,z-3)
 return end(blocked?'三票 YES，决定尚未落盘，参与者不能自行解锁':restart?'重启无决定记录，按规则撤销并通知各方':decision?result+' 已落盘，按同一决定完成各站点':vote?'持久记录投票，YES 必须保留资源':'先询问各站点能否保证完成事务',blocked)
})

install('rpc_timeout',btn('loss','回包半路丢失，客户端超时重试！',true)+btn('dedup','开启请求 ID 幂等去重表')+btn('off','关闭去重')+btn('normal','正常回包'),
 {length:12},(o,key)=>{
 if(key==='loss'||key==='normal')o.loss=key==='loss'
 else o.dedup=key==='dedup'
 o.off=!o.dedup
},({head,card,beam,spot,end,label,rect,chip,glow,t,lab,C,Y,R,M,W,shakeAt},o)=>{
 const safe=lab?o.dedup:t>=12,loss=!lab||o.loss
 const z=lab?t/2:safe?t-12:t/3
 const booked=z>=1.5,retry=loss&&z>=3,second=retry&&z>=3.65
 const bad=second&&!safe,paid=bad?200:booked?100:0
 const got=loss?z>=4.9:z>=2.95
 const dropped=loss&&z>=2.45&&z<3
 head('RPC   /   transfer(100)',safe?'请求 ID 去重开启':'未去重',bad?R:safe?C:Y)
 card(151,133,263,'客户端 Stub',got?'收到成功回执':retry?'重试  #07':dropped?'超时':'封装  #07',C)
 card(649,133,263,'服务端 Stub',second&&safe?'命中已存结果':booked?'执行完成':z<1?'等待':'解包  100',bad?R:C)
 const a=retry?z-3:z
 if(a<1)beam(282,135,518,135,a*(retry?1.55:1),Y)
 if(z>=2&&!retry)beam(518,135,loss?400:282,135,(z-2)*(loss?2.25:1),loss?R:C)
 if(retry&&z>=4)beam(518,135,282,135,z-4,C)
 label(dropped?'× 丢包':got?'OK':retry&&z>=4?'返回结果':'00 00 00 64',400,99,dropped?R:Y,16)
 if(dropped)label('×',400,135,R,35)
 card(151,285,263,'持久去重表',safe?booked?'#07 → OK':'空':'关闭',safe?C:M,112)
 card(649+(bad?shakeAt(z-3.65):0),285,263,'累计扣款   /   剩余余额',paid+'   /   '+(500-paid),bad?R:Y,112)
 if(safe&&booked)beam(518,285,282,285,second?z-3.65:z-1.5,C)
 if(booked)spot(649,285,278,125,bad?R:Y,second?z-3.65:z-1.5)
 label('同一请求  #07',400,243,W,15)
 return end(bad?'重复执行，原本只需扣 100，实际扣了 200':second?'命中 #07，返回首次结果，余额仍为 400':dropped?'回执丢失，服务端已扣款，客户端无法确认':retry?'重用 #07 再次发送相同请求':got?'调用成功，余额 400':booked?'服务端已提交扣款，等待回执到达':'客户端按网络字节序编码 100，服务端解包',bad||dropped)
})
})()

