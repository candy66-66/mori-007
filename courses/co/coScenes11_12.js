;(function(){
const button=(k,v,bad=false)=>`<button data-do="${k}" class="${bad?'nFault':''}">${v}</button>`
const select=(k,title,a)=>`<label>${title}<select data-field="${k}">${a.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const hex=x=>'0x'+(x>>>0).toString(16).toUpperCase()
const norm=x=>Math.min(1,Math.max(0,x))
function install(name,html,defaults,build){
 function factory(root,k){
  const {g,C,Y,R,B,W,M,L,label,rect,glass,focus,glow,path,ripple,spring,mix,ease}=k
  const fields=[...root.querySelectorAll('[data-field]')],buttons=[...root.querySelectorAll('[data-do]')]
  const spec=build(k),film=spec.make({...defaults})
  let opts,run,cue
  function sync(){
   run=spec.make(opts)
   for(const e of fields){
    const key=e.dataset.field
    if(e.type==='range'){
     e.min=opts.op>=3?-2048:0;e.max=opts.op>=3?2047:31
     e.nextElementSibling.textContent=opts[key]
    }
    if(key!=='word'||document.activeElement!==e)e.value=opts[key]
   }
   for(const b of buttons)b.setAttribute('aria-pressed',String(!!opts[b.dataset.do]))
  }
  function reset(){opts={...defaults};sync()}
  function apply(key){spec.change(opts,key);sync();cue(0)}
  function bind(f){
   cue=f
   for(const e of fields)e.oninput=()=>{
    const key=e.dataset.field
    if(key==='word'&&(!/^(0x[0-9a-f]{1,8}|-?\d+)$/i.test(e.value)||+e.value< -2147483648||+e.value>4294967295))return
    opts[key]=key==='word'?e.value:+e.value;apply(key)
   }
   for(const b of buttons)b.onclick=()=>apply(b.dataset.do)
  }
  function draw(t,lab,less){
   const list=lab?run:film,shot=Math.min(5,Math.floor(t/3)),u=t/3-shot
   const z=lab?t:spec.play?spec.play(shot,u,list):t*list.length/18
   const i=Math.min(list.length-1,Math.floor(z)),v=norm(z-i)
   const a=list[i],b=list[i+1]||a
   function top(title,right,c=C){
    k.bg(400,175,c);glass(15,12,770,49,c,.74)
    label(title,33,36,W,18,'left');label(right,764,36,c,18,'right')
   }
   function end(s,bad=false){
    if(bad&&!less){
     const x=t%1.3/1.3*800
     glow(x,210,220,R,.36);rect(x,0,3,440,R+'99',1)
    }
    glass(15,383,770,44,bad?R:C,.8);label(s,400,405,bad?R:W,16)
    return s
   }
   function beam(x,y,X,Z,c=C,p=v*1.38,arc=0){
    path(x,y,X,Z,c,p,arc);ripple(X,Z,c,(p-.96)*2.6)
   }
   function line(x,y,w,s,on,c=C,size=15){
    if(on){rect(x,y-11,w,22,c+'29',5);rect(x,y-10,3,20,c,1)}
    label(s,x+9,y,on?c:M,size,'left')
   }
   const pop=x=>less?1:spring(norm(x))
   const msg=spec.paint({top,end,beam,line,pop,t,lab,less,shot,u,i,v,a,b,list})
   if(lab)root.querySelector('canvas').setAttribute('aria-label',msg)
   return msg
  }
  reset()
  return {draw,bind,reset,take:reset,start:()=>0,duration:()=>run.length,marks:()=>seq(run.length+1,i=>i)}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

install('co_riscv_branch',select('start','初始 i',['−1','0','3','5','6'])+button('good','正确 blt')+button('fault','故障 · −1 与 5 错用 bltu',true),
 {start:0,fault:false},({C,Y,R,W,M,label,glass,focus,rect,g,mix,ease,glow,ripple})=>{
 const source=['int count = 0;','while (i < 5) {','    if (i < 0)','        count++;','    i++;','}','return count;']
 const rows=[0,1,1,1,2,3,4,5,6]
 const make=o=>{
  const frames=[]
  let i=[-1,0,3,5,6][o.start],count=0,pc=0
  while(pc<=8){
   const next=[1,2,(o.fault?i>>>0:i)<5?4:3,8,i>=0?6:5,6,7,2,9][pc]
   frames.push({pc,i,count,next,fault:o.fault})
   if(pc===5)count++
   if(pc===6)i++
   pc=next
  }
  return frames
 }
 return {make,change(o,key){o.fault=key==='fault';if(o.fault)o.start=0},
 play(n,u,l){const marks=[0,2,4,6,9,l.length-3,l.length];return mix(marks[n],marks[n+1],u)},
 paint({top,end,line,pop,v,a,less}){
  const {pc,i,count,next,fault}=a,bad=fault&&pc>=2,c=bad?R:C
  const asm=['li t1,0','li t2,5',(fault?'bltu':'blt')+' t0,t2,Body','j Done','bge t0,x0,Next','addi t1,t1,1','addi t0,t0,1','j TestI','mv a0,t1']
  top('PC  '+hex(256+pc*4)+'    →    '+hex(256+next*4),'i = '+i+'      count = '+count,c)
  glass(16,76,292,290,Y,.65);glass(323,76,460,290,c,.65)
  label('C   /   条件与循环',160,99,Y,16);label('RV32   /   当前指令',521,99,c,16)
  source.forEach((s,j)=>line(29,141+j*30,265,s,j===rows[pc],Y,17))
  const y=p=>133+p*26
  asm.forEach((s,j)=>line(337,y(j),345,hex(256+j*4)+'  '+(['','','TestI: ','','Body: ','','Next: ','','Done: '][j])+s,j===pc,c,16))
  focus(510,y(pc),355,26,.7,c)
  if(next<9){
   const jump=next!==pc+1,x=692,Y0=y(pc),Y1=y(next)
   function point(p){return [x+(jump?72:15)*Math.sin(Math.PI*p),mix(Y0,Y1,p)]}
   g.beginPath();for(let j=0;j<=36;j++)g.lineTo(...point(j/36))
   g.strokeStyle=c+'77';g.lineWidth=2;g.stroke()
   if(!less)for(let j=14;j>=1;j--){const [X,Z]=point(ease(v*1.32-j*.018));glow(X,Z,8,c,(15-j)*.035)}
   const [X,Z]=point(ease(v*1.32))
   glow(X,Z,21,c,.7);rect(X-4,Z-4,8,8,W,4);ripple(x,Y1,c,(v-.76)*4)
  }
  return end(bad?'错误路径  ·  4294967295 < 5 为假，跳过循环，返回 0':pc===8?'循环结束，a0 ← '+count:pc===2?i+' < 5   →   '+(next===4?'进入 Body':'顺落至 j Done'):next!==pc+1?'转移至 '+hex(256+next*4):'顺序执行   PC + 4',bad)
 }}
})

const ops=['slli','srli','srai','andi','xori']
install('co_riscv_shift',select('op','指令',ops)+'<label>源值<input type="text" size="12" data-field="word" aria-label="32 位十进制或十六进制"></label><label>移位量 / 立即数<input type="range" data-field="imm"><span></span></label>'+button('fix','恢复 srai')+button('fault','故障 · 负数误用 srli',true),
 {op:2,word:'0xFFFFFFF0',imm:2},({C,Y,R,M,B,L,W,rect,label,glass,focus,mix,ease,glow})=>{
 const bits=x=>(x>>>0).toString(2).padStart(32,'0')
 return {make:o=>seq(2,j=>({...o,j})),change(o,key){
  if(key==='fix'||key==='fault')Object.assign(o,{op:key==='fix'?2:1,word:'0xFFFFFFF0',imm:2})
  if(key==='op')o.imm=o.op<3?2:o.op===3?15:-1
  o.fault=key==='fault'
 },paint({top,end,beam,lab,t,u,shot,a,pop,less}){
  const op=lab?a.op:[0,1,2,3,4,2][shot],m=lab?a.imm:[2,2,2,15,-1,2][shot],x=lab?Number(a.word)|0:-16
  const y=[x<<m,x>>>m,x>>m,x&m,x^m][op]|0,bad=op===1&&x<0&&m>0
  const p=lab?t/2:u,c=bad?R:C,src=bits(x),dst=bits(y),mask=bits(m)
  top(ops[op]+'  t1,t0,'+m,'t0   '+hex(x)+'   /   '+x,c)
  const X=j=>41+j*23.15
  for(let j=0;j<32;j++){
   const from=op===0?j+m:op<3?j-m:j,fill=from<0||from>=32
   const color=fill?Y:op>=3&&mask[j]==='1'?B:c
   const xx=X(j)
   if(j%4===0)label(31-j,xx,82,M,12)
   rect(xx-10,98,20,33,L,3);label(src[j],xx,115,j===0?Y:W,17)
   if(op>=3)label(mask[j],xx,173,B,16)
   const start=fill?xx:X(from),prog=ease((p-j*.005)*1.7)
   if(!less&&prog>0&&prog<1){
    const tx=mix(start,xx,prog),ty=mix(op>=3?188:138,236,prog)
    rect(tx-2,ty-6,4,13,color+'66',2);label(dst[j],tx,ty,color,14)
   }
   rect(xx-10,246,20,34,color+'33',3);label(dst[j],xx,263,color,17)
  }
  if(op<3)beam(41,136,41,240,Y,p*1.48)
  focus(400,263,756,43,.65,c)
  label('t1   '+hex(y)+'   /   '+y,400,309,c,20)
  const sh=op<3?m:2
  label('srli '+sh+' → '+(x>>>sh)+'      srai '+sh+' → '+(x>>sh),400,352,W,17)
  return end(bad?'高位补 0，负数变为非负数。需要保留符号时选 srai':op>=3?'蓝色为符号扩展后的 12 位立即数，逐列进行逻辑运算':op===2?'左端复制原符号位 '+src[0]:op===1?'高端补零，低端移出':'低端补零，超过第 31 位的部分丢弃',bad)
 }}
})

install('co_riscv_call',button('normal','正常调用')+button('link','非叶函数忘了保存 ra',true)+button('saved','修改 s0 却不恢复',true),
 {link:false,saved:false},({C,Y,R,W,M,L,B,glass,rect,label,focus,chip,glow,mix})=>{
 const code={
  256:'jal ra,sumSquare',260:'add a0,a0,s0',264:'j MainDone',
  512:'addi sp,sp,-16',516:'sw ra,12(sp)',520:'sw s0,8(sp)',
  524:'mv s0,a1',528:'mv a1,a0',532:'jal ra,mult',
  536:'add a0,a0,s0',540:'lw s0,8(sp)',544:'lw ra,12(sp)',
  548:'addi sp,sp,16',552:'ret',556:'mul t0,a0,a1',560:'mv a0,t0',564:'ret'
 }
 const make=o=>{
  let r={pc:256,ra:0,sp:32768,a0:3,a1:4,s0:77,t0:0,link:o.link,saved:o.saved}
  const out=[]
  for(let step=0;step<25;step++){
   const p=r.pc
   out.push({...r})
   if(p===264||r.loop)break
   r.pc+=4
   switch(p){
    case 256:r.ra=260;r.pc=512;break
    case 512:r.sp-=16;break
    case 516:if(!o.link)r.addr=r.ra;break
    case 520:r.old=r.s0;break
    case 524:r.s0=r.a1;break
    case 528:r.a1=r.a0;break
    case 532:r.ra=536;r.pc=556;break
    case 556:r.t0=r.a0*r.a1;break
    case 560:r.a0=r.t0;break
    case 564:r.pc=r.ra;break
    case 536:r.a0+=r.s0;break
    case 540:if(!o.saved)r.s0=r.old;break
    case 544:if(!o.link)r.ra=r.addr;break
    case 548:r.sp+=16;break
    case 552:r.pc=r.ra;r.loop=o.link;break
    case 260:r.a0+=r.s0;break
   }
  }
  return out
 }
 return {make,change(o,key){o.link=key==='link';o.saved=key==='saved'},
 play(n,u){const m=[0,1,4,7,10,14,17];return mix(m[n],m[n+1],u)},
 paint({top,end,line,beam,pop,a,b,v,t,less}){
  const p=a.pc,frame=a.sp<32768,bad=a.loop||a.saved&&p<=264&&p!==256
  const c=bad?R:C
  top((p<512?'main':p>=556?'mult':'sumSquare')+'    PC '+hex(p),'下一 PC  '+hex(b.pc),c)
  glass(14,72,300,302,C,.56)
  const all=Object.keys(code).map(Number),current=all.indexOf(p),base=Math.max(0,Math.min(all.length-11,current-5))
  all.slice(base,base+11).forEach((addr,j)=>{
   const skip=a.link&&(addr===516||addr===544)||a.saved&&addr===540
   line(22,94+j*25.6,282,hex(addr)+'  '+(skip?'nop  ×':code[addr]),p===addr,skip?R:c,15)
  })
  glass(324,72,191,302,B,.6)
  const keys=['pc','ra','sp','a0','a1','s0','t0']
  keys.forEach((key,i)=>{
   const y=99+i*41,change=a[key]!==b[key],col=change?Y:W
   label(key,342,y,M,16,'left');label(i<3?hex(a[key]):a[key],493,y,col,17,'right')
   if(change)rect(336,y+15,155*pop(v*1.3),2,Y,1)
  })
  glass(526,72,259,302,c,.66)
  label('栈 ↓    高址 0x8000',655,96,M,16)
  if(frame){
   const h=p===516?pop(v*2):1
   rect(536,117,239,200*h,L,10)
   ;[[12,'ra',a.addr?hex(a.addr):a.link?'漏存':'—'],[8,'s0',a.old??'—'],[4,'空闲',''],[0,'空闲','']].forEach(([off,key,val],j)=>{
    const y=145+j*46
    label(hex(a.sp+off),547,y,M,14,'left')
    label(key+'  '+val,762,y,a.link&&!j?R:Y,16,'right')
   })
   label('sp → 0x7FF0',655,344,C,17)
  }else label(a.loop?'已撤帧 · 错误回边':'当前无子帧',655,220,c,17)
  if([516,520,540,544].includes(p)){
   const push=p<=520,link=p===516||p===544,y=link?140:304,z=link?145:191
   if(!(link&&a.link||p===540&&a.saved))beam(push?495:686,push?y:z,push?686:495,push?z:y,Y)
  }
  if([256,532,552,564].includes(p)||a.loop)beam(303,94+(current-base)*25.6,482,99,c,a.loop?t%1:v*1.35,-18)
  if(a.loop){glow(418,140,95,R,.4);focus(418,140,170,40,.9,R)}
  return end(a.loop?'ret → 0x218 → 再次收尾 → ret，重复返回，冻结故障现场':bad?'s0 从 77 被篡改成 4，父函数得到 17，正确值为 90':p===264?'main 得到 13 + 77 = 90，栈顶已归还':p===532?'jal 覆盖 ra，检查 0x7FFC 是否留有 0x104':p===552?'ret 按当前 ra 返回，硬件不会自动退栈':hex(p)+'    '+code[p]+'    ｜    亮色寄存器即将更新',bad)
 }}
})

install('co_recursion_stack','<label>n <select data-field="n">'+seq(5,i=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('')+'</select></label>'+button('fault','删除终止条件 · Stack Overflow',true)+button('ok','恢复 n == 0'),
 {n:3,fault:false},({C,Y,R,W,M,B,L,glass,rect,label,focus,glow,mix,shakeAt})=>{
 function make(o){
  const frames=[],stack=[]
  const snap=(op,res,detail)=>frames.push({op,res,detail,stack:stack.slice()})
  const cap=6
  for(let j=0;j<=(o.fault?cap:o.n);j++){
   if(j===cap){snap('overflow',null,'第七帧将越过下界');return frames}
   const n=(o.n-j)>>>0
   stack.push({n,ra:j?0x318:0x104,sp:0x8000-16*(j+1)})
   snap('push',n,'锁存 n = '+n+' 与入口链接')
  }
  let r=1
  snap('base',1,'0! = 1，基线也要撤帧')
  while(stack.length){
   const {n,ra}=stack.pop(),prev=r
   if(n)r*=n
   snap('pop',r,(n?n+' × '+prev+' = '+r:'基线返回 1')+'   →   '+hex(ra))
  }
  return frames
 }
 return {make,change(o,key){if(key!=='n')o.fault=key==='fault'},
 play(n,u){const marks=[0,1,3,5,6,8,9];return mix(marks[n],marks[n+1],u)},
 paint({top,end,beam,pop,a,v,t,i,list,lab,less}){
  const {stack,op,res,detail}=a,depth=stack.length,bad=op==='overflow',back=op==='pop'
  const sp=32768-depth*16,c=bad?R:back?Y:C
  top('fact('+list[0].res+')   /   '+(bad?'Stack Overflow':back?'回溯':op==='base'?'基线':'压栈'),'sp  '+hex(sp)+'    '+depth*16+' B',c)
  glass(18,79,208,280,c,.64)
  label('a0',122,108,M,18);label(res??'×',122,152,c,23)
  label('活动帧  '+depth+' / 6',122,207,W,17)
  label('每帧 16 B',122,241,M,16)
  label(bad?'越界拦截':!depth?'返回 main':back?'乘积向上传递':'向低地址增长',122,309,c,17)
  for(let j=0;j<6;j++){
   const y=101+45*j,f=stack[j],active=j===depth-1
   const x=258+(bad?shakeAt(v):0)
   rect(x,y-18,517,37,L,7)
   if(!f){label('空闲  '+hex(32752-j*16),516,y,M,14);continue}
   const col=active?c:B
   if(active)rect(x,y-18,517*(op==='push'?pop(v*2):1),37,col+'33',7)
   label(hex(f.sp),x+12,y,col,16,'left')
   label('n = '+f.n,485,y,W,16)
   label('ra '+hex(f.ra),748,y,col,16,'right')
   if(active)focus(516,y,528,42,.64,col)
  }
  const y=101+45*Math.max(0,depth-1)
  if(back)beam(258,101+depth*45,204,152,Y,v*1.4,-25)
  else if(!bad)beam(203,152,258,y,C,v*1.4,-15)
  if(bad)glow(500,354,205,R,.5)
  rect(254,350,522,2,R,0);label('实验栈下界 0x7FA0',518,366,R,14)
  return end(bad?'缺少基线，下一帧 sp = 0x7F90，超过 96 B 教学栈容量':detail,bad)
 }}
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

install('co_bounds_bltu',slider('i','索引 i',-8,14)+slider('n','长度 N',0,12)+btn('i',-1,'测试 −1')+
 btn('i',3,'测试 3')+btn('fault',1,'破坏 · 换成 blt',true)+btn('fault',0,'恢复 bltu'),
 {n:6,i:3,fault:0},({label,rect,path,glass,badge,ripple,focus,mix,spring,sweep,C,W,Y,M,R},s,t,lab)=>{
 const k=Math.min(5,Math.floor(t/3)),v=lab?t/3:t/3-k
 const i=lab?s.i:[3,6,-1,-1,-1,5][k],signed=lab?s.fault:k===2
 const n=s.n,u=i>>>0,a=i<n,b=u<n,pass=signed?a:b,broken=pass!==b
 const tone=broken?R:b?col:Y,arrived=v>=.64
 label('i = '+i+'       N = '+n,114,75,W,16)
 label('RV32      '+hx(i,8),641,75,Y,16)
 const raw=bits(i,32)
 for(let j=0;j<32;j++){
  const x=45+j*22.8,c=j?C:Y
  rect(x-10,97,20,34,c+'20',4)
  label(raw[j],x,114,c,16)
 }
 ;[a,b].forEach((ok,j)=>{
  const x=211+377*j,active=!!signed===(j===0)
  const c=active?tone:M
  glass(x-175,165,350,92,c,active?.88:.27)
  path(x,132,x,165,c,v*3.6)
  label(j?'bltu    无符号':'blt    有符号',x,188,c,16)
  label((j?u:i)+' < '+n+'    '+(ok?'成立':'不成立'),x,226,c,18)
  if(active)focus(x,211,355,99,.76,c)
 })
 const w=Math.min(60,721/(n+2)),left=400-(n-1)*w/2,target=left+Math.max(-1,Math.min(i,n))*w
 for(let j=-1;j<=n;j++){
  const x=left+j*w,edge=j<0||j===n
  badge(x,331,w-5,edge?j<0?'左界外':'右界外':j,edge?R:M,edge?12:15,36)
 }
 const from=signed?211:588
 const p=spring((v-.28)*2.1)
 if(v>.28){
  path(from,258,target,308,tone,(v-.28)*2.4)
  label('▼',mix(from,target,p),mix(263,300,p),tone,17)
  ripple(target,330,tone,(v-.68)*4)
 }
 if(broken&&arrived)sweep((v-.64)*3,lab)
 label(n?'合法索引 0 … '+(n-1):'N = 0，合法区间为空',400,368,M,14)
 return ['一次比较检查上下界',signed?'blt  i,N,inside':'bltu  i,N,inside',
  broken?'错误放行：负数满足 i < N，但不满足 i ≥ 0，可能读取数组之前的内存':
  !lab&&k===3?'负一的补码全为 1，按无符号解释就是 4294967295':
  b?'0 ≤ '+i+' < '+n+'，跳入合法分支；真实访问前仍须保证数组与长度有效':
  i<0?'负索引转换后落在无符号高半区，bltu 不跳转':'索引等于或大于长度，拒绝访问',tone]
 },()=>[0,.85,1.7,2.2,3])

install('co_switch_jumptable',slider('k','选择值 k',8,17)+btn('hole',1,'挖空 case 12')+btn('hole',0,'连续分支')+
 btn('fault',1,'破坏 · 跳过边界',true)+btn('fault',2,'破坏 · 不乘 4',true)+btn('fault',0,'恢复'),
 {k:14,hole:0,fault:0},({label,glass,badge,rect,line,path,focus,ripple,sweep,mix,spring,C,W,Y,M,R},s,t,lab)=>{
 const u=phase(t,lab),stage=Math.min(5,Math.floor(u)),v=u-stage
 const k=!lab&&stage===5?9:s.k,index=k-10,legal=(index>>>0)<6
 const active=legal||s.fault===1,slot=s.fault===2?index:index*4,addr=0x2000+slot
 const misaligned=!!(addr%4),outside=active&&!legal,wrong=active&&(misaligned||slot!==index*4||outside)
 const tone=wrong?R:legal?C:Y
 const cases=seq(6,j=>j+10).filter(j=>!(s.hole&&j===12))
 const n=cases.includes(k)?cases.indexOf(k)+1:cases.length
 const target=j=>j===2&&s.hole?'default':hx(0x3000+j*64)
 const out=!active?'default':outside?'表外地址':misaligned?'未对齐':target(slot/4)
 const lineAt=Math.min(n-1,Math.floor(u*n))
 glass(19,62,208,302,C,.52)
 label('if 链   /   顺序比较',123,87,C,16)
 cases.forEach((x,j)=>{
  const y=131+j*38
  const c=j>lineAt?dim:k===x?col:M
  badge(123,y,159,'k == '+x+'     '+(j>lineAt?'·':k===x?'✓':'×'),c)
  if(j===lineAt&&u<1){ripple(123,y,Y,(u*n-j));label('▶',mix(23,36,spring(u*n-j)),y,Y,12)}
 })
 glass(238,62,265,302,Y,.56)
 label('跳转表   /   RV32',370,87,Y,16)
 const steps=['k − 10 = '+index,(index>>>0)+' < 6   '+(s.fault===1?'跳过':legal?'✓':'×'),
  active?'表址 '+hx(addr):'不访问表',active?'lw → '+out:'直接去 default',active?'jalr x0,0(t1)':'default']
 steps.forEach((str,i)=>{
  const show=u>=i+1||!active&&u>=2
  const c=show?(wrong&&i>=2?R:Y):dim
  const y=135+i*46
  if(i>0)path(370,y-31,370,y-16,c,u-i-1)
  badge(370,y,234,show?str:'·',c,15)
 })
 glass(515,62,264,302,tone,.55)
 label('地址      k     目标',647,87,W,16)
 for(let j=0;j<6;j++){
  const y=130+40*j
  const c=active&&slot===j*4&&stage>=3?tone:M
  label(hx(0x2000+j*4),565,y,c,15)
  label(j+10,639,y,c,15)
  label(target(j),717,y,c,15)
  if(c!==M)focus(647,y,244,36,.81,c)
 }
 if(stage===3&&active&&!outside)path(488,227,519,130+slot*10,tone,v*1.4)
 if(wrong&&u>=3)sweep(u-3,lab)
 return ['switch   /   k = '+k,'if 比较 '+n+' 次   ·   每个地址 4 B',
  outside?'忽略范围判断会读取表外内存，停止模拟间接跳转':
  wrong?misaligned?'缺少 ×4 导致字地址未对齐，不能可靠取得目标':'缺少 ×4 读到了错误表项，目标变为 '+out:
  !legal?'差值按无符号解释超出 0…5，走 default，禁止访问跳转表':
  ['依次比较各个 case，匹配为止','减去下界，把稠密分支归一化为 0…5','无符号比较一次挡住两侧越界','用索引左移两位，再加 0x2000，得到字地址','lw 读取目标 '+out+'，jalr 不保存链接地址','表内分派操作数固定，成本不代表固定耗时'][stage],tone]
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

install('co_caller_callee_rules',slider('temp','活跃 t0',1,30)+slider('arg','实参 a0',1,15)+
 btn('fault',0,'遵守约定')+['漏存 t0','漏存 ra','漏还 s0','漏还 sp'].map((s,j)=>btn('fault',j+1,'破坏 · '+s,true)).join(''),
 {temp:7,arg:3,fault:0},({badge,glass,focus,spring,label,path,ripple,mix,sweep,C,Y,W,R,M},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const f=s.fault,fault=f&&k>=(f<=2?5:4),restored=k===5&&f!==4
 const old=[s.temp,s.arg,'0x1040',40,'0x8000']
 const names=['t0','a0','ra','s0','sp']
 const rows=[k<3||restored&&f!==1?s.temp:99,k<3?s.arg:2*s.arg,k<2||restored&&f!==2?'0x1040':'0x2014',
  k<3||k>=4&&f!==3?40:41,
  k===0||restored?'0x8000':k===1||k===4&&f!==4?'0x7FF0':'0x7FE0']
 const y=j=>130+48*j
 const tint=fault?R:C
 glass(22,63,396,301,C,.52)
 label('寄存器',77,89,W,15);label('入口',163,89,M,15);label('当前',259,89,W,15);label('责任方',359,89,M,15)
 names.forEach((name,j)=>{
  const changed=old[j]!==rows[j],bad=fault&&[0,2,3,4][f-1]===j
  const c=bad?R:j<3?Y:C
  label(name,77,y(j),c,17);label(old[j],163,y(j),M,16)
  badge(259,y(j),98,rows[j],changed?c:W)
  label(j<3?'调用者':'被调者',359,y(j),c,14)
  if(bad)focus(259,y(j),107,35,.78,R)
 })
 const saved=[[0,'0x7FF0',1],[2,'0x7FF4',2],[3,'0x7FE0',0]]
 glass(488,63,288,301,Y,.5)
 label('父帧   /   调用者',632,87,Y,16)
 label('子帧   /   被调者',632,257,C,16)
 saved.forEach(([j,addr,skip],i)=>{
  const live=j===3?k===2||k===3||f===4&&k>=4:k>=1&&!restored
  const missing=skip&&skip===f
  const c=!live?dim:missing?R:j===3?C:Y
  const yy=[131,185,309][i]
  badge(632,yy,251,addr+'   '+names[j]+'   '+(live?missing?'未存':old[j]:'—'),c,15,36)
  if(missing)return
  if(k===(j===3?2:1))path(409,y(j),504,yy,c,v*1.5,-14)
  if(k===(j===3?4:5)&&!(f===4&&j!==3||f===3&&j===3)){
   path(504,yy,409,y(j),Y,v*1.4,-14)
   ripple(261,y(j),C,(v-.65)*3)
  }
 })
 if(fault)sweep(u-(f<=2?5:4),lab)
 label('↓',459,mix(93,348,spring(v)),tint,18)
 return ['寄存器借用契约   /   RV32',['进入父函数','分配父帧','执行 jal，分配子帧','被调者执行','子函数返回','恢复父函数现场'][k],
 fault?['','t0 的旧值丢失，父函数读到 99；子函数允许修改 t0','父函数自己的返回地址丢失，ra 仍是嵌套调用的续点','子函数没有还原 s0，父函数期望 40 却得到 41','sp 错留在子帧，父函数无法按约定恢复现场'][f]:
 ['t0 调用后仍要用，父函数还需要自己的返回地址','父函数先保存跨调用活跃值，再执行 jal','ra 被改成 0x2014，子函数在动用 s0 前先保存它','t0 变为 99，s0 暂存 41，a0 放入实参的两倍','子函数还原 s0 与栈指针，用 ra 回到 0x2014','父函数取回 t0 和自己的 ra；保留 a0 的返回值 '+rows[1]][k],tint]
 })

install('co_arg_spill_stack',slider('words','参数个数',8,10)+slider('frames','子帧大小 × 16 B',1,3)+
 btn('fault',1,'破坏 · 忘加子帧大小',true)+btn('fault',2,'破坏 · 父帧只留 8 B',true)+btn('fault',0,'修复 ABI'),
 {words:10,frames:1,fault:0},({label,rect,badge,glass,path,sweep,focus,ripple,mix,spring,C,Y,M,R,W},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k,n=s.words
 const extra=n-8,mis=s.fault===2&&extra>0,wrong=s.fault===1&&extra>0
 const parentBytes=extra?(mis?8:16):0,entry=0x8000-parentBytes,frame=16*s.frames
 const sub=entry-frame,sp=k<2?0x8000:k<4?entry:k===4?sub:v<.5?entry:0x8000
 const issue=mis&&k>=2||wrong&&k>=4,color=issue?R:C
 const xpos=j=>63+j*75
 for(let j=0;j<n;j++){
  const tone=j<8?C:Y
  badge(xpos(j),88,61,'#'+(j+1),tone)
  if(j<8){
   if(k===1)path(xpos(j),103,xpos(j),145,C,v*1.55)
   badge(xpos(j),163,67,'a'+j+(k?'='+ (j+1):''),k?C:dim,14)
  }else if(k===2)path(xpos(j),103,635,255+(j-8)*48,Y,v*1.55,18)
 }
 if(k===1)focus(326,163,605,51,.77,C)
 glass(22,209,359,151,C,.61)
 label('sp = '+hx(sp),200,239,mis&&k>=2&&sp!==0x8000?R:W,17)
 const offset=wrong?0:frame
 for(let j=0;j<2;j++){
  const active=j<extra&&k===4
  label(j>=extra?'无第 '+(9+j)+' 个参数':active?'lw  t'+j+', '+(offset+4*j)+'(sp)   →   '+(wrong?'局部槽':9+j):
  k<2?'等待入栈':k===5?'已结束读取':'入口偏移   +'+4*j+' B',202,285+40*j,active?color:M,16)
  if(active){
   path(446,255+48*j,380,285+40*j,color,v*1.6)
   ripple(380,285+40*j,color,(v-.62)*3)
  }
 }
 glass(445,209,332,151,Y,.63)
 label('调用者保留的参数区',613,226,W,15)
 for(let j=0;j<2;j++){
  const active=k>=2&&(k<5||v<.5)&&j<extra
  badge(613,259+44*j,247,active?hx(entry+4*j)+'    参数 '+(9+j)+' = '+(9+j):'—',active?Y:dim)
 }
 label('↓',407,mix(217,350,spring(v)),color,20)
 label(extra?'保留 '+parentBytes+' B，其中参数占 '+4*extra+' B':'参数全部进入寄存器',610,343,M,14)
 if(issue)sweep(u-(mis?2:4),lab)
 return ['超过八个整型参数   /   RV32','子帧 '+frame+' B   ·   栈按 16 B 对齐',
  issue?mis?'只留 8 B 虽能放两字，却使函数入口 sp 未对齐到 16 B':'忘记补回子帧大小，读到的是局部槽而非栈上传入的参数':
  !extra?'八个整型参数已全部放入 a0…a7，无需额外参数区':
  ['每个实参为一个 32 位整数，假设调用前 sp = 0x8000','前八个依次占用 a0…a7','调用者先分配参数区，把多出的整数按 4 B 间距写入','jal 不改 sp，入口看到第九个参数位于 0(sp)','子帧建立后，第九个参数的地址仍是 '+hx(entry)+'，当前偏移变成 '+frame,
   '子函数先撤掉自己的帧，再由调用者回收参数区'][k],color]
 })
})()
