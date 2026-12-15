// CO 23–24. The reader owns requestAnimationFrame, seeking and reduced motion.
// Each circuit derives the current cycle from its playhead, including when scrubbing backwards.
;(function(){
const stages=['IF','ID','EX','MEM','WB']
const costs=[200,100,200,200,100]
const colors=['#59ecdf','#9cbcff','#e5a7ff','#ffbf67','#96ef98']
const ink='#061627'
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const sum=a=>a.reduce((acc,x)=>acc+x,0)
const button=(key,name,fault=false)=>
 `<button data-do="${key}" class="${fault?'nFault':''}" aria-pressed="false">${name}</button>`
const range=(key,name,min,max)=>
 `<label>${name} <input type="range" min="${min}" max="${max}" step="10" data-field="${key}"><span></span></label>`

// A lab may vary its number of cycles. The marks are regenerated after each change.
function install(name,controls,build){
 function factory(root,kit){
  const {g,C,Y,R,M,W,L,label,glass,rect,glow,ripple,path,focus,clamp,spring,ease,mix}=kit
  const canvas=root.querySelector('canvas')
  const fields=[...root.querySelectorAll('[data-field]')]
  const buttons=[...root.querySelectorAll('[data-do]')]
  let state,cue,report='',reduced=false
  function title(left,right,tone=C){
   kit.bg(405,155,tone)
   glass(14,10,772,45,tone,.6,12)
   label(left,31,33,W,18,'left')
   label(right,769,33,tone,17,'right')
  }
  function foot(message,warning=false){
   const c=warning?R:C
   glass(14,386,772,42,c,.6,12)
   label(message,400,407,warning?R:W,16)
   return message
  }
  function beam(x,y,X,Z,c,v,bend=0){
   path(x,y,X,Z,c,v,bend)
   ripple(X,Z,c,(v-.9)*2.3)
  }
  function sweep(v){
   if(v<0||v>1||reduced)return
   const x=800*ease(v)
   glow(x,204,208,R,.3)
   rect(x,0,2,440,R+'99',0)
  }
  function burst(x,y,v){
   if(v<0||v>1||reduced)return
   const radius=10+60*ease(v)
   glow(x,y,95,R,.6*(1-v))
   g.save()
   g.globalAlpha=1-v
   for(let i=0;i<20;i++){
    const a=i*2.4,d=radius*(.5+(i%4)*.18)
    g.beginPath()
    g.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
    g.lineTo(x+Math.cos(a)*(d+11),y+Math.sin(a)*(d+11))
    kit.stroke(i%3?R:Y,2)
   }
   g.restore()
  }
  function number(x,y,s,c=C,v=1){
   label(s,x,y,c,20+3*(reduced?1:spring(clamp(v))))
  }
  function metric(x,y,w,h,key,value,c=C,v=1){
   glass(x,y,w,h,c,.45,10)
   label(key,x+w/2,y+h*.27,M,14)
   number(x+w/2,y+h*.7,value,c,v)
  }
  function cell(x,y,w,h,text,c,on,played){
   rect(x,y,w,h,on?c:c+(played?'42':'17'),5)
   if(on)glow(x+w/2,y+h/2,w*.55,c,.16)
   label(text,x+w/2,y+h/2,on?ink:played?c:M,Math.min(15,h-5))
  }
  const spec=build({...kit,title,foot,beam,burst,sweep,metric,number,cell})
  function sync(){
   for(const el of fields){
    const value=state[el.dataset.field]
    el.value=value
    if(el.type==='range')el.nextElementSibling.textContent=value+' ps'
   }
   for(const b of buttons){
    const key=b.dataset.do
    b.setAttribute('aria-pressed',String(spec.active?spec.active(state,key):state.mode===key))
   }
  }
  function reset(){state={...spec.defaults};sync()}
  function apply(key){
   const start=spec.act(state,key)??0
   sync()
   cue(start)
  }
  function bind(jump){
   cue=jump
   for(const b of buttons)b.onclick=()=>apply(b.dataset.do)
   for(const el of fields)el.oninput=()=>{
    const key=el.dataset.field
    state[key]=Number(el.value)
    apply(key)
   }
  }
  function draw(t,lab,less){
   reduced=less
   const shot=Math.min(5,Math.floor(t/3))
   const note=spec.draw(t,lab,state,shot,t/3-shot,less)
   if(lab&&note!==report){canvas.setAttribute('aria-label',note);report=note}
   return note
  }
  reset()
  return {reset,take:reset,start:()=>0,draw,bind,
   marks:()=>spec.marks(state),duration:()=>spec.marks(state).at(-1)}
 }
 factory.controls=()=>controls
 NightLab.register(name,factory)
}

install('co_pipeline_5stage',
 button('single','单周期')+button('pipe','五级流水')+button('rd','故障 · WB 误取 IF/ID.rd',true),
 ({C,Y,R,M,W,L,g,label,rect,glow,glass,focus,title,foot,cell,metric,sweep,beam,burst,mix,ease,spring,clamp})=>{
 // Serial mode subdivides one 800 ps cycle. In pipeline mode one column = 200 ps.
 const cuts=[0,.25,.375,.625,.875,1]
 const marks=o=>o.mode==='single'?seq(6,n=>2*n):o.mode==='rd'?[0,1,2,3,4,7]:seq(10,n=>n*1.4)
 return {defaults:{mode:'pipe'},marks,act(o,key){o.mode=key;return key==='rd'?4:0},
 draw(t,lab,o,n,u,less){
  const single=lab?o.mode==='single':n===0
  const fault=lab?o.mode==='rd':n===5
  const cycles=single?5:fault?5:9
  const step=single?800:200
  const pos=lab?(single?t/2:fault?t<=4?t:4+(t-4)/3:t/1.4):
   [5*clamp(u*1.16),2*u,2+2*u,4+u,5+4*clamp(u*1.3),4+u][n]
  const cycle=Math.min(cycles,Math.floor(pos+1e-6)+1)
  const v=clamp(pos-cycle+1),broken=fault&&cycle===5
  const retired=Math.max(0,Math.floor(pos+1e-6)-(single?0:4))
  const elapsed=Math.floor(pos+1e-6)
  const bad=broken&&v>.54
  title((single?'单周期   /   一拍一条':'五级流水   /   四道级间寄存器')+'     C'+cycle,
   'T = '+step+' ps      '+Math.round(pos*step)+' ps',bad?R:C)
  const center=j=>94+153*j
  const phase=single?Math.min(4,cuts.filter(x=>x<=v).length-1):-1
  const plateY=101
  stages.forEach((name,j)=>{
   const x=center(j),row=single?cycle-1:cycle-j-1
   const occupied=row>=0&&row<5&&(!single||j===phase)
   const c=occupied?bad&&j===4?R:colors[row]:M
   glass(x-62,69,124,65,c,occupied ? .86 : .2,10)
   label(name,x,86,c,17)
   const dest=bad&&j===4?8:row+5
   label(occupied?'I'+(row+1)+' · x'+dest:single?costs[j]+' ps':'空',x,112,occupied?W:M,16)
   if(occupied){
    const p=single?clamp((v-cuts[j])/(cuts[j+1]-cuts[j])):v
    rect(x-52,126,104*ease(p),3,c,1)
   }
   if(j===4)return
   const gate=x+76.5
   if(single){
    if(j===phase)beam(x+62,plateY,gate+14,plateY,c,v)
    else rect(x+62,plateY,29,2,L,1)
   }else{
    rect(gate-3,66,6,72,Y,3)
    glow(gate,101,28,Y,.19)
    label(name+'/'+stages[j+1],gate,149,Y,12)
    if(occupied)beam(x+60,plateY,gate+16,plateY,c,(v-.45)*2.6)
   }
  })
  if(broken){
   const p=v*1.86
   beam(center(1),126,center(4),126,R,p,39)
   focus(center(4),102,132,74,.8,R)
   burst(center(4),123,(p-1)*1.6)
   sweep((v-.51)*2)
  }
  // Rows keep their identity colours even when a different instruction takes the same stage.
  const cols=single?5:9,x0=105,dx=670/cols
  const X=j=>x0+j*dx
  for(let j=0;j<cols;j++){
   const live=j===cycle-1
   if(live)rect(X(j),165,dx,156,bad?R+'25':C+'15',7)
   label('C'+(j+1),X(j+.5),175,live?W:M,14)
  }
  for(let r=0;r<5;r++){
   const y=187+r*27,c=colors[r]
   label('I'+(r+1)+' · x'+(r+5),56,y+11,c,15)
   rect(x0,y,670,23,'#0d2031',5)
   if(single){
    cell(X(r)+2,y,dx-4,23,'IF → WB',c,cycle===r+1,cycle>r)
    for(let j=1;j<5;j++)rect(X(r+cuts[j]),y+19,1,4,ink,0)
   }else{
    stages.forEach((s,j)=>{
     const on=r+j===cycle-1,wrong=bad&&!r&&j===4
     cell(X(r+j)+2,y,dx-4,23,wrong?'WB ×':s,wrong?R:c,on,r+j<cycle-1)
    })
   }
  }
  rect(X(cycle-1+v),184,2,135,bad?R:W,1)
  const cpi=retired?(elapsed/retired).toFixed(2):'—'
  const rate=elapsed?(retired*1000/(elapsed*step)).toFixed(2):'—'
  metric(16,326,226,52,'完成指令 / 总条数',bad?'错写 x8':retired+' / 5',bad?R:C,v*4)
  metric(251,326,219,52,'累计 CPI',bad?'无效':cpi,Y,v*4)
  metric(479,326,305,52,'累计吞吐率 · GIPS',bad?'无效':rate,bad?R:colors[1],v*4)
  return foot(broken?'WB 应写 I1 的 x5，却取到 ID 中 I4 的 x8，数值 9 将写错位置':
   single?'五条指令依次执行，5 × 800 = 4000 ps，没有级间寄存器':
   cycle<5?'填充中   ·   横读同一条指令，竖读同一拍中的五个位置':
   cycle===5?'C5   ·   I1 携带 x5 到达 WB，I4 的 x8 仍在 ID':
   '排空阶段   ·   五条共 9 拍、1800 ps，理想稳态每 200 ps 完成一条',broken)
 }}
})

const balanceKeys=[...stages,'reg']
const presets=[ [...costs,0], [200,100,100,200,100,0], [200,100,200,320,100,0],
 [160,160,160,160,160,0], [160,160,160,160,160,20], [...costs,20] ]
install('co_pipe_balance',
 stages.map(key=>range(key,key,40,400)).join('')+range('reg','级间开销',0,80)+
 button('base','初始参数')+button('even','均衡五级')+button('slow','故障 · 拖慢 MEM',true),
 ({C,Y,R,W,M,B,L,g,label,rect,glass,glow,focus,metric,title,foot,beam,sweep,spring,clamp,mix,ease})=>{
 function preset(n){return Object.fromEntries(balanceKeys.map((k,i)=>[k,presets[n][i]]))}
 return {defaults:{...preset(0),mode:'base'},marks:()=>[0,1,2,3,4],
 act(o,key){
  if(key==='base'||key==='even'||key==='slow'){
   Object.assign(o,preset({base:0,even:3,slow:2}[key]));o.mode=key
  }else o.mode='custom'
 },
 draw(t,lab,o,n,u,less){
  const values=lab?balanceKeys.map(k=>o[k]):presets[n]
  const d=values.slice(0,5),reg=values[5],longest=Math.max(...d)
  const hits=stages.filter((s,j)=>d[j]===longest)
  const slow=d[3]===longest&&hits.length===1&&d[3]>=300
  const clock=longest+reg,c=slow?R:C
  title('最长级 '+longest+'  +  开销 '+reg+'  =  '+clock+' ps','瓶颈   '+(hits.length===5?'五级并列':hits.join(' · ')),c)
  const p=lab?t:u*3
  const x=j=>82+94*j,y0=325,scale=.45
  glass(15,65,510,310,c,.38)
  for(let tick=0;tick<=400;tick+=100){
   const y=y0-tick*scale
   rect(46,y,458,1,L,0);label(tick,43,y,M,11,'right')
  }
  const top=y0-clock*scale
  g.save();g.setLineDash([6,5]);g.beginPath();g.moveTo(44,top);g.lineTo(510,top);g.strokeStyle=c;g.lineWidth=1.8;g.stroke();g.restore()
  const titleY=Math.max(82,Math.min(101,top-18))
  label('单位 ps   /   金色为额外开销',166,titleY,Y,14)
  label('Tclk = '+clock+' ps',502,titleY,c,15,'right')
  d.forEach((delay,j)=>{
   const h=delay*scale,X=x(j),on=delay===longest,color=on?c:colors[j]
   const old=(lab?delay:presets[Math.max(0,n-1)][j])*scale
   const growth=less?1:clamp(spring(clamp(p*1.9)))
   const height=lab?h:mix(old,h,growth)
   rect(X-32,top,64,y0-top,L+'78',5)
   rect(X-32,y0-height,64,height,color+'aa',5)
   if(reg)rect(X-32,y0-height-reg*scale,64,reg*scale,Y,2)
   if(on){
    glow(X,y0-height,48,color,.28)
    rect(X-34,y0-height-1,68,2,color,1)
   }
   label(delay,X,y0-Math.min(20,h/2),W,16)
   label(stages[j],X,349,on?color:M,17)
  })
  beam(47,top,509,top,c,p*.6)
  metric(538,65,244,70,'最高主频 · GHz',(1000/clock).toFixed(3),c,p*2)
  metric(538,145,244,70,'稳态吞吐率 · GIPS',(1000/clock).toFixed(3),B,p*2)
  metric(538,225,244,70,'单条延迟 · 5T',5*clock+' ps',Y,p*2)
  metric(538,305,244,70,'组合延迟之和 · Σd',sum(d)+' ps',W,p*2)
  if(slow){
   focus(x(3),y0-clock*scale/2,79,clock*scale+12,.7,R)
   sweep(p/1.5)
  }
  return foot(slow?'MEM 独占最长路径，其他四级每拍都要等它':
   hits.length===5?'各级等长，单条延迟超过组合延迟的部分为 5 × '+reg+' ps':
   hits.length>1?'并列最长的级都要缩短，单独优化其中一级无法提频':
   hits[0]+' 决定时钟下限   ·   吞吐率按连续独立指令、无停顿计算',slow)
 }}
})

install('co_struct_hazard',
 button('shared','故障 · 统一单口',true)+button('split','分离 I-Cache / D-Cache')+
 button('readFirst','故障 · 先读后写',true)+button('writeFirst','前写后读'),
 ({C,Y,R,W,M,B,L,g,rect,glass,glow,label,focus,shakeAt,title,foot,beam,sweep,burst,cell,clamp,ease})=>{
 function block(x,y,w,key,value,c){
  glass(x-w/2,y-39,w,78,c,.74)
  label(key,x,y-14,c,16)
  label(value,x,y+15,W,17)
 }
 return {defaults:{mode:'shared'},marks:()=>[0,1,2,3,4,5,6],
 act(o,key){o.mode=key},
 draw(t,lab,o,n,u,less){
  const mode=lab?o.mode:['shared','shared','split','readFirst','writeFirst','writeFirst'][n]
  if(mode==='shared'||mode==='split'){
   const split=mode==='split',v=lab?t/6:split?u:(n+u)/2
   const impact=clamp((v-.5)*2),bad=!split&&v>=.5
   title('C4   ·   取指与数据读取',split?'双通道  /  2 个请求':'统一存储器  /  1 个端口',bad?R:C)
   block(105,139,180,'I1    lw   ·   MEM','读取数据',Y)
   block(695,139,180,'I4    IF','读取指令',C)
   const p=v*2
   if(split){
    block(320,139,116,'DMEM','D-Cache',Y)
    block(480,139,116,'IMEM','I-Cache',C)
    beam(195,139,262,139,Y,p)
    beam(605,139,538,139,C,p)
    if(v>.54){
     beam(262,150,195,150,Y,(v-.54)*2.8,43)
     beam(538,150,605,150,C,(v-.54)*2.8,43)
    }
   }else{
    const offset=bad?shakeAt((v-.5)*5):0
    block(400+offset,102,188,'统一内存',bad?'同拍请求冲突':'仅能服务一方',bad?R:M)
    rect(397,141,6,34,bad?R:M,2)
    rect(368,167,64,12,bad?R:Y,4)
    beam(195,139,400,174,Y,p,23)
    beam(605,139,400,174,C,p,23)
    if(bad){
     burst(400,174,impact*2.5)
     glow(400,175,80,R,less ? .28 : .26+.12*Math.sin(t*7))
     label('×',400,174,W,25)
     sweep(impact*1.6)
    }
   }
   label(split?'两条访问路径可以同时完成':'若优先服务 MEM，本拍必须暂缓取指',400,220,split?C:bad?R:W,16)
   const x=j=>125+j*126
   glass(15,244,770,132,L,.5)
   for(let j=0;j<5;j++){
    label('C'+(j+1),x(j)+61,262,j===3?Y:M,15)
    cell(x(j),278,120,36,stages[j],Y,j===3,j<3)
    if(j<3)continue
    const next=bad?'IF':split?'ID':'…'
    cell(x(j),324,120,36,j===3?(bad?'IF ×':'IF'):next,bad?R:C,j===3,j===4&&v>.8)
   }
   label('I1   lw',65,296,Y,16);label('I4  取指',65,342,C,16)
   focus(x(3)+60,310,128,117,.72,bad?R:C)
   return foot(split?'一级指令与数据缓存分离，同一拍各走一条路径':
    bad?'结构冒险   ·   单口不能同时读两处，I4 推迟到 C5 取指':'两条指令即使没有数据依赖，也可能争抢同一个硬件端口',bad)
  }

  const readFirst=mode==='readFirst'
  const v=lab?t/6:readFirst?u:(n-4+u)/2
  const wTime=readFirst ? .5 : 0,rTime=readFirst?0:.5
  const written=v>=wTime+.45,read=v>=rTime+.45,bad=readFirst&&read
  const t0=written?9:5,observed=readFirst?5:9
  title('C5   ·   同一寄存器 t0',readFirst?'先读后写':'前半拍 WB   /   后半拍 ID',bad?R:C)
  const writeProgress=(v-wTime)*2.3,readProgress=(v-rTime)*2.3
  block(112,130,190,'I1    add  ·  WB','t0 ← 9',Y)
  block(400,130,172,'RegFile','t0 = '+t0,written?Y:M)
  block(688,130,190,'I4    or  ·  ID',read?'取到 '+observed:'等待 t0',bad?R:C)
  beam(207,130,314,130,Y,writeProgress)
  beam(486,130,593,130,bad?R:C,readProgress)
  if(bad){
   sweep((v-rTime-.45)*2)
   burst(594,130,(v-rTime-.45)*3)
  }
  const writing=(v<.5)!==readFirst
  focus(writing?253:547,130,478,96,.62,writing?Y:bad?R:C)
  label('放大一拍   ·   Tclk = 200 ps',400,215,W,16)
  const x=p=>50+700*p
  for(let i=0;i<=10;i++){
   const xx=x(i/10)
   rect(xx,246,1,103,i%5?L:M,0)
   if(i%5===0)label(i*20+' ps',xx,365,M,14)
  }
  for(let i=0;i<2;i++){
   const write=(i===0)!==readFirst,c=write?Y:bad?R:C
   const left=54+i*350
   rect(left,256,342,76,c+'22',9)
   rect(left,256,342*clamp(2*v-i),76,c+'33',9)
   label(write?'WB · 写入 t0':'ID · 读取 t0',left+171,277,c,17)
   label(write?'5 → 9':readFirst?'读到 5，后写无法修正':'写后读取，得到 9',left+171,309,W,17)
  }
  rect(x(v)-1,241,2,106,W,0)
  glow(x(v),244,22,W,.36)
  return foot(bad?'ID 已锁存旧值 5，即使稍后 t0 变为 9，旧读数也不会自动更新':
   readFirst?'先读取旧值，观察后半拍写入能否挽回':
   written?'写入已生效，ID 后半拍可以读取新 t0 = 9':'前半拍写回 9，后半拍再让 ID 使用读端口',bad)
 }}
})

const program=['add t0,t1,t2','sub t4,t0,t3','and t5,t0,t3','or  t6,t0,t3']
const compute=[()=>9,x=>x-3,x=>x&3,x=>x|3]
install('co_raw_hazard',
 button('unsafe','故障 · 移除保护',true)+
 '<label>软件 nop <select data-field="gap">'+seq(4,i=>'<option value="'+i+'">'+i+' 条</option>').join('')+'</select></label>'+
 button('auto','硬件停顿')+button('half','前写后读')+button('late','下一拍才可读'),
 ({C,Y,R,M,W,L,B,g,rect,label,glass,focus,glow,ripple,mix,clamp,ease,spring,title,foot,cell,metric,beam,burst,sweep})=>{
 const waits=o=>o.auto?(o.half?2:3):o.gap
 const marks=o=>seq(9+waits(o),i=>i*1.4)
 // Draw the value-availability dependency, not a hardware wire. A stale ID
 // occupies an earlier clock slot than WB and thus makes the arrow point left.
 function dependency(x,y,X,Z,c,v,less,dx){
  const p=less?1:ease(v)
  // Bend in the gutters so even a diagonal that crosses several rows
  // never obscures the instruction names in the intervening cells.
  const mid=X+(X<x?1:-1)*dx*.25
  const by=Math.min(Z-3,y+6)
  const points=[[x,y],[x,by],[mid,by],[mid,Z-5],[X,Z]]
  const point=f=>{
   const j=Math.min(3,Math.floor(f*4)),a=points[j],b=points[j+1]
   return [mix(a[0],b[0],4*f-j),mix(a[1],b[1],4*f-j)]
  }
  g.save()
  g.beginPath()
  for(let j=0;j<=24;j++)g.lineTo(...point(j/24))
  g.strokeStyle=c;g.lineWidth=2.1;g.stroke()
  const [xx,yy]=point(p)
  if(!less&&p<1){
   for(let j=10;j>0;j--){
    const [a,b]=point(ease(v-.021*j))
    g.globalAlpha=1-j/11;rect(a-2,b-2,4,4,c,2)
   }
   g.globalAlpha=1
   glow(xx,yy,19,c,.6)
  }
  g.translate(X,Z)
  const [prevX,prevY]=point(.92)
  g.rotate(Math.atan2(Z-prevY,X-prevX))
  g.beginPath();g.moveTo(3,0);g.lineTo(-9,-5);g.lineTo(-9,5);g.closePath();g.fillStyle=c;g.fill()
  g.restore()
  ripple(X,Z,c,(v-.94)*2)
 }
 return {
  defaults:{gap:0,auto:false,half:true},marks,
  active(o,key){return key==='unsafe'?!o.auto&&o.gap===0:key==='late'?!o.half:o[key]},
  act(o,key){
   if(key==='half'||key==='late')o.half=key==='half'
   if(key==='gap'||key==='unsafe')o.auto=false
   if(key==='unsafe')o.gap=0
   if(key==='auto'){o.auto=true;o.gap=0}
   return key==='unsafe'?2.8:0
  },
  draw(t,lab,o,n,u,less){
   const half=!lab||o.half,auto=lab&&o.auto
   const gap=lab?waits(o):n<4?0:2
   const cycles=8+gap
   const time=lab?t/1.4:[u*2,2+u,3+u,4+u,5*clamp(u*1.15),5+5*clamp(u*1.3)][n]
   const cycle=Math.min(cycles,1+Math.floor(time+1e-6)),v=clamp(time-cycle+1)
   const tWrite=half?4.25:5
   const tRead=i=>1+i+gap+(half ? .75 : .25)
   const stale=i=>i>0&&tRead(i)<tWrite
   const affected=[1,2,3].filter(stale)
   const justRead=affected.filter(i=>time>=tRead(i)-.5)
   const bad=justRead.length>0
   const x0=173,dx=524/cycles
   const X=j=>x0+j*dx
   const rows=4+gap,dy=222/rows
   const Yrow=j=>91+(j+.5)*dy
   const Yinst=i=>Yrow(i?i+gap:0)
   const h=Math.min(31,dy-7)
   const knownNew=time>=tWrite
   title('RAW   /   '+(auto?'硬件停顿 '+gap+' 拍':'软件 nop × '+gap)+'   ·   C'+cycle,
    't0 = '+(knownNew?9:5)+'    '+(half?'前写后读':'下拍可读'),bad?R:C)
   rect(X(cycle-1),64,dx,249,bad?R+'16':C+'14',6)
   for(let j=0;j<cycles;j++)label('C'+(j+1),X(j+.5),76,cycle===j+1?W:M,14)
   label('指令 / 占位',83,76,M,14);label('读数 → 结果',742,76,M,13)
   const draw=(ri,col,s,c)=>{
    const on=col===cycle-1
    cell(X(col)+1.5,Yrow(ri)-h/2,dx-3,h,s,c,on,col<cycle)
   }
   // Software nop occupies all five stages. Interlock instead freezes IF/ID,
   // inserting only invalid entries downstream of ID.
   for(let b=0;b<gap;b++){
    const row=b+1
    label((auto?'气泡 ':'nop ')+(b+1),81,Yrow(row),M,14)
    for(let s=auto?2:0;s<5;s++)draw(row,row+s,auto?'·':stages[s],M)
   }
   for(let i=0;i<4;i++){
    const ri=i?i+gap:0,y=Yrow(ri)
    const color=colors[i]
    const wrong=stale(i),seen=time>=tRead(i)
    const read=wrong?5:9
    const exDone=time>=ri+3
    label(program[i],20,y,color,16,'left')
    if(auto&&i===1){
     draw(ri,1,'IF',color)
     for(let j=0;j<gap;j++)draw(ri,2+j,'等',Y)
    }
    if(auto&&i===2){
     draw(ri,2,'IF',color)
     for(let j=0;j<gap;j++)draw(ri,3+j,'停',Y)
    }
    for(let s=0;s<5;s++){
     if(auto&&s===0&&(i===1||i===2))continue
     const hazard=s===1&&wrong&&cycle>=ri+2
     draw(ri,ri+s,stages[s],hazard?R:color)
    }
    const ans=exDone?compute[i](read):'·'
    const field=i?(seen?read:'·')+' → '+ans:exDone?'4+5 = 9':'4 + 5'
    label(field,743,y,seen&&wrong?R:W,15)
   }
   // A same-cycle write lands in the left half, the ID read in the right half.
   const src=X(tWrite),sy=Yinst(0)+h/2-2
   const writeX=half?X(4):X(4.5)
   rect(writeX+2,sy-2,dx*.5-4,4,Y,2)
   rect(X(time)-1,87,2,225,W+'77',1)
   for(let i=1;i<=3;i++){
    const readTime=tRead(i),delta=time-Math.floor(readTime)
    if(delta<0)continue
    const dst=X(readTime),cy=Yinst(i)-h/2+2
    const wrong=stale(i),c=wrong?R:C
    dependency(src,sy,dst,cy,c,delta*1.48,less,dx)
    if(delta<1){
     focus(X(Math.floor(readTime)+.5),Yinst(i),dx+2,h+7,.66,c)
     if(wrong){burst(dst,cy,(delta-.33)*1.8);sweep(delta)}
    }
   }
   const emitted=auto?4:4+gap
   metric(15,320,232,57,'预计总拍数',cycles+' 拍',C,v*3)
   metric(256,320,247,57,'CPI · 含软件 nop',(cycles/emitted).toFixed(2),B,v*3)
   metric(512,320,273,57,'每条有效指令耗拍',(cycles/4).toFixed(2),affected.length?R:Y,v*3)
   let note
   if(bad){
    if(stale(2)&&cycle===4)note='and 读到旧值 5，碰巧 5 & 3 和 9 & 3 都等于 1'
    else if(!half&&cycle===5)note='同拍仍读旧值，必须等到 C6，或改为前写后读'
    else if(half&&cycle===5)note='C5 后半拍可读 9，但前面的旧读数已经无法补救'
    else note=affected.map(i=>program[i].split(' ')[0]).join('、')+' 读取过早   ·   红箭头指向过去，结果不可信'
   }else if(affected.length)note='t1 = 4，t2 = 5，t3 = 3   ·   add 要把 t0 从 5 改成 9'
   else if(auto)note='前端保持，后端流动   ·   气泡不执行，也不计入程序指令数'
   else note='sub 在 C'+(3+gap)+' 读到新值    ·    '+cycles+' 拍 ÷ 4 条有效指令 = '+(cycles/4).toFixed(2)
   return foot(note,bad)
  }
 }
})
})()

