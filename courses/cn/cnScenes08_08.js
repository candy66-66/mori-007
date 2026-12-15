// One playhead for film, laboratory, scrubbing and reduced-motion mode.
;(() => {
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const btn=(k,v,txt,red=false)=>'<button data-key="'+k+'" data-set="'+v+'" class="'+(red?'nFault':'')+'">'+txt+'</button>'
const slider=(k,title,a,b)=>'<label>'+title+' <input data-key="'+k+'" type="range" min="'+a+'" max="'+b+'"><output></output></label>'
const col='#78f2be',dim='#50637c'
function install(key,html,initial,paint,marks=()=>seq(7,i=>i)){
 function factory(root,K){
  const {C,W,M,R,Y,L,g,rect,stroke,glow,ring,spring,mix,path,label,glass,ease,focus}=K
  const controls=[...root.querySelectorAll('[data-key]')]
  let s,reduced
  function sync(){
   for(const el of controls){
    const val=s[el.dataset.key]
    if(el.dataset.set!=null)el.setAttribute('aria-pressed',String(+el.dataset.set===val))
    else {el.value=val; el.nextElementSibling.textContent=el.type==="text"?"":val}
   }
  }
  function reset(){s={...initial};sync()}
  function bind(cue){
   for(const el of controls){
    const {key,set}=el.dataset
    if(key==='addr'){
     el.oninput=()=>el.setCustomValidity('')
     el.onchange=()=>{
      const v=el.value.trim().split('.')
      if(v.length!==4||!v.every(d=>/^(0|[1-9][0-9]{0,2})$/.test(d)&&+d<256)){
       el.setCustomValidity('请输入四个 0 到 255 的十进制数');el.reportValidity();return
      }
      s.addr=v.join('.');sync();cue(0)
     }
     el.onkeydown=e=>{if(e.key==='Enter')el.blur()}
     continue
    }
    el[set==null?'oninput':'onclick']=()=>{
     s[key]=+((set??el.value))
     sync();cue(0)
    }
   }
  }
  function badge(x,y,w,txt,c=C,size=15,h=28){
   rect(x-w/2,y-h/2,w,h,'#081422',7)
   rect(x-w/2,y-h/2,w,h,c+'18',7);stroke(c+'80',1)
   label(txt,x,y,c,size)
  }
  function dot(p,name,c=C,r=22,progress=1){
   const [x,y]=p,z=r*(reduced?1:.86+.14*spring(progress))
   glow(x,y,z*2,c,.24)
   g.beginPath();g.arc(x,y,z,0,Math.PI*2);g.fillStyle='#0a182a';g.fill()
   ring(x,y,z,c,2)
   label(name,x,y,c,Math.min(19,z*.85))
  }
  function line(a,b,c=L,w=2){
   g.beginPath();g.moveTo(...a);g.lineTo(...b);stroke(c,w)
  }
  function arrow(a,b,c=C,u=-1){
   line(a,b,c,2.1)
   const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
   g.save();g.translate(b[0]-dx*30/d,b[1]-dy*30/d);g.rotate(Math.atan2(dy,dx))
   g.beginPath();g.moveTo(6,0);g.lineTo(-5,-6);g.lineTo(-5,6);g.closePath();g.fillStyle=c;g.fill();g.restore()
   if(u>=0&&u<=1.32)path(...a,...b,c,u)
  }
  function sweep(dt,lab){
   if(reduced||dt<0||dt>1.1)return
   if(lab)K.alarm(dt)
   else{const x=800*ease(dt);glow(x,220,230,R,.32*(1-dt/1.1));rect(x,0,3,440,R+'9f',0)}
  }
  function draw(t,lab,less){
   reduced=less
   K.bg(352,154,C)
   g.save()
   const [title,meta,msg,c=C]=paint(U,lab?s:initial,t,lab,less)
   g.restore()
   rect(23,19,4,20,c,2)
   label(title,39,30,W,19,'left');label(meta,776,30,c,16,'right')
   glass(18,383,764,43,c,.7,11);label(msg,400,405,c,16)
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  const U={...K,badge,dot,line,arrow,sweep}
  reset()
  return {draw,reset,take:reset,bind,start:()=>0,marks:()=>marks(s),duration:()=>marks(s).at(-1)}
 }
 factory.controls=()=>html
 NightLab.register(key,factory)
}

const step=(t,lab)=>lab?t:t/3
const palette=['#ffc262','#80efd3','#8dbaff']
const map=[2,3,1]
install('cn_router_inside',btn('op',0,'三路并行')+btn('op',1,'破坏 · 线卡 2 丢失表项',true)+
 btn('op',2,'破坏 · 输出 1 忙',true),{op:0},
 ({label,glass,badge,line,rect,path,sweep,ripple,focus,dot,C,Y,M,R,W},s,t,lab)=>{
  const u=step(t,lab),i=Math.min(5,Math.floor(u)),v=u-i
  const row=n=>132+82*n,column=n=>344+78*n
  const miss=s.op===1,blocked=s.op===2
  glass(22,63,234,297,C,.5);glass(267,63,308,297,Y,.5);glass(586,63,192,297,C,.5)
  label('输入线卡   /   本地 FIB',139,89,W,16)
  label('交叉开关   /   每口一包',421,89,Y,16)
  label('输出缓冲',682,89,W,16)
  for(let j=0;j<3;j++){
   line([280,row(j)],[557,row(j)],M+'77')
   line([column(j),107],[column(j),335],M+'77')
   for(let k=0;k<3;k++)rect(column(k)-4,row(j)-4,8,8,dim,3)
   label('O'+(j+1),column(j),345,M,15)
  }
  for(let j=0;j<3;j++){
   const dest=map[j],y=row(j),x=column(dest-1),port=row(dest-1)
   const c=palette[j],lost=j===1&&miss,wait=dest===1&&blocked
   const tone=lost&&i>=1?R:c
   label('I'+(j+1),47,y,tone,16)
   if(i===0)path(62,y,177,y,c,v*1.36)
   badge(149,y,110,'10.'+dest+'.0.8',tone)
   label(i?'→  '+(lost?'∅':'O'+dest):'··',228,y,tone,15)
   label(i?lost?'无默认路由':'10.'+dest+'.0.0/16   →   O'+dest:'等待匹配',139,y+28,lost&&i?R:M,13)
   if(!lost&&i>=2){
    path(251,y,x,y,c,(u-2)*1.25)
    rect(x-8,y-8,16,16,c,4)
    if(i>=3){
     path(x,y,x,326,c,v*2.1+(i-3)*2)
     path(x,326,598,port,c,(u-3)*2.2-1)
    }
   }
   label('O'+dest,613,port,M,15)
   for(let n=0;n<3;n++)rect(637+n*25,port-12,21,24,dim+'66',4)
   if(!lost&&i>=4){
    if(i===4||wait||v<.15)rect(687,port-12,21,24,wait?R:c,4)
    else path(696,port,769,port,c,(v-.14)*1.46)
    if(i===4)ripple(696,port,c,v)
   }
   label(wait?'链路占用':lost&&i?'未到包':i<4?'待接收':i===4?'已排队':v<.86?'发往链路':'已发送',681,port+30,wait?R:M,13)
  }
  if(i===1)focus(139,212,237,304,.89,C)
  if(i===4)focus(683,212,192,302,.9,blocked?R:C)
  if(miss&&i>=1)sweep(u-1,lab)
  if(blocked&&i>=4)sweep(u-4,lab)
  return ['从线卡到光纤   /   路由器内部','3 × 3   Crossbar',
   miss&&i>=1?'I2 查不到匹配前缀且无默认路由，丢弃该包，其他线卡照常转发':
   blocked?'O1 外链正在发送旧包，新到的包进入输出缓冲，不占用交换矩阵':
   ['三条输入链路同时送来等长包，读出各自的目的地址','输入线卡分别查询本地 FIB 副本，找到最长匹配','I1、I2、I3 分别请求 O2、O3、O1，输出不冲突','三个交叉点同时接通，每条纵线连接对应的输出口','交换完成，三条输出缓冲分别接收一包','输出调度器取队首，三条链路各自发送'][i],s.op?R:C]
 })

install('cn_hol_blocking',btn('voq',0,'每个输入一条 FIFO')+btn('voq',1,'开启 VOQ')+
 btn('jam',1,'破坏 · 全部去 O1',true)+btn('jam',0,'恢复 O2 流量'),
 {voq:0,jam:0},({badge,glass,label,arrow,line,focus,path,sweep,ripple,mix,spring,C,Y,W,M,R},s,t,lab)=>{
  const clock=step(t,lab),split=lab?s.voq:clock>=3
  const u=lab?clock:split?clock-3:clock
  const free=split&&!s.jam
  const packet=(x,y,id,c)=>badge(x,y,84,id+' → '+(c===col?'2':'1'),c,15,34)
  glass(25,66,375,278,C,.55)
  glass(581,66,194,278,Y,.6)
  label(split?'按目标区分候选':'右端是 FIFO 队首',211,91,M,16)
  label('本时隙可用',680,91,M,16)
  label('I1',55,147,W,17);label('I2',55,239,W,17)
  const progress=Math.max(0,Math.min(1,(u-1.28)*1.42)),a=spring(progress)
  const normal=s.jam?Y:col
  if(u>=.74){
   arrow([385,149],[570,149],Y,progress)
   path(385,237,570,149,R,(u-.74)*2,-6)
   if(free)arrow([385,298],[570,282],col,progress)
   else line([385,298],[570,282],dim)
  }
  packet(330,238,'B',Y)
  packet(mix(330,682,a),147,'A',Y)
  const separated=split&&!s.jam
  if(separated){
   label('到 1',226,238,M,14);label('到 2',226,298,M,14)
  }
  packet(separated?mix(330,682,a):219,separated?mix(298,282,a):238,'C',normal)
  label('O1',680,119,W,15)
  label('O2',680,250,W,15)
  if(!free)label('空闲',681,285,M,17)
  if(progress>=.94){
   ripple(682,147,Y,(u-2)*2)
   if(free)ripple(682,282,col,(u-2)*2)
   if(!free){focus(219,238,100,50,.9,R);sweep(u-1.98,lab)}
  }
  label('I1 优先    /    传出 '+(progress>=.94?free?2:1:0)+' 包    /    输出口利用率 '+(progress>=.94?free?'100%':'50%':'—'),400,363,free?col:Y,16)
  return ['队头阻塞   /   同一时隙重放',split?'VOQ   每输出一队':'FIFO   共用一队',
   s.jam?'三个包都去同一出口，VOQ 也不能突破 O1 的线速限制':
   u<.74?split?'把 I2 上的 B、C 分到两个输出队列，两者均可参与仲裁':'I2 上去 O2 的 C 排在去 O1 的 B 后面':
   u<1.94?'A 与 B 同抢 O1，仲裁先放行 A'+(free?'；C 可独立申请 O2':''):
   free?'匹配 I1 → O1 与 I2 → O2，本例同一时隙送达两包':'B 未获准，C 即使能去空闲的 O2 也过不了队首',free?col:R]
 },()=>[0,.75,1.3,2,3])

const keys=['','0','001','0011']
const ipBoard='<label>目的 IPv4 <input type="text" aria-label="目的 IPv4" data-key="addr" style="width:9em" maxlength="15"><output></output></label>'
install('cn_prefix_trie',ipBoard+btn('method',0,'逐位 Trie')+btn('method',1,'并行 TCAM')+
 btn('fault',1,'破坏 · 最短规则优先',true)+btn('fault',0,'恢复最长优先'),
 {addr:'34.1.2.3',method:0,fault:0},({label,dot,badge,line,path,glass,sweep,focus,ripple,rect,C,W,Y,M,R},s,t,lab)=>{
  const u=step(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
  const bits=Number(s.addr.split('.')[0]).toString(2).padStart(8,'0')
  const matches=keys.filter(e=>bits.startsWith(e))
  const best=matches.at(-1),selected=s.fault?'':best
  const tcam=lab?s.method:k===5
  const reached=tcam?4:Math.min(k,4)
  const current=matches.filter(e=>e.length<=reached).at(-1)
  const final=tcam||k>=4
  const wrong=s.fault&&final&&selected!==best
  const chosen=final?selected:current
  const tone=wrong?R:C
  label(s.addr,135,79,W,18)
  for(let i=0;i<8;i++)badge(296+40*i,79,33,bits[i],i<chosen.length?Y:i<reached?C:M)
  label('首字节',691,79,M,15)
  glass(27,110,335,252,C,.62)
  glass(382,110,391,252,Y,.61)
  label('Trie    记住最近有效规则',195,138,tcam?M:C,16)
  label('TCAM    高优先级在上',578,138,tcam?Y:M,16)
  const prefixes=['','0','00','001','0011']
  const P=j=>[85+j*55,178+j*36]
  prefixes.forEach((key,j)=>{
   const p=P(j),hit=bits.startsWith(key)&&reached>=j,c=!hit?dim:current===key?Y:C
   if(j){
    const q=P(j-1)
    line(q,p,c)
    label(key.at(-1),q[0]+34,q[1]+3,c,13)
    if(!tcam&&hit&&k===j)path(...q,...p,C,v*1.8)
   }
   dot(p,'/'+j,c,17,k===j?v*2:1)
   label(keys.includes(key)?'P'+(keys.indexOf(key)+1):'无项',p[0]-26,p[1]+12,c,14,'right')
  })
  const order=s.fault?[0,1,2,3]:[3,2,1,0]
  order.forEach((idx,j)=>{
   const y=182+47*j,key=keys[idx],hit=bits.startsWith(key)
   const c=!tcam?M:!hit?dim:wrong&&key===selected?R:hit?Y:M
   label(key.padEnd(8,'*'),472,y,c,17)
   label('P'+(idx+1),582,y,c,16)
   badge(692,y,114,!tcam?'待比较':hit?key===selected?'优先命中':'匹配':'不匹配',c,14)
   if(tcam&&hit)path(607,y,631,y,c,v*2)
  })
  if(tcam)focus(576,182+47*order.indexOf(keys.indexOf(selected)),375,43,.7,tone)
  else if(k<5)ripple(...P(current.length),Y,v)
  if(wrong)sweep(t-(tcam?0:4),lab)
  const firstMiss=prefixes.findIndex(key=>!bits.startsWith(key))
  const p='P'+(keys.indexOf(chosen)+1)
  return ['最长前缀匹配   /   '+(tcam?'TCAM':'Trie'),'当前最佳   /'+chosen.length+' → '+p,
   wrong?'错误优先级选择了默认路由，应当选择 /'+best.length+' → P'+(keys.indexOf(best)+1):
   tcam?'一个比较时隙内并查所有行，优先编码器按前缀最长选择 '+p:
   firstMiss>0&&k>=firstMiss?'第 '+firstMiss+' 位无对应分支，退回最近有效前缀 /'+current.length+' → '+p:
   k===2?'00 节点没有动作，保留此前的 P2':'已检查 '+reached+' 位    ·    '+(k?'保留最长匹配 '+p:'根节点持有默认路由 P1'),tone]
 })

install('cn_fabric_compare',btn('jam',0,'三路不同出口')+btn('jam',1,'破坏 · 三路争抢 O1',true),
 {jam:0},({label,badge,glass,line,rect,path,ripple,focus,sweep,C,Y,W,M,R},s,t,lab)=>{
  const u=step(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
  const tone=s.jam?R:C,slot=k<1?0:k<=2?1:k===3?2:3
  for(let side=0;side<2;side++){
   const x=side?590:210
   glass(x-180,61,360,286,side?C:Y,.52)
   label(side?'Crossbar   分路':'共享总线   串行',x,87,side?C:Y,17)
   const row=j=>142+61*j
   if(side===0){
    rect(x-7,125,14,157,Y+'30',5)
    label('BUS',x,111,Y,12)
   }
   const single=side===0||s.jam
   const done=single?k===5?3:Math.max(0,slot-1):k>=2?3:0
   const active=single?k===1||k===3||k===4:k===1
   const tally=active&&v>=.85?single?slot:3:single&&k===2?1:done
   for(let j=0;j<3;j++){
    const out=s.jam?0:map[j]-1
    const color=palette[j],y=row(j),finish=row(out)
    const on=active&&(!single||slot===j+1),p=v*3.6
    if(side){
     line([x-100,y],[x+100,finish],on?color:dim)
     if(on)path(x-100,y,x+100,finish,color,v*1.2)
    }else{
     line([x-100,y],[x,y],dim);line([x,finish],[x+100,finish],dim)
     if(on){
      path(x-100,y,x,y,color,p)
      if(y!==finish)path(x,y,x,finish,color,p-1)
      path(x,finish,x+100,finish,color,p-2)
     }
    }
    badge(x-134,y,66,j<tally?'✓':'I'+(j+1),j<tally?dim:color)
    badge(x+134,y,61,'O'+(j+1),s.jam&&j===0?R:M)
    if(on)ripple(x+134,finish,color,(v-.82)*5)
   }
   label('送达  '+tally+' / 3    ·    所需时隙  '+(single?3:1),x,317,side?tone:Y,16)
  }
  if(s.jam)sweep(t,lab)
  if(k===2)focus(589,204,364,294,.84,tone)
  return ['交换结构吞吐竞速','等长包  ·  每条通道每槽 1 包',
   s.jam?'同一输出每时隙只能接一包，交叉开关也要三个时隙':
   ['三包分别去 O2、O3、O1，各输出均可用','第一时隙：总线仲裁一个赢家，交叉开关同时连通三对端口','第一时隙结束，右边完成 3 包，左边仅完成 1 包','第二时隙，总线转发 I2 的包','第三时隙，总线转发最后一包','相同传输速率下，无冲突的三包耗时 3 槽与 1 槽'][k],tone]
 })
})()
