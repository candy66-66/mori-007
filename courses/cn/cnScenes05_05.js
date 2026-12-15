// Trace playback is a pure function of the reader's playhead, including rewind.
;(()=>{
 const mint='#61e7b2',violet='#d2adff'
 const btn=(k,t,f=false)=>'<button type="button" data-cmd="'+k+'" class="'+(f?'nFault':'')+'">'+t+'</button>'
 const slider=(k,t,a,b,step=1)=>'<label>'+t+' <input type="range" data-slider="'+k+'" min="'+a+'" max="'+b+'" step="'+step+'"><output data-num="'+k+'"></output></label>'
 function install(name,html,start,action,paint){
  function factory(root,k){
   const {C,Y,R,B,M,W,g,label,bg,rect,glass,glow,path,ripple,spring,ease,mix,focus,ring,alarm,shakeAt}=k
   const sliders=[...root.querySelectorAll('[data-slider]')],buttons=[...root.querySelectorAll('[data-cmd]')]
   let s
   function sync(){
    for(const el of sliders){
     const a=el.dataset.slider
     el.value=s[a];root.querySelector('[data-num="'+a+'"]').textContent=s[a]
    }
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.cmd===s.mode||s[b.dataset.cmd]===true))
   }
   function reset(){s={...start};sync()}
   function bind(cue){
    const change=(key,val)=>{
     if(val!==undefined)s[key]=val
     const time=action(s,key,root)
     sync();cue(typeof time==='number'?time:0)
    }
    for(const el of sliders)el.oninput=()=>change(el.dataset.slider,+el.value)
    for(const b of buttons)b.onclick=()=>change(b.dataset.cmd)
   }
   function draw(t,lab,less){
    const p=Math.min(5.999999,lab?t:t/3),i=Math.floor(p),u=p-i
    const state=lab?s:{...start}
    bg(105+p*100,186,C)
    function box(x,y,w,title,value,c=C,v=-1){
     const live=v>=0&&v<=1,dy=live&&!less?10*(1-spring(v*2)):0
     glass(x-w/2,y-32+dy,w,64,c,live?.95:.46,12)
     label(title,x,y-12+dy,M,15);label(String(value),x,y+11+dy,c,17)
     if(live)focus(x,y+dy,w+6,70,.75*Math.sin(Math.PI*v),c)
    }
    function hub(x,y,id,c=C,v=-1,r=26){
     const live=v>=0&&v<=1
     if(live){glow(x,y,66,c,.33);focus(x,y,r*2+15,r*2+15,.65*Math.sin(v*Math.PI),c)}
     rect(x-r,y-r,r*2,r*2,'#0b1c31',r)
     ring(x,y,r,c,live?3:1.6)
     label(id,x,y+(live&&!less?7*(1-spring(v*2)):0),c,18)
    }
    function beam(x,y,X,Z,v,c=C,arc=0){
     path(x,y,X,Z,c,v,arc);ripple(X,Z,c,(v-.96)*2.5)
    }
    function wire(a,b,v,c=C,arc=0,pad=26){
     const [x,y]=a,[X,Z]=b,d=Math.max(1,Math.hypot(X-x,Z-y)),dx=(X-x)/d,dy=(Z-y)/d
     const ex=X-pad*dx,ey=Z-pad*dy
     beam(x+pad*dx,y+pad*dy,ex,ey,v,c,arc)
     g.beginPath();g.moveTo(ex,ey);g.lineTo(ex-9*dx-4*dy,ey-9*dy+4*dx);g.lineTo(ex-9*dx+4*dy,ey-9*dy-4*dx);g.closePath();g.fillStyle=c;g.fill()
    }
    function finish(msg,bad=false,v=u){
     if(bad&&v>=0)alarm(v)
     rect(16,381,768,44,'#0b2034',11)
     label(msg,400+(bad?shakeAt(v):0),403,bad?R:C,16)
     return msg
    }
    const msg=paint({...k,box,hub,wire,beam,finish,t,lab,less,p,i,u,s:state})
    if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1,2,3,4,5,6]}
  }
  factory.controls=()=>html
  NightLab.register(name,factory)
 }
 install('cn_ctrl_vs_data',btn('normal','原始链路')+btn('update','提高 B–C 成本')+btn('stale','故障 · 冻结转发表',true)+slider('speed','每拍发包',1,5),
 {mode:'normal',speed:3},(s,k)=>{if(k!=='speed')s.mode=k},
 ({s,i,u,p,lab,C,Y,M,W,R,B,label,rect,glass,beam,hub,wire,box,finish})=>{
  const update=lab?s.mode!=='normal':i>=2,stale=s.mode==='stale',ready=update&&p>=3
  const installNew=ready&&!stale&&p>=4
  const via=installNew?'C':'B',cost=update?6:2
  const pts=[[74,110],[218,61],[218,155],[359,110]]
  label('控制平面  /  计算到 D 的路径',22,20,Y,16,'left')
  ;[[0,1,1],[0,2,4],[1,2,cost],[1,3,7],[2,3,1]].forEach(([a,b,w],j)=>{
   const [x,y]=pts[a],[X,Z]=pts[b],c=j===2&&update?Y:B
   beam(x,y,X,Z,(p-(j*.24))%2,c)
   label(String(w),(x+X)/2+(j===2?16:0),(y+Z)/2+(j===2?0:j%2?13:-13),W,15)
  })
  pts.forEach(([x,y],j)=>hub(x,y,'ABCD'[j],C,i===j?u:-1,21))
  box(506,99,186,'候选成本 · 经 B / C',update?'8   /   5':'4   /   5',Y,p-2)
  box(697,99,158,'控制面选路',ready?'A → C':'A → B',Y,p-3)
  beam(600,99,618,99,(p-2.56)*2.3,Y)
  rect(16,202,768,2,'#29465b',1)
  label('数据平面  /  每包只查本地表',22,224,C,16,'left')
  beam(699,133,699,245,(p-3)*1.1,stale?R:C)
  if(stale)label('×',699,203,R,32)
  box(692,279,178,'A 的 FIB · 目的 D','下一跳 '+via,stale?R:C,p-4)
  const line=installNew?['A','C','D']:['A','B','C','D']
  const gap=464/(line.length-1),start=53
  for(let j=1;j<line.length;j++){
   const x=start+(j-1)*gap
   for(let h=0;h<s.speed;h++)beam(x+23,295,x+gap-23,295,(p*1.6+h/s.speed-j*.19+10)%1,C,-8)
  }
  line.forEach((a,j)=>hub(start+gap*j,295,a,C,j===i?u:-1))
  label('下一跳序列   '+line.join(' → '),294,352,W,17)
  return finish(stale?'控制面已改选 C，A 的旧 FIB 仍把包送给 B':installNew?'新表生效 · A → C → D，总成本 5':update?'链路涨价 · 新选择安装前仍按旧表逐跳转发':'原路径 A → B → C → D · 代价 1 + 2 + 1 = 4',stale&&p>=3,p-3)
 })
 install('cn_loop_blackhole',slider('ttl','初始 TTL',2,12)+btn('ok','修复 B → C')+btn('loop','破坏 · B 指回 A',true)+btn('hole','破坏 · 删除 B 表项',true),
 {ttl:6,mode:'ok'},(s,k)=>{if(k!=='ttl')s.mode=k},
 ({lab,s,p,i,u,C,Y,R,M,W,wire,hub,label,box,finish,rect})=>{
  const mode=lab?s.mode:i<2?'ok':i<5?'loop':'hole'
  const phase=lab?p/6:i<2?p/2:i<5?(p-2)/3:p-5
  const cycle=mode==='loop',hole=mode==='hole',bad=cycle||hole
  const pts=[[90,155],[294,155],[498,155],[702,155]]
  const max=hole?1:cycle?s.ttl-1:Math.min(3,s.ttl-1)
  const pos=Math.min(max,phase*(max+1.2)),hop=Math.floor(pos),at=cycle?hop%2:hop
  const expired=hop===max&&!hole&&at!==3,stop=hole&&at===1
  label('目的 D    /    逐跳转发',24,28,W,20,'left')
  label('剩余 TTL   '+(expired?0:s.ttl-hop),774,28,bad||expired?R:Y,20,'right')
  const route=[1,cycle?0:hole?-1:2,3]
  route.forEach((dest,j)=>{
   if(dest>=0)wire(pts[j],pts[dest],j===at&&hop<max?(pos-hop)*1.15:-1,j===1&&cycle?R:C,cycle&&j<2?(j?42:-42):0)
   else label('× 无下一跳',396,155,R,18)
  })
  pts.forEach(([x,y],j)=>{
   const c=j===at?(bad||expired?R:Y):C
   hub(x,y,'ABCD'[j],c,j===at?pos-hop:-1)
   box(x,278,152,'ABCD'[j]+' 查目的 D',j===3?'本地交付':route[j]<0?'无表项':'→ '+'ABCD'[route[j]],j===1&&bad?R:c)
  })
  if(cycle)label('B → A',190,217,R,16)
  label(Array.from({length:hop+1},(_,j)=>'ABCD'[cycle?j%2:j]).join(' → '),400,348,W,16)
  return finish(stop?'黑洞 · B 没有可用出口，丢弃':expired?'TTL 耗尽 · 当前路由器丢弃，目的 D 未收到':at===3?'D 本地交付 · 终点无需再转发':cycle?'环路 · 每跳都消耗 TTL，转发表并未因此修好':'每台中间路由器只选下一跳',stop||expired||cycle,phase*(max+1.2)-max)
 })

})()
// Graph experiments use the reader's clock, e.g. p=3 marks the fourth shot.
;(()=>{
 const mint='#72efbf'
 const btn=(k,label,bad=false)=>'<button type="button" data-net="'+k+'" class="'+(bad?'nFault':'')+'">'+label+'</button>'
 const slider=(k,label,min,max,step=1)=>'<label>'+label+' <input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-tune="'+k+'"><output data-n="'+k+'"></output></label>'
 function install(key,html,defaults,change,paint){
  function factory(root,k){
   const {C,Y,R,M,W,bg,glass,rect,label,path,ripple,spring,focus,glow,alarm,g}=k
   const knobs=[...root.querySelectorAll('[data-tune]')],ops=[...root.querySelectorAll('[data-net]')]
   const canvas=root.querySelector('canvas')
   let s
   function sync(){
    knobs.forEach(el=>{
     const n=el.dataset.tune
     el.value=s[n]
     root.querySelector('[data-n="'+n+'"]').textContent=s[n]
    })
    ops.forEach(el=>el.setAttribute('aria-pressed',String(!!s[el.dataset.net])))
   }
   function reset(){s={...defaults};sync()}
   function bind(cue){
    function run(op){change(s,op);sync();cue(0)}
    knobs.forEach(el=>el.oninput=()=>{s[el.dataset.tune]=+el.value;run(el.dataset.tune)})
    ops.forEach(el=>el.onclick=()=>run(el.dataset.net))
   }
   function draw(t,lab,less){
    const p=Math.min(5.99999,lab?t:t/3),i=Math.floor(p),u=p-i
    const o=lab?s:defaults
    bg(130+p*90,180,o.bad?R:C)
    function edge([x,y],[X,Z],v,c=C,r=22,arrow=false,arc=0){
     const len=Math.hypot(X-x,Z-y),dx=(X-x)/len,dy=(Z-y)/len
     const endX=X-r*dx,endY=Z-r*dy
     path(x+r*dx,y+r*dy,endX,endY,c,v,arc)
     if(arrow){
      g.beginPath();g.moveTo(endX,endY)
      g.lineTo(endX-10*dx-5*dy,endY-10*dy+5*dx)
      g.lineTo(endX-10*dx+5*dy,endY-10*dy-5*dx);g.closePath();g.fillStyle=c;g.fill()
     }
    }
    function node([x,y],name,c=C,v=-1,r=22){
     const d=less||v<0?0:(1-spring(v*2))*9
     if(v>=0){ripple(x,y,c,v);glow(x,y,58,c,.27)}
     glass(x-r,y-r+d,2*r,2*r,c,.86,r)
     label(name,x,y+d,c,18)
    }
    function footer(txt,bad=false){
     rect(20,380,760,44,'#102238',11)
     label(txt,400,402,bad?R:W,16)
     if(bad&&lab)alarm(t)
     return txt
    }
    const msg=paint({...k,p,i,u,t,lab,less,s:o,edge,node,footer})
    if(lab)canvas.setAttribute('aria-label',msg)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,duration:()=>6,marks:()=>[0,1,2,3,4,5,6],start:()=>0}
  }
  factory.controls=()=>html
  NightLab.register(key,factory)
 }

 const names='ABCD'
 const cost=d=>Number.isFinite(d)?String(d):'∞'
 const net=s=>[[0,1,1],[0,2,s.ac],[1,2,s.bc],[1,3,s.bd],[2,3,1]]
 const defaults={ac:4,bc:2,bd:7,bad:false}
 const toggle=(s,key)=>{if(key==='bad')s.bad=!s.bad}
 function compute(s){
  const d=[Infinity,Infinity,Infinity,0],next=[-1,-1,-1,-1],done=[]
  const frames=[]
  const snapshot=()=>frames.push({d:d.slice(),next:next.slice(),done:done.slice()})
  snapshot()
  for(let round=0;round<4;round++){
   let x=-1
   for(let a=0;a<4;a++)if(!done.includes(a)&&d[a]<(x<0?Infinity:d[x]))x=a
   if(x>=0){
    done.push(x)
    for(const [a,b,w] of net(s)){
     if((s.bad&&b===3)||(a!==x&&b!==x))continue
     const y=a===x?b:a
     if(d[y]>d[x]+w){d[y]=d[x]+w;next[y]=x}
    }
   }
   snapshot()
  }
  return frames
 }
 install('cn_least_cost_tree',slider('ac','A–C',1,9)+slider('bd','B–D',1,9)+slider('bc','B–C',1,9)+btn('bad','隔离 / 恢复 D',true),defaults,toggle,
 ({s,lab,p,i,u,C,M,Y,W,R,B,edge,node,label,rect,glass,focus,footer})=>{
  const points=[[70,211],[235,101],[235,319],[414,211]]
  const step=lab?4:Math.min(4,i),frame=compute(s)[step]
  const {next,d,done}=frame
  const active=done[done.length-1]
  label('汇聚树   /   目的地 D',25,29,W,19,'left')
  label('边权对称 · 正整数',448,29,M,15,'right')
  const chain=[0]
  while(next[chain.at(-1)]>=0)chain.push(next[chain.at(-1)])
  const phase=(lab?p/2:p-4)*Math.max(1,chain.length-1)
  for(const [a,b,w] of net(s)){
   const cut=s.bad&&b===3
   const src=next[b]===a?b:a,dst=src===a?b:a
   const chosen=next[src]===dst,live=done.includes(src)
   const [x,y]=points[a],[X,Z]=points[b],mx=(x+X)/2,my=(y+Z)/2
   const hue=cut?R:chosen?live?C:Y:M
   const walk=chain.indexOf(src)
   edge(points[src],points[dst],chosen&&step===4&&walk>=0?(lab?phase%Math.max(1,chain.length-1):phase)-walk:-1,hue,23,chosen)
   if(!lab&&step>0&&step<4&&chosen&&dst===active)edge(points[dst],points[src],u*1.7,Y)
   rect(mx-15,my-13,30,26,'#101f35',8);label(cut?'×':w,mx,my,hue,17)
  }
  points.forEach((pos,j)=>node(pos,names[j],j===3?mint:done.includes(j)?C:Number.isFinite(d[j])?Y:s.bad?R:M,lab?p-j*.15:j===active?u:-1))
  glass(470,15,313,346,C,.48)
  label('到 D 的成本与下一跳',626,44,C,18)
  ;['节点','距离','下一跳','状态'].forEach((k,j)=>label(k,511+j*75,85,M,15))
  ;[3,2,1,0].forEach((j,h)=>{
   const y=128+50*h,c=done.includes(j)?mint:s.bad?R:Y
   if(j===active&&!s.bad)rect(484,y-19,284,38,C+'16',9)
   ;[names[j],cost(d[j]),next[j]<0?'—':names[next[j]],done.includes(j)?'确定':s.bad?'断开':'候选'].forEach((val,n)=>label(val,511+n*75,y,c,17))
   if(j===active&&!s.bad)focus(626,y,287,42,.64*Math.sin(u*Math.PI),C)
  })
  label(s.bad?'仅 D 可达自身':step<4?'已确定  '+(done.map(x=>names[x]).join(' · ')||'—'):chain.map(x=>names[x]).join(' → '),626,329,s.bad?R:W,18)
  return footer(s.bad?'D 的两条入边都断了，A、B、C 到 D 的距离为 ∞':step===4?'A 出发 · 剩余成本 '+chain.map(x=>d[x]).join(' → ')+'，每跳严格下降':['只给目的地 D 一个起始成本 0','先用 D 的直连边，给 B 和 C 报价','经 C，B 只花 2 + 1，A 暂时要 4 + 1','经 B 的总成本为 1 + 3，低于经 C 的 5'][step],s.bad)
 })
 install('cn_dv_vs_ls_preview',slider('bc','B–C 成本',1,4)+btn('bad','冻结 / 恢复 B 的 DV 报价',true),defaults,toggle,
 ({s,p,i,u,lab,edge,node,label,focus,glass,rect,C,Y,R,W,M,B,footer})=>{
  const {d,next}=compute({...s,bad:false})[4]
  const quote=s.bad?7:d[1],viaB=1+quote,viaC=4+d[2]
  const dv=viaB<viaC?1:2,ls=next[0]
  const ready=lab||i>=5
  const graph=[[53,165],[185,87],[185,238],[321,165]]
  for(let j=0;j<2;j++){
   const x=17+389*j,at=graph.map(([a,b])=>[x+a,b]),h=j?Y:C,sel=j?ls:dv
   glass(x,14,376,347,h,.62)
   label(j?'LS   /   A 收集链路记录':'DV   /   A 收集邻居报价',x+188,38,h,17)
   const route=sel===1?[0,1,2,3]:[0,2,3]
   for(const [a,b,w] of net(s)){
    const [ax,ay]=at[a],[bx,by]=at[b],mx=(ax+bx)/2,my=(ay+by)/2
    const k=route.indexOf(a),chosen=k>=0&&route[k+1]===b
    const flood=j&&i===3,fromC=!j&&i===1&&a===1&&b===2,fromBC=!j&&i===2&&a===0
    const v=p-5
    const progress=ready&&chosen?((lab?p%2/2:v)*(route.length-1)-k):-1
    const color=chosen&&ready?h:j||a===0?M:'#536678'
    edge(at[a],at[b],progress,color,19,ready&&chosen)
    if(flood||fromC||fromBC)edge(at[b],at[a],u*1.55,fromBC&&s.bad?R:h,19)
    if(j||a===0){
     rect(mx-11,my-11,22,22,'#0d192a',5)
     label(w,mx,my,h,15)
    }
   }
   at.forEach((z,a)=>node(z,names[a],a===0?h:a===3?mint:!j&&a===1&&s.bad?R:W,a===sel?u:-1,18))
   if(!j){
    label(s.bad?'旧报价 7':i<2&&!lab?'等待报价':'报 '+quote,x+277,87,s.bad?R:h,15)
    label(i<1&&!lab?'等待报价':'报 1',x+265,238,h,15)
   }
   label(j?'已知五条边，A 本地求解':i<2&&!lab?'只比较可用的邻居距离':'经 B：1 + '+quote+'     经 C：4 + 1',x+188,291,M,16)
   const show=ready||i>=(j?4:2)
   label(show?'首跳 '+names[sel]+'    成本 '+(j?d[0]:Math.min(viaB,viaC)):'等待信息',x+188,331,h,20)
   if(!lab&&(j?i===4:i===2))focus(x+188,327,310,46,.85*Math.sin(Math.PI*u),h)
  }
  return footer(s.bad?dv!==ls?'B 的旧报价使 A 误选 C；右侧地图仍能找到更便宜的路':'旧报价仍是 7 · 本次走 C 的代价已不高于走 B':ready?'相同权重 · DV 交换距离，LS 交换链路，稳定后最小成本相同':['同一个 A，同一个目的地 D','C 到 D 成本为 1，B 据此更新自己的距离','A 比较经 B 与经 C 的两份成本','链路记录逐跳传播，A 可以还原整张图','A 根据地图计算首跳和成本'][i],s.bad)
 })
})()

