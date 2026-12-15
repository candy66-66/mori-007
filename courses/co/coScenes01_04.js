// CS 61C · frames are pure projections of the reader playhead.
const key=(k,s,f=false)=>`<button data-cmd="${k}" class="${f?'nFault':''}">${s}</button>`
const menu=(k,s,items)=>`<label>${s}<select data-var="${k}">${items.map((t,i)=>`<option value="${i}">${t}</option>`).join('')}</select></label>`
const input=(k,s,min,max,type='range')=>`<label>${s}<input type="${type}" min="${min}" max="${max}" data-var="${k}"><output></output></label>`
const hex=(n,l=8)=>'0x'+(n>>>0).toString(16).toUpperCase().padStart(l,'0')
const bits=(n,l=8)=>(n>>>0).toString(2).padStart(l,'0').slice(-l)
const tau=2*Math.PI
function install(id,html,initial,create){
 function factory(root,k){
  const {g,C,Y,M,W,L,R,rect,label,glass,focus,mix,ease,spring,path,chip}=k
  const fields=[...root.querySelectorAll('[data-var]')],buttons=[...root.querySelectorAll('[data-cmd]')]
  function pane(x,y,w,h,title,c=C){
   glass(x,y,w,h,c,.65);label(title,x+w/2,y+23,c,17);rect(x+13,y+43,w-26,1,L,0)
  }
  function spot(x,y,w,h,u,c=C){focus(x,y,w,h,Math.sin(Math.PI*k.clamp(u)),c)}
  function fly(s,x,y,X,V,u,c=C,w=94,bend=-35){
   path(x,y,X,V,c,u,bend)
   if(u<0||u>1.35)return
   const a=ease(u),z=.74+.26*spring(u*3)
   g.save();g.translate(mix(x,X,a),mix(y,V,a)+bend*Math.sin(Math.PI*a));g.scale(z,z)
   g.globalAlpha=1-ease((u-1)*3);chip(0,0,s,c,w);g.restore()
  }
  function bar(x,y,w,f,c,h=15){rect(x,y,w,h,L,4);if(f>0)rect(x,y,w*k.clamp(f),h,c,4)}
  const spec=create({...k,pane,spot,fly,bar})
  let o,cue,get
  function sync(){
   for(const el of fields){
    const val=o[el.dataset.var]
    el.value=val
    if(el.type==='range')el.nextElementSibling.textContent=val
   }
   for(const el of buttons)if(el.classList.contains('nFault'))el.setAttribute('aria-pressed',String(!!o[el.dataset.cmd]))
  }
  function reset(){o={...initial};sync()}
  function action(cmd,value){
   const prev={...o}
   o[cmd]=value
   spec.change?.(o,cmd,prev,get())
   sync();cue(0)
  }
  function bind(seek,clock){
   cue=seek;get=clock
   for(const el of fields){
    el.oninput=()=>{if(el.value!==''&&el.validity.valid)action(el.dataset.var,+el.value)}
    if(el.type==='number')el.onchange=()=>sync()
   }
   for(const el of buttons)el.onclick=()=>action(el.dataset.cmd,!o[el.dataset.cmd])
   const canvas=root.querySelector('canvas')
   if(spec.tap){
    canvas.style.cursor='pointer'
    canvas.onclick=e=>{
     const r=canvas.getBoundingClientRect()
     const hit=spec.tap((e.clientX-r.left)*800/r.width,(e.clientY-r.top)*440/r.height)
     if(!hit)return
     if(root.querySelector('.labDeck').hidden)root.querySelector('[data-mode=lab]').click()
     action(...hit)
    }
   }
  }
  function draw(t,lab,less){
   const [msg,c=C,info]=spec.draw(t,lab,lab?o:initial,less)
   rect(16,383,768,43,'#0c1d31')
   label(msg,400,405,c,16)
   return info||msg
  }
  reset()
  const duration=()=>spec.seconds||6
  return {draw,bind,reset,take:reset,start:()=>0,duration,marks:()=>Array.from({length:7},(_,i)=>i*duration()/6)}
 }
 NightLab.register('co_'+id,Object.assign(factory,{controls:()=>html}))
}

const levels=['应用','C 语言','汇编','机器码','数据通路与控制','逻辑门','晶体管']
const addWord=0x00c58533
install('abstraction_stack',menu('level','聚焦',levels)+key('bad','错改目的寄存器',true),{level:0,bad:false},k=>{
 const {bg,rect,glass,label,glow,path,pane,alarm,ring,spot,ease,shakeAt,C,Y,M,W,L,R}=k
 return {tap(x,y){if(x<300&&y>=13&&y<377)return ['level',Math.floor((y-13)/52)]},
 change(o,id){if(id==='bad')o.level=3},
 draw(t,lab,o){
  const phase=lab?o.level:t<3?t/3:t<6?1+(t-3)*2/3:3+(t-6)/3
  const i=Math.min(6,Math.floor(phase)),u=lab?t%2/2:phase-i
  const dst=o.bad?11:10,c=o.bad?R:C
  const lines=['19 + 23','a = b + c;','add x'+dst+', x11, x12',hex(addWord+(o.bad?128:0)),'ALU   /   ADD','XOR   +   AND','V  →  0 / 1']
  const notes=[
   ['两次成绩 19、23','总分 42','存储和计算的具体步骤'],
   ['两个 int 和一条赋值','表达式的和','机器寄存器的分配'],
   ['x11 = 19   x12 = 23','x'+dst+' ← 42','操作码各字段的位置'],
   ['0000000 01100 01011','000 '+bits(dst,5)+' 0110011','译码器的线路与时序'],
   ['读两个寄存器','ALU 求和，写回 x'+dst,'各位之间怎样传递进位'],
   ['最低位 1 与 1','和位 0   进位 1','门内晶体管怎样连接'],
   ['输入端电压','导通或截止','电荷移动与稳定时间']
  ]
  bg(230,39+i*52,c)
  for(let j=0;j<7;j++){
   const y=39+j*52,a=j===i
   if(j<6)path(34,y,34,y+52,c,j===i?u:-1)
   ring(34,y,6,a?c:L,3)
   if(a){glow(34,y,28,c,.65);glass(54,y-22,240,44,c,.96)}
   label('0'+(j+1)+'  '+levels[j],73,y,a?W:M,16,'left')
  }
  pane(316,16,467,355,'0'+(i+1)+'    /    '+levels[i],c)
  label(lines[i],550+(o.bad?shakeAt(t):0),100,c,26)
  ;['输入','输出','隐藏'].forEach((s,j)=>{
   label(s,370,157+j*51,M,16);label(notes[i][j],580,157+j*51,W,16)
  })
  if(i===5){
   for(let j=0;j<2;j++){
    const x=430+220*j,h=j?Y:C
    for(let d of [-1,1]){
     label('1',x-83,323+d*15,W,15)
     path(x-72,323+d*15,x-37,323,h,u*2)
    }
    k.chip(x,323,j?'AND':'XOR',h,72)
    path(x+36,323,x+79,323,h,u*2-1)
    label(j?'1':'0',x+91,323,h,18)
   }
  }else if(i===6){
   const on=u>.35&&u<.92
   label(on?'高电平 · 导通':'低电平 · 截止',425,322,on?C:M,16)
   path(515,321,578,321,C,on?u*2-.7:-1)
   ring(578,321,4,W,2);ring(642,321,4,W,2)
   const tilt=.55*(1-ease((u-.24)*9)+ease((u-.92)*13))
   k.g.beginPath();k.g.moveTo(578,321);k.g.lineTo(578+64*Math.cos(tilt),321-64*Math.sin(tilt));k.stroke(on?C:M,3)
   path(642,321,733,321,on?C:M,on?(u-.53)*3:-1)
   if(on)glow(733,321,30,C,.65)
  }else for(let j=0;j<32;j++){
   const on=bits(addWord+(o.bad?128:0),32)[j]==='1'
   const x=347+j*12.8
   rect(x,305,9,29,on?(j===24&&o.bad?R:C):L,2)
   if(j===Math.floor(u*32))glow(x,320,25,c,.9)
  }
  path(292,39+i*52,316,100,c,u)
  if(o.bad)alarm(t)
  else spot(174,39+i*52,244,46,u)
  return [o.bad?'第 7 位翻转 · 和仍为 42，写到 x11，x10 没收到':'选中一层，观察它接收什么、交出什么、藏起什么',c,levels[i]+' · '+notes[i].join(' → ')]
 }}
})