;(()=>{
 const btn=(k,label,bad=false)=>'<button type="button" data-knob="'+k+'" class="'+(bad?'nFault':'')+'">'+label+'</button>'
 const slider=(k,label,min,max,step=1)=>'<label>'+label+' <input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-tune="'+k+'"><output data-n="'+k+'"></output></label>'
 function install(key,html,defaults,change,paint){
  function factory(root,k){
   const {C,Y,R,M,W,bg,glass,rect,label,path,ripple,spring,focus,glow,alarm,g}=k
   const knobs=[...root.querySelectorAll('[data-tune]')],ops=[...root.querySelectorAll('[data-knob]')]
   const canvas=root.querySelector('canvas')
   let s
   function sync(){
    knobs.forEach(el=>{
     const n=el.dataset.tune
     el.value=s[n]
     root.querySelector('[data-n="'+n+'"]').textContent=s[n]
    })
    ops.forEach(el=>el.setAttribute('aria-pressed',String(!!s[el.dataset.knob])))
   }
   function reset(){s={...defaults};sync()}
   function bind(cue){
    function run(op){change(s,op);sync();cue(0)}
    knobs.forEach(el=>el.oninput=()=>{s[el.dataset.tune]=+el.value;run(el.dataset.tune)})
    ops.forEach(el=>el.onclick=()=>run(el.dataset.knob))
   }
   function draw(t,lab,less){
    const p=Math.min(5.99999,lab?t:t/3),i=Math.floor(p),u=p-i
    const o=lab?s:defaults
    bg(130+p*90,180,o.bad?R:C)
    function footer(txt,bad=false){
     rect(20,380,760,44,'#102238',11)
     label(txt,400,402,bad?R:W,16)
     if(bad&&lab)alarm(t)
     return txt
    }
    const msg=paint({...k,p,i,u,t,lab,less,s:o,footer})
    if(lab)canvas.setAttribute('aria-label',msg)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,duration:()=>6,marks:()=>[0,1,2,3,4,5,6],start:()=>0}
  }
  factory.controls=()=>html
  NightLab.register(key,factory)
 }

 install('co_laundry_pipe',slider('n','衣篮数',1,4)+btn('bad','故障 · 烘干延长到 60 分钟',true),
  {n:4,bad:false},(s,key)=>{if(key==='bad')s.bad=!s.bad},
  ({s,lab,p,i,u,less,rect,label,path,focus,spring,footer,clamp,ripple,glass,C,B,Y,R,M,W})=>{
   const {n,bad}=s, gap=bad?2:1, latency=3+gap
   const serial=n*latency, overlap=latency+(n-1)*gap
   const clock=x=>((18+Math.floor(x/2))%24<10?'次日 0':'')+((18+Math.floor(x/2))%24)+(x%2?':30':':00')
   const slow=lab?serial*clamp(p/5.6):i===0?4*u:i===1?4+12*u:16
   const fast=lab?overlap*clamp(p/5.6):i<2?0:i===2?2*u:i===3?2+2*u:i===4?4+3*u:7
   const colors=[C,bad?R:Y,B,'#87e6b6']
   const names=['洗','烘','叠','收']
   label('18:00 开工   /   每格 30 分钟',20,24,W,17,'left')
   label('单篮 '+latency*30+' 分钟   ·   流水稳态 '+2/gap+' 篮/小时',780,24,bad?R:C,16,'right')
   const width=599/serial
   function chart(asPipe,y,t){
    const total=asPipe?overlap:serial, tone=asPipe?C:Y
    label(asPipe?'重叠执行':'逐篮串行',22,y,tone,17,'left')
    label(total+' 格   ·   '+total/2+' 小时   ·   '+clock(total)+' 完成',776,y,W,15,'right')
    const dx=75+width*t
    for(let k=0;k<n;k++){
     const line=y+30+k*27, start=k*(asPipe?gap:latency)
     label('甲乙丙丁'[k],44,line,M,16)
     for(let h=0;h<serial;h++)rect(75+h*width,line-11,width-2,22,'#172938',4)
     let at=start
     names.forEach((name,j)=>{
      const d=j===1?gap:1,x=75+at*width,w=d*width-2
      const live=at<=t&&t<at+d, c=colors[j]
      const dy=live&&!less?4*(1-spring((t-at)*5)):0
      rect(x,line-11+dy,w,22,c+(live?'ff':t>=at?'58':'20'),4)
      label(name,x+w/2,line+dy,live?'#071729':t>=at?W:c,15)
      if(live)path(x,line+10,x+w,line+10,c,(t-at)/d)
      at+=d
     })
     const done=t>=at-.00001
     label(clock(at),732,line,done?tone:M,14)
     if(done)ripple(685,line,tone,(t-at)*1.6)
    }
    rect(dx-1,y+16,2,n*27,tone,1)
    if(!lab&&i===3&&asPipe)focus(75+3.5*width,y+70,width+5,116,clamp((u-.42)*6),C)
   }
   chart(false,58,slow)
   chart(true,208,fast)
   glass(20,337,760,36,bad?R:C,.4,9)
   label('流水用时  '+latency+' + ('+n+' − 1) × '+gap+' = '+overlap+' 格',35,355,W,16,'left')
   label('加速比  '+serial+' / '+overlap+' ≈ '+(serial/overlap).toFixed(2)+' 倍',765,355,C,16,'right')
   if(bad)return footer('只有一台烘干机。每隔两格送入一篮，避免同时占用烘干机。',true)
   return footer(lab?'第一篮要走完四步。其后每多一篮，流水排程只延长半小时。':
    ['甲从洗到收要两小时。洗衣机只忙了头半小时。','等上一篮完全交付再开工，四篮共花八小时。','18:30 甲进烘干机，乙就能使用空出的洗衣机。','19:30 这一列有四篮，分别占用四种不同工位。','第一篮仍在 20:00 完成。乙、丙、丁每隔半小时交付。','开头要填满工位，结尾要排空。四篮的加速比是 16/7。'][i])
  })
})()

