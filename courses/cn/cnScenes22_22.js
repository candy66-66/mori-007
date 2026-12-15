// CN 22 · Serialized wire time and illustrative CPU work in the same units.
;(() => {
  function factory(root, k) {
    const {bg, rect, ring, label, glow, glass, ripple, clamp, C, B, Y, M, L, W, R} = k
    const q = s => root.querySelector(s)
    const speed = q('[data-speed]'), size = q('[data-size]'), cores = q('[data-cores]')
    let entry
    function sync() { q('[data-cnt]').value = cores.value + ' 核' }
    function reset(time=0) {
      speed.value=100; size.value=64; cores.value=1; entry=time; sync()
    }
    function bind(cue) {
      for(const input of [speed,size,cores]) input.oninput=()=>{sync();cue(0)}
      q('[data-stress]').onclick=()=>{reset();speed.value=400;cue(0)}
    }
    function draw(t,lab,less) {
      const rate=lab?+speed.value:100, bytes=lab?+size.value:64, n=lab?+cores.value:1
      const delta=8*(bytes+20)/rate, budget=delta*n
      // Slow down the first 6.72 ns, then zoom out to read off the total.
      const now=t<=3?t*2.24:6.72+65.28*clamp((t-3)/12)
      const total=72, overload=now>budget, hue=overload?R:C
      const crossed=budget<=6.72?budget/2.24:3+(budget-6.72)*12/65.28
      const steps=[['中断处理',24,Y],['内存复制',16,B],['陷入与返回',20,'#c6a7ff'],['元数据与锁',12,'#76e1b4']]
      const arrivals=Math.floor(now/budget+1e-7)
      bg(90+610*now/total,220,hue)
      label(rate+' Gb/s   ·   '+bytes+' B 帧',25,30,W,21,'left')
      label('线速 '+(1000/delta).toFixed(2)+' Mpps    /    '+n+' 核理想均分',775,30,C,17,'right')
      glass(22,56,756,111,hue,.72)
      ring(83,111,38,L,6);ring(83,111,38,hue,6,1-clamp(now/budget))
      label(overload?'超时':now>=total?'完成':'余量',83,112,hue,18)
      const gap=Math.abs(budget-now)
      label(gap.toFixed(2)+' ns',147,98,hue,30,'left')
      label('同核间隔 '+budget.toFixed(2)+' ns',147,136,M,16,'left')
      label('线路每 '+delta.toFixed(2)+' ns 到一帧',750,87,W,18,'right')
      const cells=24, xpos=393
      for(let i=0;i<cells;i++){
        const x=xpos+15*i
        const active=i<arrivals
        rect(x,110,11,22,active?R+'bc':L,3)
        if(active)rect(x+2,113,7,3,W+'91',1)
      }
      label('首帧服务期间又到 '+arrivals+' 帧'+(arrivals>cells?'（仅画前 24 帧）':''),750,149,M,15,'right')
      if(budget<total)ripple(83,111,R,(t-crossed)/1.3)
      const scale=720/Math.max(total,budget), tick=40+budget*scale
      label('单核示例开销',36,196,M,16,'left')
      label(now.toFixed(2)+' / 72 ns',762,196,hue,19,'right')
      rect(40,231,720,34,L,6)
      let offset=0
      steps.forEach(([s,cost,c],i)=>{
        const part=clamp((now-offset)/cost), pos=40+offset*scale
        const x=24+190*i
        if(part>0)rect(pos,231,cost*scale*part,34,c,4)
        glass(x,285,180,81,part?c:M,part&&part<1?.95:.32,11)
        rect(x+14,300,4,18,part?c:L,2)
        label(s,x+28,309,part?W:M,17,'left')
        label(cost+' ns',x+90,342,part?c:M,22)
        rect(x+12,359,156*part,3,c,1)
        offset+=cost
      })
      if(overload){
        rect(tick,229,Math.max(0,(now-budget)*scale),38,R+'52',2)
        if(!less)glow(tick,248,65,R,.45)
      }
      rect(tick-1,216,2,58,hue,1)
      label('预算线',tick+(tick<400?8:-8),216,hue,15,tick<400?'left':'right')
      const head=40+now*scale
      glow(head,248,27,W,.5);rect(head-1,228,3,40,W,1)
      const msg=(bytes+20)+' B × 8 ÷ '+rate+' × '+n+' = '+budget.toFixed(2)+' ns / 帧'
      label(msg,29,401,M,17,'left')
      label('总成本 / 预算  '+(total/budget).toFixed(2)+'×',771,401,budget<total?R:C,20,'right')
      return '按 '+n+' 核均匀分流，单核处理一帧可用 '+budget.toFixed(2)+' ns。'+
        (budget<total?'示例开销 72 ns 超出预算，持续到包将积压。':'示例开销 72 ns 在预算内，实际还要考虑流量偏斜和并发开销。')
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>18,marks:()=>[0,3,6.18,9.12,12.8,15,18]}
  }
  factory.controls=()=>'<label>链路 <select data-speed><option>10</option><option selected>100</option><option>400</option></select> Gb/s</label>'+
    '<label>帧长 <select data-size><option>64</option><option>512</option><option>1518</option></select> B</label>'+
    '<label>理想分流 <input type="range" min="1" max="16" value="1" data-cores><output data-cnt></output></label>'+
    '<button type="button" class="nFault" data-stress>单核压测 400 Gb/s</button>'
  NightLab.register('cn_host_bottleneck',factory)
})()