install('amdahl_wall',input('p','可并行 %',10,99)+input('n','核心数',1,64)+key('bad','留 20% 串行，堆到 64 核',true),{p:80,n:4,bad:false},k=>{
 const {bg,pane,rect,label,ring,g,glow,stroke,alarm,shakeAt,ease,mix,C,Y,M,W,R,L}=k
 return {change(o,id){if(id==='bad')Object.assign(o,{p:80,n:o.bad?64:4});else o.bad=false},
 draw(t,lab,o){
  const j=Math.min(5,Math.floor(t/3)),p=o.p/100
  const N=lab?o.n:Math.round(mix([1,1,2,4,8,32][j],[1,2,4,8,32,64][j],ease(t/3-j+.22)))
  const time=n=>100*(1-p+p/n),speed=n=>100/time(n),cap=1/(1-p)
  const X=n=>374+360*(n-1)/63,V=v=>323-215*v/cap
  bg(X(N),V(speed(N)),o.bad?R:C)
  pane(15,16,300,352,'固定任务    /    '+N+' 核',C)
  pane(333,16,452,352,'加速比    ×    核心数',Y)
  ;[1,N].forEach((n,i)=>{
   const y=115+i*100
   label((i?'当前':'单核')+'   '+time(n).toFixed(2)+' s',165,y-29,W,17)
   rect(36,y,258,29,L,2);rect(36,y,258*(1-p),29,R,1);rect(36+258*(1-p),y,258*p/n,29,C,1)
  })
  label('串行 '+(100-o.p)+' s',165,283,R,17)
  label('并行 '+(100*p/N).toFixed(2)+' s',165,321,C,17)
  for(let i=0;i<=4;i++)rect(374,108+53.75*i,360,1,L,0)
  rect(374,107,360,2,R,0);label('极限 '+cap.toFixed(2)+' ×',555,83,R,16)
  g.beginPath();for(let n=1;n<=64;n++)g.lineTo(X(n),V(speed(n)));stroke(C,2)
  for(let n of [1,16,32,48,64])label(n,X(n),345,M,14)
  ring(X(N),V(speed(N)),6,W,3);glow(X(N),V(speed(N)),35,C,.7)
  const pulse=lab?t/1.3:t%3/2
  const cursor=1+(N-1)*ease(pulse)
  if(pulse<1.4){
   glow(X(cursor),V(speed(cursor)),22,Y,.7)
   k.ripple(X(N),V(speed(N)),o.bad?R:C,pulse-1)
   k.path(36,252,36+258*time(N)/100,252,C,pulse)
  }
  label(speed(N).toFixed(2)+' ×',565+(o.bad?shakeAt(t):0),266,Y,27)
  if(o.bad)alarm(t)
  return ['S = 1 / (1 − p + p/N)    ·    '+speed(N).toFixed(3)+' 倍    /    上限 '+cap.toFixed(2)+' 倍',o.bad?R:C]
 }}
})

const lenses=['无符号整数','有符号补码','ASCII 文本','十六进制字节','RISC-V 指令']
const sample=0x41424344
install('bits_lens',menu('lens','透镜',lenses)+key('letters','ABCD')+key('add','载入 add')+key('bad','翻转最高位',true),
 {lens:0,word:sample,bad:false},k=>{
 const {bg,rect,glass,pane,chip,fly,label,path,alarm,spot,C,Y,M,L,W,R}=k
 function decode(n){
  if((n&3)!==3)return '低两位非 11 · 不是单条 32 位指令'
  if((n&0xfe00707f)!==0x33)return '不属于本台识别的 ADD 格式'
  return 'add x'+(n>>>7&31)+', x'+(n>>>15&31)+', x'+(n>>>20&31)
 }
 return {tap(x,y){if(y>=86&&y<=161&&x>=32&&x<768)return ['flip',31-Math.floor((x-32)/23)]},
 change(o,id){
  if(id==='letters'||id==='add'){o.word=id==='add'?addWord:sample;o.lens=id==='add'?4:2;o.bad=false}
  if(id==='flip'||id==='bad'){o.word=(o.word^(1<<(id==='bad'?31:o.flip)))>>>0;if(id==='bad')o.lens=1}
 },draw(t,lab,o){
  const l=lab?o.lens:Math.min(4,Math.max(0,Math.floor(t/3)-1)),n=!lab&&t>=15?addWord:o.word
  const bytes=[24,16,8,0].map(b=>n>>>b&255),u=t%3/3
  const result=[String(n),String(n|0),bytes.map(b=>b>=32&&b<127?String.fromCharCode(b):'·').join('    '),bytes.map(b=>hex(b,2)).join('  '),decode(n)]
  bg(95+l*152,200,o.bad?R:C)
  label(hex(n)+'   /   bit 31 → 0',400,42,W,23)
  for(let i=0;i<32;i++){
   const x=32+23*i,c=i===0&&o.bad?R:i%8<4?C:Y
   rect(x,95,20,47,bits(n,32)[i]==='1'?c+'44':L,4)
   label(bits(n,32)[i],x+10,119,c,17);label(31-i,x+10,79,M,11)
   if(i%8===4)path(x,146,95+l*152,216,c,u*1.5)
  }
  lenses.forEach((s,i)=>{glass(22+152*i,204,145,48,i===l?C:M,i===l?1:.3);label(s,95+i*152,228,i===l?C:M,15)})
  spot(95+l*152,228,147,51,u)
  label(result[l],400,316,W,22)
  if(o.bad)alarm(t)
  return [l===2?'从高字节往低字节读 · 点号代表不可打印或非 ASCII 字节':'点击任意一位翻转 · 右端是第 0 位',o.bad?R:C,lenses[l]+'   '+result[l]]
 }}
})

install('twos_ring',input('a','a',-128,127,'number')+input('b','b',-128,127,'number')+key('neg','取反加一')+key('bad','+127 + 1 跨过红线',true),
 {a:5,b:8,bad:false,neg:false},k=>{
 const {bg,g,pane,rect,stroke,label,glow,ring,path,alarm,shakeAt,ease,mix,C,Y,R,M,W,L}=k
 return {change(o,id){if(id==='bad')Object.assign(o,{a:o.bad?127:5,b:o.bad?1:8,neg:false});else o.bad=false},
 draw(t,lab,o){
  const j=Math.min(5,Math.floor(t/3)),u=lab?t/6:t/3-j
  const a=lab?o.a:[0,5,-6,-5,3,127][j],b=lab?o.b:[5,-11,1,8,124,1][j]
  const v=lab&&o.neg?(u<.5?mix(a,~a,ease(u*2)):~a+ease(u*2-1)):a+b*ease(u*1.3)
  const val=Math.round(v),s=(val+128&255)-128,bad=val!==s
  const ang=x=>Math.PI/2+tau*x/256,pt=(v,r)=>[202+r*Math.cos(ang(v)),194+r*Math.sin(ang(v))]
  const c=bad?R:C
  bg(...pt(v,115),c)
  for(let n=0;n<256;n++){g.beginPath();g.moveTo(...pt(n,132));g.lineTo(...pt(n,n%16?139:147));stroke(n===128?R:n%16?L:W,n%16?1:2)}
  for(let n=-96;n<=96;n+=32)label(n,...pt(n,164),M,14)
  label('127  │  −128',202,26,R,16);rect(201,37,2,44,R,1)
  for(let i=24;i>=0;i--){const [x,y]=pt(v-i*.21*Math.sign(b),123);rect(x,y,4,4,c+Math.round((1-i/25)*255).toString(16).padStart(2,'0'),2)}
  glow(...pt(v,124),30,c,.8);ring(...pt(v,124),6,W,3)
  label(s,202+(bad?shakeAt(t%1):0),184,c,40);label(bits(s),202,229,W,19)
  pane(413,20,367,348,'8 BIT    /    模 256',c)
  const negate=lab?o.neg:j===1||j===2
  label(negate?lab?'~a + 1':j===1?'~5':'~5 + 1':a+' + ('+b+')',595,101,Y,21)
  label('低八位   '+bits(s),595,159,W,19)
  label('无符号值   '+(s&255),595,205,M,18)
  label(negate?'零点两侧镜像':'无符号进位   '+Number((a&255)+(b&255)>255),595,259,Y,17)
  label(bad?'有符号溢出':'有符号范围内',595,319,c,20)
  if(bad)alarm(t%1.6)
  return [negate?'取反得到 255 − 原位值，再加一得到模 256 的相反数':'数学和 '+(a+b)+'   /   低八位解释为 '+(((a+b+128)&255)-128),c]
 }}
})