﻿
// Each frame is derived from the playhead, so seeking doesn't mutate the simulated hardware.
;(()=>{
  const menu=(key,title,items)=>'<label>'+title+' <select data-p="'+key+'">'+
    items.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
  function register(key,controls,fault,initial,paint,story=()=>({}),seconds=9){
    function make(root,k){
      const fields=[...root.querySelectorAll('[data-p]')],button=root.querySelector('.nFault')
      let s
      function sync(){
        fields.forEach(el=>el.value=s[el.dataset.p])
        button.textContent=s.bad?'恢复正常':fault
        button.setAttribute('aria-pressed',String(s.bad))
      }
      function take(t){s={...initial,...story(t/3),bad:false};sync()}
      function reset(){s={...initial,bad:false};sync()}
      function bind(cue){
        fields.forEach(el=>el.oninput=()=>{s[el.dataset.p]=Number(el.value);s.bad=false;sync();cue(0)})
        button.onclick=()=>{s.bad=!s.bad;sync();cue(0)}
      }
      function draw(t,lab,less){
        const p=6*k.clamp(t/(lab?seconds:18)),state=lab?s:{...initial,...story(p)}
        const [message,c=k.C]=paint(k,p,state,less,lab)
        if(state.bad)k.alarm(t)
        k.rect(16,389,768,40,c+'17',10)
        k.label(message,400,409,c,16)
        return message
      }
      reset()
      return {take,reset,bind,draw,duration:()=>seconds,start:()=>0,marks:()=>[0,1,2,3,4,5,6].map(i=>seconds*i/6)}
    }
    NightLab.register(key,Object.assign(make,{controls:()=>controls+'<button class="nFault" aria-pressed="false">'+fault+'</button>'}))
  }
  register('co_pipe_regs_bundle',
    menu('op','目标指令',['lw x5, 8(x2)','add x6, x2, x3','addi x7, x2, 4'])+
    menu('young','WB 同拍的 ID 目的',['x12','x19','x28']),
    '破坏 · 接到年轻指令的 rd',{op:0,young:0},
    (k,p,{op,young,bad},less)=>{
      const {bg,label,glass,rect,path,focus,spring,shakeAt,ripple,clamp,C,M,B,Y,R,W}=k
      const rd='x'+(5+op),wrong='x'+[12,19,28][young],val=[42,108,104][op]
      const line=['lw x5, 8(x2)','add x6, x2, x3','addi x7, x2, 4'][op]
      const ctrl='WBSel '+(op?1:0),out=bad?wrong:rd,tone=bad?R:C
      const i=Math.min(5,Math.floor(p)),xs=[96,284,472,660]
      bg(60+680*clamp(p/5),148,tone)
      label('I₀   '+line,23,26,W,19,'left')
      label('x2 = 100    x3 = 8    M[108] = 42',776,26,M,16,'right')
      const fmt=[['指令位','inst[11:7]',rd,'尚未译码','PC + 4'],
        ['读数与立即数','100 + '+[8,8,4][op],rd,'MemRW 0',ctrl],
        [op?'运算结果':'有效地址',op?val:108,rd,'MemRW 0',ctrl],
        [op?'ALU 直通':'内存读数',val,rd,'RegWEn 1',ctrl]]
      for(let j=0;j<4;j++){
        const x=xs[j],t=p-j-1,on=t>=0,hi=on&&t<1
        const c=hi?C:on?B:M
        const y=77+(less||!on?0:7*(1-spring(t*3)))
        label(['IF / ID','ID / EX','EX / MEM','MEM / WB'][j],x,57,c,17)
        glass(x-78,y,156,166,c,hi?.92:.36,12)
        fmt[j].forEach((v,a)=>{
          const col=a===2?Y:a>2?B:W
          rect(x-70,y+8+31*a,140,27,col+(on?'22':'09'),5)
          label(on?(a===2?'rd  '+v:v):'·',x,y+22+31*a,on?col:M,a===2?17:15)
        })
        if(j===1||j===2)label('RegWEn 1',x,260,on?B:M,14)
        if(j>0)for(const a of [0,2,4])path(x-109,99+a*31,x-78,99+a*31,[C,C,Y,B,B][a],(p-j)*1.1)
        if(hi)focus(x,160,164,174,Math.sin(t*Math.PI),C)
        ripple(x,161,Y,t*2)
      }
      label('I₀ 在各上升沿的快照',20,261,M,14,'left')
      const arrived=p>=5,dx=bad?shakeAt(p-5):0
      glass(19,287,192,81,bad?R:M,.58)
      label('同拍 ID  ·  I₃',115,309,M,16)
      label(i>=4?'rd = '+wrong:'等待 I₃',115,343,bad?R:W,20)
      path(211,329,302,329,R,bad?(p-4)*1.06:-1)
      path(660,243,485,302,Y,bad?-1:(p-4)*1.06,13)
      path(695,243,680,291,C,(p-4)*1.06)
      glass(302,291,183,73,tone,.7)
      label('写地址  /  '+(bad?'IF/ID':'MEM/WB'),393,313,tone,15)
      label(arrived?out:'···',393+dx,345,tone,20)
      glass(569,291,200,73,tone,.7)
      label('WB   ·   上升沿',669,313,M,15)
      label(arrived?out+' ← '+val:'等待提交',669+dx,345,arrived?tone:M,20)
      path(485,335,569,335,tone,(p-4.64)*3)
      ripple(668,338,tone,(p-5)*1.5)
      if(bad&&arrived)k.alarm(p-5)
      return [bad?'地址线接错。I₀ 的值 '+val+' 被交给 I₃ 的 '+wrong+'，目标 '+rd+' 未更新。':[
        'IF 取出整条指令。每列记录同一指令在不同上升沿留下的内容。',
        'IF/ID 保存指令位。目的编号还在指令中，控制器将据此译码。',
        'ID/EX 将源操作数、rd、访存和写回控制封装到同一拍。',
        'EX/MEM 保留 ALU 结果、目的编号和后两级仍要使用的控制。',
        'MEM/WB 中的值与 rd 属于 I₀。此时 ID 正在解码另一条指令 I₃。',
        'RegWEn=1，写端选择 MEM/WB.rd，'+rd+' 收到 '+val+'。年轻指令不参与。'][i],tone]
    })
})()

