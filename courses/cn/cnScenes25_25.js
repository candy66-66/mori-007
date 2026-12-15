// CN 25 · A carrier-sense radius is a threshold contour. Its outline is
// intentionally independent of the moving wavefronts and the receive trace.
;(() => {
  const slots=[182,400,618], y=152, radius=250
  function radio(k,less) {
    const {g,glow,label,rect,stroke,ring,clamp,M,W,L}=k
    function field(i,c,active,age) {
      const x=slots[i]
      g.save()
      g.beginPath();g.rect(0,48,800,202);g.clip()
      g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fillStyle=c+'0d';g.fill()
      g.setLineDash([6,5]);stroke(c+'97',1.7);g.setLineDash([])
      if(active){
        glow(x,y,156,c,.29)
        for(let j=0;j<6;j++){
          const r=less?(j+1)*40:(age*218-j*45)%270
          if(r>10&&r<=250)ring(x,y,r,c+'ab',1.7)
        }
      }
      g.restore()
    }
    function node(i,c,title,info){
      const x=slots[i]
      if(i===1){
        rect(x-34,y-9,68,32,'#071727',9);stroke(c,2)
        for(const h of [-22,22])rect(x+h-2,y-30,4,22,c,2)
        for(let j=0;j<4;j++)rect(x-21+j*12,y+4,6,5,j===0?W:c,2)
      }else{
        rect(x-18,y-30,36,60,'#081625',7);stroke(c,2)
        rect(x-13,y-23,26,40,c+'3a',3);rect(x-5,y+22,10,2,c,1)
        for(let j=0;j<3;j++)rect(x-8+j*6,y+4-4*j,4,5+4*j,c,1)
      }
      rect(x-72,64,144,32,'#081829',10)
      label('ABC'[i]+(i===1?' · AP':' · 手机'),x,81,c,17)
      rect(x-84,191,168,51,'#071625ee',10)
      label(title,x,206,c,17)
      label(info,x,229,M,15)
    }
    function burst(t,c){
      if(t<0||t>1.2||less)return
      g.save()
      const u=clamp(t/1.2)
      g.globalAlpha=1-u
      glow(400,y,133,c,.78)
      for(let j=0;j<18;j++){
        const a=j*Math.PI/9, d=45+80*u*(.5+(j%3)*.3), dx=Math.cos(a),dy=Math.sin(a)
        g.beginPath();g.moveTo(400+dx*d,y+dy*d);g.lineTo(400+dx*(d+13),y+dy*(d+13));stroke(c,3)
      }
      g.restore()
    }
    return {field,node,burst}
  }
  function hidden(root,k){
    const {bg,g,label,rect,stroke,glow,glass,clamp,C,Y,R,M,W,L}=k
    const choices=[0,2,8].map(n=>root.querySelector('[data-lag="'+n+'"]'))
    let lag,entry
    function set(n){lag=n;choices.forEach((el,i)=>el.setAttribute('aria-pressed',String([0,2,8][i]===lag)))}
    function reset(t=0){entry=t;set(0)}
    function bind(cue){choices.forEach((el,i)=>el.onclick=()=>{set([0,2,8][i]);cue(0)})}
    function draw(t,lab,less){
      const d=lab?lag:0, a=t-3, z=t-3-d, fail=d<4, clashed=fail&&z>=1
      const hit=clashed&&a<5, color=clashed?R:C
      const {field,node,burst}=radio(k,less)
      const transmitting=u=>u>=0&&u<4
      const receiving=transmitting(a-1)||transmitting(z-1)
      bg(400,y,color)
      label('隐藏终端   /   A → B ← C',24,26,W,20,'left')
      label('虚线为侦听边界   ·   A、C 互不可闻',777,26,M,16,'right')
      field(0,C,transmitting(a-1)||transmitting(a),a)
      field(2,Y,transmitting(z-1)||transmitting(z),z)
      if(hit)glow(400,y,113,R,.53)
      if(fail)burst(z-1,R)
      function sender(i,u,c){
        node(i,c,u<0?'本地空闲':u<4?'正在发射':u<6?'等待确认':fail?'确认超时':'传输结束',
          u<0?'听不到另一端':u<4?'DATA → B':u<6?'等待链路 ACK':fail?'需退避再试':'无帧重叠')
      }
      sender(0,a,C);sender(2,z,Y)
      node(1,color,hit?'两路干扰':clashed?'校验失败':receiving?'单路到达':'等待接收',
        clashed?'不回 ACK':receiving?'解调数据':'接收端视角')
      glass(21,259,758,113,color,.45)
      label('B 处波形',38,285,W,17,'left')
      label('示意慢放',38,313,M,16,'left')
      label('重叠区',38,343,R,16,'left')
      const px=u=>141+u*34, end=px(t)
      const trace=(s,c,j)=>{
        const start=s+4
        rect(px(start),277,136,58,c+'10',5);stroke(c+'5c',1)
        if(t<=start)return
        g.beginPath()
        for(let x=0;x<=Math.min(136,(t-start)*34);x++){
          const value=Math.sin(x*(j?.49:.35)+j*1.74)*(11+7*Math.cos(x*.12))
          g.lineTo(px(start)+x,305+value)
        }
        stroke(c,2)
      }
      rect(141,305,612,1,L,0)
      trace(0,C,0);trace(d,Y,1)
      if(clashed){
        const extent=34*clamp((t-4-d)/(4-d))*(4-d)
        rect(px(4+d),275,extent,61,R+'41',3)
        rect(px(4+d),344,extent,5,R,2)
        for(let i=0;i<extent-3;i+=5){
          const h=8+18*Math.abs(Math.sin(i*6.8))
          rect(px(4+d)+i,305-h,2,2*h,R+'aa',1)
        }
      }
      rect(end,270,2,88,W,1)
      const text=clashed?(hit?'两路等强信号在 B 处叠加，两个发送者都没有听见对方。':
        '帧校验未通过。A、C 只能从确认超时发现这次传输失败。'):
        d===8?'两帧错开，B 可以逐帧解调。隐藏关系仍然存在。':'两端各自听到空闲，接收端的环境却可能不同。'
      label(text,400,404,color,17)
      return text+' 波形与传播延迟只用于示意，设两路等强且没有捕获效应。'
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>18,marks:()=>[0,3,4,5,6,8,10,12,16,18]}
  }
  hidden.controls=()=>'<button type="button" data-lag="0" class="nFault">同时发射</button>'+
    '<button type="button" data-lag="2">C 迟半帧</button><button type="button" data-lag="8">完全错开</button>'
  NightLab.register('cn_hidden_terminal',hidden)

  function rts(root,k){
    const {bg,glass,glow,rect,ring,label,path,clamp,C,B,Y,W,L,M,R}=k
    const buttons=[1,2].map(i=>root.querySelector('[data-drop="'+i+'"]'))
    let fault,entry
    function sync(){buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i+1===fault)))}
    function reset(t=0){fault=0;entry=t;sync()}
    function bind(cue){
      buttons.forEach((el,i)=>el.onclick=()=>{fault=fault===i+1?0:i+1;sync();cue(0)})
      root.querySelector('[data-good]').onclick=()=>{fault=0;sync();cue(0)}
    }
    function draw(t,lab,less){
      const {field,node,burst}=radio(k,less)
      const miss=lab&&fault===1, race=lab&&fault===2
      const rts=t<2.5, cts=!race&&t>=3&&t<5.5
      const data=!race&&t>=6&&t<12, ack=!race&&!miss&&t>=12.5&&t<15
      const clash=race?t>=1:miss&&t>=9, nav=!race&&!miss&&t>=5.5&&t<15
      const tint=clash?R:nav?Y:C
      bg(400,y,tint)
      label('RTS / CTS    ·    虚拟载波侦听',23,26,W,20,'left')
      label(race?'故障   /   同时申请':miss?'故障   /   C 漏听许可':'预约包含最后的 ACK',776,26,miss||race?R:C,17,'right')
      field(1,B,cts||ack,cts?t-3:t-12.5)
      if(rts||data)field(0,C,true,rts?t:t-6)
      if(race&&rts||miss&&t>=8&&t<12)field(2,R,true,race?t:t-8)
      if(rts)path(205,y,363,y,C,t/2.5)
      if(cts||ack){
        const p=(t-(cts?3:12.5))/2.5
        path(363,y,205,y,B,p)
        if(cts)path(438,y,595,y,miss?R:B,p)
      }
      if(data)path(205,y,363,y,C,((t-6)%1.2)/1.2)
      if(race&&rts||miss&&t>=8&&t<12)path(595,y,438,y,R,race?t/2.5:(t-8)%1)
      if(clash){glow(400,y,88,R,.42);burst(t-(race?1:9),R)}
      if(nav){ring(618,y,37,L,4);ring(618,y,37,Y,4,(15-t)/9.5)}
      node(0,C,rts?'发送 RTS':race?'等不到 CTS':t<5.5?'等候许可':t<6?'SIFS':data?'发送 DATA':t<15?'等待 ACK':miss?'确认超时':'收妥 ACK',
        rts?'声明剩余时长':race?'退避重试':data?'载荷传输':miss&&t>=15?'需重传':'发送端')
      node(1,clash?R:B,clash?race?'RTS 冲突':'DATA 冲突':rts?'接收 RTS':cts?'回复 CTS':data?'接收 DATA':ack?'发送 ACK':t>=15?'交付成功':'SIFS',
        clash?race?'无法许可':'不回 ACK':cts?'地址指向 A':'接收端')
      node(2,clash?R:Y,race?rts?'发送 RTS':'申请失败':nav?'NAV 静默':miss&&t>=8?t<12?'发射干扰':'无确认':t>=15?'可重新竞争':t>=5.5?'未设 NAV':cts?'旁听 CTS':'听不到 A',
        nav?'剩余 '+Math.ceil(100*(15-t)/9.5)+'%':miss&&t>=5.5?'漏听许可':'隐藏终端')
      glass(21,258,758,112,tint,.56)
      const px=v=>105+36*v
      label('空口',37,289,W,17,'left');label('C 计时',37,335,M,16,'left')
      rect(105,271,648,35,L,5);rect(105,326,648,18,L,6)
      for(const [s,e,title,c] of [[0,2.5,'RTS',C],[3,5.5,'CTS',B],[6,12,'DATA',C],[12.5,15,'ACK',B]]){
        const skip=race&&s>0||miss&&s===12.5
        if(skip)continue
        const color=(race&&s===0||miss&&s===6)&&clash?R:c
        rect(px(s),271,36*(e-s),35,color+'35',4)
        if(t>s)rect(px(s),271,36*(Math.min(t,e)-s),35,color+'54',4)
        label(title,px((s+e)/2),289,W,16)
      }
      if(!miss&&!race){
        rect(px(5.5),326,342,18,Y+'45',5)
        if(nav)rect(px(t),326,36*(15-t),18,Y,5)
        label('NAV',px(5.5)-11,335,Y,16,'right')
      }else label('无有效预约',433,335,R,16)
      rect(px(t)-1,266,2,88,W,1)
      const msg=race?'短请求也会相撞。双方都没有取得 CTS，需要退避后重试。':
        miss?'C 未解码 CTS，仍会在本地空闲时发包，导致 B 接收长帧失败。':
        rts?'A 用短帧申请发送，声明后续交换所需的时间。':
        t<5.5?'B 向 A 返回 CTS，覆盖范围内的 C 也可以旁听。':
        t<12?'C 看不到 A 的数据，但 NAV 尚未归零，继续保持静默。':
        t<15?'ACK 也在预约之内。短间隔 SIFS 为响应留出优先机会。':
        '预约到期。C 仍需检查信道并按规则竞争。'
      label(msg,400,405,tint,17)
      return msg+' 时间条按示意缩放，帧间窄缝代表 SIFS。'
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>18,marks:()=>[0,2.5,3,5.5,6,8,9,12,12.5,15,18]}
  }
  rts.controls=()=>'<button type="button" data-good>正常预约</button><button type="button" class="nFault" data-drop="1">C 漏听 CTS</button>'+
    '<button type="button" class="nFault" data-drop="2">两端 RTS 相撞</button>'
  NightLab.register('cn_rts_cts',rts)
})()