install('compile_race',input('n','循环轮数',1,20)+key('warm','复用已编译程序')+key('bad','int sum; 忘初始化',true)+key('reroll','换一份旧栈值'),
 {n:5,warm:false,bad:false,seed:32},k=>{
 const {bg,pane,bar,chip,fly,label,glow,rect,alarm,shakeAt,ease,C,Y,R,M,W,L}=k
 return {change(o,id){if(id==='reroll'){o.seed=1+Math.floor(Math.random()*255);o.bad=true}},
 draw(t,lab,o){
  const n=lab?o.n:10,units=lab?t/6*Math.max((o.warm?0:30)+n,2+n*5)*1.12:t<6?t*5:30+(t-6)*2.2
  bg(210+units*4,160,o.bad?R:C)
  for(let i=0;i<2;i++){
   const y=18+i*139,start=i?2:o.warm?0:30,rate=i?5:1,c=i?Y:o.bad?R:C
   const f=Math.max(0,Math.min(n,(units-start)/rate)),num=Math.floor(f),sum=num*(num+1)/2+(!i&&o.bad?o.seed:0)
   pane(16,y,768,126,i?'Python   /   字节码分派':'C   /   原生指令',c)
   label(units<start?'翻译准备':num===n?'完成':i?'分派 → 执行':'执行 ADD',117,y+80,c,17)
   bar(207,y+68,339,start?units/start:1,M,5)
   bar(207,y+82,339,f/n,c,14)
   label(num+' / '+n,115,y+105,M,14)
   chip(690,y+82,'sum '+sum,c,133)
   if(f>0&&f<n)fly('+'+(num+1),207+f/n*339,y+85,589,y+81,f-num,c,58,-11)
  }
  const seed=o.bad?o.seed:0
  k.glass(16,299,768,66,o.bad?R:C)
  label('C 栈槽初值',99,332,M,16);label(hex(seed),298+shakeAt(o.bad?t:-1),332,o.bad?R:C,19)
  label(o.bad?'UB  /  旧字节只是一种可能':'int sum = 0;',589,332,W,17)
  if(o.bad)alarm(t%3)
  return [o.bad?'未定义行为 · 图中只模拟复用旧栈槽，不保证得到这个和':'示意成本   C = '+(o.warm?0:30)+' + '+n+'    /    解释执行 = 2 + 5 × '+n+'    ·    非实测',o.bad?R:C]
 }}
})

// Eight-bit bytes. The ABI of the compiled program determines each row, not just the processor.
const models=['32 位 · ILP32','Linux 64 · LP64','Win64 · LLP64']
const types=['char','short','int','long','void *','int32_t']
const sizes=[[1,1,1],[2,2,2],[4,4,4],[4,8,4],[4,8,8],[4,4,4]]
install('c_types',menu('abi','数据模型',models)+menu('type','元素类型',types)+input('index','下标',1,5)+
 key('bad','故障 · 假定 long 恒为 4 字节，在 64 位 Linux 下错算偏移',true),
 {abi:1,type:3,index:3,bad:false},k=>{
 const {bg,rect,glass,label,glow,ring,ripple,alarm,ease,mix,shakeAt,C,Y,R,B,M,L,W}=k
 const row=i=>77+i*28,col=i=>243+i*207
 return {
  tap(x,y){
   const i=Math.floor((y-63)/28),j=Math.min(2,Math.floor((x-140)/207))
   if(i>=0&&i<6&&x>20&&x<763)return ['pick',i*4+j+1]
  },
  change(o,id){
   if(id==='pick'){
    o.type=Math.floor(o.pick/4)
    if(o.pick%4)o.abi=o.pick%4-1
   }
   if(id==='bad'&&o.bad){o.type=3;o.abi=1}
   else if(id!=='index')o.bad=false
  },
  draw(t,lab,o,less){
   const shot=Math.min(5,Math.floor(t/3)),u=lab?t/6:t/3-shot
   const type=lab?o.type:[t<1.45?0:1,2,3,4,3,5][shot]
   const abi=lab?o.abi:[0,1,1,2,1,1][shot],bad=lab?o.bad:shot===4
   const size=sizes[type][abi],i=o.index,delta=i*size,wrong=i*4
   const colors=[C,Y,B],c=colors[abi],y=row(type)
   const phase=less?1:ease(u*1.8),left=66,unit=112/size
   const dest=left+delta*unit,guess=left+wrong*unit
   bg(col(abi),y,c)
   glass(16,13,768,232,c,.65)
   label('sizeof / B',80,38,M,16)
   rect(30,57,738,1,L,0)
   rect(27,y-13,744,26,c+'18',5)
   rect(27,y-10,4,20,c,2)
   types.forEach((s,j)=>label(s,46,row(j),j===type?W:M,16,'left'))
   models.forEach((name,j)=>{
    const x=col(j),tone=colors[j]
    label(name,x,38,tone,16)
    rect(x-104,25,1,205,L,0)
    sizes.forEach((widths,r)=>{
     const on=r===type,cy=row(r),width=widths[j]
     for(let n=0;n<8;n++){
      const f=on&&!less?ease(u*7-n*.22):1
      const a=x-77+16*n
      rect(a,cy-7,13,14,L,2)
      if(n<width)rect(a,cy-7,13,14*(.45+.55*f),on?tone:tone+'70',2)
     }
     label(width,x+72,cy,on?W:M,16)
    })
   })
   glow(col(abi)+72,y,25,c,.45)
   glass(16,256,768,114,bad?R:c,.7)
   label('sizeof('+types[type]+') = '+size+' B',40,278,c,17,'left')
   label('a['+i+']   +'+delta+' B   '+hex(0x1000+delta,4),752,278,W,17,'right')
   for(let j=0;j<6;j++){
    const x=left+j*112
    for(let n=0;n<size;n++)rect(x+n*unit,300,unit-2,22,j===i?c:j%2?L:'#38516d',2)
    label('+'+j*size,x,346,j===i?c:M,14)
   }
   const cursor=mix(left,dest,phase)
   rect(left,292,cursor-left,2,c,0)
   rect(cursor-1,290,2,42,c,1);ring(cursor,293,4,W,2)
   ripple(dest,311,c,(u-.54)*3)
   if(bad){
    const marker=mix(left,guess,phase)
    rect(marker-2,297,4,36,R,1)
    glow(marker,312,26,R,.85)
    if(phase===1)label('×',marker+shakeAt((u-.56)*5),311,W,18)
    alarm(u*3)
   }
   const actual=i+' × '+size+' = '+delta+' B'
   const error='错算 +'+wrong+' B，落在 a['+Math.floor(wrong/size)+'] 的第 '+(wrong%size+1)+' 个字节'
   return [bad?error+'   /   正确位置 +'+delta+' B':'每格 1 B    ·    基址 0x1000    ·    偏移 '+actual,bad?R:c,
    bad?'LP64 的 long 占 8 字节。'+error+'。用下标乘 sizeof(long)，正确偏移为 '+actual+'。':
    models[abi]+' 下，sizeof('+types[type]+') 为 '+size+' B。下标从 0 开始，a['+i+'] 的地址是 0x1000 加 '+delta+'，即 '+hex(0x1000+delta,4)+'。']
  }
 }
})

install('pass_pointer',menu('mode','参数',['数字副本','地址副本'])+key('bad','传入 NULL',true)+key('wild','未初始化野指针',true),
 {mode:0,bad:false,wild:false},k=>{
 const {bg,pane,rect,label,chip,fly,spot,path,ripple,alarm,shakeAt,ease,mix,C,Y,R,M,W,L}=k
 return {change(o,id){if(id!=='bad')o.bad=false;if(id!=='wild')o.wild=false;if(o.bad||o.wild)o.mode=1},
 draw(t,lab,o){
  const ptr=lab?o.mode===1:t>=9,z=lab?t/6:(t-(ptr?9:0))/9
  const danger=o.bad||o.wild,fail=danger&&z>=.48,c=danger?R:ptr?C:Y
  const val=o.wild?'未知地址':o.bad?'NULL':ptr?'0x1004':'10'
  bg(mix(187,608,ease(z*3))-(ptr?420*ease((z-.44)*4):0),192,c)
  pane(18,23,310,326,'main   /   调用者',C)
  label('x    @ 0x1004',173,108,M,18)
  k.glass(67,141,212,85,C,.9)
  label(ptr&&z>.62&&!danger?11:10,173,182,W,33)
  label(danger?'禁区  '+(o.wild?'?':'0x0000'):'原件',173+(fail?shakeAt(t%1.6):0),291,danger?R:C,18)
  if(z<.86||fail){
   pane(472,23,310,326,'addOne   /   形参',c)
   label(ptr?'int *p':'int x',627,108,M,19)
   chip(627,183,z<.28?'—':!ptr&&z>.53?'11':val,c,170)
   label(fail?o.bad?'SEGFAULT · 模拟':'UB · 目标未知':ptr?'*p += 1':'x += 1',627,289,c,18)
  }else label('形参生存期结束',626,190,M,18)
  if(z<.46)fly(val,173,183,625,183,z/.3,c,116)
  if(ptr&&z>.38){
   path(540,183,175,danger?291:183,c,(z-.38)/.24,30)
   ripple(175,danger?291:183,c,(z-.62)*4)
  }
  if(fail)alarm((z-.48)*5)
  else spot(ptr?173:625,183,220,89,(z-.45)*2.3,c)
  return [fail?'不能解引用 · NULL 无目标，野指针的值未确定':ptr?'复制地址 · 两个栈帧访问同一个整数':'复制数值 · 被改动的是形参自己的那份十',c]
 }}
})