﻿
// Each frame is derived from the playhead, so seeking doesn't mutate the simulated hardware.
;(()=>{
  const menu=(key,title,items)=>'<label>'+title+' <select data-p="'+key+'">'+
    items.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
  function register(key,controls,fault,initial,paint,story=()=>({}),seconds=9){
    function make(root,k){
      const fields=[...root.querySelectorAll('[data-p]')],button=root.querySelector('.nFault')
      let s
      function sync(){
        fields.forEach(el=>el.value=s[el.dataset.p])
        button.textContent=s.bad?'恢复正常':fault
        button.setAttribute('aria-pressed',String(s.bad))
      }
      function take(t){s={...initial,...story(t/3),bad:false};sync()}
      function reset(){s={...initial,bad:false};sync()}
      function bind(cue){
        fields.forEach(el=>el.oninput=()=>{s[el.dataset.p]=Number(el.value);s.bad=false;sync();cue(0)})
        button.onclick=()=>{s.bad=!s.bad;sync();cue(0)}
      }
      function draw(t,lab,less){
        const p=6*k.clamp(t/(lab?seconds:18)),state=lab?s:{...initial,...story(p)}
        const [message,c=k.C]=paint(k,p,state,less,lab)
        if(state.bad)k.alarm(t)
        k.rect(16,389,768,40,c+'17',10)
        k.label(message,400,409,c,16)
        return message
      }
      reset()
      return {take,reset,bind,draw,duration:()=>seconds,start:()=>0,marks:()=>[0,1,2,3,4,5,6].map(i=>seconds*i/6)}
    }
    NightLab.register(key,Object.assign(make,{controls:()=>controls+'<button class="nFault" aria-pressed="false">'+fault+'</button>'}))
  }
  register('co_nop_cpi_cost',
    menu('deps','每 5 条有效指令的相邻 RAW',['1 对','2 对'])+
    menu('run','统计口径',['稳态','单组冷启动','连续 10 组']),
    '破坏 · 每对少插一个 nop',{deps:1,run:0},
    (k,p,{deps,run,bad},less,lab)=>{
      const {C,B,R,Y,W,L,M,bg,rect,label,path,glass,focus,glow,ripple,clamp,spring}=k
      const shot=Math.min(5,Math.floor(p)),pairs=lab?deps+1:shot===0?0:shot<3?1:2
      const pad=bad?1:!lab&&shot===1?0:2
      const unsafe=pairs>0&&pad<2,extra=pairs*pad,n=5+extra
      const count=[0,1,10][run],cycles=count?count*n+4:n
      const committed=n*(count||1),useful=5*(count||1)
      const ratio=d=>(cycles/d).toFixed(2)
      const rows=[],edges=[]
      for(let j=0;j<5;j++){
        const first=j===0||j===2,dep=!first&&j<4&&j<2*pairs
        if(dep){
          const a=rows.length-1
          for(let z=0;z<pad;z++)rows.push({nop:true,line:'nop'})
          edges.push([a,rows.length])
        }
        rows.push({line:['add x5,…',dep?'sub …,x5':'sub …,x3','add x8,…',dep?'xor …,x8':'xor …,x4','or x9,…'][j]})
      }
      const u=lab?clamp(p/5.1):shot>=4?1:clamp((p-shot)*1.36)
      const x=j=>164+j*49,y=i=>89+i*25
      const tint=unsafe?R:C,now=(n+3)*u
      bg(x(now),165,tint)
      label('无旁路   /   同拍先写后读',20,25,W,18,'left')
      label('5 条有效  +  '+extra+' 条 nop    ·    '+(count?count+' 组含填排':'稳态每组'),779,25,tint,17,'right')
      label('指令 / 周期',18,57,M,15,'left')
      for(let a=0;a<n+4;a++){
        const xc=x(a)
        rect(xc-23,73,46,232,a%2?L+'29':L+'55',4)
        label(a+1,xc,57,M,14)
      }
      const names=['IF','ID','EX','M','WB']
      rows.forEach(({line,nop},i)=>{
        const yy=y(i),base=nop?Y:C
        label(line,21,yy,nop?Y:W,15,'left')
        for(let a=0;a<5;a++){
          const xc=x(i+a),t=now-i-a
          const hazard=edges.some(([src,dst])=>(i===src&&a===4)||(i===dst&&a===1))
          const c=hazard?tint:nop?Y:a===1||a===4?B:base
          const yy2=yy+(less||t<0?0:3*(1-spring(t)))
          rect(xc-21,yy2-10,42,20,c+(t<0?'16':hazard?'dc':nop?'30':'50'),5)
          label(names[a],xc,yy2,t<0?M:hazard?'#081523':nop?Y:W,13)
        }
      })
      for(const [a,b] of edges){
        const z=now-a-2
        path(x(a+4),y(a)+10,x(b+1),y(b)-10,tint,z/2)
        ripple(x(b+1),y(b),tint,z-2)
        if(unsafe)glow(x(b+1),y(b),38,R,.34)
      }
      rect(x(now)-1,72,2,232,tint+'88',1)
      if(unsafe&&bad)k.alarm(p-3)
      const numbers=[
        [count?'总拍数 · 含填排':'稳态周期 / 组',count?n+'×'+count+' + 4 = '+cycles:'5 + '+extra+' = '+n,W],
        ['退休 CPI · 含 nop',cycles+' / '+committed+' = '+ratio(committed),B],
        ['有效 CPI · 除去 nop',cycles+' / '+useful+' = '+ratio(useful),unsafe?R:Y]]
      numbers.forEach(([title,value,c],i)=>{
        const left=17+i*259
        glass(left,315,247,64,c,.55,10)
        label(title,left+123,332,c,15)
        label(unsafe&&i?'结果无效':value,left+123,360,unsafe&&i?R:W,19)
      })
      if(!lab&&shot>=4)focus(140+(shot-3)*259,347,249,67,Math.sin(Math.PI*(p-shot)),Y)
      if(unsafe)return ['RAW 未解除。第一对在第 '+(3+pad)+' 拍读 x5，第 5 拍才写回，少用的周期不能算加速。',R]
      if(lab)return ['每组 '+n+' 条退休，其中 '+extra+' 条是显式 nop。'+(count?'整个序列只填排一次，多算 4 拍。':'稳态下忽略首尾填排。'),Y]
      return [[
        '先看独立指令。流水线填满后，每一拍都能完成一条有效指令。',
        '', '插入两个 nop 后，第 5 拍先写 x5 再读 x5，旧值不会被用到。',
        '另一对也需要两个 nop。每组实际经过流水线的指令从 5 条增加到 9 条。',
        '显式 nop 也是退休指令。流水线无额外停顿，稳态退休 CPI 仍是 1。',
        '只算真正的工作，9 拍完成 5 条。有效 CPI 增至 1.80。'][shot],shot===5?Y:C]
    })
})()


