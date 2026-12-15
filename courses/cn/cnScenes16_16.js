// CS 168. Rendering is a pure function of the reader playhead and experiment settings.
;(()=>{
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const button=(key,name,hot=false)=>`<button type="button" class="${hot?'nFault':''}" data-act="${key}" aria-pressed="false">${name}</button>`
const choice=(key,title,items)=>`<label>${title}<select data-var="${key}">${items.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`
const knob=(key,title,lo,hi,step=1,unit='')=>`<label style="flex:1 1 218px">${title}<input type="range" min="${lo}" max="${hi}" step="${step}" data-var="${key}"><span data-unit="${unit}"></span></label>`
function install(name,html,defaults,change,render,duration=12){
 function factory(root,k){
  const {g,C,Y,R,W,B,M,L,bg,glass,label,rect,path,ripple,glow,clamp,ease,mix,spring,focus}=k
  const green='#75ebae',violet='#c0a6ff',ink='#061527'
  const cv=root.querySelector('canvas'),fields=[...root.querySelectorAll('[data-var]')],buttons=[...root.querySelectorAll('[data-act]')]
  let o,cue,clock,time,reduced
  function sync(){
   for(const e of fields){
    e.value=o[e.dataset.var]
    if(e.type==='range')e.nextElementSibling.textContent=e.value+e.nextElementSibling.dataset.unit
   }
   for(const b of buttons)b.setAttribute('aria-pressed',String(!!o[b.dataset.act]))
  }
  function reset(){o={...defaults};sync()}
  function apply(key){const start=change(o,key,clock())??0;sync();cue(start)}
  function bind(fn,get){
   cue=fn;clock=get
   for(const b of buttons)b.onclick=()=>apply(b.dataset.act)
   for(const e of fields)e.oninput=()=>{const key=e.dataset.var;o[key]=+e.value;apply(key)}
  }
  function line(x,y,X,Z,c=L,width=1){
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Z);k.stroke(c,width)
  }
  function top(a,b,c=C){
   bg(385,195,c)
   rect(21,18,4,22,c,2);label(a,37,29,W,19,'left')
   glow(767,29,16,c,.55);rect(764,26,6,6,c,3);label(b,751,29,c,17,'right')
   line(21,54,778,54,L)
  }
  function end(s,bad=false){
   const c=bad?R:C
   if(bad&&!reduced){
    const x=800*ease(time%1.65/1.65)
    glow(x,200,190,R,.25);rect(x,0,2,440,R+'77',0)
   }
   glass(17,382,766,45,c,.62,11);label(s,400,405,bad?R:W,16)
   return s
  }
  function beam(x,y,X,Z,c,p,bend=0){
   path(x,y,X,Z,c,p,bend)
   ripple(X,Z,c,(p-.98)*2.8)
  }
  function pop(v){return reduced?1:spring(clamp(v))}
  function box(x,y,w,h,key,value,c=C){
   glass(x-w/2,y-h/2,w,h,c,.62,11)
   label(key,x,y-h*.21,M,15);label(value,x,y+h*.18,c,17)
  }
  function fly(x,y,X,Z,c,p,s,w=67,bend=0){
   beam(x,y,X,Z,c,p,bend)
   if(p<0||p>1)return
   const f=ease(p),cx=mix(x,X,f),cy=mix(y,Z,f)+bend*Math.sin(f*Math.PI)
   rect(cx-w/2,cy-13,w,26,c,7);label(s,cx,cy,ink,14)
  }
  const palette={...k,green,violet,ink,top,end,line,beam,pop,box,fly}
  function draw(t,lab,less){
   time=t;reduced=less
   const z=lab?t/duration*6:t/3,n=Math.min(5,Math.floor(z)),u=z-n
   const msg=render({...palette,t,lab,less,z,n,u},o)
   if(lab&&cv.getAttribute('aria-label')!==msg)cv.setAttribute('aria-label',msg)
   return msg
  }
  reset()
  return {draw,reset,bind,take:reset,start:()=>0,duration:()=>duration,marks:()=>seq(7,i=>i*duration/6)}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

// Same origin and small objects. Establishment and HTTP request rounds
// are distinct; a reused connection is already open (no 0-RTT data).
function pick(state,key,group){
 for(const name of group)state[name]=name===key
}
const pages=['首次连接','复用连接','迫使 1.1 逐次重连']
const scenarios=['cold','warm','drop']
const protocols=['HTTP/1.0','HTTP/1.1','HTTP/2','HTTP/3']
install('cn_http_evolution',pages.map((s,i)=>button(scenarios[i],s,i===2)).join(''),
 {cold:true},(o,key)=>pick(o,key,scenarios),
 ({lab,n,u,z,g,C,B,M,Y,R,W,L,violet,green,ink,top,end,glass,rect,label,line,beam,focus,glow,ripple,clamp,ease},o)=>{
  const warm=lab?o.warm:n===5,drop=lab&&o.drop
  const current=lab?drop?1:-1:n>=1&&n<=4?n-1:-1
  const speed=lab?z/5:u
  top('同源页面   /   HTML + 三图 + JS',drop?pages[2]:warm?pages[1]:'首次连接   ·   TLS 1.3',drop?R:C)
  const colors={T:B,S:Y,Q:violet,H:C,'1':green,'2':green,'3':green,J:'#fac2f5'}
  const legend=[['T','TCP'],['S','TLS'],['Q','QUIC + TLS'],['H','HTML'],['1','图片 1~3'],['J','JS']]
  let left=19
  for(const [symbol,title] of legend){
   rect(left,67,21,21,colors[symbol],5);label(symbol,left+10,78,ink,14)
   label(title,left+28,78,W,14,'left');left+=title.length*8.5+51
  }
  label('1 格 = 1 RTT',776,78,M,14,'right')
  const x0=137,dx=36
  for(let j=0;j<=15;j++){
   line(x0+j*dx,113,x0+j*dx,333,L,1)
   if(j%3===0)label(j,x0+j*dx,102,M,13)
  }
  for(let i=0;i<4;i++){
   const oneShot=!i||i===1&&drop
   const initial=warm?'':i===3?'Q':'TS'
   const slots=oneShot?'TSHTS1TS2TS3TSJ':initial+(i===1?'H123J':'H*')
   const active=i===current||current<0
   const fraction=active?clamp(speed*1.28):1
   const x=x0+dx*slots.length*fraction,y=138+55*i
   const c=drop&&i===1?R:i<2?Y:i===2?C:green
   g.save();g.globalAlpha=active?1:.55
   label(protocols[i],22,y-8,c,18,'left')
   label(oneShot?'每次新建':warm?'沿用连接':i===1?'持久串行':i===2?'TCP 多流':'QUIC 多流',22,y+12,M,14,'left')
   for(let j=0;j<slots.length;j++){
    const xx=x0+dx*j+1,s=slots[j]
    if(s==='*'){
     for(let k=0;k<4;k++){
      const id='123J'[k]
      rect(xx,y-20+k*10,dx-2,8,colors[id],2)
     }
     label('四流并行',xx+dx+10,y,W,14,'left')
    }else{
     rect(xx,y-17,dx-2,34,colors[s],5);label(s,xx+17,y,ink,16)
    }
   }
   if(fraction<1){
    rect(x,y-21,x0+slots.length*dx-x,42,'#04111edf',0)
    glow(x,y,30,c,.74);rect(x-1,y-21,3,42,W,1)
   }
   label(slots.length+' RTT',773,y,c,18,'right')
   ripple(x0+slots.length*dx,y,c,(speed-.78)*4)
   g.restore()
   if(current===i)focus(399,y,766,51,.64,c)
  }
  label('单连接模型   ·   HTML 到齐才发现资源   ·   不计 DNS、处理和序列化时间',400,356,M,15)
  return end(drop?'每次响应后都断开连接，1.1 也得重新做五次握手，共计 15 RTT。':
   warm?'复用已有连接，1.1 串行用 5 RTT，H2 和 H3 只需两轮请求。':
   lab?'第一次访问时，五次新建、一条持久连接、多流和合并握手各省了几轮？':
   ['先取 HTML，再发现三张图和脚本。每次小对象请求计 1 RTT。','1.0 逐件新建，五次 TCP、五次 TLS、五次请求共 15 RTT。','1.1 只建一次连接。此处不开管线，2 + 5 = 7 RTT。','H2 的四个后续请求并行，2 + 1 + 1 = 4 RTT。','H3 把传输与 TLS 握手合为一轮，1 + 1 + 1 = 3 RTT。'][n],drop)
 },7)

// The model loses exactly one payload. Streams 2 and 3 are complete,
// independent and arrive after the gap on the TCP byte stream.
install('cn_h2_vs_h3_hol',button('clean','无丢失')+button('lost','半路丢掉流 1 的一个包',true)+button('fix','重传补洞'),
 {clean:true},(o,key)=>{
  pick(o,key,['clean','lost','fix'])
  return key==='lost'?1.5:key==='fix'?7.5:0
 },({lab,n,z,t,u,g,C,Y,B,L,W,R,M,green,violet,ink,top,end,label,rect,glass,glow,focus,beam,ring,ripple,line,ease,clamp,pop},o)=>{
  const lost=lab?!o.clean:true,repair=lost&&(!lab||o.fix)&&z>=5
  const late=lost&&z>=1&&!(repair&&z>=5.65)
  const bad=late&&z>=2.22
  top('队头阻塞   /   三条独立流',!lost?'正常到达':late?repair?'正在补发':'流 1 缺口':z>=5.65?'已恢复':'仅丢流 1 的数据',late?R:C)
  const names=['流 1','流 2','流 3'],colors=[Y,C,violet]
  const x0=170,x1=450
  for(let row=0;row<2;row++){
   const y=141+153*row,c=row?green:bad?R:B
   glass(16,y-72,768,145,c,.58)
   label(row?'HTTP/3':'HTTP/2',36,y-35,c,20,'left')
   label(row?'QUIC':'TCP',36,y-8,W,17,'left')
   label(row?'分流有序':'统一有序',36,y+25,M,15,'left')
   const arrivals=[lost?5.65:1.65,2.22,2.76]
   let count=0
   for(let j=0;j<3;j++){
    const yy=y-41+41*j
    const recv=j===0&&lost?repair&&z>=arrivals[0]:z>=arrivals[j]
    const hold=recv&&!row&&late,pass=recv&&!hold
    if(pass)count++
    const gap=late&&j===0,color=gap?R:colors[j]
    const p=clamp((z-j*.39)/(j?arrivals[j]-j*.39:1.65))
    line(x0,yy,x1,yy,L,2)
    if(gap&&!repair){
     const x=340
     glow(x,yy,23,R,.65)
     line(x-7,yy-7,x+7,yy+7,R,3);line(x-7,yy+7,x+7,yy-7,R,3)
     label('缺口',388,yy,R,14)
     ripple(x,yy,R,(z-1)*1.4)
    }else if(!recv){
     const progress=repair&&!j?(z-5)/.65:p
     const x=x0+(x1-x0)*ease(progress)
     beam(x0,yy,x1,yy,color,progress)
     rect(x-21,yy-12,42,24,color,5);label(!j&&repair?'补发':names[j],x,yy,ink,14)
    }else{
     beam(x0,yy,x1,yy,color,1.5)
     label(names[j]+' 已到',312,yy,color,15)
    }
    const slot=hold?R:pass?green:gap?R:M
    rect(x1+8,yy-14,92,28,slot+'24',7)
    label(names[j]+(recv?'  完整':gap?'  缺失':'  传输'),x1+54,yy,slot,14)
    const p2=(z-Math.max(arrivals[j],!row&&lost?5.65:0))/.24
    if(pass)beam(553,yy,645,yy,green,p2)
    else line(553,yy,645,yy,L,2)
    if(hold){rect(591,yy-11,5,22,R,2);rect(601,yy-11,5,22,R,2)}
    label(hold?'TCP 暂存':pass?'交付应用':gap?'等补发':'等待',692,yy,slot,15)
   }
   ring(750,y,17,L,3);ring(750,y,17,c,3,count/3);label(count,750,y,W,15)
   if(n===3&&!row&&bad||n===4&&row&&bad)focus(604,y,330,125,.85,c)
  }
  return end(!lost?'无丢失时两种协议都能向应用交付全部三条流。':
   !late&&z>=5.65?'缺口补齐，TCP 一并放行积压数据，QUIC 只需补全流 1。':
   repair?'补发丢失的数据。其他两条流在 QUIC 上已经可以使用。':
   bad?'相同字节缺口挡住 TCP 后续交付，QUIC 中完整的独立流可先交付。':
   late?'只有流 1 的数据丢失，流 2 和流 3 的数据仍在路上。':
   '上轨用一个 TCP 字节序列，下轨按 QUIC 流分别重排。',bad)
 },9)

// Kilobytes count response bytes only. A 304 updates metadata and uses
// the already stored representation. New content takes the 200 branch.
install('cn_http_cache_etag',button('all','完整流程')+button('hit','新鲜命中')+button('check','过期校验')+button('changed','源站内容已改',true),
 {all:true},(o,key)=>{
  pick(o,key,['all','hit','check','changed'])
  return o.hit?4:o.all?0:6
 },({lab,n,u,z,t,C,W,M,L,R,Y,B,ink,green,violet,top,end,box,glass,glow,label,line,rect,beam,fly,ripple,focus,ring,pop,clamp,ease},o)=>{
  const changed=lab&&o.changed,fresh=lab&&o.hit
  const step=fresh?2:n,v=fresh?clamp((z-2)/2):u
  const stored=step>=2||step===1&&v>=.8
  const updated=step>=5||step===4&&v>=.8
  const newer=changed&&step>=3
  const c=step===2?green:newer?R:step>=3?Y:C
  const when=step<=1?0:step===2?30:60
  top('GET   /   /hero.webp','t = '+when+' s    max-age=60',c)
  const cacheTag=!stored?'空缓存':changed&&updated?'ETag "v2"':'ETag "v1"'
  const result=step===2?'本地读取':step===3?'条件请求':updated?changed?'替换正文':'复用正文':stored?'写入缓存':'首次请求'
  box(94,146,150,99,'浏览器',result,c)
  box(303,146,161,99,'私有缓存',cacheTag,c)
  box(697,146,170,99,'源站  ·  100 KB',newer?'ETag "v2"':'ETag "v1"',newer?R:B)
  const first=step===0||step===3
  if(first){
   beam(169,130,222,130,C,v/.22)
   beam(384,130,612,130,c,(v-.22)/.61)
   label(step===3?'If-None-Match: "v1"':'GET /hero.webp',498,106,c,16)
  }else if(step===1||step===4){
   const status=step===4&&!changed?'304':'200'
   const bytes=status==='304'?1:101
   label(status==='304'?'304 Not Modified':'200 OK',498,115,c,16)
   fly(612,159,384,159,c,v/.8,bytes+' KB',69)
   beam(222,159,169,159,c,(v-.8)/.2)
  }else if(step===2){
   beam(169,126,222,126,green,v/.39)
   beam(222,168,169,168,green,(v-.39)/.4)
   label('无网络请求',498,132,green,17)
   line(398,161,598,161,L,2)
   focus(201,146,377,113,.72,green)
  }else{
   beam(222,145,169,145,c,v/.46)
   label(changed?'正文已更新':'保留原有正文',498,146,c,16)
  }
  glass(19,221,362,139,c,.53)
  const remaining=updated?60:stored?60-when:0
  ring(86,288,39,L,6)
  ring(86,288,39,c,6,remaining/60)
  label(stored?remaining+'s':'—',86,288,c,18)
  label('剩余新鲜期',150,253,M,15,'left')
  label(!stored?'未缓存':updated?'新鲜期已更新':remaining?'可直接使用':'已过期，保留副本',150,287,W,18,'left')
  label(!stored?'等待首次响应':updated&&!changed?'只更新缓存元数据':'Cache-Control: max-age=60',150,326,c,14,'left')
  glass(400,221,381,139,B,.55)
  label('各次响应字节数   /   KB',421,242,W,15,'left')
  const bars=[['首次',101,C],['新鲜',0,green],['校验',changed?101:1,changed?R:Y]]
  for(let j=0;j<3;j++){
   const [name,bytes,color]=bars[j],y=271+31*j
   const show=j===0?stored:j===1?step>=2:updated
   label(name,422,y,M,15,'left')
   rect(477,y-6,213,12,L,4)
   if(show&&bytes)rect(477,y-6,213*bytes/101,12,color,2)
   label(show?bytes+' KB':'—',757,y,show?color:M,15,'right')
  }
  if(updated)focus(590,333,360,36,.75,c)
  return end(changed&&step>=4?'ETag 已变，条件不成立。源站返回 200 和新正文，本次仍需 101 KB。':
   ['第一次没有本地副本，浏览器向源站请求图片。','200 带回 100 KB 正文和 1 KB 首部，缓存同时保存 ETag。','第 30 秒副本仍新鲜，本次零请求，也没有 304 响应。','第 60 秒副本已过期，带旧 ETag 询问源站是否有变化。','标签匹配时只返回 304 首部，响应里没有图片正文。','复用原图。仅计响应，1 KB 相比 101 KB 节省约 99%。'][step],changed&&step>=4)
 })

// A stylized geography, with a separate DNS control exchange. The bars
// represent one HTTP request on an existing connection, not page load.
const stops=[['origin','直连源站'],['edge','边缘命中'],['miss','边缘缓存失效'],['retry','再次访问']]
install('cn_cdn_edge',stops.map(([k,s])=>button(k,s,k==='miss')).join(''),
 {origin:true},(o,key)=>pick(o,key,stops.map(a=>a[0])),
 ({lab,t,n,u,z,g,C,Y,B,L,R,M,W,green,ink,top,end,glass,rect,ring,line,beam,fly,label,focus,glow,ripple,pop,clamp,ease},o)=>{
  const phase=lab?o.origin?0:o.miss?z<2?3:4:o.retry?5:z<2?1:2:n
  const p=lab?o.origin||o.retry?clamp(z/5):z<2?z/2:clamp((z-2)/3.5):u
  const direct=phase===0,dns=phase===1,miss=phase===3||phase===4
  const hit=phase===2||phase===5
  const c=direct?Y:miss?R:dns?B:green
  const latency=direct?240:miss?252:12
  const progress=direct?clamp(p*1.14):miss?phase===3?.49*p:.49+.51*clamp(p*1.2):hit?clamp(p*3):0
  const filled=hit||miss&&progress>=246/252
  top('CDN   /   同一份静态资源',dns?'GeoDNS   /   选择节点':(direct?'直连':miss?'冷访问':'边缘命中')+'   '+Math.round(progress*latency)+' / '+latency+' ms',c)
  glass(17,65,766,210,B,.44)
  // Dotted islands maintain a quiet background behind the flight paths.
  for(let y=81;y<=258;y+=10)for(let x=32;x<770;x+=10){
   const inShape=(a,b,w,h)=>((x-a)/w)**2+((y-b)/h)**2 < .94+.21*Math.sin(x*.077+y*.072)
   if(inShape(164,149,114,50)||inShape(234,218,54,40)||inShape(601,133,114,45)||inShape(681,202,43,52))
    rect(x,y,3,3,B+'39',2)
  }
  if(direct){
   beam(96,172,698,172,Y,progress*2,-76)
   beam(698,172,96,172,Y,(progress-.5)*2,73)
  }else if(dns){
   beam(96,172,396,109,B,p/.41,-18)
   beam(396,109,96,172,green,(p-.42)/.47,11)
   if(p>.85)beam(96,172,277,172,green,(p-.85)/.15,13)
  }else{
   const travel=progress*latency
   beam(96,172,277,172,C,travel/6,-32)
   beam(277,172,96,172,green,(travel-(latency-6))/6,38)
   if(miss){
    beam(277,172,698,172,R,(travel-6)/120,-41)
    beam(698,172,277,172,Y,(travel-126)/120,53)
    label('回源   +240 ms',492,180,Y,16)
   }else label('本次无须回源',503,168,M,15)
  }
  for(const [x,y,name,color,caption] of [
    [96,172,'用户',C,progress===1?'已收到':'浏览器'],
    [277,172,'同城边缘',direct?M:filled?green:c,filled?'有副本':miss?'等待填充':'12 ms'],
    [698,172,'远端源站',direct||miss?Y:M,'240 ms']
  ]){
   glow(x,y,36,color,.37);ring(x,y,15,color,2)
   rect(x-6,y-6,12,12,color,4)
   label(name,x,y-33,W,16);label(caption,x,y+37,color,15)
  }
  if(dns){
   rect(342,90,108,35,B,10);label('GeoDNS',396,108,ink,17)
   label('给出边缘 IP',527,109,B,16)
  }
  if(filled)focus(277,171,113,106,.66,green)
  const stats=[['直连',240,Y],['命中',12,green],['未命中',252,R]]
  for(let j=0;j<3;j++){
   const [key,value,color]=stats[j],y=298+j*31,active=!dns&&latency===value
   label(key,25,y,active?W:M,15,'left')
   rect(107,y-6,558,12,L,5)
   rect(107,y-6,558*value/252,12,active?color:color+'55',5)
   if(active)glow(107+558*value/252*progress,y,18,W,.71)
   label(value+' ms',770,y,active?color:M,16,'right')
  }
  return end(['直连跨洲源站，一次请求往返 240 ms。这里忽略连接、解析和传输成本。','GeoDNS 根据查询来源选择边缘地址。图片本身不经过 DNS。','同城副本命中，一次往返仅 12 ms，为直连时间的二十分之一。','边缘副本不可用，还得向源站取数据，冷访问可能更慢。','假设边缘回源另需 240 ms，合计 252 ms，收到后再填充缓存。','相同对象再次访问，命中刚填好的副本，省去 240 ms 回源。'][phase],miss&&!filled)
 },7)

})()
