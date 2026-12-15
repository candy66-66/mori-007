// CS 168 · every frame can be reconstructed from the playhead.
;(()=>{
const names=['Eth 头','IPv4 头','TCP 头','应用载荷']
function install(id,html,initial,duration,paint){
 function factory(root,k){
  const q=s=>root.querySelector(s),cv=q('canvas'),buttons=[...root.querySelectorAll('[data-part]')]
  const count=q('[data-count]'),fault=q('.nFault')
  let state
  function sync(){
   buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(state.part===i)))
   fault.setAttribute('aria-pressed',String(state.bad))
   if(count){count.value=state.count;count.nextElementSibling.textContent=state.count+' 包'}
  }
  function reset(){state={...initial};sync()}
  function bind(cue){
   fault.onclick=()=>{state.bad=!state.bad;sync();cue(0)}
   if(count)count.oninput=()=>{state.count=+count.value;sync();cue(0)}
   buttons.forEach((el,i)=>el.onclick=()=>{state.part=i;state.bad=false;sync();cue(0)})
   if(buttons.length){
    cv.style.cursor='pointer'
    cv.onclick=e=>{
     const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*800/r.width,y=(e.clientY-r.top)*440/r.height
     if(y<57||y>146||x<24||x>776)return
     if(q('.labDeck').hidden)q('[data-mode="lab"]').click()
     buttons[Math.min(3,Math.floor((x-24)/188))].click()
    }
   }
  }
  reset()
  return {bind,reset,take:reset,start:()=>0,duration:()=>duration,marks:()=>Array.from({length:7},(_,j)=>duration*j/6),
   draw:(t,lab,less)=>paint(k,t,lab,lab?state:initial,less)}
 }
 NightLab.register(id,Object.assign(factory,{controls:()=>html}))
}
install('cn_packet_anatomy',names.map((s,i)=>'<button data-part="'+i+'">'+s+'</button>').join('')+
 '<button class="nFault">把载荷裸发不贴地址头</button>',{part:0,bad:false},6,(k,t,lab,o,less)=>{
 const {bg,label,glass,rect,path,glow,ring,ripple,focus,alarm,shakeAt,ease,spring,mix,C,Y,B,R,W,M,L}=k
 const shot=Math.min(5,Math.floor(t/3)),u=lab?t:t-3*shot,bad=lab?o.bad:shot===5
 const selected=bad?3:lab?o.part:shot-1
 const palette=[C,B,Y,'#94efbe'],col=bad?R:palette[selected]||C
 const rows=[
  ['完整帧的前三个首部','14 + 20 + 20 = 54 B','放大各段便于阅读，宽度不按字节比例。'],
  ['L2    本段交给谁','目的 R₁     源 A     类型 0x0800','先读目的 MAC。0x0800 指示后面是 IPv4。'],
  ['L3    最终送到哪里','192.0.2.10  →  198.51.100.20','TTL 64     协议号 6    总长度 1040 B（含 IP 头）'],
  ['L4    对应哪条连接','源端口 51000   →   目的端口 443','序号标记字节位置。这里 TCP 首部长度为 20 B。'],
  ['应用    最终交付什么','照片数据    /    1000 B','第一格偏移 54，最后一格偏移 1053。']
 ]
 const fields=bad?['异常输入    /    只有应用字节','无有效帧头    ·    无可用 IP 目的地址','入口无法按约定解析，不把照片内容当成路标。']:rows[selected+1]
 const progress=less?1:ease(u/(bad?1.25:1.9)),blocked=bad&&progress===1
 bg(118+188*Math.max(0,selected),137,col)
 label('01    /    以太网帧解剖台',26,30,W,20,'left')
 label(bad?'裸载荷   1000 B':'1054 B    /    未计 FCS',774,30,col,16,'right')
 names.forEach((s,i)=>{
  const active=i===selected||selected<0,off=bad&&i<3,c=off?R:active?palette[i]:M,x=27+i*188
  const y=65+(less?0:10*(1-spring(u*1.6-i*.12)))-(active?4:0)
  glass(x,y,182,78,c,active?.98:.24,11)
  label(off?'×  '+s:s+'   '+[14,20,20,1000][i]+' B',x+91,y+25,c,16)
  label(off?'缺失':'['+['0 … 13','14 … 33','34 … 53','54 … 1053'][i]+']',x+91,y+53,active?W:M,15)
  if(active){rect(x+9,y+76,164,2,c,1);path(x+91,y+78,x+91,181,c,u*1.5)}
 })
 glass(26,181,748,129,col,.85)
 label(fields[0],400,205,col,17)
 label(fields[1],400+(blocked?shakeAt(u-1.25):0),244,W,22)
 label(fields[2],400,283,M,16)
 const x=mix(130,637,progress)
 path(130,355,637,355,col,u/(bad?1.25:1.9))
 if(!blocked){
  const start=bad?3:0
  for(let j=start;j<4;j++)rect(x+(j-3)*11,345,j===3?33:9,20,palette[j],3)
  glow(x,355,30,col,.36)
 }
 k.chip(76,355,'主机 A',C,100)
 k.chip(706,355,blocked?'×  丢弃':'路由器入口',blocked?R:col,136)
 if(blocked){alarm(u-1.25);ripple(640,355,R,(u-1.25)*1.6)}
 else if(selected>=0&&!bad)focus(118+188*selected,100,184,84,Math.sin(Math.PI*k.clamp(u/1.45)),col)
 label(blocked?'拒收    /    缺少可识别的封装':bad?'异常输入正在送往入口':'点击上方任一部分，查看偏移与字段',400,410,col,17)
 return bad?'用没有任何首部的照片字节模拟非法输入。接收接口无法识别有效帧，不能进入正常 IP 转发。':fields.join(' · ')
})

