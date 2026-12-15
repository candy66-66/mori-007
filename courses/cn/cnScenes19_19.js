// CS 168 · Protocol lab. A frame depends only on the selected experiment and the playhead.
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
    sync();seek(typeof play==="number"?play:0,play!==false)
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


 // Each flow is a full-duplex pair. All displayed rates count only one direction.
 register('cn_dc_oversub',slider('pairs','活跃对数',1,4,1)+slider('up','上行路数',1,4,1)+button('burst','四对突发 · 单路上行',true)+button('fix','补齐四路'),()=>({pairs:4,up:1}),k=>{
  const {C,Y,W,M,R,L,head,bg,rect,label,seat,line,pulse,glow,shakeAt,ease,glass}=k
  return {act(s,id){if(id==='burst'){s.pairs=4;s.up=1}if(id==='fix')s.up=4},
   paint(s,z,j,u,lab){
    const a=lab?s.pairs:[0,1,2,4,4,4][j],n=lab?s.up:j===5?4:1
    const overload=a>n,demand=a*10,rate=10*Math.min(a,n),t=lab?z:j<2?0:j<5?z-2:0
    const c=overload?R:C,load=overload?Math.min(1,t*(a-n)*.7):0
    bg(400,187,c);head('机架互传    /    全双工',a+' 对 · '+n+' × 10 Gb/s    /    每方向',c)
    const mid=192
    for(let side=0;side<=1;side++){
     const x=side?732:68,X=side?589:211
     const dst=[side?634:166,mid]
     for(let i=0;i<4;i++){
      const y=97+i*62,on=i<a,p=[x+(side?-35:35),y]
      line(p,dst,L,2)
      if(on){
       const v=(z*1.6+i*.21)%1
       pulse(p,dst,v,side?Y:C,'',-8)
       pulse(dst,p,(v+.37)%1,side?C:Y,'',8)
      }
      seat([x,y],'H'+(i+4*side),on?W:M,on,66)
     }
     seat([X,mid],side?'ToR R':'ToR L',C,true,87)
    }
    label('机架间   /   共享上行',400,84,M,15)
    label(a?rate+' / '+demand+'  Gb/s':'等待发送',400,115,c,22)
    const yy=mid+(overload?shakeAt(t):0)
    for(let r=0;r<n;r++){
     const y=yy+26*(r-(n-1)/2)
     rect(257,y-9,286,18,(r<a?c:L)+'2d',5)
     if(r<a){
      pulse([258,y-4],[542,y-4],(z*1.48+.23*r)%1,c)
      pulse([542,y+4],[258,y+4],(z*1.48+.23*r+.5)%1,Y)
     }
    }
    label('出口队列    ·    示意',400,266,M,14)
    for(let i=0;i<20;i++)rect(259+i*14,284,11,14,i<20*load?R:L,3)
    if(load>=1)glow(536,291,36,R,.5)
    glass(27,321,746,47,c,.63)
    label('每对公平份额     '+(a?+(rate/a).toFixed(2):0)+' Gb/s',199,345,W,16)
    label('需求 / 上行容量     '+a+' : '+n,585,345,c,16)
    return [overload?'每方向少 '+(demand-rate)+' Gb/s · 持续满载时，缓冲只能延后溢出':'并行链路按理想均衡分配 · 双向各自算一次容量',c,overload?t:-1]
   }}
 })

 // Number hosts 0..15. Core 2g+j always attaches to aggregation g of each pod.
 const machines=Array.from({length:16},(_,i)=>'H'+i)
 register('cn_fattree_build',menu('src','起点',machines)+menu('dst','终点',machines)+menu('core','路径',['C0','C1','C2','C3'])+button('cut','断开所选路径',true)+button('recover','恢复'),()=>({src:0,dst:15,core:0}),k=>{
  const {g,C,Y,R,L,W,M,bg,head,line,rect,glass,ring,label,pulse,glow,ease}=k
  const pod=i=>i>>2,E=i=>[96+(i>>1)*181+(i%2)*87,251]
  const A=i=>[96+(i>>1)*181+(i%2)*87,165]
  const H=i=>[75+Math.floor(i/4)*181+(i%4)*43,331],K=i=>[211+132*i,84]
  return {
   act(s,id){s.down=id==='cut'},
   paint(s,z,j,u,lab){
    const a=s.src,b=s.dst,p=pod(a),q=pod(b),same=a===b,near=(a>>1)===(b>>1),cross=p!==q
    const selected=lab?s.core:j===5?3:0
    const cut=!!s.down&&!near,sel=cut?(selected+(cross?1:2))%4:selected,gp=sel>>1
    const highlighted=lab||j>=4,c=cut?R:C
    const route=same?[H(a)]:near?[H(a),E(a>>1),H(b)]:[H(a),E(a>>1),A(2*p+gp),...(cross?[K(sel),A(2*q+gp)]:[]),E(b>>1),H(b)]
    bg(K(sel)[0],164,c);head('k = 4    /    16 Hosts    ·    20 Switches',highlighted?'H'+a+'  →  H'+b+'    /    '+(cross?'跨 Pod':near?'同机架':'同 Pod'):'两口向下 · 两口向上',c)
    for(let d=0;d<4;d++){
     rect(53+d*181,124,173,241,(d===p||d===q)&&highlighted?C+'0d':'#101f31',11)
     label('P'+d,69+181*d,138,M,12)
    }
    const table=[]
    for(let i=0;i<16;i++)table.push([H(i),E(i>>1),1])
    for(let i=0;i<8;i++){
     const d=i>>1
     for(let j=0;j<2;j++){
      table.push([E(i),A(2*d+j),2])
      table.push([A(i),K((i%2)*2+j),3])
     }
    }
    const lostStart=cut?(cross?A(2*p+(selected>>1)):E(a>>1)):null
    const lostEnd=cut?(cross?K(selected):A(2*p+(selected>>1))):null
    for(const [start,end,layer] of table){
     if(!lab&&layer>j)continue
     if(cut&&start+''===lostStart+''&&end+''===lostEnd+''){
      line(start,end,R,2,[4,5]);continue
     }
     line(start,end,highlighted?'#26394a':'#365774',1.25)
     if(!lab&&layer===j)pulse(start,end,u*1.35,Y)
    }
    if(highlighted){
     const v=(lab?z/2%1:u)*(route.length-.4)
     for(let i=1;i<route.length;i++){
      const ink=v>i?Y:C
      line(route[i-1],route[i],ink,2.4)
      pulse(route[i-1],route[i],v-i+1,ink)
     }
    }
    function node(point,name,w,enabled){
     if(!enabled)return
     const [x,y]=point,on=highlighted&&route.some(r=>r[0]===x&&r[1]===y)
     if(on)glow(x,y,39,C,.45)
     rect(x-w/2-1,y-14,w+2,28,on?C:'#45607e',7)
     rect(x-w/2,y-13,w,26,on?'#133748':'#0e2236',6)
     label(name,x,y,on?W:M,14)
    }
    ;[['核心',84],['汇聚',165],['接入',251],['主机',331]].forEach(([s,y])=>label(s,28,y,M,13))
    for(let i=0;i<4;i++)node(K(i),'C'+i,64,lab||j>=3)
    for(let i=0;i<8;i++){node(A(i),'A'+i%2,57,lab||j>=2);node(E(i),'E'+i%2,57,lab||j>=1)}
    for(let i=0;i<16;i++)node(H(i),'H'+i,37,true)
    return [!highlighted?'每个 Pod 含 2 台接入、2 台汇聚、4 台主机':same?'同一台主机，不需要上网':near?'同一接入交换机内转发，无须上行':(cut?'断开一条链路后改走 ':'选中 ')+'A'+gp+(cross?' → C'+sel+' → A'+gp+'    /    '+(cut?3:4)+' 条可用等价路径':'   /   同 Pod 跨机架，只有 '+(cut?1:2)+' 条可用路径'),c,cut?z:-1]
   }}
 })

 // Find an edge-disjoint routing for a given permutation. One unit of demand per host.
 // Reversing all paths supplies the other direction on independent duplex channels.
 function plan(order){
  const used=new Set(),result=[]
  function visit(i){
   if(i===8)return true
   const t=order[i]
   for(let n=0;n<4;n++){
    const g=n>>1
    const links=['e'+(i>>1)+g,'a'+(i>>2)+n,'b'+(t>>2)+n,'f'+(t>>1)+g]
    if(links.some(e=>used.has(e)))continue
    links.forEach(e=>used.add(e));result[i]=n
    if(visit(i+1))return true
    links.forEach(e=>used.delete(e))
   }
   return false
  }
  if(!visit(0))throw Error('Fat-tree routing failed')
  return result
 }
 function permutation(order){
  for(let i=order.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]
  }
 }
 const order0=[13,8,14,11,10,9,15,12],basePlan=plan(order0)
 register('cn_bisection_bw',menu('kind','布线',['传统树 · 两路','胖树 · 无冲突调度'])+button('roll','随机配对')+button('plan','分配八条路径')+button('jam','全部挤入 C0',true),()=>({kind:0,order:[...order0],routes:basePlan}),k=>{
  const {C,Y,R,M,L,W,bg,head,glass,rect,label,line,pulse,glow,ease}=k
  return {act(s,id){
   if(id==='roll'){permutation(s.order);s.routes=plan(s.order)}
   if(id==='plan'||id==='jam')s.kind=1
   s.jam=id==='jam'
  },paint(s,z,j,u,lab){
   const fat=lab?s.kind:j>=3,bad=s.jam,linked=lab||j!==0,congested=linked&&(!fat||bad)
   const rate=linked?congested?20:80:0,c=congested?R:C
   bg(403,181,c);head('置换流量  /  8 对 × 10G',!linked?'一对一配对':fat?(bad?'胖树  /  只用 C0':'胖树  /  无冲突调度'):'传统树  /  两条干线',c)
   const Y0=i=>95+i*37,from=n=>[90,Y0(n)],to=n=>[524,Y0(n-8)]
   const port=i=>[302,Y0(i)]
   const buckets=Array(8).fill(0)
   const paths=s.routes.map((core,i)=>(i>>2)*4+(fat&&!bad?core:0))
   for(const [i,t] of s.order.entries()){
    const start=from(i),end=to(t),hub=port(paths[i])
    buckets[paths[i]]++
    if(!linked){line(start,end,'#4c768c');pulse(start,end,u*1.3,C);continue}
    line(start,hub,'#395c74',1.2);line(hub,end,'#395c74',1.2)
    const progress=(z*(congested ? .54 : 1.06)+i*.19)%1
    pulse(start,hub,progress*2,c)
    if(!congested||i%4===Math.floor(z*2)%4)pulse(hub,end,progress*2-1,C)
   }
   for(let i=0;i<8;i++){
    const y=Y0(i)
    label('H'+i,54,y,W,15)
    label('H'+(i+8),556,y,W,15)
    rect(84,y-4,8,8,C,3);rect(520,y-4,8,8,Y,3)
    if(!linked)continue
    const n=buckets[i]
    if(!fat&&!n)continue
    if(n>1)glow(302,y,35,R,.6)
    rect(247,y-14,110,28,'#0c1f31',6)
    label((fat?'P'+(i>>2)+'→C'+i%4:'干线 '+(1+(i>>2)))+'   ×'+n,302,y,n>1?R:n===1?C:M,14)
   }
   glass(598,72,181,295,c,.66)
   label('单向吞吐',689,102,M,15);label(rate+'G',689,144,c,31)
   label('需求 80G',689,181,W,15)
   rect(619,207,140,8,L,3)
   const w=140*rate/80*ease(z*2)
   if(w)rect(619,207,w,8,c,3)
   label(100*rate/80+'%',689,240,c,18)
   const t=lab?z:j>=1?z-1:0
   for(let i=0;i<9;i++)rect(625+i*14,278,10,18,congested&&i<t*6?R:L,1)
   label(congested?t>1.5?'持续过载 · 溢出':'排队积压':'排队示意',689,326,c,14)
   return [!linked?'每台主机只配一个伙伴，避免把接收端本身变成瓶颈':bad?'两个源 Pod 各只用一条 10G 核心上行 · 其余路径闲置':fat?'中列标出源 Pod → 核心 · 逐跳检查各段链路，不让流量相撞':'每方向仅有 20G · 缓冲有限，持续按 80G 注入会溢出',c,congested?t-1.5:-1]
  }}
 })
 const num=n=>n.toLocaleString('en-US')
 register('cn_dc_scale_cost',slider('radix','端口 k',4,64,2)+slider('premium','大机箱每端口成本倍数',1,20,1)+button('big','扩至 64 口')+button('cheap','机箱无溢价',true),()=>({radix:4,premium:8}),k=>{
  const {C,R,Y,M,W,L,g,bg,head,glass,rect,label,line,ease,mix,glow,ring}=k
  return {act(s,id){if(id==='big')s.radix=64;if(id==='cheap')s.premium=1},paint(s,z,j,u,lab){
   const n=lab?s.radix:2*Math.round(mix([2,2,4,8,12,24][j],[2,4,8,12,24,32][j],ease(u)))
   const per=n*n/4,hosts=n*per,sw=5*n*n/4
   const one=hosts*s.premium,many=sw*n,c=one<many?R:C
   bg(211,183,C);head('k 路等速端口    /    拓扑规模与设备成本',n+' 口 × '+num(sw)+' 台',C)
   glass(19,70,356,294,C,.5)
   label('服务器数    k³ / 4',197,99,M,15)
   label(num(hosts),197,142,C,34)
   for(let i=0;i<=3;i++)line([53,307-41*i],[341,307-41*i],L)
   const X=x=>53+288*(x-4)/60,Y0=x=>307-123*(x/64)**3
   g.beginPath()
   for(let x=4;x<=64;x+=2)g.lineTo(X(x),Y0(x))
   k.stroke(C,2)
   line([X(n),307],[X(n),Y0(n)],Y,2)
   glow(X(n),Y0(n),31,Y,.55);ring(X(n),Y0(n),5,Y,3)
   for(const x of [4,16,32,48,64])label(x,X(x),336,M,13)
   glass(391,70,390,294,Y,.6)
   label('每 Pod 主机 '+per+' 台    /    核心 '+per+' 台',586,104,W,17)
   label('接入 '+2*per+' 台    /    汇聚 '+2*per+' 台',586,139,M,16)
   const prices=[one,many]
   ;['假想单机箱   ×'+s.premium,'胖树全部端口   ×1'].forEach((name,i)=>{
    const y=191+i*83,tint=i?C:Y
    label(name,410,y,W,15,'left')
    label(num(prices[i]),757,y,tint,17,'right')
    rect(412,y+23,344,13,L,4)
    const w=344*prices[i]/Math.max(...prices)*ease(lab?z*2:z*3)
    if(w>0)rect(412,y+23,w,13,tint,4)
   })
   label('仅端口成本 · 不含线材、机房和运维',585,339,M,14)
   return [s.premium===5?'单机箱端口单价为 5 时，本模型两边成本相同':one<many?'胖树所有交换机端口数是主机数的 5 倍 · 低溢价时设备未必更省':'单机箱假定每台主机占一口 · 只比较假设成本，不代表可建成或报价',c,one<many?z:-1]
  }}
 })
})()
