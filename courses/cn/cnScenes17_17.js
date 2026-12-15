// CS 168 · Ethernet. A frame depends only on the selected experiment and the playhead.
;(()=>{
 const button=(key,name,bad=false)=>'<button type="button" data-action="'+key+'" class="'+(bad?'nFault':'')+'">'+name+'</button>'
 const menu=(key,name,options)=>'<label>'+name+'<select data-field="'+key+'">'+options.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
 const slider=(key,name,min,max,step)=>'<label>'+name+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-field="'+key+'"><output></output></label>'
 const green='#6aebba'
 function register(name,controls,init,setup){
  function make(root,k){
   const {g,C,Y,R,M,W,L,chip,label,rect,glow,path,ring,ripple,ease,clamp,spring,mix}=k
   const q=s=>root.querySelector(s)
   let s,quiet=false,clock,seek
   const fields=[...root.querySelectorAll('[data-field]')]
   const actions=[...root.querySelectorAll('[data-action]')]
   function line(a,b,c=L,w=1,dash=[]){
    g.save();g.setLineDash(dash);g.beginPath();g.moveTo(...a);g.lineTo(...b);k.stroke(c,w);g.restore()
   }
   function head(title,stat,c=C){
    rect(22,16,3,23,c,1);label(title,38,28,W,18,'left')
    label(stat,776,28,c,16,'right');line([22,52],[778,52])
   }
   function seat(pos,text,c=C,active=false,w=66){
    const [x,y]=pos
    if(active)glow(x,y,47,c,.38)
    chip(x,y,text,c,w)
    if(active)rect(x-w*.21,y+18,w*.42,2,c,1)
   }
   function pulse(a,b,u,c=C,text='',arc=0){
    if(u<0||u>1.36)return
    const [x,y]=a,[X,Z]=b
    path(x,y,X,Z,c,u,arc)
    if(text){
     const v=ease(u)
     g.save();g.translate(mix(x,X,v),mix(y,Z,v)+arc*Math.sin(v*Math.PI))
     const m=.75+.25*spring(3*u)
     g.scale(m,m);g.globalAlpha=1-ease((u-1)*3)
     rect(-22,-12,44,24,'#0a1c2a',7);label(text,0,0,c,14);g.restore()
    }
   }
   function charge(x,y,w,h,t,c=C){
    if(t<0||t>1)return
    k.focus(x,y,w,h,Math.sin(t*Math.PI),c);ripple(x,y,c,t)
   }
   const spec=setup({...k,q,head,line,seat,pulse,charge,quiet:()=>quiet})
   function sync(){
    for(const f of fields){
     f.value=s[f.dataset.field]
     if(f.type==='range')f.nextElementSibling.value=f.value
    }
    spec.sync?.(s)
   }
   function reset(){s=init();sync()}
   function change(key,value){
    const previous={...s}
    if(value!==undefined)s[key]=value
    const play=spec.act(s,key,previous,clock())
    sync();seek(typeof play==='number'?play:0,play!==false)
   }
   function bind(cue,time){
    seek=cue;clock=time
    for(const f of fields)f.oninput=()=>change(f.dataset.field,+f.value)
    for(const b of actions)b.onclick=()=>change(b.dataset.action)
   }
   function draw(t,lab,less){
    quiet=less
    const span=spec.duration||6,z=lab?6*t/span:t/3,j=Math.min(5,Math.floor(z)),u=z-j
    const [summary,c=C,flash=-1]=spec.paint(lab?s:init(),z,j,u,lab)
    if(flash>=0&&flash<1.1&&!less){
     if(lab)k.alarm(flash)
     else{const x=800*ease(flash);glow(x,218,145,R,.25*(1-flash));rect(x,52,2,318,R+'80',1)}
    }
    rect(20,385,760,42,'#0e1f32',12);rect(40,385,720,1,c+'66',0)
    label(summary,400,406,c,16)
    return summary
   }
   reset()
   const duration=()=>spec.duration||6
   return {reset,take:reset,start:()=>0,draw,bind,duration,marks:()=>spec.marks||Array.from({length:7},(_,i)=>i*duration()/6)}
  }
  make.controls=()=>controls
  NightLab.register(name,make)
 }

 const letters=['A','B','C','D']
 const fresh=()=>({src:0,dst:1,table:[0,0,0,0],tx:null,notice:'空表就绪 · 选择源与目的后发送'})
 register('cn_switch_learn',menu('src','源',letters)+menu('dst','目的',letters)+button('send','发送一帧')+button('reply','交换方向回复')+button('age','快进老化',true)+button('clear','清空表'),fresh,k=>{
  const {C,R,W,Y,L,M,bg,head,line,seat,pulse,charge,label,rect,glass,glow}=k
  const hosts=[[65,109],[423,109],[65,312],[423,312]]
  const ports=[[182,183],[306,183],[182,238],[306,238]]
  const entry=n=>[639,155+n*47]
  function tx(table,src,dst){
   const next=table.map(age=>Math.max(0,age-1))
   next[src]=5
   return {src,dst,prev:table,next}
  }
  const f1=tx(fresh().table,0,1),f2=tx(f1.next,1,0),f3=tx(f2.next,0,1)
  return {
   duration:4.5,marks:[0,1.3,2.1,2.9,4.5],
   act(s,key,old,time){
    if(old.tx)s.table=time>=1.3||key==='reply'?old.tx.next:old.tx.prev
    s.tx=null;s.expired=false
    if(key==='clear'){Object.assign(s,fresh());return false}
    if(key==='age'){
     s.table=[0,0,0,0];s.notice='快进 5 个时隙 · 旧记录已全部到期，再发需重新学习';s.expired=true;return
    }
    if(key==='reply'){[s.src,s.dst]=[s.dst,s.src]}
    if(s.src===s.dst){s.notice='请选择不同的源站和目的站';return false}
    if(key==='send'||key==='reply'){s.tx=tx(s.table,s.src,s.dst);return}
    s.notice='已选 '+letters[s.src]+' → '+letters[s.dst]+' · 点击发送一帧'
    return false
   },
   paint(s,z,j,u,lab){
    const f=lab?s.tx:j<3?f1:j<5?f2:f3
    const progress=lab?z/6:j<3?z/3:j<5?(z-3)/2:z-5
    const src=f?f.src:s.src,dst=f?f.dst:s.dst,learned=f&&progress>=1.3/4.5
    const table=f?(learned?f.next:f.prev):s.table
    const ready=!!f&&progress>=.53,known=!!table[dst],color=s.expired?R:ready&&!known?Y:C
    const route=letters[src]+' → '+letters[dst]
    bg(learned?567:211,174,color);head('01    /    MAC 自学习',route+'     ·     '+(ready?(known?'单播':'未知单播泛洪'):f?'接收':'待发'),color)
    for(let i=0;i<4;i++)line(hosts[i],ports[i],M+'7a',2)
    glass(161,156,166,109,C,.8)
    label('SW',244,196,W,22);label('查目的',244,225,M,14)
    for(let i=0;i<4;i++){
     const out=ready&&i!==src&&(!known||i===dst)
     seat(hosts[i],letters[i],i===src?C:i===dst?Y:M,out||i===src)
     label(i+1,...ports[i],W,15)
     if(out){
      pulse(ports[i],hosts[i],(progress-.58)/.31,i===dst?C:Y)
      if(progress>.88)label(i===dst?'接收':'丢弃副本',hosts[i][0],hosts[i][1]+37,i===dst?C:M,14)
     }
    }
    glass(488,68,295,294,M,.64)
    label('转发表   /   VLAN 1',635,92,W,17)
    ;['MAC','端口','剩余时隙'].forEach((n,i)=>label(n,535+90*i,122,M,14))
    table.forEach((v,i)=>{
     const y=entry(i)[1],on=learned&&i===src||ready&&i===dst
     rect(501,y-16,268,34,on?(i===src?C:Y)+'21':'#14263c',5)
     label(letters[i],535,y,v?W:M,17)
     label(v?i+1:'—',625,y,v?C:M,17)
     label(v||'—',715,y,v?Y:M,16)
     if(v)rect(504,y+16,260*v/5,2,C,1)
    })
    if(f){
     pulse(hosts[src],ports[src],progress/.28,C,letters[src])
     pulse([327,200],entry(src),(progress-.24)/.19,C,letters[src],-25)
     charge(...entry(src),274,42,(progress-.37)/.17,C)
     charge(...entry(dst),274,42,(progress-.50)/.19,Y)
    }
    return [!f?s.notice:!learned?'只从入端口学习源地址 · 观察 MAC '+letters[src]:'学到 '+letters[src]+' → 口 '+(src+1)+'    /    '+(!ready?'接着查询目的地址':known?'命中 '+letters[dst]+'，只发口 '+(dst+1):'目的未知，向其余 3 口各发一份'),color,s.expired?z:-1]
   }
  }
 })

 // For each pulse, forward on every link other than its exact ingress edge.
 const labs=['单环','多环 · S1–S2 双线','生成树']
 register('cn_l2_storm',menu('kind','拓扑',labs)+button('broadcast','发送 1 帧')+button('double','闭合多环',true)+button('tree','剪成树'),()=>({kind:0,go:false}),k=>{
  const {C,R,M,Y,W,L,g,glow,head,label,glass,rect,bg,seat,line,ring,ease,path,shakeAt}=k
  const coords=[[242,102],[79,312],[405,312]]
  const edgeSets=[[[0,1,0],[0,2,0],[1,2,0]],[[0,1,0],[0,2,0],[1,2,0],[0,1,-79]],[[0,1,0],[0,2,0]]]
  function split(edges,wave){
   const next=[]
   for(const [ignored,node,,incoming,count] of wave){
    edges.forEach(([a,b,arc],i)=>{
     if(i===incoming||node!==a&&node!==b)return
     const dst=node===a?b:a,found=next.find(e=>e[0]===node&&e[3]===i)
     if(found)found[4]+=count
     else next.push([node,dst,arc,i,count])
    })
   }
   return next
  }
  function count(wave){return wave.reduce((sum,w)=>sum+w[4],0)}
  return {
   duration:8,
   act(s,id){
    if(id==='tree')s.kind=2
    if(id==='double')s.kind=1
    s.go=true
   },
   paint(s,z,j,u,lab){
    const kind=lab?s.kind:j<3?0:j<5?1:2,edges=edgeSets[kind]
    const progress=lab?z*2.25:j<3?z*1.65:j<5?(z-3)*6:u*3
    const n=Math.floor(progress),frac=progress-n
    let wave=lab&&!s.go?[]:[[null,0,0,-1,1]]
    const history=[]
    let total=0
    for(let i=0;i<=n;i++){
     wave=split(edges,wave);history.push(count(wave));total+=count(wave)
    }
    const m=count(wave),hot=m>=16,c=hot?R:kind===2?green:Y
    bg(210,218,c);head('02    /    广播副本追踪',labs[kind]+'    ·    '+(lab&&!s.go?'待发':'第 '+(n+1)+' 跳'),c)
    for(const [a,b,arc] of edges)path(...coords[a],...coords[b],C,-1,arc)
    if(kind===2)line(coords[1],coords[2],R+'8a',1.5,[4,7])
    for(const [a,b,arc,i,num] of wave){
     const [x,y]=coords[a],[X,Z]=coords[b]
     const dots=Math.min(9,num)
     for(let q=0;q<dots;q++){
      const t=(frac+q/dots)%1
      const v=ease(t)
      const ax=x+(X-x)*v,ay=y+(Z-y)*v+arc*Math.sin(v*Math.PI)
      if(q===0){path(x,y,X,Z,c,t,arc);glow(ax,ay,23,c,.42)}
      for(let p=0;p<6;p++){
       const w=ease(t-p*.018)
       rect(x+(X-x)*w-2,y+(Z-y)*w+arc*Math.sin(w*Math.PI)-2,5,5,c+['ff','d0','a9','7b','52','34'][p],2)
      }
     }
    }
    coords.forEach(([x,y],i)=>{
     seat([x+(hot?shakeAt((n-4+frac)*.4):0),y],'S'+(i+1),c,!!m)
     if(wave.some(w=>w[1]===i))k.ripple(x,y,c,(frac-.75)*4)
    })
    label(kind===2?'阻塞':'无跳数上限',242,kind===2?341:254,c,15)
    label('起点 S1    /    广播 1 帧',244,369,M,14)
    glass(468,68,309,298,c,.65)
    label('本跳在途副本',623,96,M,16)
    label(m,623,145,c,44)
    label('累计链路发送   '+total,623,191,W,16)
    const cap=Math.max(8,...history)
    for(let i=0;i<14;i++){
     const h=96*(history[i]||0)/cap
     rect(491+19*i,221,13,97,L,2)
     if(h)rect(491+19*i,318-h,13,h,c,2)
    }
    label('当前纵轴上限 '+cap+' 份 · 按跳计',623,340,M,14)
    return [lab&&!s.go?'点击发送 1 帧，从 S1 的主机口开始':kind===2?'树上没有回路 · 两个邻居收到后没有别的桥间出口':kind===0?'单环仅有两份持续绕行 · 累计发送次数不断增加':'额外的边让副本再次分叉 · 光点按比例抽样，计数不省略',c,hot?progress-5:-1]
   }
  }
 })

 const topology=[[0,1],[0,2],[1,3],[2,3]]
 const roots=[[236,91],[64,219],[408,219],[236,348]]
 register('cn_stp_elect',slider('cost','S2–S4 开销',1,5,1)+button('run','重做选举')+button('cut','剪断活动主链路',true)+button('restore','修复链路'),()=>({cost:1,cut:false}),k=>{
  const {C,R,Y,M,W,L,mix,seat,line,pulse,label,rect,ring,glass,glow,head,bg}=k
  return {
   act(s,id){s.cut=id==='cut';if(s.cut)return 4},
   paint(s,z,j,u,lab){
    const fail=lab?s.cut:j>=4,initial=s.cost===1?2:3,backup=5-initial
    const cut=fail&&j>=4,choosing=j<3,recovered=cut&&j>=5
    const active=recovered?backup:initial,c=choosing?Y:recovered?green:cut?R:C
    bg(236,choosing?100:307,c);head('03    /    BPDU 与端口角色',choosing?'比较根 ID、开销、发送桥 ID':cut?recovered?'备用接管':'检测断链':'已收敛 · 3 条数据路径',c)
    for(let n=0;n<4;n++){
     const [p,q]=topology[n],a=roots[p],b=roots[q],broken=cut&&n===initial
     const blocked=!choosing&&n>1&&n!==active,revived=n===backup&&recovered
     const color=broken||blocked?R:choosing?Y:revived?green:C
     if(broken||blocked)line(a,b,color,1.6,[5,6])
     else line(a,b,color+'aa',revived?3:2)
     const point=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
     if(choosing){
      pulse(a,b,u*1.36,Y,'R'+(j===0?p+1:1),-22)
      pulse(b,a,u*1.36,C,'R'+(j===0?q+1:j===1&&q===3?2:1),22)
     }else if(broken){
      const [x,y]=point(.5);line([x-9,y-9],[x+9,y+9],R,3);line([x+9,y-9],[x-9,y+9],R,3)
     }else{
      if(revived)k.ripple(...point(.73),green,u*2)
      if(!blocked)pulse(a,b,u*1.32,color)
      for(const [f,word,col] of [[.27,'DP',Y],[.73,blocked?'BP':'RP',blocked?R:revived?green:C]]){
       const [x,y]=point(f);rect(x-19,y-11,38,22,'#071321',6);label(word,x,y,col,14)
      }
     }
     if(n===2)label('代价 '+s.cost,96,321,M,13)
    }
    roots.forEach((r,i)=>seat(r,'S'+(i+1),i===0?Y:i===3?c:C,i===0||i===3,65))
    label(j===0?'比较通告':j===1?'根候选 1':cut&&!recovered?'等待重算':'根桥 S1',236,197,c,17)
    label('S4 走 '+(j<2||cut&&!recovered?'—':'S'+active),236,232,W,16)
    glass(465,68,315,298,c,.63)
    ;['桥','根','开销','上游'].forEach((text,i)=>label(text,504+76*i,96,M,15))
    roots.forEach((pos,i)=>{
     const pending=j===0,second=j===1&&i===3,wait=i===3&&cut&&!recovered
     const root=pending?i+1:second?2:1
     const cost=!i||pending?0:i<3?1:second?s.cost:wait?'—':active===3?2:1+s.cost
     const via=!i||pending||wait?'—':i===3?'S'+(second?2:active):'S1'
     rect(478,117+i*39,288,32,i===3?c+'21':'#14273b',5)
     ;['S'+(i+1),'S'+root,cost,via].forEach((text,t)=>label(text,504+76*t,133+i*39,t===1?Y:W,15))
    })
    label('RP 根端口    ·    DP 指定端口',623,301,C,15)
    label('BP 阻塞    ·    × 断链',623,337,R,15)
    return [choosing?'邻居报出的根距离加上本地链路开销，才是候选距离':!cut?'S4 选 S'+initial+' · 朝 S'+backup+' 的口阻塞数据，仍处理 BPDU':!recovered?'S'+initial+' 与 S4 断开 · 切换前暂时无法到达 S4':'S4 经 S'+backup+' 到 S1 · 动画压缩了检测与收敛等待时间',c,j===4&&cut?u:-1]
   }
  }
 })

 const modes=['A → B 及 C → D','A ⇄ B','A → B 及 C → B']
 register('cn_hub_vs_switch',menu('mode','两路流量',modes)+button('compare','同时发送')+button('crowd','争用同一出口',true),()=>({mode:0}),k=>{
  const {C,R,Y,M,L,W,bg,glass,head,seat,line,pulse,rect,label,glow,ease}=k
  return {act(s,id){if(id==='crowd')s.mode=2},paint(s,z,j,u,lab){
   const kind=lab?s.mode:j>=5?2:j>=4?1:0
   const flows=kind===0?[[0,1],[2,3]]:kind===1?[[0,1],[1,0]]:[[0,1],[2,1]]
   const clash=j===1,c=clash||kind===2?R:C
   bg(j<3?205:590,178,c);head('04    /    每条链路 100 Mb/s',modes[kind],c)
   for(let side=0;side<2;side++){
    const x=207+386*side,center=[x,201],main=side?C:Y
    const points=[[x-122,143],[x+122,143],[x-122,257],[x+122,257]]
    const rate=side&&kind!==2?200:100
    glass(x-184,70,368,297,main,.55)
    label(side?'Switch   /   全双工':'Hub   /   共享介质',x,96,main,17)
    for(const p of points)line(p,center,M+'8a',1.6)
    const go=side?(lab||j>=3):true
    if(!side){
     if(j===0||clash){
      for(const [a] of flows)pulse(points[a],center,clash ? .66+u*.9 : u*.66,Y)
      if(clash&&u>.45){glow(x,201,86,R,.64);k.ripple(...center,R,(u-.45)*1.9)}
     }else{
      // Successful half-duplex transmission is repeated onto every other port.
      const n=j===2?0:j===3?1:u<.5?0:1,phase=j<4?u:(2*u)%1
      const [a,b]=flows[n]
      pulse(points[a],center,phase*2.4,Y)
      points.forEach((p,i)=>{if(i!==a)pulse(center,p,(phase-.43)*2.2,i===b?C:M)})
     }
    }else if(go){
     for(let r=0;r<2;r++){
      const [a,b]=flows[r],col=r===0?C:Y
      pulse(points[a],center,u*2.6,col,'',kind===1?(r===0?-16:16):0)
      if(kind!==2||!r)pulse(center,points[b],(u-.4)*2.08,col,'',kind===1?(r===0?-16:16):0)
     }
     if(kind===2){
      for(let i=0;i<5;i++)rect(x+48+i*10,212,7,13,u>.4+i*.1?R:L,2)
      label('排队',x+75,247,R,14)
     }
    }
    points.forEach((p,i)=>seat(p,letters[i],flows.flat().includes(i)?main:M,false,48))
    seat(center,side?'SW':clash&&u>.4?'冲突':'HUB',!side&&clash?R:main,go,80)
    label(side&&kind===2?'出口 B 限速':side?'两路可并行':'一次一帧',x-160,309,M,14,'left')
    label(rate+' Mb/s',x+158,309,side&&kind===2?R:main,18,'right')
    rect(x-155,333,310,7,L,3)
    const w=310*rate/200*ease(z*1.8)
    if(w>0)rect(x-155,333,w,7,side&&kind===2?R:main,3)
   }
   return [kind===2?'同一出口最多送 100 Mb/s · 拥塞排队不等于介质碰撞':clash?'共享端口同时发会冲突，须退避 · 下方标的是理想容量':kind===1?'同一对主机双向各 100 Mb/s · 单方向没有加倍':'两路单播的理想总容量 · 忽略帧开销、冲突及重传损失',c,kind===2?(lab?z:u):clash?u-.4:-1]
  }}
 })
})()