install('cn_store_forward','<label>切包数量 <input type="range" min="1" max="6" step="1" data-count><output></output></label>'+
 '<button class="nFault">故障 · 中间链路降至 4 Mb/s</button>',{count:3,bad:false},12,(k,t,lab,o,less)=>{
 const {bg,label,glass,rect,glow,ring,ripple,focus,alarm,C,Y,B,R,W,M,L}=k
 const n=o.count,slow=o.bad?2:1,colors=[C,Y,B,'#a3efab','#d3a8ff','#ffad84']
 // Transmission starts when both the incoming packet and the outgoing link are ready.
 function schedule(count){
  const next=[0,0,0],bars=[]
  for(let j=0;j<count;j++){
   let arrived=0
   for(let h=0;h<3;h++){
    const a=Math.max(arrived,next[h]),b=a+3/count*(h===1?slow:1)
    bars.push({j,h,a,b});arrived=next[h]=b
   }
  }
  return {bars,end:next[2]}
 }
 const whole=schedule(1),split=schedule(n),max=whole.end
 const now=lab?t*max/12:t<6?t:t<9?(t-6)/3:t<12?1+4*(t-9)/3:Math.min(9,5+(t-12)*.8)
 const x=s=>155+596*s/max,head=x(now),off=!lab&&t<6
 bg(head,210,o.bad?R:C)
 label('02    /    存储转发竞速',24,26,W,20,'left')
 label('3 MB    ·    8 / '+(o.bad?'4':'8')+' / 8 Mb/s',774,26,o.bad?R:M,16,'right')
 for(const [i,plan] of [whole,split].entries()){
  const top=46+i*161,count=i?n:1,hidden=i&&off,tone=i?Y:C
  glass(19,top,762,150,tone,.52,12)
  label(i?'切包    '+n+' × '+Number((3/n).toFixed(2))+' MB':'整包    1 × 3 MB',37,top+21,tone,17,'left')
  const done=plan.bars.filter(p=>p.h===2&&now+1e-8>=p.b).length
  label(hidden?'准备重跑':done===count?'交付完成   '+Number(plan.end.toFixed(2))+' s':'已到 '+done+' / '+count+'    ·    完工 '+Number(plan.end.toFixed(2))+' s',753,top+21,hidden?M:done===count?tone:W,16,'right')
  for(let h=0;h<3;h++){
   const y=top+44+h*33
   label(['A → S','S → R','R → B'][h],83,y+12,o.bad&&h===1?R:M,16)
   rect(155,y,596,24,L,5)
  }
  if(hidden)continue
  for(const {j,h,a,b} of plan.bars){
   const y=top+44+h*33,c=i?colors[j]:C,w=x(b)-x(a)-2,f=k.clamp((now-a)/(b-a))
   rect(x(a)+1,y,w,24,c+'35',4)
   if(f>0)rect(x(a)+1,y,w*f,24,c,4)
   if(w>21)label(i?String(j+1):'3 MB',x(a)+1+w/2,y+12,f>.5?'#071729':W,14)
   if(now>=a&&now<b){
    glow(head,y+12,23,c,.64)
    if(!less)for(let j=1;j<9;j++)if(head-j*3>x(a))rect(head-j*3,y+20,2,3,W+'88',1)
    ring(head,y+12,3,W,2)
   }
   ripple(x(b),y+12,c,(now-b)*2.6)
  }
  rect(head-1,top+39,2,100,W+'ba',0)
 }
 for(let s=0;s<=max;s++)label(s,x(s),374,M,13)
 label('时间 / s',83,374,M,14)
 if(o.bad){alarm(t);focus(400,133,752,33,1-k.clamp(t/2),R)}
 label('时刻 '+now.toFixed(2)+' s',27,410,W,17,'left')
 label(off?'收齐后才允许转发':(o.bad?'瓶颈在第二条链路    ·    ':'')+'共节省 '+Number((max-split.end).toFixed(2))+' s',773,410,o.bad?R:Y,17,'right')
 return '整包 '+max+' 秒，切成 '+n+' 包需要 '+Number(split.end.toFixed(2))+' 秒。'+(o.bad?'中间链路每秒只能传 0.5 MB，后续分组必须等出口空闲。':'等速链路上，首包经过三段，余下每包只再占一个发送间隔。')
})
})()