install('pointer_arith',menu('type','指针',['char *  1 B','int *  4 B','double *  8 B','CAT 字符串'])+key('next','p++')+key('prev','p--')+key('bad','抹掉末尾的 \\0',true),
 {type:0,n:0,from:0,bad:false},k=>{
 const {bg,label,pane,rect,glass,glow,ring,stroke,alarm,shakeAt,ease,mix,spot,path,C,Y,R,W,L,M}=k
 return {change(o,id,prev){
   if(id==='bad'||id==='type'){if(id==='bad')o.type=3;else o.bad=false;o.n=o.from=0;o.block=false;o.manual=false;return}
   o.manual=true;o.bad=false
   const width=[1,4,8,1][o.type],limit=o.type===3?3:24/width-1
   o.from=prev.n
   const to=prev.n+(id==='next'?1:-1)
   o.n=Math.min(limit,Math.max(0,to));o.block=to!==o.n
 },draw(t,lab,o){
  const type=lab?o.type:Math.min(3,Math.floor(t/3)),str=type===3,w=[1,4,8,1][type]
  const start=lab?t:t%3,run=str&&(!lab||o.bad||!o.manual)
  const v=run?Math.min(o.bad?11:3,Math.max(0,lab?t*2.5:(t-12)/1.38)):lab?mix(o.from,o.n,ease(start*1.8)):ease(start/2)
  const offset=Math.round(v)*w,fail=o.bad&&offset>=4,c=fail?R:C
  const chars=['C','A','T',o.bad?'!':'\\0','?','k','7','%','R','2','#','@']
  const X=j=>40+j*30
  bg(X(v*w),205,c)
  pane(14,18,772,346,str?'char word[4]    /    strlen':['char *','int *','double *'][type]+'    /    sizeof(*p) = '+w+' B',c)
  label('0x3000  +  '+offset+' B    →    '+hex(0x3000+offset,4),400,102,c,22)
  for(let j=0;j<24;j++){
   const x=X(j),sel=j>=offset&&j<offset+w
   if(j%4===0)label(hex(0x3000+j,4),x+26,151,M,13)
   rect(x,179,28,59,str&&j>=4?'#3e2530':sel?C+'42':L,4)
   label(str?chars[j]||'·':(j+16).toString(16).toUpperCase(),x+14,207,sel?W:M,15)
  }
  const x=X(v*w)
  rect(x,243,w*30-2,3,c,0)
  glow(x+w*15,214,54,c,.32)
  if(str){rect(X(4)-1,164,2,105,R,0);label('数组外',X(4)+44,265,R,14)}
  label(run?'已扫描   '+chars.slice(0,Math.min(Math.floor(v),11)).join(' '):'p + '+Math.round(v)+'    /    每步 '+w+' 字节',400+(fail?shakeAt(t-1.5):0),303,c,19)
  if(fail)alarm(t-1.45)
  else spot(x+w*15,208,w*30+5,67,start/1.2)
  return [fail?'越界 · 邻居字节仅作示意，真实结果未定义':o.block?'已到可解引用区间边缘，拒绝越出选框':run&&offset===3&&!o.bad?'遇到零 · 长度 3，数组容量 4':str?'读到零才停止 · 红线标出数组末尾':'24 字节示意区 · 下标 × 元素宽度 = 字节偏移',fail||o.block?R:C]
 }}
})


