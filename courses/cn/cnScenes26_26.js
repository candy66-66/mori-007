// CN 26 · Pointy-top axial coordinates. The colour classes have minimum
// same-channel centre spacing R sqrt(3K), for K = 3 and 7 respectively.
;(() => {
  function factory(root,k){
    const {bg,g,glass,stroke,rect,label,ring,ripple,glow,clamp,ease,C,B,Y,M,W,R,L}=k
    const q=s=>root.querySelector(s),three=q('[data-three]'),seven=q('[data-seven]')
    const splitKey=q('[data-split]'),faultKey=q('[data-fault]')
    const palette=[C,Y,'#bf9aff','#82eda4','#ff99b9',B,'#eadc83']
    let K,split,bad,entry
    function sync(){
      for(const [el,on] of [[three,K===3],[seven,K===7],[splitKey,split],[faultKey,bad]])el.setAttribute('aria-pressed',String(on))
      splitKey.textContent=split?'还原小区':'小区分裂'
      faultKey.textContent=bad?'恢复频段规划':'相邻两小区共用同一频段'
    }
    function reset(t=0){K=t>=6&&t<12?7:3;split=t>=12;bad=false;entry=0;sync()}
    function bind(cue){
      three.onclick=()=>{K=3;sync();cue(0)}
      seven.onclick=()=>{K=7;sync();cue(0)}
      splitKey.onclick=()=>{split=!split;sync();cue(0)}
      faultKey.onclick=()=>{bad=!bad;sync();cue(0)}
    }
    function draw(t,lab,less){
      const colors=lab?K:t>=6&&t<12?7:3, half=lab?split:t>=12, conflict=lab&&bad
      const age=lab?t:t%6, pulse=less?.7:.5+.5*Math.cos(t*4)
      const radius=half?33:33*Math.SQRT2, w=radius*Math.sqrt(3), cx=233,cy=213
      const status=conflict?R:C
      bg(cx,cy,status)
      label('经典蜂窝复用    /    K = '+colors,22,27,W,20,'left')
      label('总频谱 42 MHz    ·    '+(half?'小区面积减半':'原始小区'),777,27,Y,17,'right')
      glass(18,52,491,321,status,.64,14)
      function hex(x,y,c,alpha){
        g.beginPath()
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3-Math.PI/2
          g.lineTo(x+(radius-2)*Math.cos(a),y+(radius-2)*Math.sin(a))
        }
        g.closePath();g.save();g.globalAlpha=alpha;g.fillStyle=c;g.fill();g.restore()
        stroke(c+'aa',1.5)
      }
      g.save();g.beginPath();g.roundRect(20,54,487,317,13);g.clip()
      for(let j=-4;j<=4;j++)for(let i=-7;i<=7;i++){
        const x=cx+w*(i+j/2),y=cy+1.5*radius*j
        if(x<20-radius||x>508+radius||y<54-radius||y>371+radius)continue
        const special=conflict&&!j&&(i===0||i===1)
        const id=special?0:((i+(colors===3?2:3)*j)%colors+colors)%colors
        const c=palette[id], dist=Math.hypot(x-cx,y-cy)
        const sweep=less?0:Math.exp(-Math.pow((dist-315*ease(age/3))/42,2))
        hex(x,y,special?R:c,special?.22+.15*pulse:id===0?.29+.16*pulse:.11+.3*sweep)
        if(!id)glow(x,y,31,c,.19)
        if(Math.abs(x-263)<233&&Math.abs(y-213)<145){
          label('ABCDEFG'[id],x,y+4,c,half?16:19)
          if(!id)ring(x,y+4,half?16:21,special?R:C,1.6)
        }
      }
      if(conflict){
        const x=cx+w/2
        glow(x,cy,66,R,.5+.44*pulse)
        for(let i=0;i<7;i++)rect(x-8+(i%2)*7,cy-23+7*i,14,3,R,1)
        ring(x,cy,15+11*pulse,R,2.5);ripple(x,cy,R,t%1.8)
        rect(x-99,cy-75,198,32,'#32121f',8)
        label('同频并发   ·   边缘干扰',x,cy-59,R,16)
      }
      g.restore()
      glass(526,52,255,321,Y,.58)
      label('频率分组',544,82,M,16,'left')
      const unit=217/colors
      for(let i=0;i<colors;i++){
        const x=545+unit*i
        rect(x,102,unit-3,29,palette[i],5)
        label('ABCDEFG'[i],x+unit/2-1,117,'#081728',16)
      }
      label('每小区  '+42/colors+' MHz',654,157,W,19)
      rect(546,182,215,1,L,0)
      label('每片原小区面积',654,205,M,16)
      label((half?2:1)+' × '+42/colors+' MHz',654,238,C,24)
      label('理想频谱使用量',654,269,M,16)
      rect(548,290,210,10,L,4)
      rect(548,290,210*(half?2:1)*42/colors/28,10,C,4)
      label(conflict?'干扰削弱有效吞吐':half?'同面积资源 × 2':'同面积资源 × 1',654,337,status,18)
      const text=conflict?'相邻小区同时使用 A 组资源，边界终端听到两路强信号。':
        half?'半径缩到原来的 1/√2，每片原面积可容纳两倍小区。':
        colors===7?'七组轮换，同频站点间隔更大，每小区可用频谱也更窄。':
        '同字母使用同一组频谱。沿着青色圆圈找出彼此隔开的 A 组。'
      label(text,400,405,status,17)
      return text+' 面积比较按无限规则铺设近似，假设每赫兹效率不变。地图边缘仅显示局部。'
    }
    reset()
    return {draw,reset,bind,take:reset,start:()=>entry,duration:()=>6,marks:()=>[0,1.5,3,4.5,6]}
  }
  factory.controls=()=>'<button type="button" data-three>3 色复用</button><button type="button" data-seven>7 色复用</button>'+
    '<button type="button" data-split>小区分裂</button><button type="button" data-fault class="nFault">相邻两小区共用同一频段</button>'
  NightLab.register('cn_cell_reuse',factory)
})()