// Two synchronized traces. The RX ring stores descriptors, not packet bytes.
;(() => {
  function factory(root,k) {
    const {bg,glass,chip,rect,label,glow,ring,path,ripple,clamp,C,B,Y,R,W,L,M} = k
    const pace=root.querySelector('[data-pace]'), fault=root.querySelector('[data-halt]')
    let halt,entry
    function sync() {
      fault.textContent=halt?'恢复轮询':'暂停轮询，观察环满'
      fault.setAttribute('aria-pressed',String(halt))
    }
    function reset(t=0) {halt=false;entry=t;pace.value='1.2';sync()}
    function bind(cue) {
      pace.oninput=()=>cue(0)
      fault.onclick=()=>{halt=!halt;sync();cue(0)}
    }
    function draw(t,lab,less) {
      const gap=lab?+pace.value:1.2, frozen=lab&&halt
      const count=x=>x<0?0:1+Math.floor(x/gap+1e-6)
      const sent=count(t), arrived=count(t-.65), consumed=frozen?0:count(t-1.75)
      const inUse=Math.min(8,arrived-consumed), lost=arrived-consumed-inUse
      const c=lost?R:frozen?Y:C
      const cpuDone=Math.floor(t/5.7), phase=t-5.7*cpuDone
      bg(97+phase*110,180,c)
      label('RX   /   同一批入站帧',24,29,W,20,'left')
      label('发出 '+sent+' 帧   ·   时间按示意放慢',774,29,M,17,'right')
      glass(19,53,762,132,Y,.52)
      label('01   中断驱动  ·  逐帧串行',37,79,Y,17,'left')
      label('交付 '+cpuDone+'   /   未交付 '+(sent-cpuDone),759,79,Y,18,'right')
      const timeline=[0,1.15,2.25,3.95,5.35], xs=[76,225,390,558,717]
      const names=['网卡','中断','内核缓冲','memcpy','用户态']
      for(let i=0;i<5;i++){
        const active=phase>=timeline[i] && (i===4 || phase<timeline[i+1])
        const color=active?Y:M
        chip(xs[i],132,names[i],color,i===2?122:100)
        if(i<4){
          const u=(phase-timeline[i])/(timeline[i+1]-timeline[i])
          path(xs[i]+(i===2?61:50),132,xs[i+1]-(i===1?61:50),132,Y,u,-11)
        }
        if(active)rect(xs[i]-24,161,48,3,Y,2)
      }
      if(cpuDone)ripple(717,132,Y,phase)
      glass(19,198,762,179,c,.58)
      label('02   DPDK  ·  共享缓冲池',37,224,c,17,'left')
      label('交付 '+consumed+'   /   丢弃 '+lost,759,224,c,18,'right')
      const pos=i=>{
        const a=(i%8)*Math.PI/4-Math.PI/2
        return [346+70*Math.cos(a),297+52*Math.sin(a)]
      }
      chip(82,298,'网卡',C,102)
      chip(569,298,frozen?'已停轮询':'轮询线程',frozen?R:B,108)
      chip(713,298,'应用',C,90)
      label('DMA 写缓冲',190,265,C,16)
      label('读指针',475,265,frozen?R:B,16)
      rect(134,297,132,2,L,1);rect(426,297,88,2,L,1);rect(624,297,43,2,L,1)
      for(let i=Math.max(0,sent-5);i<sent;i++){
        const age=t-i*gap, drop=frozen&&i>=8
        if(age<.65)path(134,298,261,298,drop?R:C,age/.65)
        if(!frozen&&age>=.65&&age<1.35)path(429,298,515,298,B,(age-.65)/.7)
        if(!frozen&&age>=1.35&&age<1.75)path(623,298,667,298,C,(age-1.35)/.4)
        if(drop)ripple(257,298,R,(age-.65)/.55)
        if(!drop)ripple(...pos(i),C,(age-.65)/.45)
        if(!frozen)ripple(708,298,C,(age-1.75)/.55)
      }
      for(let j=0;j<8;j++){
        const [x,y]=pos(j), [X,Y1]=pos(j+1)
        path(x,y,X,Y1,M)
      }
      for(let j=0;j<8;j++){
        const [x,y]=pos(j), used=(j-consumed%8+8)%8<inUse
        if(used&&!less)glow(x,y,28,c,.4)
        rect(x-11,y-10,22,20,used?c:L,5)
        label(j,x,y,used?'#071522':M,14)
        if(j===consumed%8)ring(x,y,15,frozen?R:B,1.8)
      }
      label('RX 环',346,287,M,15)
      label(inUse+' / 8',346,310,c,18)
      label(frozen?'消费者暂停':'交还缓冲',569,343,frozen?R:B,16)
      label('直接读',713,343,C,16)
      const msg=frozen?(lost?'环已满，网卡没有可写缓冲，新帧被丢弃。':'暂停取包，已完成的描述符正在占满队列。'):
        '网卡写入缓冲并更新描述符，轮询线程读取同一块数据，处理后归还缓冲。'
      label(msg,400,406,c,17)
      return msg+(frozen?'恢复轮询可重新比较。':'省去逐包系统调用和额外复制，代价是轮询占用 CPU。')
    }
    reset()
    return {draw,reset,bind,take:reset,start:()=>entry,duration:()=>18,marks:()=>[0,.65,1.35,1.75,2.25,3.95,5.7,9,12,15,18]}
  }
  factory.controls=()=>'<label>到包间隔（演示秒） <select data-pace><option>0.5</option><option selected>1.2</option><option>2</option></select></label>'+
    '<button type="button" class="nFault" data-halt aria-pressed="false">暂停轮询，观察环满</button>'
  NightLab.register('cn_kernel_bypass',factory)
})()