// CO 01 · relative density, dynamic power, and two kinds of redundancy.
// The local install() above registers both independent timelines with NightLab.
;(()=>{
 const mint='#79efbf',ink='#061728'
 const tenths=(id,s,lo,hi)=>input(id,s,lo,hi).replace('type="range"','type="range" step="0.1"')
 const preset={gen:4,cores:4,v:.8,f:1.5,bad:false}
 install('moore_power',input('gen','理想翻倍次数',0,4)+input('cores','活动核心',1,4)+
  tenths('v','电压 V',.7,1.2)+tenths('f','频率 GHz',.5,4)+
  key('bad','强行加压提频',true)+key('multi','换成四核'),preset,k=>{
  const {g,bg,rect,label,pane,glass,path,glow,focus,clamp,ease,mix,ripple,shakeAt,stroke,C,Y,M,B,R,W,L}=k
  return {seconds:7,change(o,id){
   if(id==='bad')Object.assign(o,{gen:3,cores:1,v:1.2,f:4,bad:true})
   else if(id==='multi')Object.assign(o,preset)
   else o.bad=false
  },draw(t,lab,o,less){
   const z=t/3,n=Math.min(5,Math.floor(z)),u=z-n
   const multi=lab?o.cores>1:n>=4
   const d=lab?o.gen:n===0?0:n===1?1+Number(u>.5):n===2?2:n===3?3:4
   const cores=lab?o.cores:multi?4:1
   const f=lab?o.f:multi?1.5:n<2?2:4
   const v=lab?o.v:multi?.8:n===3?1.2:1
   const watts=10*cores*v*v*f,hot=watts>40.0001,c=hot?R:multi?mint:C
   const age=lab?t:3*u
   bg(561,219,c)
   label('01   /   等面积芯片 · 示意模型',21,31,W,19,'left')
   label('密度 ×'+(2**d)+'    '+cores+' 核   '+v.toFixed(1)+' V   '+f.toFixed(1)+' GHz',778,31,c,18,'right')
   pane(15,58,239,308,'晶体管密度 ×'+(2**d),C)
   const nx=4*2**Math.ceil(d/2),ny=4*2**Math.floor(d/2)
   for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const x=38+192*i/nx,y=120+192*j/ny
    const wave=(i+j)/(nx+ny)
    const a=.42+.47*(less?1:ease(age*2-wave))
    g.globalAlpha=a
    rect(x,y,192/nx-3,192/ny-3,i%2===0?B:C,2)
   }
   g.globalAlpha=1
   if(!less){
    const y=120+190*(t*.64%1)
    rect(38,y,190,2,W+'99',1);glow(135,y,51,C,.29)
   }
   label('每格代表一组器件',134,341,M,15)
   pane(267,58,250,308,'理想趋势   /   非实测',B)
   const X=i=>299+i*46,H=i=>232-7*2**i
   for(let j=0;j<5;j++){
    const x=X(j),y=H(j),color=j<=d?C:M
    rect(x-8,y,16,239-y,j<=d?C+'47':L,4)
    label(2**j+'×',x,y-13,color,14)
    if(j)path(X(j-1),H(j-1),x,y,j<=d?C:L,j===d?age*1.4:-1)
    if(j===d){ripple(x,y,C,age);glow(x,y,22,C,.55)}
   }
   label('理想翻倍次数   '+d,392,258,W,15)
   for(let i=0;i<4;i++){
    const active=i<cores,x=286+i*55
    rect(x,281,47,47,active?c:L,8)
    label('C'+(i+1),x+23,305,active?ink:M,16)
    if(active)path(x+5,345,x+42,345,c,less?-1:(t*f*.5+i*.25)%1)
   }
   pane(530,58,253,308,'动态功耗   /   预算 40 W',c)
   label('P ≈ 10 × 核数 × V² × f',657,126,W,16)
   label(watts.toFixed(1)+' W',657+(hot?shakeAt(age):0),170,c,32)
   const span=Math.max(64,Math.ceil(watts/16)*16),xx=548+216*40/span
   rect(548,205,216,19,L,4)
   rect(548,205,216*watts/span*(less?1:.79+.21*k.spring(age*1.5)),19,c,4)
   rect(xx-1,194,3,40,Y,1);label('预算',xx,247,Y,14)
   label(hot?'超出散热预算':'理想吞吐指数  '+(cores*f).toFixed(1),657,289,c,19)
   label('单线程指数  '+f.toFixed(1),657,331,W,16)
   if(hot){
    focus(656,211,260,318,.9,R)
    if(!less){const x=800*ease(t%1.6/1.6);glow(x,191,159,R,.28);rect(x,0,2,380,R+'72',0)}
   }else if(!lab&&n<2)focus(265,212,510,318,.68,C)
   else if(!lab&&n===5)focus(656,311,239,84,.94,mint)
   else if(multi)focus(393,315,234,85,.58,mint)
   return [hot?'加压与提频共同推高功耗，当前工作点不能在这份散热预算下持续运行。':
    !lab&&n===4?'把四个核心各降到 0.8 V、1.5 GHz，总动态功耗降至 38.4 W。':
    multi?'同 IPC、负载独立且能并行，吞吐指数按核数乘频率算，单线程仍只用一核。':
    d<=2&&f===2?'面积不变，翻倍的是可容纳的器件数。时钟频率在这里保持不变。':
    '固定每核等效开关电容与活动率，动态功耗正比于电压平方和频率。',c]
  }}
 })

 const xor=a=>a.reduce((s,x)=>s^x,0)
 const digits=v=>v.toString(2).padStart(4,'0').split('').map(Number)
 function encode(data,h){
  if(!h)return [...data,xor(data)]
  const a=[0,0,data[0],0,...data.slice(1)]
  for(const b of [1,2,4])a[b-1]=xor(a.filter((_,i)=>(i+1)&b))
  return a
 }
 install('redundancy_ecc',menu('mode','编码',['偶校验','Hamming (7,4)'])+
  input('word','四位数据',0,15)+input('bit','翻转位置',1,7)+
  key('one','单比特翻转',true)+key('two','双比特故障',true)+key('clean','无故障'),
  {mode:1,word:11,bit:6,one:true,two:false},k=>{
   const {g,bg,rect,label,glass,path,glow,focus,shakeAt,ripple,ease,C,Y,M,W,R,L,B}=k
   return {seconds:7,change(o,id){
    if(id==='mode')o.bit=o.mode?6:3
    if(!o.mode)o.bit=Math.min(5,o.bit)
    if(['one','two','clean'].includes(id)){o.one=id==='one';o.two=id==='two'}
   },draw(t,lab,o,less){
    const z=t/3,n=Math.min(5,Math.floor(z)),u=z-n
    const h=lab?!!o.mode:n>=2,data=digits(o.word),original=encode(data,h)
    const length=original.length,target=lab?o.bit:h?6:3
    const flip=lab?(o.two||o.one)&&t>=.75:n===1||n>=3
    const dbl=flip&&lab&&o.two,other=target===3?2:3
    const recv=original.map((v,i)=>v^Number(flip&&(i+1===target||dbl&&i+1===other)))
    const masks=h?[4,2,1]:[1]
    const checks=masks.map(b=>xor(recv.filter((_,i)=>!h||((i+1)&b))))
    const syndrome=parseInt(checks.join(''),2)
    const inspect=lab?t>=2:!h?n===1:n>=4
    const decode=h&&(lab?t>=4.8:n===5)
    const result=recv.map((v,i)=>v^Number(decode&&syndrome===i+1))
    const fail=flip&&(!h||dbl),c=fail?R:decode?mint:flip?Y:C
    const dt=lab?t-.75:(h?z-3:z-1)*3
    bg(392,172,c)
    label(h?'Hamming (7,4)   /   偶校验组':'四位数据 + 一个偶校验位',21,29,W,19,'left')
    label('数据  '+data.join('')+'    编码  '+original.join(''),778,29,c,17,'right')
    const x=j=>400+(j-(length-1)/2)*99
    for(let i=0;i<length;i++){
     const b=i+1,xx=x(i),chk=h?[1,2,4].includes(b):b===5
     const error=recv[i]!==original[i],fixed=decode&&syndrome===b
     const col=fixed?(dbl?R:mint):error?R:chk?Y:C
     label('位 '+b+' · '+(chk?'校验':'数据'),xx,70,chk?Y:M,14)
     const yy=122
     glass(xx-38,yy-32,76,64,col,.87)
     label(result[i],xx+(error?shakeAt(dt):0),yy,col,29)
     if(error)ripple(xx,yy,R,dt)
     if(fixed)ripple(xx,yy,col,lab?t-4.8:u*2)
     if(error||fixed)label(fixed?dbl?'误翻':'翻回':'翻转',xx,172,col,14)
    }
    const run=lab?(t-2)/2.45:h?z-4:z-1
    for(let j=0;j<masks.length;j++){
     const b=masks[j],y=h?211+41*j:232
     const indices=recv.map((_,i)=>i+1).filter(v=>!h||v&b)
     const bad=checks[j]===1
     const live=inspect&&run*masks.length>=j
     const cc=live?bad?Y:mint:M
     rect(100,y-17,599,34,L+'bb',6)
     label(h?'s'+b:'XOR',145,y,cc,17)
     label('位 '+indices.join(' · '),272,y,M,16)
     label(indices.map(idx=>recv[idx-1]).join(' ⊕ '),483,y,W,16)
     label(live?'= '+checks[j]:'…',648,y,cc,18)
     if(live)path(561,y,624,y,cc,run*masks.length-j)
    }
    const shown=inspect&&run>.61
    if(h){
     const output=[2,4,5,6].map(i=>result[i]).join('')
     const state=decode?dbl?'误纠后数据 '+output:'还原数据 '+output:syndrome?'指向位置 '+syndrome:'校验通过'
     label(shown?'接收时 s4 s2 s1 = '+checks.join('')+'   →   '+state:'从左编号 1 到 7，校验位占据 1、2、4',400,347,c,18)
     if(decode&&syndrome)focus(x(syndrome-1),122,87,76,.85,c)
    }else{
     label(!shown?'总共应有偶数个 1':dbl?'两个翻转相互抵消，校验漏报':syndrome?'发现异常，单一校验位无法定位':'校验通过',400,303,c,20)
     label('偶校验覆盖 1～5 位，实验中位置最大为 5',400,346,M,15)
    }
    if(fail&&!less){const a=800*ease(t%1.45/1.45);glow(a,154,151,R,.25);rect(a,0,2,380,R+'77',0)}
    return [dbl?h?'双错超出普通 Hamming 单错纠正能力，按综合征翻转会再错一位。':'偶校验能检出奇数位翻转，偶数位翻转可能漏检。':
     !h?flip?'一个校验位能发现单错，却无法分辨到底是哪一位出错。':'让五位合计有偶数个 1，接收方再把所有位异或。':
     !flip?'三组偶校验分别检查位置编号二进制中对应位为 1 的位置。':
     decode?'只有在至多一位出错的前提下，非零综合征才能可靠定位并纠错。':
     '保持接收字不变，先算三组异或，再按 s4、s2、s1 的次序读出位置。',c]
   }}
 })
})()