// Same deterministic measurement sequence for every replay and threshold.
// A trigger count is distinct from the number of completed handovers.
;(() => {
  const power=(t,i)=>{
    const edge=x=>Math.cos(10*x)*Math.exp(-x*x)
    return -67-3.2*Math.abs(t-(1+8*i))+(i===1?-1:1)*3.2*(edge(t-5)+edge(t-13))
  }
  const traces=Array.from({length:181},(_,j)=>[0,1,2].map(i=>power(j/10,i)))
  function decisions(h){
    const events=[]
    let current=0
    traces.forEach((v,j)=>{
      const best=v.indexOf(Math.max(...v))
      if(v[best]-v[current]>h){
        events.push({time:j/10,from:current,to:best})
        current=best
      }
    })
    return events
  }
  const plans=Array.from({length:9},(_,h)=>decisions(h))
  function factory(root,k) {
    const {bg,g,glass,label,glow,path,ring,stroke,rect,ripple,clamp,ease,mix,C,Y,M,W,R,B,L}=k
    const h=root.querySelector('[data-db]'),out=root.querySelector('[data-hys]'),fault=root.querySelector('[data-ping]')
    const palette=[C,Y,'#b9a2ff']
    let entry
    function sync(){
      out.value=h.value+' dB'
      fault.setAttribute('aria-pressed',String(+h.value===0))
      fault.textContent=+h.value===0?'恢复 4 dB 迟滞':'取消阈值迟滞 Hysteresis'
    }
    function reset(t=0){entry=t;h.value=4;sync()}
    function bind(cue){
      h.oninput=()=>{sync();cue(3)}
      fault.onclick=()=>{h.value=+h.value===0?4:0;sync();cue(3)}
    }
    function draw(t,lab,less){
      const db=lab?+h.value:4, events=plans[db].filter(e=>e.time<=t)
      const event=events.at(-1), delta=event?t-event.time:99, n=events.length
      const ping=n>1&&event.time-events[n-2].time<1, stalled=ping&&delta<1.6
      const active=event?(delta<.74?event.from:event.to):0
      const tint=stalled?R:palette[active]
      const X=u=>76+36*u, tx=X(t), station=i=>X(1+8*i)
      const P=v=>286+(-v-64)*1.54
      function line(a,b,x,y,c,w=1){g.beginPath();g.moveTo(a,b);g.lineTo(x,y);stroke(c,w)}
      bg(tx,170,tint)
      label('350 km/h   ·   高铁切换',23,25,W,19,'left')
      label('IP  10.8.0.7    /    迟滞 '+db+' dB    /    触发 '+n+' 次',778,25,tint,17,'right')
      g.save();g.beginPath();g.rect(0,46,800,155);g.clip()
      for(let i=0;i<3;i++){
        const x=station(i),c=palette[i]
        g.beginPath();g.arc(x,123,187,0,Math.PI*2)
        g.fillStyle=c+(i===active?'20':'09');g.fill();stroke(c+'70',1.5)
        for(let j=0;j<2;j++){
          g.beginPath();g.arc(x,100,12+j*6,3.6,5.82);stroke(c,1.8)
        }
        line(x,98,x-14,148,c,3);line(x,98,x+14,148,c,3)
        line(x-12,140,x+7,123,c,1.8);line(x+12,140,x-7,123,c,1.8)
        ring(x,98,4,c,3)
        label('基站 '+(i+1),x,61,c,17)
        if(i===active)glow(x,105,66,c,.3)
      }
      if(event&&delta<1.7){
        const from=station(event.from),to=station(event.to)
        if(delta<.34)path(tx,160,from,102,Y,delta/.34)
        else if(delta<.75)path(from,98,to,98,B,(delta-.34)/.41,-28)
        else{
          path(from,104,to,104,tint,(delta-.75)/.82,-27)
          path(from,107,to,107,tint,(delta-.9)/.74,-24)
        }
      }
      path(station(active),103,tx,159,tint,stalled?-1:(t%1.05)/1.05,-12)
      if(stalled)ripple(tx,170,R,delta/.75)
      for(let j=0;j<52;j++)rect(j*16,188,7,9,L,1)
      rect(0,188,800,3,M,1)
      // Tapered nose, dark windscreen, window strip and bogies.
      const x=tx-62
      rect(x,159,96,24,W,6)
      g.beginPath();g.moveTo(x+85,159);g.quadraticCurveTo(x+108,157,x+127,178)
      g.lineTo(x+120,183);g.lineTo(x+85,183);g.closePath();g.fillStyle=W;g.fill()
      for(let j=0;j<6;j++)rect(x+5+j*15,163,11,8,'#15304a',2)
      rect(x+94,164,14,7,'#15304a',3)
      rect(x,175,118,4,tint,1)
      for(const dx of [10,21,91,102])ring(x+dx,185,3,M,3)
      g.restore()
      const phase=!event||delta>=1.7?'测量邻区':delta<.34?'测量报告':delta<.75?'移交上下文':delta<1.4?'隧道转发在途包':'更新下行路径'
      glass(19,205,762,52,tint,.65)
      label('服务站 '+(active+1),38,231,tint,18,'left')
      label(stalled?'乒乓切换   /   缓冲耗尽':phase,335,231,stalled?R:W,18)
      label(stalled?'视频停顿':'视频连续',571,231,tint,16)
      for(let j=0;j<12;j++){
        const height=stalled?3:less?16:9+14*Math.abs(Math.sin(j*.65+t*4))
        rect(638+j*10,231-height/2,7,height,tint,2)
      }
      label('dBm',38,275,M,15)
      for(let d=70;d<=110;d+=20){
        const y=P(-d)
        label('−'+d,55,y,M,14,'right')
        line(76,y,724,y,L)
      }
      for(let i=0;i<3;i++){
        const c=palette[i]
        g.beginPath()
        for(let j=0;j<=Math.floor(t*10);j++)g.lineTo(X(j/10),P(traces[j][i]))
        g.lineTo(tx,P(power(t,i)));stroke(c,2.4)
        ring(tx,P(power(t,i)),3,c,3)
        label('站 '+(i+1)+'   '+power(t,i).toFixed(1)+' dBm',151+247*i,403,c,16)
      }
      for(const e of events){
        rect(X(e.time)-1,283,2,86,(db<4?R:W)+'66',1)
        rect(X(e.time)-2,375,4,6,db<4?R:W,1)
      }
      line(tx,282,tx,371,W+'a1',1.6)
      return (stalled?'同一对站点短时反复切换，本例播放缓冲耗尽。':
        '邻站强于当前站超过 '+db+' dB 时触发。竖线标出触发时刻，旧站可转送在途包。')+
        ' 这是固定轨迹的示意模型，省略其他触发条件，触发次数不等于成功切换次数。'
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>18,marks:()=>[0,3,4.6,5,5.4,5.85,6.4,7,9,12.5,13.1,13.5,14,15,18]}
  }
  factory.controls=()=>'<label>迟滞 <input type="range" min="0" max="8" step="1" data-db><output data-hys></output></label>'+
    '<button type="button" class="nFault" data-ping>取消阈值迟滞 Hysteresis</button>'
  NightLab.register('cn_handoff_train',factory)
})()