;(()=>{
 function journey(root,k){
  const {g,C,Y,R,W,M,B,bg,label,rect,glass,glow,path,ripple,focus,alarm,spring,ease,mix,shakeAt,clamp}=k
  const q=s=>root.querySelector(s),ttl=q('[data-cn-ttl]'),bad=q('.nFault'),out=q('[data-cn-count]')
  let fault=false
  function sync(){
   bad.setAttribute('aria-pressed',String(fault));ttl.disabled=fault
   out.textContent=fault?'1':ttl.value
  }
  function reset(){fault=false;ttl.value=64;sync()}
  function bind(cue){
   ttl.oninput=()=>{sync();cue(8.5)}
   bad.onclick=()=>{fault=!fault;sync();cue(8.5)}
  }
  function draw(t,lab,less){
   const start=lab?(fault?1:+ttl.value):64,drop=start===1&&t>=10.4
   const stage=Math.min(5,Math.floor(t/3)),u=t/3-stage
   const x=[96,298,500,702],node=drop?2:[0,0,1,2,2,3][stage]
   const pos=drop?500:t<3?96:t<6?mix(96,298,ease(u)):t<9?mix(298,500,ease((u-.35)/.65)):t<12?500:t<15?mix(500,702,ease((u-.28)/.72)):702
   const tint=drop?R:node===2?Y:C
   bg(pos,90,tint)
   label('逐跳交付   /   A → B',23,25,W,17,'left')
   label(drop?'TTL = 0   ·   DROP':'TTL  '+(t>=10.4?start-1:start),775,25,tint,17,'right')
   for(let i=0;i<3;i++){
    const travel=[(t-3)/3,(t-7.05)/1.95,(t-12.84)/2.16][i]
    path(x[i]+51,82,x[i+1]-51,82,i===2?Y:C,drop?-1:travel)
   }
   x.forEach((a,i)=>{
    const c=node===i?tint:M
    glass(a-51,57,102,50,c,node===i?.98:.3)
    label(['A  主机','S  交换机','R  路由器','B  主机'][i],a,82,c,16)
    label(['L5 → L1','读至 L2','读至 L3','L1 → L5'][i],a,128,c,14)
    if(node===i)ripple(a,82,c,u*1.3)
   })
   glow(pos,48,24,tint,.7);rect(pos-12,45,24,6,tint,3)
   const link=clamp(t-1.9)*clamp((10.1-t)*1.4)+clamp((t-11.8)*1.6)*clamp((15.9-t)*1.6)
   const ip=clamp((t-.95)*1.4)*(drop?1:clamp((16.8-t)*1.4))
   const tcp=clamp(t*1.6)*(drop?1:clamp((17.8-t)*1.4))
   function sleeve(i,v,c,s){
    if(v<=0)return
    const x=29+i*31,y=152+i*49,w=742-i*62,h=224-i*58
    g.save();g.globalAlpha=ease(v)
    g.translate(0,less?0:-26*(1-spring(v)))
    glass(x,y,w,h,c,.83,12)
    label(s,x+20,y+24,c,16,'left')
    g.restore()
   }
   sleeve(0,drop?0:link,t>=11.8?Y:C,'L2   Ethernet    MAC   '+(t>=11.8?'R₂ → B    ·    新帧':'A → R₁    ·    同一帧'))
   sleeve(1,ip,drop?R:Y,'L3   IPv4   192.0.2.10 → 198.51.100.20    '+(t>=10.4?(drop?'TTL 耗尽':'校验和更新'):''))
   sleeve(2,tcp,B,'L4   TCP    51000 → 443')
   const dx=drop?shakeAt(t-10.4):0
   glass(122+dx,299,556,50,drop?R:C,.9)
   label(drop?'分组丢弃  ·  未交付 B':'L5   应用数据    /    1000 B',400+dx,324,drop?R:W,18)
   if(drop)alarm(t-10.4)
   else if(stage===2||stage===3)focus(400,176+(stage-2)*49,stage===2?740:680,45,Math.sin(Math.PI*u),tint)
   const msg=drop?'入口 TTL 只有 1，路由器不能再转发。':[
    'A 从应用数据开始，依次加上 TCP、IPv4 与以太网首部。',
    '物理层将帧变成信号。第一段的目的 MAC 是网关 R₁。',
    '交换机按目的 MAC 选出口，地址仍为 A → R₁。',
    '路由器去掉旧帧头，检查目的 IP，递减 TTL 并更新首部校验和。',
    '新帧使用 R₂ → B，内层 IP 地址和 TCP 端口保持不变。',
    'B 逐层解封装，把载荷交给对应的应用。'
   ][stage]
   label(msg,400,408,tint,16)
   return msg
  }
  reset()
  return {draw,bind,reset,take:reset,start:()=>0,duration:()=>18,marks:()=>[0,3,6,9,12,15,18]}
 }
 journey.controls=()=>'<label>起始 TTL <input data-cn-ttl type="range" min="2" max="128" value="64"><output data-cn-count>64</output></label><button class="nFault">故障 · TTL 仅剩 1</button>'
 NightLab.register('cn_encap_journey',journey)
})()