// CO 02 · expose the positional weights before combining symbols.
;(()=>{
 const mint='#72e7ad',ink='#081522'
 function scan(k,t,less){
  if(less)return
  const x=800*k.ease(t%1.65/1.65)
  k.glow(x,175,140,k.R,.29);k.rect(x,0,2,380,k.R+'70',0)
 }
 const X=j=>76+90*j+(j>=4?18:0)
 install('base_nibble',input('num','无符号字节',0,255)+key('short','0b11110')+
  key('a5','0xA5')+key('bad','把零补到右边',true),{num:30,bad:false},k=>{
  const {g,bg,glow,rect,label,glass,path,focus,ripple,shakeAt,spring,clamp,ease,mix,C,M,B,L,W,Y,R}=k
  return {tap(x,y){
   if(y<66||y>141)return
   for(let j=0;j<8;j++)if(Math.abs(x-X(j))<34)return ['flip',7-j]
  },change(o,id){
   if(id==='short'||id==='bad')o.num=30
   if(id==='a5')o.num=165
   if(id==='flip')o.num^=1<<o.flip
   if(id!=='bad')o.bad=false
  },draw(t,lab,o,less){
   const n=Math.min(5,Math.floor(t/3)),u=t/3-n
   const inputValue=lab?o.num:n===3||n===4?165:30
   const bad=lab?o.bad:n===5
   const src=inputValue.toString(2),missing=8-src.length
   const value=bad?inputValue<<missing:inputValue
   const digits=bits(value),high=value>>4,low=value&15
   const phase=lab?t*.77:n<=2?n+u:n<5?1+n-3+u:1+u*2
   const shift=less?1:ease(phase*1.6-1.4)
   const tone=bad?R:C
   bg(400,167,tone)
   label('二进制   /   0b'+src,22,29,W,20,'left')
   label(bad?'错误方向   ·   低位补零':'从右端向左分组   ·   每组 4 位',778,29,tone,17,'right')
   for(let j=0;j<8;j++){
    const x=X(j),val=digits[j],c=j<4?C:Y
    const fill=bad?j>=src.length:j<missing
    const visible=lab||!fill||phase>=1+j*.03
    label('2^'+(7-j),x,62,M,14)
    glass(x-33,78,66,55,fill?bad?R:B:c,.7)
    if(visible){
     const pos=bad&&!fill?mix(X(j+missing),x,shift):x
     label(val,pos,106,fill?bad?R:B:c,25)
     if(fill)ripple(x,106,bad?R:B,(phase-1-j*.03)*2)
    }
    const endX=j<4?211:589
    const p=(phase-1.22)*1.9-(j%4)*.12
    path(x,134,endX,205,c,p)
    if(val==='1')glow(x,104,27,c,.29)
   }
   rect(399,62,2,116,M+'70',0)
   for(let i=0;i<2;i++){
    const x=i?589:211,c=i?Y:C,num=i?low:high,bitString=digits.slice(i*4,i*4+4)
    glass(x-177,205,354,94,c,.76)
    label(i?'低半字节':'高半字节',x-113,229,M,15)
    label(phase>=1.72?bitString+' = '+num+' = '+num.toString(16).toUpperCase():'权重   8  4  2  1',x+48,229,c,18)
    const terms=[8,4,2,1].map((v,j)=>v*Number(bitString[j]))
    label(phase>=1.6?terms.join(' + ')+' = '+num:'每位乘对应权重',x,271,W,18)
    if(phase>=1.8)path(x,299,x+(i?-98:98),330,c,(phase-1.94)*2)
   }
   if(phase>=2){
    const a=less?1:.82+.18*spring((phase-2)*3)
    g.save();g.translate(400+(bad?shakeAt(phase-2):0),349);g.scale(a,a)
    label(hex(value,2)+'   =   '+high+' × 16 + '+low+'   =   '+value,0,0,bad?R:mint,23)
    g.restore()
    focus(400,348,533,51,.6,bad?R:mint)
   }else label(phase<1?'先找最右侧的 2⁰ 位':'两组内部各自按 8、4、2、1 计算',400,349,M,16)
   if(bad)scan(k,t,less)
   return [bad?'右补三位把每一位的权重都放大了 8 倍，30 被改成 240。':
    lab?'点击任意一位翻转。高半字节贡献十六的倍数，低半字节贡献余数。':
    ['0b11110 只有五个有效位置，最低位要留在最右边。','从右起每四位一组，高位不足就在左端补零。','高位 0001 对应 1，低位 1110 对应 E，合为 0x1E。','再换一组，1010 贡献十个十六，0101 贡献五个一。','十六进制中的 A 代表十，所以 0xA5 的十进制值是 165。'][n],tone]
  }}
 })
 install('sign_ext_vs_zero',input('byte','源字节',0,255)+menu('width','目标位宽',['16 位','32 位'])+
  menu('source','源类型',['有符号补码','无符号'])+key('neg','0xFB')+key('pos','0x05')+
  key('bad','错用另一种扩展',true),{byte:251,width:1,source:0,bad:false},k=>{
  const {bg,glow,glass,rect,label,path,ripple,focus,ease,clamp,shakeAt,C,Y,R,M,L,B,W}=k
  return {seconds:7,tap(x,y){
   if(y>=64&&y<=115&&x>=245&&x<557)return ['flip',7-Math.floor((x-245)/39)]
  },change(o,id){
   if(id==='flip')o.byte^=1<<o.flip
   if(id==='neg'||id==='pos'){o.byte=id==='neg'?251:5;o.bad=false}
   if(id==='bad'&&o.bad&&o.byte<128)o.byte=251
  },draw(t,lab,o,less){
   const n=Math.min(5,Math.floor(t/3)),u=t/3-n
   const raw=lab?o.byte:n===5?5:251,w=o.width?32:16
   const signed=raw>=128?raw-256:raw,expected=o.source?raw:signed
   const flipped=lab?o.bad:n===4
   const row=Number(o.source)^Number(flipped),selected=row?raw:signed
   const bad=expected!==selected,c=bad?R:mint
   const z=lab?t*.85:n===5?4+u:n+u
   bg(397,191,c)
   label('8 → '+w+' 位   /   '+(o.source?'无符号':'有符号补码'),22,29,W,18,'left')
   label(hex(raw,2)+'   补码 '+signed+'   无符号 '+raw,777,29,C,17,'right')
   label('源位串',194,90,M,16)
   for(let j=0;j<8;j++){
    const x=245+j*39
    rect(x,68,34,43,j?L:Y,6)
    label(bits(raw)[j],x+17,90,j?W:ink,20)
   }
   label('最高位 = '+(raw>>7),653,90,Y,16)
   for(let r=0;r<2;r++){
    const y=170+99*r,active=row===r,color=active&&bad?R:r?B:C
    const dst=r?raw:signed,all=bits(dst,w),v=z-2-r
    glass(18,y-36,764,88,color,active?.83:.4)
    label(r?'零扩展':'符号扩展',34,y-9,color,16,'left')
    label(r?'高位填 0':'复制 bit 7',34,y+18,M,14,'left')
    const xx=j=>139+j*456/w
    const xstart=xx(w-8)
    for(let i=0;i<w;i++){
     const high=i<w-8,x=xx(i),f=high?v*1.6-.6*(w-9-i)/(w-8):(z-1)*1.7-(i-w+8)*.064
     const ready=f>=0
     const col=high?color:Y
     rect(x,y-18,456/w-1.4,34,ready?col+'31':L,3)
     if(ready)label(all[i],x+228/w-.7,y,col,w===32?15:17)
     if(i%4===0)rect(x-1,y+19,456/w*4-3,2,high?color:Y,1)
    }
    if(z>=1&&z<2)path(400,111,xstart+4*456/w,y-19,Y,(z-1)*1.29,0)
    if(v>=0){
     path(xstart-3,y+32,139,y+32,color,v*1.65)
     ripple(139,y+32,color,(v-.59)*2.6)
    }
    if(v>.53){
     label(hex(dst,w/4),682,y-9,color,17)
     label('补码读作 '+dst,682,y+21,W,15)
    }else label('…',684,y,M,20)
    if((!lab&&n===r+2)||(z>=4&&active))focus(400,y+8,772,95,.69,color)
   }
   const status='期望保留 '+expected+'    →    '+(row?'零扩展':'符号扩展')+'    →    '+selected
   label(z<2?'目的位串的低 8 位保持原样':z<4?'高 '+(w-8)+' 位决定两条路径的差别':status,400+(bad?shakeAt(z-4):0),351,c,18)
   if(bad)scan(k,t,less)
   return [bad?'选择的扩展破坏了源类型的数值，低八位相同仍可能表示另一个数。':
    raw<128?'源字节最高位为 0，两条扩展路径产生相同位串。':
    !lab?['同一字节可读作 −5 或 251，先确认要保留哪一个值。','不论采用哪种扩展，都把原位串放在目标的最低八位。','复制符号位 1，0xFFFFFFFB 作为 32 位补码仍为 −5。','高位填 0 得到 0x000000FB，可保留无符号值 251。'][n]:
    o.source?'无符号字节扩宽时填 0，保留原来所有正权重。':'补码扩宽时复制原最高位，负权重和新增的 1 共同保持原值。',c]
  }}
 })
})()