// One clock drives two comparison tracks. All metrics are computed for the displayed workload.
;(()=>{
 const action=(key,text,fail=false)=>'<button type="button" data-k="'+key+'"'+(fail?' class="nFault"':'')+' aria-pressed="false">'+text+'</button>'
 function compare(controls,modes,paint){
  function factory(root,k){
   const buttons=[...root.querySelectorAll('button[data-k]')], slider=root.querySelector('[data-load]'),cv=root.querySelector('canvas')
   let mode,fail,count
   function sync(){
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.k==='fail'?fail:+b.dataset.k===mode))
    if(slider){slider.value=count;root.querySelector('[data-loadout]').textContent=count+' 段'}
   }
   function reset(){mode=0;fail=false;count=40;sync()}
   function take(time){reset();mode=time<9?0:1;sync()}
   function bind(cue){
    buttons.forEach(b=>b.onclick=()=>{
     if(b.dataset.k==='fail')fail=!fail
     else mode=+b.dataset.k
     sync();cue(0)
    })
    if(slider)slider.oninput=()=>{count=+slider.value;sync();cue(0)}
   }
   function draw(t,lab,less){
    const m=lab?mode:+(t>=9), z=lab?t:t-9*m, bad=lab&&fail
    const {label,bg,W,L,C,Y,R,rect,alarm,glow,ease}=k
    bg(115+590*ease(z/8),bad?265:215,bad?R:C)
    rect(24,20,4,24,bad?R:C,2)
    label(modes[m],41,32,W,20,'left')
    rect(24,55,752,1,L,0)
    const info=paint(k,z,m,bad,lab?count:40,less)
    if(bad)alarm(z)
    if(cv.getAttribute('aria-label')!==info)cv.setAttribute('aria-label',info)
    return info
   }
   reset()
   return {draw,bind,reset,take,duration:()=>9,marks:()=>[0,1.5,3,4.5,6,7.5,9],start:()=>0}
  }
  factory.controls=()=>controls
  return factory
 }
 NightLab.register('cn_nic_offload',compare(action(0,'发送 · TSO')+action(1,'接收 · GRO')+
  '<label>报文段数<input data-load type="range" min="2" max="40" step="1" value="40"><output data-loadout></output></label>'+action('fail','关闭优化',true),
  ['发送  /  在哪里切分 TCP 数据？','接收  /  多少次进入上层协议栈？'],
  (k,z,rx,bad,n,less)=>{
   const {rect,glass,label,path,glow,ripple,clamp,ease,mix,C,Y,R,B,M,L,W}=k
   const size=n*1.6,bytes=Number(size.toFixed(1))+' kB',unit=rx?'上交':'提交'
   label(bytes+'   /   '+n+' × 1,600 B',775,32,B,18,'right')
   for(let row=0;row<2;row++){
    const y=139+row*140,opt=row&&!bad,c=opt?C:row?R:Y
    const name=opt?(rx?'GRO · 同流合并':'TSO · 硬件分段'):row?'已关闭':'逐段处理'
    const split=opt?452:215, fixed=opt?1:n
    glass(24,y-67,752,129,c,.43)
    label(name,43,y-43,c,18,'left')
    label((opt?rx?'驱动入口合并': '网卡分段 + 校验和':rx?'逐段向上交付':'CPU 分段 + 校验和'),split,y+40,M,16)
    label('CPU '+unit+'  '+fixed+' 次',754,y-43,c,18,'right')
    rect(489,y-50,102,13,L,4)
    rect(489,y-50,102*fixed/n,13,c,4)
    const stage=clamp((z-.35)/7.75)
    const cross=rx?1-(split-150)/500:(split-150)/500
    const block=rx?stage>=cross:stage<cross
    const a=rx?650:150,b=rx?150:650
    path(133,y,677,y,M)
    for(let i=0;i<n;i++){
     const lag=(n-i-.5)/n-.5
     const spread=Math.min(clamp((rx?cross-stage:stage-cross)*6),clamp(Math.min(stage,1-stage)*6))
     const dx=(rx?-1:1)*lag*Math.min(n*10,155)*spread
     const x=mix(a,b,stage)+dx
     if(!block){
      const back=rx?x+8:x-8
      if(!less)rect(Math.min(x,back)-2,y-9,12,18,c+'35',3)
      rect(x-1.6,y-9,3.2,18,c,1)
      rect(x-1.6,y-9,3.2,3,W,1)
     }
    }
    if(block){
     const x=mix(a,b,stage)
     glow(x,y,56,c,.32);rect(x-41,y-14,82,28,c,6)
     label(bytes,x,y,'#071723',16)
    }
    ripple(split,y,c,(stage-cross)*9)
    for(const offset of [-1,1]){
     const top=y+offset*18
     rect(split-8,top-2,16,4,c,2)
     rect(split-2,top+(offset===1?0:-6),4,6,c,2)
    }
    glass(40,y-20,67,40,B,.85,8);label('CPU',73,y,B,16)
    glass(693,y-20,66,40,B,.85,8);label('线缆',726,y,B,16)
   }
   // Fixed workload at 2% of one core per submit in this illustrative model.
   const after=bad?n:1
   label('CPU '+unit+'负载估算   '+2*n+'% → '+2*after+'%',35,373,bad?R:C,20,'left')
   label('线上始终有 '+n+' 段',766,373,W,19,'right')
   label((rx?'GRO 软件合并连续段。':'大 MTU，MSS 为 1,600 B。')+'示例每次操作占单核预算 2%，仅计固定开销。',400,410,M,16)
   return (rx?'接收':'发送')+' '+bytes+' 数据。'+(bad?'关闭优化后，两条路径都逐段处理。':rx?'GRO 把同一流的相邻段合并后再向协议栈上交。':'CPU 交给网卡一个大块，网卡按 MSS 切段并计算校验和。')+' 线上仍传 '+n+' 段。'
  }))
 NightLab.register('cn_rdma_direct',compare(action(0,'单边写 · WRITE')+action(1,'单边读 · READ')+action('fail','让远端密钥失效',true),
  ['远程写入  /  A → B','远程读取  /  B → A'],
  (k,z,read,bad)=>{
   const {glass,rect,glow,label,ripple,ring,path,clamp,ease,C,Y,B,M,L,W,R}=k
   const c=bad?R:C
   label('两端已建连  ·  内存已注册',774,32,M,16,'right')
   for(let i=0;i<2;i++){
    const x=i?730:70
    label(i?'B   /   远端':'A   /   发起端',x,80,B,16)
   }
   rect(399,85,2,266,L,1)
   function node(x,y,name,tone,on){
    if(on)glow(x,y,57,tone,.37)
    glass(x-45,y-21,90,42,tone,on?1:.4,10)
    label(name,x,y,on?tone:W,17)
   }
   function route(points,times,col){
    for(let j=1;j<points.length;j++){
     const p=points[j-1],q=points[j],frac=(z-times[j-1])/(times[j]-times[j-1])
     path(...p,...q,col,frac)
     if(frac>=0&&frac<1){
      const s=ease(frac),x=p[0]+s*(q[0]-p[0]),y=p[1]+s*(q[1]-p[1])
      glow(x,y,28,col,.4);rect(x-8,y-6,16,12,col,3)
     }
    }
   }
   const order=a=>read?a.reverse():a
   const tx=order([70,185,300,500,615,730]),times=[.5,1.8,3.1,4.9,6.2,7.5]
   route(tx.map(x=>[x,145]),times,Y)
   tx.forEach((x,j)=>node(x,145,['内存','CPU','NIC','NIC','CPU','内存'][j],Y,z>=times[j]-.7&&z<(j===5?10:times[j]+.7)))
   label('TCP  /  两端 CPU 处理协议与拷贝',400,102,Y,17)
   rect(23,191,754,1,L,0)
   label('单边 RDMA  /  '+(read?'READ':'WRITE'),400,218,c,18)
   const check=read?2.7:4.5,done=7.5
   path(174,230,300,285,B,z/1.15,-8)
   path(300,285,174,230,c,(z-6.25)/1.25,13)
   if(read)path(300,266,500,266,B,(z-1.15)/1.55,-22)
   if(!read||!bad){
    const pts=order([70,300,500,730])
    route((bad?pts.slice(0,3):pts).map(x=>[x,299]),read?[2.7,3.7,5.25,6.25]:[1.15,2.7,4.5,5.8],C)
   }
   if(!read||bad)path(500,316,300,316,c,(z-(bad?check:5.8))/(6.25-(bad?check:5.8)),23)
   if(bad&&z>=check){ripple(500,299,R,z-check);k.alarm(z-check)}
   node(174,230,z<6.25?'投递任务':z<done?'等待完成':bad?'错误 CQE':'成功 CQE',z<6.25?B:c,z<1.15||z>=done)
   node(615,230,'CPU 旁路',M,false)
   node(70,299,'内存',C,read?!bad&&z>=6.25:1<z&&z<2.7)
   node(300,299,'RNIC',C,z>1&&z<6.5)
   node(500,299,'RNIC',c,z>=check&&z<6.25)
   node(730,299,'注册区',bad?M:C,!bad&&(read?z>=check&&z<3.7:z>=5.8))
   label(z<check?'待验 rkey':bad?'× 拒绝访问':'✓ 权限通过',617,336,z<check?M:c,16)
   const msg=z<1.15?'A 向发送队列投递 WQE':z<check?(read?'读请求先抵达 B 的网卡':'A 的网卡取出载荷，发往 B'):bad?'远端网卡拒绝请求，目标内存保持原值':z<6.25?(read?'B 的网卡读取注册区，数据回到 A':'B 的网卡把数据直接写入授权范围'):z<done?'本地网卡向完成队列写入结果':'A 读取成功 CQE，B 的应用无需逐包参与'
   glass(24,365,752,55,c,.72)
   label(msg,400,392,c,19)
   return msg+'。上轨只展示 TCP 应用的数据方向。下轨展示请求、数据和本地完成，时间仅作示意。'
  }))
})()

