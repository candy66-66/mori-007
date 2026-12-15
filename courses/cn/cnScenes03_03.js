// CN 03 · The lecture uses 10.42.8.0/22 inside a simulated routing domain.
// All animation, including packet trails, is a function of the NightLab clock.
;(() => {
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const destination='10.42.9.141'
const prefix22='10.42.8.0/22', exception='10.42.9.0/24'
const sites=['甲','乙','丙','预留']
const octets=x=>x.split('.').map(Number)
function valid(x){
 const p=x.split('.')
 return p.length===4&&p.every(v=>/^(0|[1-9]\d{0,2})$/.test(v)&&Number(v)<256)
}
const number=x=>octets(x).reduce((n,v)=>256*n+v,0)
const dotted=n=>seq(4,i=>Math.floor(n/256**(3-i))%256).join('.')
const bits=n=>n.toString(2).padStart(32,'0')
function subnet(ip,k){
 const n=number(ip),size=2**(32-k),net=Math.floor(n/size)*size
 return {net,end:net+size-1,mask:2**32-size,size,n}
}
function btn(key,name,bad=false){
 return '<button type="button" data-cn03="'+key+'"'+(bad?' class="nFault"':'')+'>'+name+'</button>'
}
function address(title){
 return '<label>'+title+' <input data-ip type="text" inputmode="decimal" maxlength="15" required autocomplete="off" spellcheck="false" style="width:16ch;padding:6px 9px;background:var(--bg);color:var(--txt);border:1px solid var(--edge);border-radius:8px;font:16px Consolas,monospace" value="'+destination+'"></label>'
}
function slider(name,min,max){
 return '<label style="display:flex;align-items:center;gap:8px;flex:1 1 230px">'+name+' <input data-cn-range type="range" min="'+min+'" max="'+max+'" step="1"><output></output></label>'
}
function install(key,controls,build){
 function create(root,kit){
  const canvas=root.querySelector('canvas')
  const buttons=Array.from(root.querySelectorAll('[data-cn03]'))
  const ip=root.querySelector('[data-ip]'),range=root.querySelector('[data-cn-range]')
  const {C,W,L,g,clamp,spring,label,glow,rect,glass,stroke}=kit
  function title(left,right,tone=C){
   rect(22,17,5,23,tone,2)
   label(left,39,29,W,20,'left')
   label(right,776,29,tone,18,'right')
   rect(22,54,756,1,L,0)
  }
  function caption(s,tone=C){
   glass(20,379,760,47,tone,.66,11)
   label(s,400,403,tone,17)
   return s
  }
  function pop(x,y,u,less,draw){
   const scale=less?1:.83+.17*spring(clamp(u))
   g.save();g.translate(x,y);g.scale(scale,scale);g.translate(-x,-y)
   draw();g.restore()
  }
  function line(x,y,X,Y,color,w=2){
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);stroke(color,w)
  }
  function dot(x,y,tone,r=4){
   glow(x,y,15,tone,.45);rect(x-r,y-r,2*r,2*r,tone,r)
  }
  const sim=build({...kit,title,caption,pop,line,dot})
  let state,entry=0,last=''
  function sync(){
   for(const b of buttons){
    const on=sim.selected(state,b.dataset.cn03)
    if(on!==undefined){
     b.setAttribute('aria-pressed',String(on))
     if(!b.classList.contains('nFault')){
      b.style.borderColor=on?'var(--ice)':''
      b.style.color=on?'var(--ice)':''
     }
    }
   }
   if(ip){ip.value=state.ip;ip.setCustomValidity('')}
   if(range){
    range.value=state.value
    range.nextElementSibling.textContent=sim.readout(state)
   }
  }
  function reset(){state=sim.initial();entry=0;sync()}
  function take(time){
   const part=Math.min(5,Math.floor(time/3))
   entry=time-3*part
   state=sim.film(part)
   if(sim.resume) ({state,entry}=sim.resume(state,entry))
   sync()
  }
  function bind(cue){
   function choose(key,v){
    state=sim.change(state,key,v)
    sync()
    cue(0)
   }
   for(const b of buttons)b.onclick=()=>choose(b.dataset.cn03)
   if(range)range.oninput=()=>choose('range',Number(range.value))
   if(ip){
    const apply=()=>{
     if(!valid(ip.value)){
      ip.setCustomValidity('请输入四个 0 到 255 的十进制数，用英文句点分隔，无前导零。')
      return false
     }
     choose('ip',ip.value)
     return true
    }
    ip.oninput=()=>ip.setCustomValidity('')
    ip.onchange=()=>{if(!apply())ip.reportValidity()}
    ip.onkeydown=e=>{
     if(e.key==='Enter'){
      e.preventDefault()
      if(!apply())ip.reportValidity()
     }
     if(e.key==='Escape'){ip.value=state.ip;ip.setCustomValidity('')}
    }
   }
  }
  function draw(time,lab,less){
   const part=Math.min(5,Math.floor(time/3))
   const model=lab?state:sim.film(part)
   const t=lab?time:time-3*part
   const message=sim.paint(model,t,less)
   if(last!==message){canvas.setAttribute('aria-label',message);last=message}
   return message
  }
  reset()
  return {draw,bind,take,reset,start:()=>entry,duration:()=>3,marks:()=>[0,.75,1.5,2.25,3]}
 }
 create.controls=()=>controls
 NightLab.register(key,create)
}

// Three exits, one illustrative 64-slot table per core router.
install('cn_flat_vs_hier',
 slider('每区规模',0,12)+btn('hier','按前缀合并')+btn('flat','破坏 · 改用扁平编号',true),
 ({C,B,Y,R,W,M,L,bg,rect,label,glass,path,focus,ripple,mix,ease,alarm,shakeAt,caption,title,pop,line})=>{
 const colors=[C,B,Y],capacity=64
 const frames=[
  {value:2,hier:false},
  {value:5,hier:false,from:2},
  {value:8,hier:false,from:5},
  {value:8,hier:true,fold:true},
  {value:8,hier:true},
  {value:12,hier:true,from:8}
 ]
 function paint(s,t,less){
  const fold=s.fold&&!less?ease((t-.2)/1.4):+s.hier
  const initial=2**(s.from??s.value),target=2**s.value
  const count=less?target:Math.round(mix(initial,target,ease(t/1.65)))
  const ready=s.hier&&fold>=.94,rows=ready?3:3*count,over=rows>capacity
  const color=over?R:ready?C:Y
  const flow=less?-1:(t%1.6)/1.25
  bg(ready?412:670,211,color)
  title(ready?'分层地址   /   按出口合并':s.hier?'正在合并同出口前缀':'扁平编号   /   逐主机转发',
    '3 个区域    '+(3*count)+' 台终端',color)
  label('区域   /   终端示意',127,79,M,16)
  label('核心保存的规则',400,79,M,16)
  label('每台核心的转发表',668,79,M,16)
  for(let z=0;z<3;z++){
   const y=132+z*82,tone=colors[z]
   glass(21,y-33,207,66,tone,.54,10)
   label(['北','中','南'][z]+' 区',38,y-12,tone,16,'left')
   label(count+' 台',38,y+12,W,16,'left')
   // Dots are a sample. The labels and table use the full endpoint count.
   const shown=Math.min(count,24)
   for(let i=0;i<shown;i++){
    const x=123+(i%8)*12,Y0=y-14+Math.floor(i/8)*14
    const alpha=less?1:.65+.3*Math.sin(4*t+i*.9+z)
    rect(x-3.5,Y0-3.5,7,7,tone+(alpha>.62?'ee':'75'),3)
   }
   for(let j=-1;j<=1;j++){
    const dy=j*19
    path(228,y+dy,302,y+dy*(1-fold),tone,flow<0?-1:flow-j*.08)
   }
   const prefix='10.'+(41+z)+'.0.0/16'
   if(!ready){
    for(let j=1;j>=-1;j--){
     const h=21+fold*11,yy=y+j*22*(1-fold)
     rect(302,yy-h/2,196,h,tone+'24',6)
     if(fold<.5){
      const sample=j+1
      label(sample<count?'ID '+String(41+z+sample*17).padStart(4,'0')+'  →  出口 '+(z+1):'·',400,yy,tone,15)
     }
    }
   }
   if(ready||fold>=.5)pop(400,y,(t-1.15)*2,less||!s.fold,()=>{
    glass(302,y-27,196,54,tone,.95,11)
    label(prefix,400,y-8,tone,19)
    label('出口 '+(z+1),400,y+13,W,15)
   })
   const edge=ready?122+z*18:y
   path(498,y,562,edge,over?R:tone,flow<0?-1:flow-.23)
  }
  const dx=over?shakeAt(t-.04):0
  glass(562+dx,98,217,237,color,.8,13)
  for(let i=0;i<64;i++){
   const x=583+22*Math.floor(i/8)+dx,y=116+18*(i%8)
   const active=i<rows
   const tone=active?(over?R:colors[ready?i:i%3]):L
   rect(x,y,17,12,tone,3)
  }
  if(ready)ripple(592,122,C,(t-1.38)*1.5)
  label(rows+' / 64',670+dx,278,color,23)
  label(over?'超出 '+(rows-64)+' 条':'剩余 '+(64-rows)+' 条',670+dx,311,W,17)
  line(23,344,777,344,L,1)
  label('逐台记录   '+3*count+' 条',24,361,M,16,'left')
  label('分层记录   3 条',400,361,C,16)
  label('条目数之比   '+count+' ∶ 1',776,361,Y,16,'right')
  if(s.fold&&ready)focus(400,215,211,239,1-ease((t-1.6)/1.4),C)
  if(over)alarm(t)
  return caption(over?'逐台记录超出 64 个槽位。每台核心都要区分三个区域里的所有终端。':
   ready?'同区共享出口，每个区域只留一条 /16。区域内部再查具体主机。':
   '扁平编号不能指示所在区域，每个目的地都要单列一行。',color)
 }
 return {paint,film:i=>frames[i],initial:()=>frames[4],
  readout:s=>2**s.value+' 台',selected:(s,k)=>k==='hier'?s.hier:!s.hier,
  change:(s,k,v)=>k==='range'?{value:v,hier:s.hier}:{value:s.value,hier:k==='hier',fold:k==='hier'&&!s.hier}}
})

// Arithmetic is unsigned over the full IPv4 range, including 255.255.255.255.
install('cn_cidr_subnet',
 address('IPv4')+slider('网络位',8,30)+btn('block','原始 /22')+btn('class','设为 /24')+
 btn('split','将 /24 对半拆成两个 /25')+btn('fault','破坏 · 把主机地址误设为全 1 广播地址',true)+btn('fix','恢复地址'),
 ({C,B,Y,R,W,M,L,bg,rect,label,glass,path,dot,ripple,line,alarm,shakeAt,focus,caption,title,pop})=>{
 const normal=(ip,value)=>({ip,value,split:false,fault:false})
 const divide=ip=>({...normal(ip,25),split:true})
 const special=first=>first===0||first===127||first>=224
 function broadcast(s){
  return {...s,original:s.ip,ip:dotted(subnet(s.ip,s.value).end),fault:true}
 }
 const frames=[normal(destination,22),{...normal(destination,22),and:true},
  normal(destination,24),divide(destination),broadcast(divide(destination)),divide(destination)]
 const cell=i=>40+i*22+Math.floor(i/8)*12
 function paint(s,t,less){
  const k=s.value,{net,end,n,mask,size}=subnet(s.ip,k)
  const words=[bits(n),bits(mask),bits(net)],oct=octets(s.ip)
  const fault=s.fault&&!special(oct[0]),bcast=end===n,network=net===n
  const tone=fault?R:bcast||network?Y:C
  const pulse=less?-1:t/1.8
  bg(cell(k),116,tone)
  title(s.ip+' /'+k,(fault?'环路警报    ':'')+'网络位 '+k+'    主机位 '+(32-k),tone)
  label('IPv4',31,78,M,16,'left')
  for(let i=0;i<4;i++)label(String(oct[i]),cell(i*8)+77,78,W,18)
  label('32 位',767,78,M,15,'right')
  for(let i=0;i<32;i++){
   const x=cell(i),col=i<k?C:fault?R:Y
   const hot=!less&&Math.abs(i-32*pulse)<1.5
   rect(x-10,95,20,34,col+(hot?'85':'32'),4)
   rect(x-10,127,20,3,col,1)
   label(words[0][i],x,112,col,22)
   label(words[1][i],x,150,i<k?C:M,18)
   label(words[2][i],x,184,i<k?W:M,18)
   if(i&&i%8===0)line(x-17,95,x-17,195,L,1)
  }
  const cut=(cell(k-1)+cell(k))/2
  line(cut,88,cut,196,W,2)
  dot(cut,91,W,3)
  label('&',15,150,M,17)
  label('=',15,184,M,17)
  line(28,166,772,166,L,1)
  if(s.and)focus(401,166,754,64,.9,C)
  label('掩码   '+dotted(mask),26,216,M,17,'left')
  label('按位与   '+dotted(net),774,216,C,17,'right')
  const style=fault?'误用广播':bcast?'主机位全 1':network?'主机位全 0':'主机位有 0 和 1'
  label(style,400,216,tone,17)
  if(fault){
   // Misaddressing alone produces a single broadcast. The extra L2 loop
   // is a separate, explicit failure in this simulation.
   const phase=less?-1:t%1
   const x=58+shakeAt(t)
   glass(22,244,756,118,R,.83,13)
   label('全 1',x+8,275,R,19)
   label('广播',x+8,313,W,18)
   path(116,297,199,297,R,phase)
   for(let i=-1;i<=1;i++){
    path(199,297,295,297+i*37,R,phase<0?-1:phase*1.3-.21)
    rect(295,288+i*37,23,18,R,4)
   }
   path(307,342,200,302,R,phase<0?-1:phase*1.5-.4,15)
   dot(199,297,W,5)
   ripple(199,297,R,phase)
   label('额外故障    二层转发环路',361,271,R,20,'left')
   label('交换机重复泛洪，副本持续回流',361,307,W,17,'left')
   label('移除环路，改回单播地址',361,337,M,16,'left')
   alarm(t)
  }else if(s.split){
   const parent=subnet(s.ip,24).net
   const high=n>=parent+128
   for(let i=0;i<2;i++){
    const x=205+390*i,selected=+high===i,color=selected?Y:B
    path(400,258,x,294,color,pulse,-6)
    pop(x,328,t*1.6,less,()=>{
     glass(x-177,293,354,70,color,selected ? .98 :.42,11)
     label((i?'1   ':'0   ')+dotted(parent+i*128)+'/25',x,314,color,18)
     label('主机   .'+(1+128*i)+' – .'+(126+128*i)+'    广播   .'+(127+128*i),x,343,W,16)
    })
    if(selected)ripple(x,299,Y,pulse-1)
   }
   glass(260,235,280,36,C,.85,11)
   label(dotted(parent)+'/24',400,253,C,18)
   if(!less)focus(cell(24),113,29,47,1-t/2,Y)
  }else{
   const boxes=[['网络地址',dotted(net),C],['普通子网主机容量',String(size-2),W],['广播地址',dotted(end),Y]]
   boxes.forEach(([head,data,col],i)=>{
    const x=150+250*i
    pop(x,280,t*1.7-i*.14,less,()=>{
     glass(x-119,242,238,80,col,.69,12)
     label(head,x,263,M,16)
     label(data,x,297,col,20)
    })
   })
   label('按位型推算    '+dotted(net+1)+'   –   '+dotted(end-1),400,348,W,18)
  }
  return caption(fault?'广播会送往本子网。这里同时引入二层环路，反复复制才形成广播风暴。':
   special(oct[0])?'特殊用途地址。这里只演示掩码运算，要模拟广播请先选“原始 /22”。':
   bcast?'主机位全为 1，这是本子网的广播地址，不能分给普通单播接口。':
   network?'主机位全为 0，这是网络地址。普通子网从下一地址开始分配。':
   s.split?'第 25 位是 '+words[0][24]+'，目的地址属于'+(words[0][24]==='0'?'低':'高')+'半区。每个 /25 含 128 个地址，通常可用 126 个。':
   '上排为地址，中排为掩码，逐位与得到网络号。主机位有 '+(32-k)+' 位，共 '+size+' 个地址。',tone)
 }
 function change(s,k,v){
  const ip=s.original||s.ip
  if(k==='ip')return s.split?divide(v):normal(v,s.value)
  if(k==='fault'&&!s.fault)return broadcast(s)
  if(k==='split')return divide(ip)
  if(k==='range')return normal(ip,v)
  if(k==='block')return normal(destination,22)
  if(k==='class')return normal(ip,24)
  const block=subnet(ip,s.value)
  const good=block.n===block.end||block.n===block.net?dotted(block.net+1):ip
  return s.split?divide(good):normal(good,s.value)
 }
 return {paint,change,initial:()=>frames[0],film:i=>frames[i],readout:s=>'/'+s.value,
  selected:(s,k)=>({class:s.value===24,block:s.value===22,split:s.split,fault:s.fault})[k]}
})

// The entire /22 belongs to ISP A. The fourth /24 is reserved, and a
// discard route at A prevents the aggregate from leaking into a default loop.
install('cn_route_agg',
 sites.map((s,i)=>btn('dst'+i,i===3?'探测预留段':'发往'+s)).join('')+
 btn('parts','逐条宣告')+btn('merge','聚合 /22')+btn('dual','乙接入双线')+
 btn('announce','B 宣告 /24')+btn('fault','破坏 · 迁移后撤掉 /24',true)+btn('fix','恢复例外路由'),
 ({C,B,Y,R,W,M,L,g,bg,rect,label,glass,path,ripple,alarm,shakeAt,pop,title,caption,focus,line,ease})=>{
 const stages=['parts','merge','dual','announce','fault','fix']
 const names=['三条明细','一条聚合','乙双线接入','例外宣告','例外撤回','迁移完成']
 const frames=stages.map((mode,i)=>({mode,dst:i===0?0:1}))
 const block=i=>'10.42.'+(8+i)+'.0/24'
 function paint(s,t,less){
  const {mode,dst}=s,stage=stages.indexOf(mode)
  const merged=stage>0,connected=stage>=2,old=stage<4,announced=stage===3||stage===5
  const missed=dst===3&&!merged,toB=announced&&dst===1
  const drop=dst===3||dst===1&&stage===4
  const selected=missed?-1:+toB
  const active=drop?R:Y
  const flow=less?-1:(t-.56)/.92
  const routeCount=merged?(announced?2:1):3
  const coreY=i=>merged?(i?277:144):124+64*i
  const centerY=i=>i?291:144
  const branchY=i=>105+i*72
  const matched=merged?+toB:dst
  const ip='10.42.'+(8+dst)+'.141'
  bg(410,centerY(+toB),drop?R:C)
  title('模拟运营商   /   '+names[stage],'目的   '+ip,drop?R:Y)
  label('骨干表   ·   '+routeCount+' 条',140,78,W,17)
  label('接入网络',404,78,M,16)
  label('企业地址块',679,68,M,16)
  // Thin links carry topology. Bright travelling pulses carry the datagram.
  for(let i=0;i<3;i++){
   if(i===1&&!old){
    g.save();g.setLineDash([4,5]);line(480,144,576,177,L,2);g.restore()
    line(521,152,535,166,R,2);line(521,166,535,152,R,2)
    continue
   }
   path(480,144,576,branchY(i),selected===0&&i===dst?active:C,
     selected===0&&i===dst&&!less?flow-1.23:-1)
  }
  if(connected)path(480,291,576,branchY(1),toB?active:B,toB&&!less?flow-1.23:-1,15)
  for(let i=0;i<routeCount;i++){
   const isp=merged?i:0,cy=centerY(isp),y=coreY(i),tone=isp?B:C
   const hot=selected>=0&&i===matched
   path(329,cy,253,y,tone,less?-1:t/.56)
   if(hot)path(253,y,329,cy,active,flow)
   pop(139,y,(t-i*.09)*2.3,less,()=>{
    glass(25,y-25,228,50,hot?active:tone,hot ? .98 :.48,10)
    label(merged?(isp?exception:prefix22):block(i),40,y,hot?active:W,18,'left')
    label(isp?'B':'A',229,y,tone,19)
   })
  }
  if(!merged||!announced){
   label(merged?'含 4 个 /24':'保留 3 个 /24',139,merged?210:308,M,17)
   if(merged)label(stage===4?'例外已撤回':'第 4 块预留',139,243,stage===4?R:M,16)
  }else{
   label('乙同时命中两条',139,207,dst===1?Y:M,16)
   label('优先 /24',139,232,dst===1?Y:M,16)
  }
  for(let i=0;i<2;i++){
   const y=centerY(i),on=selected===i,tone=on?active:i?B:C
   const dx=on&&drop?shakeAt(t-1.56):0
   glass(329+dx,y-40,151,80,tone,on ? .98 :.53,15)
   label('ISP '+(i?'B':'A'),404+dx,y-12,tone,24)
   label(i?(announced?'宣告 /24':connected?'未宣告':'未接入'):merged?'持有 /22':'分发明细',404+dx,y+17,W,16)
   if(on)ripple(404,y,tone,flow-.89)
  }
  for(let i=0;i<4;i++){
   const y=branchY(i),on=i===dst,c=on?active:i===3?M:W
   glass(576,y-24,204,53,on?active:i===3?M:i===1&&connected?B:C,on ? .99 :.4,10)
   label(i===1?(stage===2||stage===3?'乙   ·   双线':old?'乙   ·   A':'乙   ·   B'):i===3?'预留   ·   无主机':sites[i]+'   ·   A',678,y-9,c,16)
   label(block(i),678,y+12,c,16)
   if(on&&!drop)ripple(676,y,Y,(flow-2.14)*1.2)
  }
  if(drop){
   const x=missed?139:404,y=missed?345:215
   if(!missed)path(x,184,x,y-8,R,less?-1:(flow-1.1)*2)
   rect(x-66,y-14,132,30,R+'36',8)
   label(missed?'无匹配':'丢弃',x,y+1,R,17)
   alarm(t)
  }
  if(!drop&&announced&&dst===1)focus(139,277,240,60,1-ease((t-.7)/1.6),Y)
  label(missed?'无可用路径':drop?'A 无此明细，丢弃':(toB?'B':'A')+' → '+sites[dst]+'    '+(toB||!merged?'/24':'/22'),401,355,drop?R:Y,16)
  return caption(missed?'此阶段只发出三条企业明细，预留段没有匹配路由。':
   dst===3?'预留段落在聚合范围内。A 没有更具体的下游路由，在本地丢弃。':
   drop?'乙已断开 A，B 又撤回 /24。流量跟随 /22 到 A，在此丢弃。':
   toB?'乙的 /24 比 A 的 /22 长。流量转向 B，另两家仍走 A。':
   !merged?'三家各占一个 /24，外部需保存三条去往 A 的路由。':
   stage===2?'乙物理上已接入 B。B 尚未发出例外路由，外部仍选择 A。':
   announced?'这家企业没有命中乙的例外前缀，继续经聚合路由到 A。':
   'A 管理对齐的四块地址，向外只宣告 /22，内部保留企业明细。',drop?R:C)
 }
 return {paint,film:i=>frames[i],initial:()=>frames[1],
  selected:(s,k)=>k==='dst'+s.dst||k===s.mode,
  change:(s,k)=>k.startsWith('dst')?{...s,dst:+k.slice(3)}:
   {mode:k,dst:k==='parts'||k==='merge'?s.dst:1}}
})

// Store entries in broad-to-specific order deliberately. Replacing LPM by
// first-hit lookup is observable only when multiple rows actually match.
install('cn_lpm_match',
 address('目的 IP')+btn('send','发送')+btn('other','仅默认')+btn('region','仅到区域')+
 btn('a','甲')+btn('b','乙')+btn('c','丙')+btn('fault','破坏 · 首条命中即转发',true)+btn('fix','恢复最长前缀'),
 ({C,Y,R,M,W,L,bg,rect,glass,label,path,focus,ripple,glow,ease,alarm,shakeAt,line,pop,title,caption})=>{
 const preset={other:'10.43.18.77',region:'10.42.16.20',a:'10.42.8.141',b:destination,c:'10.42.10.141'}
 const routes=[
  ['0.0.0.0/0','默认网关'],['10.42.0.0/16','区域出口'],[prefix22,'ISP A'],[exception,'ISP B']
 ].map(([prefix,port])=>{
  const [base,len]=prefix.split('/')
  return {prefix,port,k:+len,pattern:bits(number(base))}
 })
 const request=(ip,first=false)=>({ip,first})
 const frames=[{...request(destination),phase:0},{...request(destination),phase:1},
  {...request(destination),phase:2},request(destination,true),request(preset.c),request(destination)]
 const cell=i=>226+9*i+5*Math.floor(i/8)
 function paint(s,t,less){
  const binary=bits(number(s.ip))
  const hits=routes.map(r=>binary.startsWith(r.pattern.slice(0,r.k)))
  const best=hits.reduce((j,v,i)=>v&&routes[i].k>routes[j].k?i:j,0)
  const choice=s.first?hits.indexOf(true):best,wrong=choice!==best
  const resolved=s.phase!==0&&s.phase!==1
  const trigger=s.phase===2 ? .28 :.91
  const compare=s.phase!==0&&(s.phase===1||s.phase===2||less||t>=.48)
  const locked=resolved&&(less||t>=trigger)
  const selected=routes[choice],tone=wrong?R:Y
  const status=locked?(wrong?'误选 ':'选中 ')+selected.prefix:compare?'同时命中 '+hits.filter(Boolean).length+' 条':'目的地址进入比较器'
  bg(locked?664:357,locked?137+choice*59:96,locked?tone:C)
  title(s.first?'首条命中   /   错误策略':'最长前缀匹配   /   LPM',status,locked?tone:C)
  label(s.ip,29,83,W,19,'left')
  for(let i=0;i<32;i++){
   const glowBit=less||s.phase!==0||i<t*18
   label(glowBit?binary[i]:'·',cell(i),83,glowBit?W:M,15)
  }
  label('命中',569,82,M,15)
  label('下一跳',710,82,M,16)
  if(!compare)path(221,101,525,101,C,less?-1:t/(s.phase===0?1.85:.48))
  for(let j=0;j<routes.length;j++){
   const r=routes[j],y=137+59*j,win=locked&&j===choice,hit=compare&&hits[j]
   const col=win?tone:hit?C:M,x=win&&wrong?shakeAt(t-trigger):0
   glass(20+x,y-24,578,49,col,hit ? .86 :.34,10)
   if(win){
    const laser=less?1:ease((t-trigger)/.49)
    rect(26,y+21,566*laser,3,col,2)
    if(!less&&laser<1)glow(26+566*laser,y+22,29,col,.68)
   }
   label(r.prefix,35+x,y,hit?col:W,18,'left')
   for(let i=0;i<32;i++){
    const required=i<r.k,diff=required&&r.pattern[i]!==binary[i]
    const bitColor=!compare?M:diff?R:required?col:L
    if(required){
     rect(cell(i)-4,y-12,8,24,bitColor+'32',2)
     label(r.pattern[i],cell(i),y,bitColor,15)
    }else rect(cell(i)-2,y-2,4,4,L,2)
   }
   if(hit)rect(535,y-13,53,26,col+'2e',7)
   label(!compare?'…':hit?'/'+r.k:'×',561,y,col,17)
   if(win){
    const travel=less?-1:(t-trigger-.45)/.65
    line(598,y,642,y,col,3);path(598,y,642,y,col,travel)
    ripple(709,y,col,travel-1)
   }else line(598,y,642,y,L,2)
   pop(710,y,(t-trigger)*2,less||!win,()=>{
    glass(642,y-22,136,44,col,win?1:.42,12)
    label(r.port,710,y,win?col:M,18)
   })
  }
  if(locked)focus(400,137+59*choice,766,56,.76*(1-ease((t-trigger-1)/1.28)),tone)
  const legend=wrong&&locked?'首行 /0 抢先，错过正确的 /'+routes[best].k+'    ·    错误出口丢弃':
   '青色   匹配行      ·      灰点   无需比较      ·      金色   最长命中'
  label(legend,400,356,wrong&&locked?R:M,16)
  if(wrong)alarm(t)
  return caption(!compare?'对照目的地址的 32 位。每条规则只检查斜杠指定的高位。':
   !locked?'所有满足条件的行同时亮起。/0 比较零位，任何地址都能命中。':
   wrong?'首条规则是 /0。本实验的默认网关没有到该区域的路由，分组被丢弃。':
   s.first?'这里只有 /0 匹配，两种算法碰巧同路。改投乙区就会暴露错误。':
   '共命中 '+hits.filter(Boolean).length+' 条。最长的是 '+selected.prefix+'，交给 '+selected.port+'。',locked?tone:C)
 }
 return {paint,film:i=>frames[i],initial:()=>request(destination),
  // A film shot can hold at "compare". The lab must always finish the lookup.
  resume:(s,t)=>s.phase<2?{state:request(s.ip,s.first),entry:s.phase ? .55 : 0}:{state:s,entry:t},
  selected:(s,k)=>k==='fault'?s.first:k==='fix'?!s.first:preset[k]===s.ip,
  change:(s,k,v)=>request(k==='ip'?v:preset[k]||s.ip,k==='fault'||k!=='fix'&&s.first)}
})
})()