// One account, two roaming routes. Control messages and user data are animated separately.
;(()=>{
 const btn=(key,text,fail=false)=>'<button type="button" data-k="'+key+'"'+(fail?' class="nFault" aria-pressed="false"':'')+'>'+text+'</button>'
 function lab(html,build){
  function factory(root,k){
   const cv=root.querySelector('canvas'),api=build(root,cv,k)
   let entry=0
   const reset=()=>{entry=0;api.reset()}
   reset()
   function draw(t,live,less){
    const text=api.draw(t,live,less)
    if(cv.getAttribute('aria-label')!==text)cv.setAttribute('aria-label',text)
    return text
   }
   return {draw,bind:api.bind,start:()=>entry,take:t=>{reset();entry=api.take?(api.take(t)??t):t},reset,
    duration:()=>api.duration?api.duration():18,marks:()=>api.marks?api.marks():[0,3,6,9,12,15,18]}
  }
  factory.controls=()=>html
  return factory
 }
 NightLab.register('cn_5g_core_path',lab(btn(0,'经归属网')+btn(1,'本地分流')+btn(2,'切换至 4G')+btn(3,'仅看控制面')+btn(4,'让归属网拒绝漫游',true),
 (root,cv,k)=>{
  const {g,label,rect,glass,path,glow,stroke,bg,ease,alarm,C,Y,W,L,M,B,R}=k
  const buttons=[...root.querySelectorAll('[data-k]')]
  let lbo,lte,control,denied
  function sync(){
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String([!lbo,lbo,lte,control,denied][i])))
   buttons[2].textContent=lte?'切换至 5G':'切换至 4G'
   buttons[3].textContent=control?'显示用户面':'仅看控制面'
   buttons[4].textContent=denied?'恢复漫游授权':'让归属网拒绝漫游'
  }
  function reset(){lbo=lte=control=denied=false;sync()}
  function bind(cue){
   buttons.forEach((b,i)=>b.onclick=()=>{
    if(i<2)lbo=!!i
    if(i===2)lte=!lte
    if(i===3)control=!control
    if(i===4)denied=!denied
    sync();cue(denied?1.55:0)
   })
  }
  function draw(t,live){
   const local=live?lbo:t>=9,old=live&&lte,only=live&&control,u=live?t:t-9*(+local)
   const pts=[[64,234],[181,234],[340,234],[570,234],[340,321],[717,321],[340,123],[570,123]]
   const names=['UE',old?'eNB':'gNB',old?'S-GW':'V-UPF',old?'P-GW':'H-UPF',old?'P-GW':'本地出口','互联网',old?'MME':'AMF / SMF',old?'HSS':'归属控制面']
   const route=local?[0,1,2,4,5]:[0,1,2,3,5]
   const blocked=live&&denied&&u>=1.55,launched=u>=3&&!only&&!blocked
   bg(95+580*ease(u/7),launched?240:123,launched?C:Y)
   label((old?'4G':'5G')+'  /  '+(local?'本地分流':'经归属网出站'),24,30,W,20,'left')
   label('控制信令',555,30,Y,17)
   label('用户数据',716,30,C,17)
   glass(14,58,409,307,C,.34)
   glass(467,58,204,205,Y,.4)
   label('拜访网',40,82,M,16,'left')
   label('归属网',570,82,M,16)
   function edge(i,j,c,start,dur,active=true,arc=0){
    const a=pts[i],b=pts[j]
    path(...a,...b,active?c:M,active?(u-start)/dur:-1,arc)
   }
   // Control functions are grouped. The user payload never passes through their boxes.
   edge(0,1,Y,0,.45,true,-30)
   edge(1,6,Y,.45,.55)
   edge(6,7,Y,1,.55)
   edge(7,6,blocked?R:Y,1.55,.55,true,13)
   edge(6,2,Y,2.1,.85,!blocked)
   edge(7,3,Y,2.1,.85,!local&&!blocked)
   label(blocked?'拒绝漫游':'鉴权',453,100,blocked?R:Y,15)
   if(!only&&!blocked){
    const hops=local?[3,3.6,4.2,4.8,5.55]:[3,3.6,4.2,5.85,7.05]
    const back=hops[4]
    for(let i=0;i<4;i++){
     const a=route[i],b=route[i+1],h=hops[i],d=hops[i+1]-h
     edge(a,b,C,h,d)
     edge(b,a,C,back+.12+1.48*(3-i)/4,.37,true,-9)
    }
    label('GTP-U',260,256,C,15)
    if(!local)label(old?'S8 · GTP-U':'N9 · GTP-U',453,212,C,15)
    else label(old?'S5 · GTP-U':'N6',311,278,C,15,'right')
   }
   pts.forEach(([x,y],i)=>{
    const ctrl=i>=6,used=ctrl||i<2||!only&&!blocked&&route.includes(i)
    const c=!used?M:ctrl&&blocked?R:ctrl?Y:i<2&&!launched?Y:C
    const w=[67,77,94,104,106,112,127,133][i]
    glass(x-w/2,y-20,w,40,c,used?.95:.25,11)
    label(names[i],x,y,c,17)
   })
   if(blocked){
    alarm(u-1.55)
    label('会话未建立',529,292,R,17)
    const msg='归属网拒绝漫游，用户数据无法转发。本地分流也需要授权。'
    label(msg,400,402,R,17)
    return msg
   }
   if(!only){
    label('示例 RTT   '+(local?'24':'82')+' ms',529,292,local?C:B,16)
    if(old&&local)label('拜访网内出站',187,322,M,16)
   }
   const msg=only?'双方协同完成鉴权，控制面建立用户数据的转发路径。':u<3?'拜访网先与归属网协作，核验签约信息并设置会话路径。':local?'策略允许时在拜访网出站，访问附近服务可能少绕远路。':'数据穿过运营商之间的隧道，从归属网网关接入互联网。'
   label(msg,400,402,launched?C:Y,17)
   return msg+' 网元按功能简化，时延仅为一个近端业务示例，动画不按实际比例计时。'
  }
  return {reset,bind,draw,duration:()=>9,marks:()=>[0,1,2.1,3,4.2,5.55,7.1,9],take:t=>{lbo=t>=9;sync();return t-9*Number(lbo)}}
 }))
 // Each point is one lecture. The categories are a reading path, not extra protocol layers.
 const chapters=[
  ['L1','无线与光纤','比特怎样抵达下一站？',[[1,'互联网全景'],[25,'无线与 Wi-Fi'],[26,'蜂窝移动网络']]],
  ['L2','以太网','这一跳如何送对设备？',[[2,'分组、交换与封装'],[17,'以太网与生成树'],[18,'从入网到网页访问']]],
  ['L3','IP / BGP','下一跳从哪里来？',[[3,'地址与分层'],[4,'沙漏与端到端原则'],[5,'最小成本路径'],[6,'距离向量'],[7,'链路状态'],[8,'最长前缀匹配'],[9,'域间策略'],[10,'BGP 与 IP 首部']]],
  ['L4','TCP / BBR','如何可靠又有分寸地发？',[[11,'可靠交付'],[12,'TCP 实现'],[13,'公平性与 AIMD'],[14,'拥塞控制与队列']]],
  ['L7','DNS / HTTP / CDN','如何找到并分发内容？',[[15,'域名系统'],[16,'HTTP 与 CDN'],[23,'组播与应用层覆盖网']]],
  ['DC','数据中心与 AI','服务器如何协同？',[[19,'数据中心拓扑'],[20,'多路径与虚拟化'],[21,'软件定义网络'],[22,'主机网络加速'],[24,'集合通信']]]
 ]
 NightLab.register('cn_cs168_finale',lab(chapters.map(([id],i)=>btn(i,id==='DC'?'数据中心':id)).join('')+btn(6,'全部点亮')+btn(7,'移除唯一匹配路由',true),
 (root,cv,k)=>{
  const {g,bg,rect,glass,ring,ripple,label,stroke,glow,path,ease,clamp,C,Y,B,W,M,L,R}=k
  const colors=[C,B,'#ac9aff','#e4abff',Y,'#76f2b8']
  const hubs=[[116,115],[365,115],[365,238],[116,238],[116,361],[365,361]]
  const buttons=[...root.querySelectorAll('[data-k]')]
  let enabled=false,missing=false,previous=0
  function reset(){
   missing=false
   buttons[7].textContent='移除唯一匹配路由'
   buttons[7].setAttribute('aria-pressed','false')
  }
  function bind(cue,now){
   const jump=i=>{reset();cue(i===6?18:i*3+2.7,false)}
   buttons.slice(0,7).forEach((b,i)=>b.onclick=()=>jump(i))
   buttons[7].onclick=()=>{
    if(missing){reset();cue(previous,false);return}
    previous=now();missing=true
    buttons[7].textContent='恢复目标路由'
    buttons[7].setAttribute('aria-pressed','true')
    cue(8.7,false)
   }
   cv.onclick=e=>{
    if(!enabled)return
    const r=cv.getBoundingClientRect(),u=(e.clientX-r.left)*800/r.width,v=(e.clientY-r.top)*440/r.height
    const idx=hubs.findIndex(([x,y])=>Math.abs(u-x)<110&&Math.abs(v-y)<55)
    if(idx>=0)jump(idx)
   }
  }
  function draw(t,live,less){
   enabled=live
   const blocked=live&&missing,index=blocked?2:Math.min(5,Math.floor(t/3)),end=!blocked&&t>=17.9
   const active=chapters[index],tone=blocked?R:colors[index],lit=chapters.slice(0,index+1).reduce((q,h)=>q+h[3].length,0)
   bg(...hubs[index],tone)
   for(let i=0;i<132;i++){
    const x=(i*173+43)%797,y=(i*i*3+71*i+79)%438
    const a=less?1:.94+.46*Math.sin(t*1.6+i)
    rect(x,y,a,a,'#ccedff66',.6)
   }
   label('CS 168   /   互联网星图',24,28,W,20,'left')
   label(blocked?'L3 目的不可达':String(lit).padStart(2,'0')+' / 26 讲',462,28,tone,18,'right')
   for(let i=0;i<5;i++){
    const x=i*3+2.35
    path(...hubs[i],...hubs[i+1],blocked?(i<2?C:M):i<index||end?tone:M,blocked&&i>=2?-1:(t-x)/.75)
   }
   chapters.forEach(([id,title,,lessons],i)=>{
    const [x,y]=hubs[i],c=blocked&&i===2?R:colors[i],on=i<=index,now=i===index
    if(on)glow(x,y,110,c,now?.2:.1)
    const q=lessons.map(([n],j)=>{
     const a=2*Math.PI*j/lessons.length-.7
     return [x+100*Math.cos(a),y+48*Math.sin(a)]
    })
    g.beginPath();g.ellipse(x,y,100,48,0,0,2*Math.PI);stroke((on?c:M)+'52',1.3)
    for(let j=0;j<q.length;j++){
     const [a,b]=q[j],lit=on?c:M
     if(on){glow(a,b,14,c,.75);ripple(a,b,c,(t-3*i-j*.1)/.73)}
     rect(a-3,b-3,6,6,lit,3)
    }
    rect(x-79,y-24,158,48,'#091526',18)
    label(id,x,y-11,on?c:M,17)
    label(title,x,y+12,on?W:M,16)
   })
   glass(491,19,290,403,tone,.77)
   if(blocked){
    buttons.slice(0,7).forEach(b=>{if(b.getAttribute('aria-pressed')==='true')b.setAttribute('aria-pressed','false')})
    label('L3  /  路由查找失败',636,53,R,19)
    label('访问已知 IP 的远端网站',636,88,W,17)
    rect(512,111,248,1,L,0)
    const checks=[['L1','链路信号正常'],['L2','帧已交给网关'],['L3','网关无匹配路由'],['L4','TCP 握手未完成'],['L7','HTTP 请求未发出']]
    checks.forEach(([id,s],i)=>{
     const y=143+40*i
     label(id,515,y,i<2?C:i===2?R:M,16,'left')
     label(s,557,y,i===2?R:W,16,'left')
    })
    label('恢复路由后重试连接',636,380,R,16)
    return '网关没有匹配目的 IP 的路由，也没有默认路由。SYN 在网关被丢弃，TCP 连接无法建立。'
   }
   label(end?'26 讲  /  回到用户':active[0]+'  /  '+active[1],636,53,tone,19)
   label(end?'一次播放，六组问题':active[2],636,88,W,17)
   rect(512,111,248,1,L,0)
   const rows=end?chapters.map(([id,title])=>[id,title]):active[3]
   rows.forEach(([n,title],j)=>{
    const y=138+j*29
    label(String(n).padStart(2,'0'),515,y,end?colors[j]:tone,16,'left')
    label(title,557,y,W,16,'left')
   })
   const bottom=end?'从信号到服务，再回到屏幕。':'可在实验模式点选任意星群。'
   label(bottom,636,390,tone,16)
   if(live)buttons.forEach((b,i)=>{const val=String(i===(end?6:index));if(b.getAttribute?.('aria-pressed')!==val)b.setAttribute('aria-pressed',val)})
   return end?'26 讲全部点亮。点选任意星群重新查看相关讲次。':active[2]+' '+active[3].map(([n,s])=>'第 '+n+' 讲 '+s).join('，')+'。'
  }
  return {draw,bind,reset,marks:()=>[0,3,6,9,12,15,18]}
 }))
})()