// CO 03 · 32-bit teaching addresses. The argument strings need not be
// adjacent and the pointer array has a separate, readable null slot.
;(()=>{
 const mint='#7defbf',ink='#091626'
 const args=[['./args','61C','rocks'],['./args'],['./args','61C rocks'],['./args','','rocks']]
 const commands=['./args 61C rocks','./args','./args "61C rocks"','./args "" rocks']
 function warn(k,t,less){
  if(less)return
  const x=800*k.ease(t%1.6/1.6)
  k.glow(x,174,135,k.R,.32);k.rect(x,0,2,380,k.R+'77',0)
 }
 install('argc_argv_mem',menu('cmd','命令行',commands)+key('prev','上一个')+key('next','下一个')+
  key('bad','把 argv[argc] 当字符串',true),{cmd:0,sel:1,bad:false},k=>{
  const {bg,label,glass,path,rect,glow,ripple,focus,shakeAt,clamp,ease,mix,C,Y,M,W,L,B,R}=k
  return {tap(x,y){
   const j=Math.floor((y-94)/57)
   if(x>18&&x<327&&j>=0&&j<4)return ['sel',j]
  },change(o,id){
   const count=args[o.cmd].length
   if(id==='cmd')o.sel=0
   if(id==='prev')o.sel=(o.sel+count)%(count+1)
   if(id==='next')o.sel=(o.sel+1)%(count+1)
   if(id==='bad')o.sel=o.bad?count:count-1
   else o.bad=false
   o.sel=Math.min(count,o.sel)
  },draw(t,lab,o,less){
   const n=Math.min(5,Math.floor(t/3)),u=lab?t/6:t/3-n
   const values=args[o.cmd],count=values.length,active=lab?o.sel:n-2
   const nul=active===count,fail=o.bad&&nul,pc=fail?R:nul?Y:C
   bg(392,153,pc)
   label('$ '+commands[o.cmd],22,28,W,19,'left')
   label('argc = '+count+'   ·   argv = 0x1000',778,28,C,18,'right')
   glass(16,57,312,267,B,.54)
   glass(423,57,360,267,C,.53)
   label('地址    /    指针槽    /    槽内值',172,78,B,15)
   label('字符数组   /   每格 1 B',603,78,C,16)
   for(let i=0;i<=count;i++){
    const y=123+57*i,last=i===count,here=active===i
    const tone=here?pc:last?Y:M
    if(here)rect(26,y-22,292,44,tone+'28',7)
    const ptr=hex(0x2000+16*i,4)
    label(hex(0x1000+4*i,4),67,y,M,15)
    label('argv['+i+']',168,y,here?W:tone,17)
    label(last?'NULL':ptr,269,y,tone,17)
    if(!last){
     const string=values[i]
     const pct=here?u/.32:-1
     path(319,y,434,y,tone,pct,-8)
     if(here)ripple(434,y,tone,(u-.32)*3.3)
     for(let j=0;j<=string.length;j++){
      const x=439+j*33,end=j===string.length
      const live=here&&u>=.32+j*.048
      const c=end?Y:live?mint:here?C:M
      rect(x,y-17,30,34,live?c:L,5)
      label(end?'\\0':string[j]===' '?'␣':string[j],x+15,y,live?ink:c,16)
      if(here&&u>=.32)ripple(x+15,y,c,(u-.32-j*.048)*7)
     }
    }else{
     if(fail){
      path(319,y,408,y,R,u*2)
      rect(408,y-15,3,30,R,1)
     }
     label(fail?'%s 需要字符串，访问无效':'无对应字符串   /   指针表结束',600+(fail?shakeAt(t):0),y,tone,17)
    }
   }
   if(active<0)focus(172,190,323,277,.75,B)
   else focus(399,123+57*active,765,52,.6,pc)
   const msg=active<0?'RV32 示意   ·   每槽 4 B   ·   共 '+(count+1)+' 个槽':
    nul?fail?'printf("%s", argv[argc])   →   未定义行为':'argv[argc] == NULL   ·   循环停在 i < argc':
    'argv['+active+']  →  '+hex(0x2000+16*active,4)+'   →   "'+values[active]+'"'
   label(msg,400,350,pc,18)
   return [fail?(warn(k,t,less),'读取末槽合法，但不能把其中的空指针当成字符串首地址。'):
    nul?'NULL 是末槽中的指针值，字符零是每个字符串自身最后的一个字节。':
    active<0?n===0?'本例由程序名和两个实参组成，传给 main 的字符串数是 3。':
    'argv 指向首槽。下标每增一，地址前进一个指针宽度。':
    values[active]===''?'空字符串仍有自己的首地址和终止字节，依然占用一个参数名额。':
    active===0?'程序名也占一个位置。通过 argv[0] 的指针才能找到这些字符。':
    '先取指针，再按字节读取，遇到第一个字符零就结束本串。',pc,msg]
  }}
 })

 const titles=['switch 穿透','空指针与短路','有符号加法']
 const faults=['fall','and','overflow']
 install('c_ub_traps',menu('mode','主题',titles)+menu('alt','输入',['x=1 / NULL / 加 1','x=2 / 非空 / 加 0'])+
  key('fall','漏掉 break',true)+key('and','把 && 写成 &',true)+key('overflow','超过 INT_MAX',true)+
  key('restore','恢复正常'),{mode:0,alt:0},k=>{
  const {bg,rect,glass,label,path,pane,glow,ring,focus,ripple,shakeAt,ease,clamp,spring,Y,B,C,R,W,M,L}=k
  return {change(o,id){
   if(faults.includes(id)){o.mode=faults.indexOf(id);o.alt=0}
   if(id!=='alt')for(const f of faults)o[f]=f===id
  },draw(t,lab,o,less){
   const n=Math.min(5,Math.floor(t/3)),p=lab?t/6:t/3-n
   const mode=lab?o.mode:Math.floor(n/2),bad=lab?o[faults[mode]]:n%2===1
   const alt=!!o.alt,trigger=bad&&!alt,ub=trigger&&mode>0
   const c=ub?R:trigger?Y:mint
   bg(552,165,c)
   label('C   /   '+titles[mode],23,29,W,20,'left')
   label(ub?'UB   /   标准未规定结果':trigger?'合法穿透   /   检查意图':'本例行为有定义',779,29,c,17,'right')
   pane(16,57,357,312,'C 源代码',B)
   pane(387,57,396,312,['执行路径','是否需要求右值','32 位 int 的可表示范围'][mode],c)
   function code(lines,pc){
    const dy=lines.length>6?30:37
    lines.forEach((s,j)=>{
     const y=126+j*dy,here=Array.isArray(pc)?pc.includes(j):pc===j
     if(here){rect(28,y-14,331,28,c+'2e',5);glow(36,y,11,c,.58)}
     label(s,48,y,here?W:M,16,'left')
    })
   }
   function step(y,s,state,color){
    rect(419,y-18,329,37,state?color+'29':L,7)
    label(s,583,y,state?color:M,16)
   }
   let note
   if(mode===0){
    const x=alt?2:1
    const trace=alt?[0,1,4,5,6,7]:bad?[0,1,2,4,5,6,7]:[0,1,2,3,6,7]
    const pc=trace[Math.min(trace.length-1,Math.floor(trace.length*p*1.23))]
    const visit1=x===1,visit2=x===2||bad
    const sum=(visit1?10:0)+(visit2?20:0)
    code(['int s = 0;','switch ('+x+') {','  case 1: s += 10;',bad?'    /* no break */':'    break;','  case 2: s += 20;','    break;','}','return s;'],pc)
    step(135,'入口   x = '+x,true,C)
    step(198,'case 1    s += 10',visit1&&pc>=2,C)
    step(261,'case 2    s += 20',visit2&&pc>=4,c)
    path(584,154,584,180,C,visit1?(p-.12)*7:-1)
    if(visit1&&visit2)path(584,216,584,243,Y,(p-.34)*6)
    if(!visit1)path(744,135,744,261,C,(p-.14)*6)
    if(pc>=6)ripple(586,329,c,(p-.65)*3)
    label(pc>=6?'返回 '+sum:visit1&&!visit2?'break 跳出 switch':visit1?'没有第二次条件判断':'直接跳到 case 2',585,327,c,19)
    note=trigger?'匹配后继续顺序执行，漏写 break 会得到 30，穿透本身是合法行为。':
     alt?'从匹配的 case 2 开始执行，case 1 后的 break 没有机会运行。':
     'case 1 加 10 后执行 break，控制转到整个 switch 之后。'
   }else if(mode===1){
    const evalRight=bad||alt
    code(['int v = 7;','int *p = '+(alt?'&v;':'NULL;'),'if ((p != NULL)','    '+(bad?'&':'&&')+' (*p != 0))','  return 1;','return 0;'],
     p<.17?1:p<.67?bad?[2,3]:p<.43||!evalRight?2:3:ub?3:alt?4:5)
    step(140,'p != NULL    →    '+Number(alt),true,C)
    label(bad?'&   两边都求值，先后未指定':'&&   左侧为真才继续',585,190,bad?Y:M,16)
    step(238,!evalRight?'跳过 *p != 0':ub?'*NULL   /   无效解引用':'*p = 7    →    真',p>.27,evalRight?c:B)
    if(!bad&&alt)path(745,140,745,238,C,(p-.26)*4)
    if(!evalRight)focus(583,238,346,51,.64,B)
    if(ub&&p>.4)glow(584,238,90,R,.34)
    label(p<.55?'…':ub?'不能推导返回值':'返回 '+Number(alt),584,317,c,19)
    note=ub?'按位与不提供短路保证。即使一个操作数为零，空指针解引用仍触发 UB。':
     alt?'这里 p 指向存活的整数 v，读取得到 7。两个比较表达式都为真。':
     '逻辑与先求左侧。空指针使条件为假，右侧解引用不会执行。'
   }else{
    const a=bad?2147483647:2147483646,b=alt?0:1
    code(['#include <limits.h>','','int a = INT_MAX'+(bad?'':' - 1')+';','int b = '+b+';','int sum = a + b;','return sum;'],p<.17?2:p<.34?3:p<.72||ub?4:5)
    label(a+' + '+b,585,137,W,21)
    label('最大值  2,147,483,647',585,176,Y,16)
    const x=503+(a-2147483646)*92,x2=x+92*b
    rect(425,227,216,5,L,2);rect(641,227,109,5,R+'76',2)
    rect(638,203,3,52,R,1)
    path(x,226,x2,226,c,(p-.35)*3,-23)
    for(let i=0;i<3;i++){
     const px=503+92*i
     ring(px,228,6,i===2?R:B,3)
     label(['…646','…647','…648'][i],px,266,i===2?R:M,15)
    }
    const p0=ease((p-.35)*3)
    glow(x+(x2-x)*p0,226,29,c,.67)
    label(p<.65?'检查结果范围':ub?'超出范围   /   UB':'sum = '+(a+b),584+(ub?shakeAt(p*3-1.95):0),322,c,19)
    note=ub?'数学和 2147483648 超过 INT_MAX。C 的有符号加法没有规定回绕结果。':
     '在 32 位 int 模型中，结果等于 INT_MAX 仍合法，超过上限才会溢出。'
   }
   if(ub&&p>.34)warn(k,t,less)
   return [note,c]
  }}
 })
})()