;(()=>{
 const btn=(k,label,bad=false)=>'<button type="button" data-knob="'+k+'" class="'+(bad?'nFault':'')+'">'+label+'</button>'
 const slider=(k,label,min,max,step=1)=>'<label>'+label+' <input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-tune="'+k+'"><output data-n="'+k+'"></output></label>'
 function install(key,html,defaults,change,paint){
  function factory(root,k){
   const {C,Y,R,M,W,bg,glass,rect,label,path,ripple,spring,focus,glow,alarm,g}=k
   const knobs=[...root.querySelectorAll('[data-tune]')],ops=[...root.querySelectorAll('[data-knob]')]
   const canvas=root.querySelector('canvas')
   let s
   function sync(){
    knobs.forEach(el=>{
     const n=el.dataset.tune
     el.value=s[n]
     root.querySelector('[data-n="'+n+'"]').textContent=s[n]
    })
    ops.forEach(el=>el.setAttribute('aria-pressed',String(!!s[el.dataset.knob])))
   }
   function reset(){s={...defaults};sync()}
   function bind(cue){
    function run(op){change(s,op);sync();cue(0)}
    knobs.forEach(el=>el.oninput=()=>{s[el.dataset.tune]=+el.value;run(el.dataset.tune)})
    ops.forEach(el=>el.onclick=()=>run(el.dataset.knob))
   }
   function draw(t,lab,less){
    const p=Math.min(5.99999,lab?t:t/3),i=Math.floor(p),u=p-i
    const o=lab?s:defaults
    bg(130+p*90,180,o.bad?R:C)
    function footer(txt,bad=false){
     rect(20,380,760,44,'#102238',11)
     label(txt,400,402,bad?R:W,16)
     if(bad&&lab)alarm(t)
     return txt
    }
    const msg=paint({...k,p,i,u,t,lab,less,s:o,footer})
    if(lab)canvas.setAttribute('aria-label',msg)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,duration:()=>6,marks:()=>[0,1,2,3,4,5,6],start:()=>0}
  }
  factory.controls=()=>html
  NightLab.register(key,factory)
 }

 install('co_double_pump_rf',slider('data','写回值',6,16)+btn('bad','故障 · 到拍末才写入',true),
  {data:9,bad:false},(s,key)=>{if(key==='bad')s.bad=!s.bad},
  ({s,p,t,lab,less,C,B,Y,R,W,M,L,clamp,glass,rect,path,label,spring,focus,ripple,glow,alarm,footer})=>{
   const {data,bad}=s
   const ps=100*clamp((p-1)/2)+100*clamp((p-3)/1.75)
   const end=ps>=200, update=bad?200:100
   const value=ps>=update?data:5, sampled=bad?5:data, col=bad?R:C
   label('C5  /  WB 与 ID 共用寄存器堆',21,26,W,19,'left')
   label('2R1W    '+Math.floor(ps)+' / 200 ps',779,26,col,17,'right')
   for(let j=0;j<2;j++){
    const x=36+364*j, c=j?C:bad?R:Y
    rect(x,56,362,38,c+'2a',6)
    rect(x,56,362*clamp(ps/100-j),38,c+'32',6)
    label(j?'后半拍  ·  两路并行读':bad?'前半拍  ·  写入推迟':'前半拍  ·  写 t0',x+181,75,c,16)
   }
   const beam=36+ps*3.64
   glow(beam,75,50,W,.2)
   rect(beam-1,49,2,53,W,1)
   for(let j=0;j<3;j++)label(j*100+' ps',36+j*364,115,M,14,j===0?'left':j===1?'center':'right')
   const incoming=bad?(ps-150)/50:ps/100
   path(177,219,307,219,bad?R:Y,incoming)
   path(473,219,614,219,col,(ps-100)/100)
   path(473,285,614,285,B,(ps-100)/100)
   label('写口',238,196,bad?R:Y,15)
   label('读口 1',542,196,col,15)
   label('读口 2',542,262,B,15)
   glass(20,153,157,137,Y,.67)
   label('I1  /  WB',98,179,Y,17)
   label('rd = t0',98,210,M,16)
   label(data,98,252,W,30)
   glass(294,139,192,185,col,.64)
   label('寄存器堆',390,165,W,18)
   for(const [name,y,v,c] of [['t0  x5',219,value,col],['t3  x28',285,3,B]]){
    rect(307,y-23,166,46,L,8)
    label(name,320,y,M,15,'left')
    const dt=(ps-update)/25
    label(v,435,y,c,24+(!less&&name.startsWith('t0')&&dt>=0?6*(1-spring(dt)):0))
   }
   ripple(435,219,col,(p-(bad?4.75:3))*1.6)
   glass(614,139,166,185,col,.8)
   label('I4  /  ID→EX',697,165,W,16)
   for(const [id,y,v,tone] of [['rs1',219,sampled,col],['rs2',285,3,B]]){
    rect(627,y-23,140,46,L,8)
    label(id,640,y,M,16,'left')
    label(end?v:'—',734,y,end?tone:M,25)
    if(end)ripple(734,y,tone,(p-4.75)*1.64)
   }
   focus(390,218,187,64,Math.sin(Math.PI*clamp(p-2.45)),col)
   focus(696,234,183,203,Math.sin(Math.PI*clamp(p-4.25)),col)
   label('单元 t0 = '+value,24,351,W,17,'left')
   label(end?'已锁存 ('+sampled+', 3)':ps<100?'读口等待后半拍':'后半拍读数传播中',776,351,col,17,'right')
   if(bad){if(p>=4.75)alarm(t-4.75)
    return footer(end?'拍末 t0 才变成 '+data+'。ID/EX 同沿取到原读数 5，必须等待或另行前递。':'写使能推迟到 C5 末。后半拍读口仍会传递旧的 5。',true)}
   return footer(p<1?'I1 进入 WB，隔两条的 I4 进入 ID。两条指令同时访问 t0。':
    p<3?'WB 已持有 '+data+'，写口用前 100 ps 更新 t0。':
    !end?'后 100 ps，两个读口分别取 t0 和 t3。':
    '同拍读到了新值 '+data+'。若消费者早在 C3 或 C4 采样，这次更新就来不及了。')
  })
})()