// 802.11 timing is stretched for reading. Replaying or scrubbing never rerolls a counter.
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
   return {draw,bind:api.bind,start:()=>entry,take:t=>{reset();entry=t;if(api.take)api.take(t)},reset,
    duration:()=>api.duration?api.duration():18,marks:()=>api.marks?api.marks():[0,3,6,9,12,15,18]}
  }
  factory.controls=()=>html
  return factory
 }
 NightLab.register('cn_csma_ca_backoff',lab(btn(0,'重新摇号')+btn(1,'还原 2 / 4 / 6')+btn(2,'取消随机退避，空闲就一起抢发',true),
 (root,cv,k)=>{
  const {label,rect,glass,ripple,ring,glow,path,bg,clamp,alarm,C,Y,B,W,R,L,M}=k
  const ids=[0,1,2],phone='ABC',colors=[C,Y,B],buttons=[...root.querySelectorAll('[data-k]')]
  const roll=cw=>Math.floor(Math.random()*(cw+1))
  function schedule(input,fail=false){
   const left=input.slice(),cw=[7,7,7],steps=[]
   let t=0
   function add(kind,len,winners=[],collision=false){
    steps.push({kind,start:t,end:t+len,winners,collision,left:left.slice(),cw:cw.slice()});t+=len
   }
   for(let round=0;round<(fail?5:12)&&left.some(v=>v!==null);round++){
    add('DIFS',1.5)
    while(!left.includes(0)){
     add('空闲槽',.75)
     ids.forEach(i=>{if(left[i]!==null)left[i]--})
    }
    const who=ids.filter(i=>left[i]===0),lost=who.length>1
    add('DATA',1.8,who,lost)
    if(lost){
     add('确认超时',1.2,who,true)
     for(const i of who){
      cw[i]=Math.min(31,cw[i]*2+1)
      left[i]=fail?0:roll(cw[i])
     }
    }else{
     add('SIFS',.3,who)
     add('ACK',.9,who)
     left[who[0]]=null
    }
   }
   steps.push({kind:'结束',start:t,end:t,winners:[],collision:false,left,cw})
   return steps
  }
  const demo=schedule([2,4,6])
  let rounds,bad,last
  function load(list,fault=false){
   bad=fault;rounds=list;last=list.at(-1).end
   buttons[2].setAttribute('aria-pressed',String(bad))
   buttons[2].textContent=bad?'恢复随机退避':'取消随机退避，空闲就一起抢发'
  }
  function reset(){load(demo)}
  function bind(cue){
   buttons[0].onclick=()=>{load(schedule(ids.map(()=>roll(7))));cue(0)}
   buttons[1].onclick=()=>{reset();cue(0)}
   buttons[2].onclick=()=>{bad?reset():load(schedule([0,0,0],true),true);cue(0)}
  }
  function draw(t,live,less){
   const list=live?rounds:demo,fail=live&&bad
   const step=list.find(o=>o.end>t+1e-7)||list.at(-1)
   const {left,winners,kind,start,end,collision,cw}=step,elapsed=t-start,progress=clamp(elapsed/Math.max(.01,end-start))
   const busy=winners.length>0,finish=kind==='结束',ok=left.filter(n=>n===null).length
   const col=collision||fail?R:busy?colors[winners[0]]:C
   bg(400,130,col)
   label('空口竞争  /  '+kind,24,30,col,20,'left')
   label('成功交付  '+ok+' / 3 帧',775,30,W,18,'right')
   glass(318,59,164,46,col,.8,13)
   label(collision?'AP  ·  碰撞':busy?'AP  ·  '+phone[winners[0]]:'AP  ·  空闲',400,82,col,18)
   for(const i of ids){
    const x=147+i*253,n=left[i],win=winners.includes(i),done=n===null
    const tag=done?'已完成':win?collision?'无确认':kind==='DATA'?'发送中':kind==='ACK'?'接收确认':'等确认':busy?'冻结':finish?'未交付':kind==='DIFS'?'先侦听':'倒计时'
    const c=done?M:collision&&win?R:colors[i]
    const a=[x,175],b=[355+45*i,105],reply=kind==='ACK'
    path(...(reply?b:a),...(reply?a:b),win?c:M,win&&(reply||kind==='DATA')?progress:-1)
    if(win&&collision&&kind==='DATA'){ripple(400,88,R,elapsed/1.5);alarm(elapsed)}
    glass(x-105,175,210,143,c,win?.94:.46)
    label('手机 '+phone[i],x-85,199,c,17,'left')
    label(tag,x+85,199,win?c:M,16,'right')
    ring(x,253,30,L,4)
    ring(x,253,30,c,4,done?1:!busy&&kind==='空闲槽'?1-progress:1)
    label(done?'✓':n,x,254,done?M:W,26)
    label('CW = '+cw[i],x,302,M,15)
   }
   const total=list.at(-1).end
   for(const o of list){
    if(o.end===o.start)continue
    const c=o.collision?R:o.kind==='空闲槽'?B:o.kind==='DIFS'?M:o.kind==='SIFS'?L:o.kind==='ACK'?W:colors[o.winners[0]]
    rect(26+748*o.start/total,342,Math.max(.7,748*(o.end-o.start)/total-1),13,c,2)
   }
   rect(25+748*t/total,335,3,28,W,1)
   const info=fail?'三台设备每次都选 0，同步发送，无法收到 ACK。':finish?ok===3?'三帧全部交付。改变抽签结果，再看谁先发送。':'观察时间结束，仍有未确认的帧。':collision?'多个计数器同时归零。确认超时后扩大窗口，分别重抽。':busy?phone[winners[0]]+' 占用本轮交换，其余未完成设备保留剩余槽数。':kind==='DIFS'?'先等待连续空闲的 DIFS，所有计数器保持原值。':'每经过一个完整的空闲槽，未完成设备的计数器减一。'
   label(info,400,397,col,17)
   return info+' 演示按事件展开，时间轴非实际时长。'
  }
  return {draw,reset,bind,duration:()=>last,marks:()=>rounds.map(o=>o.start)}
 }))
 const slider=(key,name,max)=>'<label>'+name+'<input data-k="'+key+'" type="range" min="1" max="'+max+'" step="1"><output data-out="'+key+'"></output></label>'
 NightLab.register('cn_wireless_attenuation',lab(slider('d','距离',30)+btn('wall','移入水泥墙',true)+btn('near','回到近处'),
 (root,cv,k)=>{
  const {g,rect,label,glow,ring,glass,stroke,bg,clamp,ease,mix,C,B,Y,R,W,M,L}=k
  const get=key=>root.querySelector('[data-k="'+key+'"]'),slider=get('d'),wall=get('wall')
  const modes=['失联','BPSK','QPSK','16-QAM','64-QAM','256-QAM'],bits=[0,1,2,4,6,8]
  const levels=[4,10,18,24,30]
  const film=t=>[1+9*ease((t-2)/6)+16*ease((t-15)/3),ease((t-9)/2)]
  let d,cover,drag,anchor,labMode=false
  function set(dist,wallLevel){
   d=Math.min(30,Math.max(1,Math.round(dist)));cover=clamp(wallLevel)
   slider.value=d;root.querySelector('[data-out="d"]').textContent=d+' m'
   wall.textContent=cover>=.5?'撤去水泥墙':'移入水泥墙'
   wall.setAttribute('aria-pressed',String(cover>=.5))
  }
  const reset=()=>{drag=null;set(1,0)}
  function bind(cue,now){
   slider.oninput=()=>{set(+slider.value,cover);cue(now(),false)}
   wall.onclick=()=>{set(d,+!(cover>=.5));cue(now(),false)}
   get('near').onclick=()=>{reset();cue(0,false)}
   const point=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*440/r.height]}
   cv.onpointerdown=e=>{
    if(!labMode)return
    const [x,y]=point(e)
    if(Math.abs(x-145)<36&&y>100&&y<355){drag='wall';anchor=y+204*cover}
    else if(x>175&&x<588&&y>90&&y<323)drag='phone'
    else return
    cv.setPointerCapture(e.pointerId);cv.onpointermove(e)
   }
   cv.onpointermove=e=>{
    if(!labMode||!drag)return
    const [x,y]=point(e)
    if(drag==='phone')set((x-205)/12+1,cover)
    else set(d,(anchor-y)/204)
    cue(now(),false)
   }
   cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>{
    if(drag==='wall'){set(d,+(cover>=.5));cue(now(),false)}
    drag=null
   }
  }
  function draw(t,live,less){
   labMode=live
   if(cv.style)cv.style.touchAction=live?'none':'auto'
   const [dist,w]=live?[d,cover]:film(t),wallOn=w>=.5
   const snr=42-20*Math.log10(dist)-(wallOn?16:0),id=levels.filter(x=>x<=snr).length
   const hue=id===0?R:id<3?Y:C,x=205+12*(dist-1),top=302-w*204
   bg(x,203,hue)
   label('接收端  /  '+dist.toFixed(1)+' m',24,31,W,20,'left')
   label('SNR  '+snr.toFixed(1)+' dB',774,31,hue,21,'right')
   glass(22,65,563,280,M,.37)
   rect(52,201,x-52,2,L,1)
   for(let i=0;i<12;i++){
    const r=25+(i+(less?.45:(t*.88)%1))*40
    if(r>x-78)continue
    g.beginPath();g.arc(70,201,r,-.76*111/(r+90),.76*111/(r+90))
    stroke(wallOn&&r>75?Y+'5e':C+'bb',2)
   }
   rect(47,196,49,26,B,6);rect(54,174,4,24,B,2);rect(84,174,4,24,B,2)
   label('AP',71,246,M,17)
   for(let j=0;j<6;j++){
    const h=top+j*22
    if(h>323)break
    rect(128,h,34,20,wallOn?'#b98c62':'#75879e',3)
    rect(134,h+4,20,2,'#ffffff50',1)
   }
   label('↕',145,top+10,W,16)
   label(wallOn?'墙损耗 16 dB':'墙外移 · 无附加损耗',45,88,wallOn?Y:M,15,'left')
   glow(x,201,54,hue,.34)
   rect(x-21,161,42,80,hue,9);rect(x-17,166,34,65,'#10283f',5)
   for(let i=0;i<5;i++)rect(x-13+5.5*i,218-6*i,4,5+6*i,i<id?hue:L,2)
   label('↔',x,260,hue,21)
   label('拖动手机改距离，上下拖墙改变遮挡',371,316,M,16)
   glass(600,65,177,280,hue,.73)
   label(modes[id],688,95,hue,21)
   const side=id?2**(bits[id]/2):0,cols=id===1?2:side,rows=id===1?1:side
   rect(620,195,137,1,L,1);rect(688,126,1,138,L,1)
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const px=688+128*((i+.5)/cols-.5),py=195+128*((j+.5)/rows-.5)
    const sz=cols===16?4:cols===8?6:9
    rect(px-sz/2,py-sz/2,sz,sz,hue,sz/2)
   }
   if(!id)label('×',688,195,R,36)
   label(id?bits[id]+' bit / 符号':'低于门限',688,292,hue,17)
   label('理想星座点',688,319,M,15)
   for(let j=0;j<6;j++){
    const xx=24+126*j
    rect(xx,364,121,56,j===id?hue:'#162a41',8)
    label(modes[j],xx+60,381,j===id?'#071324':M,16)
    label(j?'≥ '+levels[j-1]+' dB':'< 4 dB',xx+60,404,j===id?'#071324':M,15)
   }
   return '信噪比 '+snr.toFixed(1)+' dB，'+(wallOn?'墙体附加损耗 16 dB。':'无墙体损耗。')+'示意档位为 '+modes[id]+'，门限和墙损耗仅用于教学。'
  }
  return {reset,bind,draw,take:t=>set(...film(t))}
 }))
})()

