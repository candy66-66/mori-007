// Field order is physical, from inst[31] to inst[0]. A numeric tag is an immediate bit.
const hex=(n,w=8)=>'0x'+(n>>>0).toString(16).toUpperCase().padStart(w,'0')
const bits=(n,w)=>(n>>>0).toString(2).padStart(32,'0').slice(-w)
const signed=n=>n>0?'+'+n:String(n)
const run=(a,b)=>Array.from({length:a-b+1},(_,i)=>a-i)
const repeat=(s,n)=>Array(n).fill(s)
const op=repeat('op',7),rd=repeat('rd',5),a=repeat('rs1',5),b=repeat('rs2',5),f=repeat('f3',3)
const fields={
 R:[...repeat('f7',7),...b,...a,...f,...rd,...op],
 I:[...run(11,0),...a,...f,...rd,...op],
 S:[...run(11,5),...b,...a,...f,...run(4,0),...op],
 B:[12,...run(10,5),...b,...a,...f,...run(4,1),11,...op],
 J:[20,...run(10,1),11,...run(19,12),...rd,...op]
}
function encode(type,d,r1,r2,n){
 const base={R:51,I:19,S:35,B:99,J:111}[type]
 let w=base
 if('RIJ'.includes(type))w|=d<<7
 if(type!=='J')w|=r1<<15
 if('RSB'.includes(type))w|=r2<<20
 if(type==='S')w|=2<<12
 fields[type].forEach((bit,i)=>{if(typeof bit==='number')w|=((n>>>bit)&1)<<(31-i)})
 return w>>>0
}
const button=(k,v,title,fault=false)=>`<button data-key="${k}" data-value="${v}" class="${fault?'nFault':''}">${title}</button>`
const choices=(k,items)=>items.map((v,i)=>button(k,i,v)).join('')
const number=(k,min=0,max=31)=>`<label>${k} <input type="number" min="${min}" max="${max}" data-key="${k}" style="width:5.5em"></label>`
function install(name,html,defaults,render){
 function factory(root,kit){
  const {label,glass,rect,bg,path,chip,spring,mix,ripple,focus,alarm,C,Y,W,M,R,B}=kit
  const controls=[...root.querySelectorAll('[data-key]')]
  let state,seek
  function sync(){
   for(const el of controls){
    const k=el.dataset.key
    if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',String(+el.dataset.value===state[k]))
    else el.value=k==='target'?hex(state[k]):state[k]
    if(k==='imm'){
     const branch=state.type===3
     el.min=branch?-4096:-2048;el.max=branch?4094:2047;el.step=branch?2:1
     el.disabled=state.type===0
    }
    if(k==='rd')el.disabled=state.type>=2
    if(k==='rs2')el.disabled=state.type===1
   }
  }
  function reset(){state={...defaults};sync()}
  function bind(cue){
   seek=cue
   for(const el of controls){
    const k=el.dataset.key
    function apply(){
     let v=el.dataset.value??el.value.trim()
     if(k==='target'&&el.tagName!=='BUTTON'){
      if(!/^(0x)?[\da-f]{1,8}$/i.test(v)){
       el.setCustomValidity('请输入 1 到 8 位十六进制数');el.reportValidity();return
      }
      v=parseInt(v,16)
     }
     if(v===''||!Number.isFinite(+v)){sync();return}
     if(el.type==='number')v=Math.max(+el.min,Math.min(+el.max,Math.trunc(+v)))
     state[k]=+v
     if(k==='type'||k==='imm'){
      if(state.type===3)state.imm=Math.trunc(state.imm/2)*2
      else state.imm=Math.max(-2048,Math.min(2047,state.imm))
     }
     if(k!=='fault')state.fault=0
     sync();seek(0)
    }
    if(el.tagName==='BUTTON')el.onclick=apply
    else {
     el.oninput=()=>el.setCustomValidity('')
     el.onchange=apply
     el.onkeydown=e=>{if(e.key==='Enter')el.blur()}
    }
   }
  }
  const colors={rs1:'#78E7AD',rs2:B,rd:Y,op:'#FF9483',f3:M,f7:M}
  const x=i=>43.5+23*i
  function cell(i,y,value,color,caption=''){
   rect(x(i)-10,y-14,20,28,color+'24',4)
   rect(x(i)-9,y+13,18,2,color,1)
   label(value,x(i),y,color,17)
   if(caption!=='')label(caption,x(i),y-25,W,11)
  }
  function bar(n,y,color){
   Array.from(bits(n,32),(v,i)=>cell(i,y,v,color(i),31-i))
  }
  function flight(type,w,n,y,u){
   const map=fields[type],width={R:0,I:12,S:12,B:13,J:21}[type]
   const drop=type==='B'||type==='J'
   const color=j=>j===width-1?Y:drop&&j===11?M:j<5?'#78E7AD':C
   const source=j=>400+((width-1)/2-j)*23
   const sy=y-100
   if(width){
    for(let j=width-1;j>=0;j--){
     const X=source(j),c=drop&&!j?R:color(j)
     label(j,X,sy-19,c,11)
     label((n>>>j)&1,X,sy,c,18)
     if(drop&&!j&&u>.14)rect(X-9,sy,18,2,R)
    }
    if(drop)label('隐含 0',source(0)+48,sy,R,12)
   }
   map.forEach((tag,i)=>{
    const imm=typeof tag==='number',c=imm?color(tag):colors[tag]
    const v=(w>>>(31-i))&1
    const p=imm?(u-.13-(width-tag)*.009)*1.95:2
    cell(i,y,p>=1?v:'·',c,31-i)
    if(imm&&p>=0&&p<1.32){
     path(source(tag),sy,x(i),y,c,p,-12)
     if(p<1)label(v,mix(source(tag),x(i),spring(p)),mix(sy,y,spring(p)),c,18)
    }
    if(imm)label(tag,x(i),y+30,c,11)
    else if(i===0||map[i-1]!==tag)label(tag,x(i)+(map.lastIndexOf(tag)-i)*11.5,y+31,c,14)
   })
  }
  function draw(t,lab,less){
   const shot=Math.min(5,Math.floor(t/3)),u=less?1:lab?t/6:(t-shot*3)/3
   bg(380,170,C)
   const ctx={...kit,flight,bar,shot,lab,u,less}
   const [msg,bad]=render(ctx,state)
   if(bad)alarm(Math.max(0,u-.52)*3)
   glass(18,383,764,44,bad?R:C,.8)
   label(msg,400,405,bad?R:C,16)
   return msg
  }
  reset()
  return {draw,bind,reset,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1.5,3,4.5,6]}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

install('co_inst_formats1',choices('type',['R · add','I · addi','S · sw','B · beq'])+
 number('rd')+number('rs1')+number('rs2')+number('imm',-4096,4094)+
 button('fault',1,'破坏 · 翻转 rs1 最低位',true)+button('fault',0,'恢复接线'),
 {type:2,rd:18,rs1:19,rs2:10,imm:36,fault:0},
 ({lab,u,shot,label,chip,flight,focus,C,Y,M,W,R,B},s)=>{
 const type='RISB'[lab?s.type:[0,1,2,3,2,2][shot]]
 const n=lab?s.imm:[0,-50,36,-12,36,36][shot],bad=lab?s.fault:shot===4
 const {rd:d,rs1:r,rs2:q}=s
 const actual=r^(bad?1:0)
 const word=encode(type,d,actual,q,n)
 const asm={R:'add x'+d+', x'+r+', x'+q,I:'addi x'+d+', x'+r+', '+n,
 S:'sw x'+q+', '+n+'(x'+r+')',B:'beq x'+r+', x'+q+', PC'+signed(n)}[type]
 label(type+'   /   '+asm,400,32,W,23)
 flight(type,word,n,217,u)
 if(type==='R')label('funct7 = 0000000     ·     funct3 = 000',400,112,M,18)
 if(type!=='I')chip(250,312,'rs2  x'+q,B,128)
 chip(398,312,'rs1  x'+actual,bad?R:C,128)
 if('RI'.includes(type))chip(546,312,'rd  x'+d,Y,128)
 focus(377,220,118,80,bad?1:Math.max(0,1-u*2),bad?R:C)
 label(hex(word),400,358,bad?R:Y,23)
 return [bad?'读口误接 x'+actual+'   ·   正确机器字 '+hex(encode(type,d,r,q,n)):
 type==='B'&&n%4?'编码合法，但纯 RV32I 采取该分支时目标未按四字节对齐':
 '高位到低位  ·  '+hex(word)+'   /   '+(type==='R'?'三组寄存器编号':type==='I'?'连续十二位':'读口固定，彩色数字标原立即数位号'),bad]
})

install('co_btype_scramble',choices('dest',['Loop −12','Body −8','Next +4','End +12'])+
 button('fault',1,'误按指令条数',true)+button('fault',2,'忘记乘 2',true)+button('fault',3,'忘减 PC',true)+button('fault',0,'恢复字节差'),
 {dest:0,fault:0},({lab,u,shot,label,flight,path,ripple,glass,C,Y,R,W},s)=>{
 const pc=0x10c,d=[-12,-8,4,12][lab?s.dest:shot===3||shot===4?3:0]
 const fault=lab?s.fault:shot===4?1:0
 const raw=[d,d/4,d/2,pc+d][fault],n=raw&~1,end=pc+n
 const c=fault?R:C
 label('BEQ   /   '+hex(pc+d,4)+' − 0x010C = '+signed(d)+' B     →     编码输入 '+signed(raw),400,22,c,17)
 flight('B',encode('B',0,19,10,n),165,u*1.45)
 const lines=['Loop: add x5,x5,x6','Body: lw x7,0(x2)','addi x2,x2,4','beq x19,x10,L','Next: sub x8,x8,x9','addi x9,x9,1','End: sw x8,0(x2)']
 const y=addr=>227+(addr-256)*5.5
 glass(36,210,410,161,C)
 lines.forEach((v,i)=>{
  const addr=256+i*4
  label(hex(addr,4)+'   '+v,60,y(addr),addr===pc?Y:addr===pc+d?C:W,15,'left')
 })
 const hit=end>280?356:y(end),p=(u-.51)*3.1
 if(p>=0){
  path(432,y(pc),end>280?610:446,hit,c,p,48)
  ripple(end>280?610:446,hit,c,p-1)
  if(p>=.95&&fault)label('✕',end>280?610:446,hit,R,22)
 }
 label('PC '+signed(n)+' → '+hex(end,4),613,244,c,19)
 label(hex(encode('B',0,19,10,n)),613,279,W,18)
 label(end>280?'越出代码段':end%4?'落在指令中间':fault?'错误指令行':'相等时命中标签',613,319,c,16)
 return [fault?'错误落点 '+hex(end,4)+(raw%2?'  ·  奇数差丢失最低位':'')+'  /  正确目标 '+hex(pc+d,4):'13 位补码  →  隐含零  →  12 | 10:5 | 4:1 | 11  →  加回当前 PC',fault]
})

install('co_lui_addi_trap',[0x12345678,0x12345800,0xdeadbeef,0xffffffff].map(n=>button('target',n,hex(n))).join('')+
 '<label>十六进制 <input type="text" data-key="target" maxlength="10" style="width:8em" aria-label="十六进制目标，回车执行"></label>'+
 button('fault',1,'天真直接拆分',true)+button('fault',0,'汇编器高位 +1 补偿'),
 {target:0x12345800,fault:0},
 ({u,lab,shot,label,bar,path,focus,ripple,spring,mix,C,R,W,Y,M},s)=>{
 const target=lab?s.target:shot<2?0x12345678:0x12345800
 const low=target&4095,carry=low>>>11,add=low-4096*carry
 const naive=lab?s.fault:shot===2||shot===3
 const high=((target>>>12)+(naive?0:carry))&0xfffff
 const base=high<<12,result=(base+add)>>>0
 const t=lab?u:(shot%2+u)/2,bad=result!==target&&t>.64
 const c=bad?R:C
 label('目标   '+hex(target)+'      /      bit 11 = '+carry,400,24,W,20)
 label('①  lui x10, '+hex(high,5)+'     →     '+hex(base),400,62,Y,17)
 bar(base,103,i=>i<20?Y:'#687991')
 if(t>.21){
  label('②  addi x10,x10,'+add+'     /     '+hex(low,3)+' 扩展为 '+hex(add),400,157,M,17)
  bar(add,204,i=>i<20?M:C)
  const v=(t-.21)*4
  path(503,180,48,180,M,v,-8)
  focus(513,204,24,36,Math.max(0,1-v/2),M)
 }
 if(t>.45){
  path(620,222,620,298,c,(t-.45)*5)
  path(250,222,250,298,c,(t-.45)*5)
  label(hex(base)+'  +  ('+add+')',400,255,W,17)
 }
 if(t>.64){
  bar(result,318,i=>i<20?(bad?R:Y):C)
  label((bad?'差 −0x1000    ':'命中    ')+hex(result),400,mix(336,361,spring((t-.64)*5)),c,21)
  ripple(484,318,c,(t-.64)*3)
 }
 return [bad?'少了一个 0x1000  ·  选择高位补偿，抵消负数借位':!carry?'低段为正或零，无需补偿，直接拆分也正确':
 naive?'低段是负数，未补偿的高段将被借走一份':'高段 '+hex(target>>>12,5)+' + 1 → '+hex(high,5)+'   /   低段 '+add, bad]
})

const expansions=[
 ['li x10,0x12345800','lui x10,0x12346','addi x10,x10,-2048'],
 ['mv x5,x6','addi x5,x6,0'],
 ['ret','jalr x0,0(x1)'],
 ['j L','jal x0,L'],
 ['bgt x5,x6,L','blt x6,x5,L']
]
install('co_jump_range',choices('range',['近 +12','中 +0x180C','远 +0x24567800'])+
 choices('pseudo',['li','mv','ret','j','bgt'])+button('fault',1,'破坏 · 强塞进 B 型',true)+button('fault',0,'恢复可达路径'),
 {range:1,pseudo:0,fault:0},
 ({shot,lab,u,label,glass,rect,path,flight,chip,mix,spring,ripple,C,Y,M,W,R},s)=>{
 const idx=lab?s.range:[0,1,1,2,2,1][shot],d=[12,0x180c,0x24567800][idx]
 const bad=(lab?s.fault:shot===3)&&idx!==0
 const c=bad?R:[C,Y,M][idx]
 label('PC  0x10000000     +     '+hex(d)+'     →     '+hex(0x10000000+d),400,18,c,17)
 const center=430,extent=n=>Math.log2(1+Math.abs(n))*10
 ;[['B   ±4 KiB',4096,C],['J   ±1 MiB',1048576,Y],['U+I   4 GiB',2147483648,M]].forEach(([title,r,color],i)=>{
  const y=45+22*i,len=extent(r)
  label(title,14,y,color,13,'left')
  rect(center-len,y-5,2*len,10,color+'35',5)
  rect(center-len,y-1,2*len,2,color)
  rect(center-1,y-7,2,14,W)
  if(i===(bad?0:idx)){
   const dest=center+extent(d)
   path(center,y,dest,y,c,u*3)
   rect(dest-2,y-8,4,16,c)
  }
 })
 label('对数刻度',741,45,W,12)
 const jump=idx===2?0x180c:d
 const word=encode('J',1,0,0,jump)
 const p=lab?u:shot===1?u*.38:shot===2?.38+u*.62:u
 flight('J',word,jump,231,p)
 label('J 型示例   +'+hex(jump,4)+'   →   '+hex(word)+'     /     20 | 10:1 | 11 | 19:12',400,285,Y,15)
 const [src,...out]=expansions[lab?s.pseudo:[3,0,0,1,2,4][shot]]
 glass(18,301,764,75,C)
 chip(157,339,src,C,245)
 out.forEach((line,i)=>{
  const y=out.length===1?339:321+i*35
  const v=(u-i*.1)*2.2
  if(v<0)return
  path(284,339,442,y,M,v)
  const X=mix(316,594,spring(v))
  rect(X-138,y-14,276,28,'#142841',9)
  label(line,X,y,W,16)
  ripple(442,y,M,v-1)
 })
 const truncated=(d<<19)>>19
 return [bad?'B 型截断后实际位移 '+signed(truncated)+' B   ·   错误落点 '+hex(0x10000000+truncated):
 ['B 型足够  ·  若条件成立，目标为 PC + 12','超出 B 型  ·  jal x1,L 保存 PC + 4','远跳   auipc x1,0x24568   →   jalr x1,-2048(x1)'][idx],bad]
})

// One playhead for film, laboratory, scrubbing and reduced-motion mode.
;(() => {
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const btn=(k,v,txt,red=false)=>'<button data-key="'+k+'" data-set="'+v+'" class="'+(red?'nFault':'')+'">'+txt+'</button>'
const slider=(k,title,a,b)=>'<label>'+title+' <input data-key="'+k+'" type="range" min="'+a+'" max="'+b+'"><output></output></label>'
const col='#78f2be',dim='#50637c'
function install(key,html,initial,paint,marks=()=>seq(7,i=>i)){
 function factory(root,K){
  const {C,W,M,R,Y,L,g,rect,stroke,glow,ring,spring,mix,path,label,glass,ease,focus}=K
  const controls=[...root.querySelectorAll('[data-key]')]
  let s,reduced
  function sync(){
   for(const el of controls){
    const val=s[el.dataset.key]
    if(el.dataset.set!=null)el.setAttribute('aria-pressed',String(+el.dataset.set===val))
    else {el.value=val; el.nextElementSibling.textContent=val}
   }
  }
  function reset(){s={...initial};sync()}
  function bind(cue){
   for(const el of controls){
    const {key,set}=el.dataset
    el[set==null?'oninput':'onclick']=()=>{
     s[key]=+((set??el.value))
     sync();cue(0)
    }
   }
  }
  function badge(x,y,w,txt,c=C,size=15,h=28){
   rect(x-w/2,y-h/2,w,h,'#081422',7)
   rect(x-w/2,y-h/2,w,h,c+'18',7);stroke(c+'80',1)
   label(txt,x,y,c,size)
  }
  function dot(p,name,c=C,r=22,progress=1){
   const [x,y]=p,z=r*(reduced?1:.86+.14*spring(progress))
   glow(x,y,z*2,c,.24)
   g.beginPath();g.arc(x,y,z,0,Math.PI*2);g.fillStyle='#0a182a';g.fill()
   ring(x,y,z,c,2)
   label(name,x,y,c,Math.min(19,z*.85))
  }
  function line(a,b,c=L,w=2){
   g.beginPath();g.moveTo(...a);g.lineTo(...b);stroke(c,w)
  }
  function arrow(a,b,c=C,u=-1){
   line(a,b,c,2.1)
   const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
   g.save();g.translate(b[0]-dx*30/d,b[1]-dy*30/d);g.rotate(Math.atan2(dy,dx))
   g.beginPath();g.moveTo(6,0);g.lineTo(-5,-6);g.lineTo(-5,6);g.closePath();g.fillStyle=c;g.fill();g.restore()
   if(u>=0&&u<=1.32)path(...a,...b,c,u)
  }
  function sweep(dt,lab){
   if(reduced||dt<0||dt>1.1)return
   if(lab)K.alarm(dt)
   else{const x=800*ease(dt);glow(x,220,230,R,.32*(1-dt/1.1));rect(x,0,3,440,R+'9f',0)}
  }
  function draw(t,lab,less){
   reduced=less
   K.bg(352,154,C)
   g.save()
   const [title,meta,msg,c=C]=paint(U,lab?s:initial,t,lab,less)
   g.restore()
   rect(23,19,4,20,c,2)
   label(title,39,30,W,19,'left');label(meta,776,30,c,16,'right')
   glass(18,383,764,43,c,.7,11);label(msg,400,405,c,16)
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  const U={...K,badge,dot,line,arrow,sweep}
  reset()
  return {draw,reset,take:reset,bind,start:()=>0,marks:()=>marks(s),duration:()=>marks(s).at(-1)}
 }
 factory.controls=()=>html
 NightLab.register(key,factory)
}

const phase=(t,lab)=>lab?t:t/3
const bits=(n,w)=>(n>>>0).toString(2).padStart(w,'0').slice(-w)
const hx=(n,w=4)=>'0x'+(n>>>0).toString(16).toUpperCase().padStart(w,'0')

const x=i=>39+23.3*i
function word(K,w,y,tags){
 const {label,rect}=K
 Array.from(bits(w,32),(b,i)=>{
  const c=tags(31-i)
  rect(x(i)-10,y-14,20,28,c+'20',4)
  label(31-i,x(i),y-25,c,11);label(b,x(i),y,c,17)
 })
}
install('co_stored_prog',btn('mode',0,'当数据读')+btn('mode',1,'按指令译码')+
 btn('b3',0,'最高字节 00')+btn('b3',64,'最高字节 40')+
 btn('rev',1,'破坏 · 接反字节序',true)+btn('rev',0,'恢复小端')+
 seq(4,j=>slider('b'+j,'字节 '+j+'（十进制）',0,255)).join(''),
 {mode:0,rev:0,b0:51,b1:137,b2:169,b3:0},(K,s,t,lab)=>{
 const {label,glass,badge,path,sweep,ripple,focus,mix,spring,C,Y,W,R,M,B}=K
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const inst=lab?s.mode:k>=3
 const bytes=[s.b0,s.b1,s.b2,!lab&&k===5?64:s.b3]
 const data=bytes.reduce((sum,b,i)=>sum+b*2**(8*(s.rev?3-i:i)),0)
 const f7=data>>>25,f3=(data>>>12)&7,rd=(data>>>7)&31,r1=(data>>>15)&31,r2=(data>>>20)&31
 const supported=(data&127)===51&&!f3&&(f7===0||f7===32)
 const c=s.rev?R:inst?Y:C
 const reg=r=>r===19?7:r===10?2:0
 const a=reg(r1),b=reg(r2),result=f7?a-b:a+b
 for(let i=0;i<4;i++){
  const src=111+i*192,tar=s.rev?src:798-src
  const color=[C,Y,B,col][i]
  badge(src,97,168,hx(4096+i)+'  '+hx(bytes[i],2),color,16,37)
  if(k===1||lab&&k===0||k===5&&!lab){
   path(src,118,tar,173,color,v*1.6,-6)
   if(v<.63)label(hx(bytes[i],2),mix(src,tar,spring(v*1.62)),mix(119,164,v*1.62),color,14)
  }
 }
 word(K,data,205,j=>[C,Y,B,col][s.rev?3-(j>>3):j>>3])
 label(hx(data,8),400,246,c,20)
 glass(22,275,327,89,!inst?c:M,.63)
 glass(365,275,412,89,inst?c:M,.63)
 label('数据读   /   无符号整数',185,300,inst?M:C,15)
 label(data,185,336,inst?M:C,19)
 label('取指   /   '+(supported?(f7?'sub':'add')+' x'+rd+',x'+r1+',x'+r2:'未覆盖的编码'),570,300,inst?c:M,17)
 label(supported?(rd?'x'+rd+' ← '+a+(f7?' − ':' + ')+b+' = '+result:'写 x0 被忽略'):'本例只实现 add、sub',570,336,inst?c:M,16)
 const pos=inst?570:185
 path(400,259,pos,273,c,v*1.8)
 if(lab||k>=2)focus(pos,320,inst?417:332,96,.9,c)
 if(s.rev)sweep(t,lab)
 return ['同一份内存   /   两种解释',s.rev?'字节顺序错误':'RV32I   ·   小端   ·   0x1000',
 s.rev?'高低地址次序接反，同一份字节被解释为不同机器字':
 !lab&&k<2?['低地址处是 0x33，接下来依次为 0x89、0xA9、0x00','低地址字节接到机器字最低八位，内存内容没有移动'][k]:
 !inst?'用 lw 读取机器字并不会执行它所编码的算术运算':
 !supported?'未知编码交给完整译码器判断，教学模型不推断合法性':
 '模拟取指   ·   x19 = 7，x10 = 2，其他源为零；改变 bit 30 可切换加减',c]
 })

install('co_fixed_field_decode',btn('type',0,'R · add')+btn('type',1,'I · addi')+btn('type',2,'S · sw')+
 slider('src','rs2 编号（R/S）',0,31)+btn('bad',1,'破坏 · 随读口开启写回',true)+btn('bad',0,'恢复控制'),
 {type:0,src:10,bad:0},(K,s,t,lab)=>{
 const {label,badge,glass,path,sweep,focus,ripple,rect,mix,spring,C,Y,W,M,R,B}=K
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const type=lab?s.type:k<4?0:k===4?1:2
 const store=type===2,imm=type===1
 const w=imm?0xfff98913:(store?0x0209a223:0x00098933)|(s.src<<20)
 const r2=(w>>>20)&31,d=(w>>>7)&31,op=w&127
 const a=store?4096:7,b=r2===0?0:r2===10?2:r2===19?a:r2===31?99:r2
 const c=s.bad?R:store?Y:C
 const delay=lab?u:k>=4?4:u
 const xs=[122,316,505,689]
 const colors=[B,C,Y,col]
 word(K,w,98,j=>j<7?col:j<12?Y:j<15?M:j<20?C:j<25?B:M)
 const names=['24:20   rs2','19:15   rs1','11:7   rd?','6:0   op']
 const vals=['x'+r2,'x19','x'+d,hx(op,2)]
 const ready=delay>=3
 const premature=s.bad&&delay>=2
 for(let j=0;j<4;j++){
  const center=x([9,14,22,28][j])
  const cc=ready&&(j===0&&imm||j===2&&store)?dim:colors[j]
  path(center,114,xs[j],169,cc,(delay-.75)*1.4,12)
  badge(xs[j],188,151,names[j],cc,15,31)
  label(vals[j],xs[j],223,cc,19)
  if(delay>=1.4)path(xs[j],238,xs[j],265,cc,(delay-1.4)*1.55)
 }
 const texts=[imm&&ready?'忽略 '+b:'读 '+b,'读 '+(store?hx(a):a),store?'仅偏移低位':'写 x'+d,['add','addi','sw'][type]]
 for(let j=0;j<4;j++){
  const X=xs[j],show=j<2?delay>=2:ready
  const cc=j===2&&premature?R:show?colors[j]:M
  glass(X-77,269,154,54,cc,.59)
  label(premature&&j===2?'误写 x'+d:show?texts[j]:'等待',X,mix(306,296,spring((delay-1.6)*1.4)),cc,16)
 }
 if(delay>=2&&delay<3)focus(217,296,353,60,.9,C)
 if(premature)sweep(delay-2,lab)
 label(premature?'错误：地址线有值就允许修改寄存器':ready?store?'RegWEn = 0    ·    内存[0x1024] ← '+b:
 'RegWEn = 1    ·    x18 ← '+a+' + '+(imm?'(−1)':b)+' = '+(a+(imm?-1:b)):'寄存器预读与主操作码译码并行展开',400,354,premature?R:W,16)
 return ['固定字段   /   提前预读',hx(w,8)+'   ·   '+['R 型','I 型','S 型'][type],
 premature?'提前放行可能把未稳定的数据写入错误的寄存器；写回必须受译码和时钟约束':
 !ready?'固定抽线直接驱动读地址，省去按指令格式切换编号的多路选择器':
 store?'本镜 x19 = 0x1000。11:7 是 36 的低五位，禁止写 x4':
 imm?'x31 的值也会被读出，但控制选择立即数 −1':'同时取得两个操作数；最终写入要等操作、许可和有效边沿',c]
 })
})()

// One playhead for film, laboratory, scrubbing and reduced-motion mode.
;(() => {
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const btn=(k,v,txt,red=false)=>'<button data-key="'+k+'" data-set="'+v+'" class="'+(red?'nFault':'')+'">'+txt+'</button>'
const slider=(k,title,a,b)=>'<label>'+title+' <input data-key="'+k+'" type="range" min="'+a+'" max="'+b+'"><output></output></label>'
const col='#78f2be',dim='#50637c'
function install(key,html,initial,paint,marks=()=>seq(7,i=>i)){
 function factory(root,K){
  const {C,W,M,R,Y,L,g,rect,stroke,glow,ring,spring,mix,path,label,glass,ease,focus}=K
  const controls=[...root.querySelectorAll('[data-key]')]
  let s,reduced
  function sync(){
   for(const el of controls){
    const val=s[el.dataset.key]
    if(el.dataset.set!=null)el.setAttribute('aria-pressed',String(+el.dataset.set===val))
    else {el.value=el.dataset.key==='pc'?hx(val,8):val; el.nextElementSibling.textContent=el.dataset.key==='pc'?'':val}
   }
  }
  function reset(){s={...initial};sync()}
  function bind(cue){
   for(const el of controls){
    const {key,set}=el.dataset
    if(key==='pc'&&set==null){
     el.oninput=()=>el.setCustomValidity('')
     el.onchange=()=>{
      const v=el.value.trim()
      if(!/^(0x)?[0-9a-f]{1,8}$/i.test(v)||parseInt(v,16)%4!==0){
       el.setCustomValidity('输入四字节对齐的 32 位十六进制地址');el.reportValidity();return
      }
      s.pc=parseInt(v,16);sync();cue(0)
     }
     el.onkeydown=e=>{if(e.key==='Enter')el.blur()}
     continue
    }
    el[set==null?'oninput':'onclick']=()=>{
     s[key]=+((set??el.value))
     sync();cue(0)
    }
   }
  }
  function badge(x,y,w,txt,c=C,size=15,h=28){
   rect(x-w/2,y-h/2,w,h,'#081422',7)
   rect(x-w/2,y-h/2,w,h,c+'18',7);stroke(c+'80',1)
   label(txt,x,y,c,size)
  }
  function dot(p,name,c=C,r=22,progress=1){
   const [x,y]=p,z=r*(reduced?1:.86+.14*spring(progress))
   glow(x,y,z*2,c,.24)
   g.beginPath();g.arc(x,y,z,0,Math.PI*2);g.fillStyle='#0a182a';g.fill()
   ring(x,y,z,c,2)
   label(name,x,y,c,Math.min(19,z*.85))
  }
  function line(a,b,c=L,w=2){
   g.beginPath();g.moveTo(...a);g.lineTo(...b);stroke(c,w)
  }
  function arrow(a,b,c=C,u=-1){
   line(a,b,c,2.1)
   const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
   g.save();g.translate(b[0]-dx*30/d,b[1]-dy*30/d);g.rotate(Math.atan2(dy,dx))
   g.beginPath();g.moveTo(6,0);g.lineTo(-5,-6);g.lineTo(-5,6);g.closePath();g.fillStyle=c;g.fill();g.restore()
   if(u>=0&&u<=1.32)path(...a,...b,c,u)
  }
  function sweep(dt,lab){
   if(reduced||dt<0||dt>1.1)return
   if(lab)K.alarm(dt)
   else{const x=800*ease(dt);glow(x,220,230,R,.32*(1-dt/1.1));rect(x,0,3,440,R+'9f',0)}
  }
  function draw(t,lab,less){
   reduced=less
   K.bg(352,154,C)
   g.save()
   const [title,meta,msg,c=C]=paint(U,lab?s:initial,t,lab,less)
   g.restore()
   rect(23,19,4,20,c,2)
   label(title,39,30,W,19,'left');label(meta,776,30,c,16,'right')
   glass(18,383,764,43,c,.7,11);label(msg,400,405,c,16)
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  const U={...K,badge,dot,line,arrow,sweep}
  reset()
  return {draw,reset,take:reset,bind,start:()=>0,marks:()=>marks(s),duration:()=>marks(s).at(-1)}
 }
 factory.controls=()=>html
 NightLab.register(key,factory)
}

const phase=(t,lab)=>lab?t:t/3
const bits=(n,w)=>(n>>>0).toString(2).padStart(w,'0').slice(-w)
const hx=(n,w=4)=>'0x'+(n>>>0).toString(16).toUpperCase().padStart(w,'0')

const editPC='<label>新 PC（十六进制）<input type="text" data-key="pc" aria-label="新的对齐 PC" style="width:9em" maxlength="10"><output></output></label>'
install('co_auipc_pic',editPC+slider('d','相对偏移（字节）',-16384,16384)+
 btn('pc',0x50004,'整体平移')+btn('fault',0,'正确配对')+
 btn('fault',1,'破坏 · 高段未补偿',true)+btn('fault',2,'破坏 · 用第二条 PC 求差',true),
 {pc:0x50004,d:0x2800,fault:0},({label,glass,path,focus,badge,sweep,ripple,mix,spring,rect,C,W,Y,R,M},s,t,lab)=>{
 const u=phase(t,lab),i=Math.min(5,Math.floor(u)),v=u-i
 const start=0x10004,delta=s.d-(s.fault===2?4:0)
 const hi=((delta+(s.fault===1?0:2048))>>12)&0xfffff
 const lo=delta<<20>>20
 const wrong=(((hi<<12)+lo)|0)!==s.d
 const color=wrong?R:C
 const pc=lab||i===5?s.pc:start
 const x=n=>hx(n,8)
 const expected=x(pc+s.d),mid=x(pc+(hi<<12)),got=x(pc+(hi<<12)+lo)
 glass(23,59,752,148,C,.48)
 const addresses=[start,s.pc]
 addresses.forEach((a,j)=>{
  const y=99+j*70,c=j?Y:C,show=lab||i===5||!j
  label(j?'搬迁后':'原位置',77,y,c,16)
  badge(223,y,174,x(a),show?c:M,17,37)
  badge(597,y,182,show?x(a+s.d):'同步移动',show?c:M,17,37)
  path(310,y,505,y,c,show?v*1.55:-1,j?11:-11)
  label((s.d<0?'−':'+')+hx(Math.abs(s.d)),407,y+(j?-16:16),show?c:M,15)
 })
 if(i===5||lab){
  path(223,119,223,149,Y,v*1.6)
  path(597,119,597,149,Y,v*1.6)
 }
 label('高段 '+hx(hi,5)+'   /   低段 '+lo,400,232,i>=2?color:M,17)
 const stages=[['auipc x5,'+hx(hi,5),mid],['addi x5,x5,'+lo,got]]
 stages.forEach(([instruction,val],j)=>{
  const center=203+397*j,c=i<j+3?M:j?color:Y
  glass(center-173,259,346,102,c,.55)
  label(instruction,center,286,c,17)
  label(i>=j+3?val:'待执行',center,mix(337,329,spring(v*2)),c,20)
 })
 if(i>=4)path(376,310,427,310,color,v*1.55)
 if(i===3)focus(203,310,350,107,.83,Y)
 if(i>=4)ripple(599,329,color,(v-.5)*2)
 if(wrong&&i>=4)sweep(u-4,lab)
 return ['位置无关寻址   /   RV32','目标 '+expected+'   ·   模 2³²',
 wrong?s.fault===1?'低段符号扩展后借走 0x1000，高段没有提前补偿':'错误地以 addi 的 PC 为基准，算得目标比正确地址小 4':
 ['给代码和数据各画一个地址，锁定 auipc 自己的 PC','两个地址一起平移，目标减 PC 的差保持不变',
 '高段按 0x800 边界进位，低段按 12 位补码解释','auipc 把对齐的高段加到当前 PC 上','addi 补回低段，到达 '+expected,
 '两条指令编码不变，新地址处仍算出目标 '+got][i],color]
 })

const types='RISBUJ'
const group=(n,val)=>seq(n,()=>val),span=(h,l)=>seq(h-l+1,i=>h-i)
const op=group(7,'op'),rd=group(5,'rd'),r1=group(5,'rs1'),r2=group(5,'rs2'),f3=group(3,'f3')
const layout=[
 [...group(7,'f7'),...r2,...r1,...f3,...rd,...op],
 [...span(11,0),...r1,...f3,...rd,...op],
 [...span(11,5),...r2,...r1,...f3,...span(4,0),...op],
 [12,...span(10,5),...r2,...r1,...f3,...span(4,1),11,...op],
 [...span(31,12),...rd,...op],
 [20,...span(10,1),11,...span(19,12),...rd,...op]]
const imm=[0,-12,36,-12,0x12345000,0x180c]
function encode(i,r){
 const fields={op:[51,19,35,99,55,111][i],rs1:6,rs2:7,rd:r,f7:0,f3:i===2?2:0}
 return layout[i].reduce((word,tag,pos)=>{
  const bit=typeof tag==='number'?imm[i]>>>tag:fields[tag]>>>(layout[i].lastIndexOf(tag)-pos)
  return (word<<1)|(bit&1)
 },0)>>>0
}
install('co_six_formats_map',seq(6,i=>btn('pick',i,types[i])).join('')+
 slider('d','rd',0,31)+slider('pin','探针 bit',0,31)+
 btn('flat',1,'破坏 · 直拼 B/J',true)+btn('flat',0,'按位号重排'),
 {pick:0,d:5,pin:7,flat:0},({label,rect,badge,sweep,focus,mix,spring,ripple,C,W,M,R,Y,B},s,t,lab)=>{
 const u=phase(t,lab),i=lab?s.pick:Math.min(5,Math.floor(u)),v=lab?t%1:u-i
 const roles={rd:Y,rs1:col,rs2:B,op:'#ff917a',f3:'#c9a4ff',f7:'#c9a4ff'}
 const X=j=>65+j*18.6
 const y=j=>109+40*j
 const wrong=s.flat&&(i===3||i===5)
 const color=tag=>typeof tag==='number'?C:roles[tag]
 const instr=['add','addi','sw','beq','lui','jal']
 const code=encode(i,s.d)
 const flatValue=i===3?((((code>>>25)<<5)|((code>>>7)&31))<<20>>19):code>>11
 seq(32,j=>label(31-j,X(j),72,M,11))
 for(let row=0;row<6;row++){
  const data=encode(row,s.d)
  label(types[row],31,y(row),row===i?Y:M,18)
  layout[row].forEach((tag,j)=>{
   const c=color(tag)
   rect(X(j)-8.5,y(row)-14,17,28,c+(row===i?'45':'1c'),3)
   label((data>>>(31-j))&1,X(j),y(row),c,15)
  })
  label(hx(data,8),715,y(row),row===i?Y:M,15)
 }
 const q=31-s.pin,tag=layout[i][q],c=color(tag)
 rect(X(q)-10,87,2,243,c,1);rect(X(q)+9,87,2,243,c,1)
 focus(404,y(i),766,37,.87,wrong?R:Y)
 ripple(X(q),y(i),c,v*2)
 ;['op','rd','rs1','rs2','f3','imm'].forEach((name,j)=>{
  badge(58+j*78,356,67,name==='f3'?'funct':name,roles[name]||C,14)
 })
 label('bit '+s.pin+' → '+(typeof tag==='number'?'imm['+tag+']':tag)+' = '+((code>>>s.pin)&1),631,mix(362,356,spring(v*2)),c,15)
 if(wrong)sweep(t,lab)
 return ['六种格式   /   '+types[i]+' 型 '+instr[i],hx(code,8)+'    ·    '+(wrong?'错误直拼':'逐位对照'),
 wrong?'直接拼接后补零会误读成 '+flatValue+' 字节；正确偏移为 '+imm[i]+' 字节':
 ['两读一写，紫色功能位细分运算','高 12 位连续，立即数为 −12','存储不写 rd，低五位偏移占据原写口位置','偏移 −12，按 12 | 10:5 | 4:1 | 11 分散，末位补零','高 20 位按原位置送出，低十二位补零','偏移 0x180C，按 20 | 10:1 | 11 | 19:12 分散，末位补零'][i],wrong?R:C]
 })
})()