;(()=>{
 function overhead(root,k){
  const {bg,g,label,glass,rect,glow,ripple,focus,alarm,shakeAt,ease,spring,ring,C,Y,B,M,W,L,R}=k
  const q=s=>root.querySelector(s),slider=q('[data-bytes]'),out=q('[data-size]'),fault=q('.nFault')
  let fixed=false
  function sync(){
   out.textContent=slider.value+' B'
   fault.setAttribute('aria-pressed',String(fixed))
   fault.textContent=fixed?'恢复 TCP 分段':'故障 · 禁止分段，强发 4000 B'
   for(const el of root.querySelectorAll('[data-preset]'))el.setAttribute('aria-pressed',String(el.dataset.preset===slider.value))
  }
  function reset(){slider.value=1460;fixed=false;sync()}
  function bind(cue){
   slider.oninput=()=>{sync();cue(0)}
   for(const el of root.querySelectorAll('[data-preset]'))el.onclick=()=>{
    fixed=false;slider.value=el.dataset.preset;sync();cue(0)
   }
   fault.onclick=()=>{fixed=!fixed;if(fixed)slider.value=4000;sync();cue(0)}
  }
  function draw(t,lab,less){
   const j=Math.min(5,Math.floor(t/3)),u=lab?t:t-3*j
   const n=lab?+slider.value:[1,1+Math.round(1459*ease(u/3)),1460,1461,Math.round(1461+2539*ease(u/1.8)),4000][j]
   const bad=(lab?fixed:j===5)&&n>1460
   const count=bad?1:Math.ceil(n/1460),total=n+54*count,ratio=n/total,accent=bad?R:C
   bg(576,98,accent)
   label('MTU   /   1500 B',25,27,W,19,'left')
   label('IPv4  20 B    +    TCP  20 B    +    载荷 ≤ 1460 B',774,27,Y,16,'right')
   glass(20,54,487,250,accent,.7)
   glass(522,54,258,250,accent,.64)
   label('应用数据   '+n+' B',42,80,W,18,'left')
   label(bad?'DF = 1':'TCP × '+count,484,80,accent,17,'right')
   for(let r=0;r<3;r++){
    const top=110+r*61,x=96,w=365
    const payload=bad?n:Math.min(1460,n-1460*r)
    label('段 '+(r+1),58,top+16,r<count?W:M,15)
    rect(x,top,w,30,L,5)
    if(r>=count)continue
    const f=less?1:ease((u-r*.1)*2.2)
    const fill=Math.min(1,(payload+40)/1500)
    rect(x,top,40*w/1500,30,Y,2)
    rect(x+40*w/1500,top,Math.max(1,w*fill-40*w/1500)*f,30,bad?'#90374c':'#186676',2)
    label(bad?(n+40)+' B  ×  超限':payload+' B   +   40 B',x+w/2,top+15,W,16)
    if(!less)glow(x+w*fill*f,top+15,15,accent,.47)
    if(!bad)ripple(x+w*fill,top+15,C,(u-r*.1-.44)*2)
   }
   rect(461,100,2,170,bad?R:Y,1)
   label('1500',461,284,bad?R:Y,14)
   label('每段另加 Eth 头 14 B',43,284,M,15,'left')
   const a=-Math.PI*.5
   function arc(v,col){g.beginPath();g.arc(651,161,72,a,a+Math.PI*2*v);k.stroke(col,11)}
   arc(1,bad?L:Y);arc((bad?1:ratio)*(less?1:ease(u*1.7)),accent)
   label(bad?'拦截':(100*ratio).toFixed(2)+'%',651+(bad?shakeAt(u):0),156,accent,25)
   label(bad?'IP 超出 MTU':'载荷占比',651,185,M,14)
   label(bad?'超出 '+(n-1460)+' B':'首部合计 '+54*count+' B',651,271,bad?R:Y,17)
   const X=n=>38+720*n/4000
   const Ypos=(n,count)=>380-60*n/(n+54*count)
   for(let m=1;m<=3;m++){
    const lo=(m-1)*1460+1,hi=Math.min(4000,m*1460)
    g.beginPath()
    for(let v=lo;v<hi;v+=4)g.lineTo(X(v),Ypos(v,m))
    g.lineTo(X(hi),Ypos(hi,m));k.stroke([C,B,Y][m-1],2)
    label(hi+' B',X(hi),374,M,13)
    if(m<3)rect(X(hi),313,1,47,L,0)
   }
   const px=X(n),py=Ypos(n,Math.ceil(n/1460))
   glow(px,py,20,accent,.75);ring(px,py,3+3*(less?1:spring(u*2)),accent,3)
   const message=bad?'禁止分段且不允许 IP 分片，出口拒绝 '+(n+40)+' B 的 IP 包。':
    n+' ÷ ('+n+' + '+count+' × 54)  =  '+(ratio*100).toFixed(2)+'%   ·   共 '+total+' B'
   label(message,400,411,accent,17)
   if(bad)alarm(u)
   else if(!less&&u<1)focus(650,179,251,244,.6*Math.sin(u*Math.PI),C)
   return message+(bad?' 曲线保留正常分段时的参考值。':' 每段各付 54 B 首部，不计帧尾、填充和帧间间隔。')
  }
  reset()
  return {draw,reset,bind,take:reset,start:()=>0,duration:()=>4,marks:()=>[0,1,2,3,4]}
 }
 overhead.controls=()=>'<label>应用载荷 <input type="range" data-bytes min="1" max="4000" step="1" value="1460"><output data-size></output></label>'+
  [1,1460,1461,4000].map(n=>'<button data-preset="'+n+'">'+n+' B</button>').join('')+'<button class="nFault"></button>'
 NightLab.register('cn_header_overhead',overhead)
})()