// CO 04 · illustrative RV32 layouts; byte cells run from low to high.
;(()=>{
 const mint='#78edb4',ink='#091629'
 function alertBand(k,t,less){
  if(less)return
  const x=800*k.ease(t%1.6/1.6)
  k.glow(x,173,184,k.R,.29);k.rect(x,0,2,380,k.R+'80',0)
 }
 const formats=['Coord.x','Coord.y','struct foo.a','struct foo.b','struct foo.c']
 const fields=['x','y','a','b','c'],offsets=[0,4,0,4,8]
 const values=['3','4','3',"'A'",'0x240']
 install('struct_arrow',menu('field','访问成员',formats)+key('ok','恢复有效地址')+
  key('pad','忽略 3 字节填充',true)+key('nil','让 p 指向 NULL',true),{field:0},k=>{
  const {bg,rect,glass,label,glow,path,ripple,focus,pane,shakeAt,clamp,C,Y,R,M,L,B,W}=k
  return {seconds:6,change(o,id){
   o.nil=id==='nil'&&o.nil
   o.pad=id==='pad'&&o.pad
   if(o.pad)o.field=4
  },draw(t,lab,o,less){
   const n=Math.min(5,Math.floor(t/3)),u=lab?t/6:t/3-n
   const id=lab?o.field:[0,0,0,1,3,4][n],foo=id>=2
   const field=fields[id],off=offsets[id],addr=hex(0x100+off,3)
   const bad=o.pad||o.nil,c=bad?R:C
   const drawn=lab||n>0,top=lab||n!==2,bottom=lab||n>=2
   bg(484,191,c)
   label('RV32   /   '+(foo?'struct foo   ·   12 B':'Coord   ·   8 B'),21,27,W,19,'left')
   label('小端示意   ·   地址递增 →',777,27,M,16,'right')
   label(foo?'struct foo { int32_t a; char b; struct foo *c; };':'typedef struct { int x; int y; } Coord;',400,66,B,17)
   pane(451,89,330,240,'基址 0x100   /   每格 1 B',B)
   const rows=foo?[2,3,4]:[0,1]
   const Y0=j=>foo?160+63*j:177+82*j
   for(let j=0;j<rows.length;j++){
    const q=rows[j],live=q===id,y=Y0(j),tone=live&&!o.nil?C:M
    const octets=[['03','00','00','00'],['04','00','00','00'],['03','00','00','00'],['41','·','·','·'],['40','02','00','00']][q]
    label(hex(256+offsets[q],3),492,y,tone,15)
    for(let b=0;b<4;b++){
     const x=534+b*55,padding=q===3&&b>0
     const color=padding?o.pad?R:Y:tone
     rect(x,y-14,50,28,padding?color+'34':live?color+'36':L,5)
     label(o.pad&&padding?'×':octets[b],x+25,y,color,15)
    }
    label(q===3?'b = A   /   后三格为填充':fields[q]+' = '+values[q]+'    ·    偏移 +'+offsets[q],639,y+27,q===3?Y:tone,14)
   }
   const dstY=Y0(rows.indexOf(id))
   const pointer=o.nil?'NULL':'0x100'
   glass(17,157,121,91,c,.75)
   label('指针 p',78,184,M,16);label(pointer,78+(o.nil?shakeAt(t):0),220,c,21)
   for(let i=0;i<2;i++){
    const y=i?268:138,live=drawn&&(i?bottom:top),tone=o.nil?R:i?Y:C
    const progress=live?u*2.7-(i&&top?.42:0):-1
    path(139,202,201,y,live?tone:L,progress)
    glass(201,y-32,160,66,live?tone:M,live?.84:.3)
    label((i?'(*p).':'p->')+field,281,y-11,live?tone:M,20)
    label(o.nil?'不可解引用':'偏移 +'+off+' B',281,y+14,M,14)
    if(o.nil){
     rect(384,y-17,3,34,R,1);path(361,y,383,y,R,progress-1)
    }else{
     path(361,y,452,dstY,live?tone:L,progress-1)
     if(live)ripple(452,dstY,tone,(progress-2)*1.6)
    }
   }
   if(o.pad){
    focus(669,Y0(1),168,42,.93,R)
    label('误算 +5 指向填充，编译器仍将 c 放在 +8',399,354,R,18)
   }else if(o.nil)label('没有有效对象，两个表达式都不能读取成员',399,354,R,18)
   else{
    if(drawn)focus(616,dstY+4,336,58,.75,mint)
    label(drawn?'&p->'+field+'  =  &(*p).'+field+'  =  '+addr+'    ·    成员值 '+values[id]:
     'coord = {3, 4}    ·    x 在 +0，y 在 +4',400,354,mint,18)
   }
   if(bad)alertBand(k,t,less)
   return [o.nil?'成员访问需要一个存活的目标对象，读取空指针所指成员会触发未定义行为。':
    o.pad?'按字段宽度直接相加会算错。此布局让指针成员从四字节边界开始。':
    foo?id===3?'b 只占一字节，后面三格是填充，不能把它们当作 b 的值。':
    id===4?'成员 c 的地址是 0x108。它里面存的地址 0x240 属于另一个层次。':
    '本例 a 占四字节，从结构首地址开始。':
    !drawn?'同一结构的两个 int 各占四字节。先从低地址往高地址排。':
    !lab&&n===2?'点号的优先级比一元星号高，写成 (*p).x 才能先解引用。':
    '箭头等价于先解引用再选成员，两条路径到达同一位置。',c]
  }}
 })

 install('arr_decay',input('count','元素个数',3,8)+menu('abi','指针宽度',['4 B','8 B'])+
  key('bad','在形参里算长度',true)+key('pass','显式传长度'),{count:5,abi:0,bad:false},k=>{
  const {g,bg,rect,glass,glow,path,focus,ripple,label,pane,shakeAt,ease,clamp,C,B,Y,M,W,L,R}=k
  return {seconds:7,change(o,id){
   if(id==='pass')o.bad=false
  },draw(t,lab,o,less){
   const z=lab?t/7*6:t/3,n=Math.min(5,Math.floor(z)),u=z-n
   const count=o.count,ptr=o.abi?8:4,bytes=count*4
   const bad=lab?o.bad:n===4,shown=bad?ptr/4:count
   const c=bad?R:mint,dx=716/count
   bg(406,172,c)
   label('int arr['+count+']    /    0x100',22,28,W,19,'left')
   label('int = 4 B    ·    int * = '+ptr+' B',779,28,C,17,'right')
   glass(18,56,764,101,C,.45)
   for(let i=0;i<count;i++){
    const x=42+i*dx,skip=bad&&i>=shown,tone=skip?R:i===0?mint:C
    const active=lab||z>=4?i<shown:i===0
    rect(x,72,dx-5,49,active?tone+'45':L,7)
    label('arr['+i+']',x+dx/2,87,tone,15)
    label(10*(i+1),x+dx/2,108,W,15)
    label(hex(256+4*i,3),x+dx/2,139,tone,14)
    if(skip)rect(x+6,116,dx-17,2,R,1)
    else if(active)ripple(x+dx/2,97,tone,(u-i*.075)*2)
   }
   const dest=42+dx/2
   if(n>=2||lab){
    path(dest,157,564,206,C,(z-2)*1.35,-4)
    label('ptr = &arr[0] = 0x100',604,179,C,16)
   }else{
    rect(42,174,716,3,C,1)
    label('连续的 '+bytes+' 字节',400,192,C,15)
   }
   pane(18,205,366,130,'调用处   /   int arr['+count+']',C)
   pane(396,205,386,130,n>=4||lab?'形参   /   int arr[] → int *arr':'指针变量   /   int *ptr = arr',bad?R:B)
   const ready=lab||n>=4
   label(n>=1||lab?'sizeof(arr) = '+bytes+' B':'完整数组对象',201,271,W,18)
   label(n>=1||lab?bytes+' / sizeof(arr[0]) = '+count:'元素宽度 4 B',201,310,C,17)
   label(n<3&&!lab?'只传首元素地址':'sizeof('+(ready?'arr':'ptr')+') = '+ptr+' B',589,271,W,18)
   label(bad?'推错长度   '+ptr+' / 4 = '+shown:ready?'显式参数 n = '+count:'地址本身不记录长度',589+(bad?shakeAt(u*3):0),310,bad?R:B,17)
   if(n===1&&!lab)focus(200,270,374,142,.81,C)
   if(bad){focus(589,272,388,141,.8,R);alertBand(k,t,less)}
   const msg=bad?'少处理 '+(count-shown)+' 个元素，不能从指针大小反推原数组长度。':
    ready?'f(arr, '+count+') 一起传首地址和长度，函数才能覆盖全部元素。':
    ['每个 int 占四字节，连续元素的地址相差 4。','sizeof 的操作数是完整数组，得到全部元素的总字节数。','用数组初始化指针时，表达式转换为首元素地址，未复制整数。','指针变量只占一个地址的空间，与数组中有多少个元素无关。'][n]
   label(bad?'预期 '+count+' 项   /   只遍历 '+shown+' 项':ready?'f(arr, sizeof arr / sizeof arr[0])':'数组对象和指针变量的类型不同',400,357,c,17)
   return [msg,c]
  }}
 })
})()

