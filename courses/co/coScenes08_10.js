(()=>{
const hex=(n,w=8)=>'0x'+(n>>>0).toString(16).toUpperCase().padStart(w,'0')
const bits=(n,w)=>(n>>>0).toString(2).padStart(w,'0')
const buttons=(names)=>names.map((s,j)=>'<button data-do="'+j+'" class="'+(j===names.length-1?'nFault':'')+'">'+s+'</button>').join('')
const number=(name,label,max)=>'<label>'+label+' <input type="number" min="0" max="'+max+'" data-key="'+name+'"></label>'
const green='#68efac'
function install(name,html,initial,act,render){
 function factory(root,k){
  const {bg,label,rect,glass,focus,spring,path,ripple,alarm,shakeAt,C,Y,R,W,M}=k
  const cv=root.querySelector('canvas'),fields=[...root.querySelectorAll('[data-key]')]
  let o,active=false
  function sync(){for(const f of fields)f.value=o[f.dataset.key]}
  function reset(){o={...initial};sync()}
  reset()
  function bind(cue){
   const change=(j)=>{act(o,j);sync();cue(0)}
   for(const b of root.querySelectorAll('[data-do]'))b.onclick=()=>change(+b.dataset.do)
   for(const f of fields){
    f.oninput=()=>{if(f.value!==''&&f.validity.valid){o[f.dataset.key]=+f.value;change(-1)}}
    f.onchange=sync
   }
   if(name==='co_ieee754_decode')cv.onclick=e=>{
    if(!active)return
    const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*800/r.width,y=(e.clientY-r.top)*440/r.height
    if(y>=54&&y<=110&&x>=16&&x<784)change(100+Math.floor((x-16)/24))
   }
  }
  function draw(t,lab,less){
   active=lab
   const p=Math.min(5.99999,lab?t:t/3),i=Math.floor(p),u=p-i
   bg(100+p*103,200,C)
   function beam(x,y,X,Z,v,c=C,arc=-12){
    path(x,y,X,Z,c,v,arc);ripple(X,Z,c,(v-.97)*2.6)
   }
   function card(x,y,w,h,s,c=C,v=-1){
    const live=v>=0&&v<1,dy=live&&!less?12*(1-spring(v*2)):0
    glass(x-w/2,y-34+dy,w,68,c,live?.98:.56)
    label(h,x,y-12+dy,M,15);label(String(s),x,y+12+dy,c,17)
    if(live)focus(x,y+dy,w+5,74,Math.sin(v*Math.PI)*.85,c)
   }
   function end(s,bad=false,v=u){
    if(bad&&v>=0)alarm(v)
    rect(16,380,768,45,'#0c2034')
    label(s,400+(bad?shakeAt(v):0),403,bad?R:W,17)
    return s
   }
   function strip(y,str,color,progress=1){
    for(let j=0;j<32;j++){
     const x=28+j*24,c=color(j),lit=j>=32*(1-progress)
     rect(x-10,y-20,21,40,c+(lit?'32':'0c'),4)
     label(lit?str[j]:'·',x,y,lit?c:M,18)
    }
   }
   const msg=render({...k,p,i,u,t,o,lab,less,card,end,beam,strip})
   if(lab)cv.setAttribute('aria-label',msg)
   return msg
  }
  return {bind,draw,reset,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1,2,3,4,5,6]}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

const presets=[0xbf400000,0,1,0x7f800000,0x7fc00000,0x4048f5c3,0xc0a00000]
install('co_ieee754_decode',buttons(['−0.75','+0.0','最小 Denorm','+∞','NaN','3.14','−5','破坏指数 · 全置 1']),
 {w:presets[0]},(o,j)=>{
 o.bad=j===7;o.flip=j>=100?j-100:-1
 o.w=(j>=100?o.w^(1<<(131-j)):j===7?o.w|0x7f800000:presets[j])>>>0
},({lab,o,p,i,u,label,strip,focus,card,beam,end,rect,glow,C,Y,R,M,W,B})=>{
 const w=lab?o.w:presets[[0,0,0,1,2,u<.5?3:4][i]]
 const s=w>>>31,e=w>>>23&255,f=w&0x7fffff,exp=e?e-127:-126,special=e===255
 const sign=s?'−':'+',kind=special?f?'NaN':sign+'∞':e?'规格化':f?'非规格化':sign+'0'
 const val=(1-2*s)*((e?1:0)+f/8388608)*2**exp
 const result=special||!w||w===0x80000000?kind:String(+val.toPrecision(9))
 const color=j=>j===0?Y:j<9?B:C
 label(hex(w)+'    /    '+kind,400,26,W,20)
 strip(82,bits(w,32),color)
 if(lab&&o.flip>=0)focus(28+24*o.flip,82,24,48,1,Y)
 const stage=lab?Math.min(i,2):i
 ;[[28,114,'S',s],[136,335,'Exp',e],[508,615,'Frac',hex(f,6)]].forEach(([x,X,h,v],j)=>{
  const c=[Y,B,C][j]
  beam(x,104,X,140,p-j,c,0)
  card(X,177,[180,210,290][j],h+' · '+[1,8,23][j]+' bit',v,c,p-j)
 })
 if(stage<3&&!lab)focus([28,136,508][stage],82,[24,192,552][stage],48,.85,color([0,1,9][stage]))
 label(special?'E = 255    /    F '+(f?'≠ 0':'= 0'):'(−1)^'+s+' × ('+(e?1:0)+' + '+f+'/2²³) × 2^('+exp+')',400,245,W,19)
 label('结果   '+result,400,282,special?Y:C,21)
 if(!special){
  rect(54,329,692,2,M,0)
  const step=exp-23
  for(let j=-8;j<=8;j++){
   const small=e>1&&!f&&(s?j>0:j<0),x=400+j*(small?20:40)
   rect(x-1,329-(j?7:16),2,j?14:32,j?M:Y,0)
  }
  glow(400,329,32,Y,.55)
  label('局部放大 · 本档间距 2^('+step+')',400,362,M,15)
 }else label('此编码不在有限实数刻度上',400,338,M)
 return end(lab&&o.bad?'指数全一 · 停止使用规格化公式':lab?'点击顶栏任意位翻转 · 从左到右 bit 31 至 bit 0':'符号 1 位   /   偏置指数 8 位   /   小数 23 位',lab&&o.bad,p)
})

install('co_float_trap',buttons(['观察刻度','一亿加一','双精度判等','故障 · 大数吞一与 0.1 + 0.2 判等']),
 {mode:0},(o,j)=>o.mode=j,({o,lab,p,i,u,label,rect,glow,card,beam,focus,end,C,Y,R,M,W,ease})=>{
 const cmp=lab?o.mode===2||o.mode===3&&i>=4:i===5
 const z=lab?o.mode===0?0:Math.min(5,p+1):p
 label('浮点刻度  /  每档仅画 4 个等距小格',400,26,W,18)
 rect(36,97,728,2,M,0)
 for(let a=1;a<=8;a*=2){
  for(let j=0;j<4;j++){
   const x=40+(a+a*j/4)*45
   rect(x,97-(j?7:17),2,j?14:34,j?C:Y,0)
   if(!j)label(String(a),x,62,Y,16)
  }
 }
 label('0',40,62,M,16);label('16',760,62,Y,16)
 glow(40+45*2**(3*ease(z/2)),97,39,C,.6)
 if(cmp){
  const a=0.1+0.2,b=0.3
  card(208,188,362,'binary64 · 0.1 + 0.2',a.toPrecision(17),R,u)
  card(592,188,362,'binary64 · 0.3',b.toPrecision(17),C)
  label('3FD3333333333334       ≠       3FD3333333333333',400,272,W,21)
  label('相距 1 ULP   ·   '+(a-b).toExponential(5),400,328,Y,18)
  return end('双精度比较为假 · 单精度逐步舍入时本例可相等',true,lab&&o.mode===3?p-4:p)
 }
 label('binary32   /   100000000  +  1     ·     指数差 26',400,147,W,19)
 for(let j=0;j<28;j++){
  const x=42+j*26
  rect(x-10,189,21,39,j<24?C+'28':R+'2a',4)
  label(j<24?bits(100000000,27)[j]:'·',x,208,j<24?C:R,16)
 }
 const shift=ease(z-2),lost=z>=3
 beam(42,255,718,255,z-2,Y,0)
 label('1',42+676*shift,254,lost?R:Y,23)
 if(lost)focus(718,254,33,34,.85,R)
 label('保留 1 + 23 位                    舍弃区',400,292,M,16)
 label(z>=4?'100000000 − 100000000 = 0':'100000000    ←  +1           +8  →    100000008',400,341,lost?R:C,19)
 return end(lost?'加一只走了 1/8 格，舍入回原值':'局部间距 8 · 先将较小操作数右移对阶',lost,z-3)
})

install('co_riscv_regs',number('g','g',999)+number('h','h',999)+number('a','i',999)+number('b','j',999)+buttons(['写回 s0','尝试写入 x0 (zero)']),
 {g:19,h:23,a:7,b:5},(o,j)=>o.bad=j===1,({lab,o,p,i,u,card,label,beam,glow,rect,end,C,M,W,Y,R})=>{
 const {g,h,a,b}=lab?o:{g:19,h:23,a:7,b:5},bad=lab&&o.bad
 const l=g+h,r=a+b,z=l-r,step=Math.floor(i/2),v=p-2*step
 label(['add t0, s1, s2','add t1, s3, s4','sub '+(bad?'zero':'s0')+', t0, t1'][step],400,27,W,22)
 ;[g,h,a,b].forEach((value,j)=>{
  const y=87+77*j,sel=step===(j>>1)
  card(109,y,167,'s'+(j+1)+' · '+'ghij'[j],value,sel?C:M,sel?v:-1)
  if(sel)beam(193,y,340,187+j%2*34,v*1.2,C)
 })
 card(407,204,135,'ALU · '+(step<2?'+':'−'),v>.75?[l,r,z][step]:'…',Y,v-.7)
 ;[l,r].forEach((x,j)=>{
  const y=99+j*105
  card(676,y,181,'t'+j,p>=1.75+2*j?x:'—',C,p-1.5-2*j)
  if(step===j)beam(475,204,585,y,(v-1)*1.35,C)
  if(step===2)beam(585,y,474,186+36*j,v*1.25,Y)
 })
 card(676,317,181,bad?'x0 · 只读':'s0 · f',bad?0:p>=5.75?z:'—',bad?R:C,p-5.45)
 if(step===2)beam(475,222,585,317,(v-1)*1.35,bad?R:C)
 if(bad&&p>=5.7){
  beam(586,317,554,352,(p-5.7)*4,R)
  for(let j=0;j<3;j++)rect(537+5*j,351+j*6,34-10*j,2,R,0)
 }
 return end(bad?'计算结果 '+z+' 被丢弃 · x0 永远读出 0':'f = ('+g+' + '+h+') − ('+a+' + '+b+') = '+z,bad,p-5.65)
})

install('co_isa_compare',buttons(['完整执行','故障 · 漏掉 sw']),
 {},(o,j)=>o.bad=!!j,({lab,o,i,p,u,label,beam,glass,card,end,C,M,Y,W,R})=>{
 const fault=lab&&o.bad
 for(let j=0;j<2;j++){
  const x=206+j*388,c=j?Y:C
  glass(x-185,15,370,349,c)
  label(j?'x86 · 可变长度':'RV32I · 每条 4 B',x,42,c,19)
  const ins=j?['mov eax, [rsi]','add [rdi], eax']:['lw t0, 0(a0)','lw t1, 0(a1)','add t0, t0, t1','sw t0, 0(a0)']
  ins.forEach((a,h)=>{
   const y=83+h*37,on=j?i===2&&h===0||i>=3&&i<=4&&h===1:i===h+1
   label((h+1)+'   '+a,x,y,!j&&h===3&&fault?R:on?c:M,17)
   if(on)beam(x-142,y+13,x+142,y+13,u*1.4,c,0)
  })
  const done=p>=4.65&&(j||!fault)
  if(j)label(i<3?'eax ← mem[b]':'读 a → 求和 → 写回 a',x,184,Y,17)
  label(j?'eax = '+(p>=2.65?8:'—'):'t0 = '+(p>=3.65?25:p>=1.65?17:'—')+'     t1 = '+(p>=2.65?8:'—'),x,237,W,18)
  card(x-86,310,145,'mem[a]',done?25:17,!j&&fault?R:c,p-4)
  card(x+86,310,145,'mem[b]',8,c,p-2)
 }
 return end(fault?'漏写回 · t0 已经是 25，mem[a] 仍是 17':'正常路径都读两次、写一次 · 指令条数不能直接换算周期',fault,p-4)
})

install('co_load_store',number('idx','数组下标 i',4)+buttons(['lw 取字','sw 写 0x12345678','故障 · lw t0, 3(s0)']),
 {idx:0},(o,j)=>{o.bad=j===2;if(j===2)o.idx=3;if(j>=0)o.store=j===1},
 ({lab,o,i,p,u,label,rect,beam,card,end,glass,focus,C,Y,W,M,R})=>{
 const bad=lab&&o.bad,store=lab?o.store:i===5,index=lab?o.idx:i?3:0,offset=bad?3:4*index
 const z=store&&!lab?u*6:p,c=bad?R:C
 const data=[0x12345678,0x44332211,0xdeadbeef,0x89abcdef,0x55667788].flatMap(x=>[0,8,16,24].map(h=>x>>>h&255))
 const word=data.slice(offset,offset+4).reduce((w,v,j)=>w+v*256**j,0)
 label((store?'sw':'lw')+' t0, '+offset+'(s0)     /     A['+index+']',400,26,W,21)
 card(115,114,186,'s0 · 数组起点','0x1000',C,z)
 card(115,270,186,'t0 · '+(store?'写入源':'读取目标'),store?'0x12345678':z>=4.8?hex(word):'—',c,z-4)
 card(346,114,196,bad?'错误偏移':index+' × 4 字节','+ '+offset,c,z-1)
 card(346,270,196,'有效地址',hex(4096+offset,4),c,z-2)
 beam(208,114,248,114,z,C,0);beam(346,149,346,235,z-1,c,0)
 label('地址       +0    +1    +2    +3',615,73,M,15)
 for(let j=0;j<20;j++){
  const row=j>>2,y=115+row*52,x=576+j%4*51,on=j>=offset&&j<offset+4
  if(j%4===0)label(hex(4096+j,4),514,y,M,14)
  const a=(z-3-(j-offset)*.32)*1.6
  if(on){
   beam(445,270,551,y,z-2,c,0)
   if(store)beam(208,270,x,y,a,Y,-56)
   else beam(x,y,208,270,a,c,54)
  }
  rect(x-22,y-18,45,37,on?c+'36':'#10233b',6)
  const value=on&&store&&a>=1?0x12345678>>>(j-offset)*8&255:data[j]
  label(hex(value,2).slice(2),x,y,on?c:W,17)
 }
 label('低地址 → 高地址     '+(store?'78  56  34  12':data.slice(offset,offset+4).map(n=>hex(n,2).slice(2)).join('  ')),265,347,c,16)
 return end(bad?'非对齐拼装示例 · 跨两个字读出 0x33221112，部分环境会异常':store?'四个低位字节依次写出，t0 保持原值':'四字节按小端拼装为 '+hex(word),bad,p-2)
})

install('co_sign_zero_ext',number('value','字节 0～255',255)+buttons(['7F','80','85','FF','故障 · 无符号下标错用 lb']),
 {value:133},(o,j)=>{o.bad=j===4;if(j>=0)o.value=[127,128,133,255,133][j]},
 ({lab,o,p,i,u,label,beam,strip,card,focus,end,C,Y,R,M,W})=>{
 const b=lab?o.value:i===5?255:133,s=b<<24>>24,neg=s<0,c=neg?Y:C,bad=lab&&o.bad
 card(400,55,270,'内存 · '+hex(b,2),bits(b,8),C,p)
 label('lb   '+hex(s)+'   /   '+s,28,127,bad?R:c,18,'left')
 label('lbu  '+hex(b)+'   /   '+b,28,248,C,18,'left')
 beam(535,55,604,152,p-1,c)
 beam(535,55,604,272,p-2,C,72)
 strip(175,bits(s,32),j=>j<24?c:W,.25+.75*Math.min(1,Math.max(0,p-2)*1.4))
 strip(296,bits(b,32),j=>j<24?C:W,.25+.75*Math.min(1,Math.max(0,p-3)*1.4))
 if(i===1)focus(604,175,24,48,.9,c)
 label('新增 24 位                                  原字节 8 位',400,349,M,16)
 return end(bad?'下标应为 133 · 错用 lb 得到 −123，偏差 256':neg?'第 7 位为 1 · 两个结果相差 256':'第 7 位为 0 · 两种扩展一致',bad,p-2)
})
})()


;(()=>{
 const mint='#76ebba',ink='#07192b'
 const button=(key,title,fault=false)=>'<button type="button" data-do="'+key+'" class="'+(fault?'nFault':'')+'">'+title+'</button>'
 const slider=(key,title,min,max,step=1)=>'<label>'+title+' <input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-val="'+key+'"><output></output></label>'
 const menu=(key,title,list)=>'<label>'+title+' <select data-val="'+key+'">'+list.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select></label>'
 const hex=(v,w=8)=>'0x'+(v>>>0).toString(16).toUpperCase().padStart(w,'0')
 function install(name,html,initial,action,render){
  function factory(root,k){
   const fields=[...root.querySelectorAll('[data-val]')],keys=[...root.querySelectorAll('[data-do]')]
   let state
   function sync(){
    for(const f of fields){
     f.value=state[f.dataset.val]
     if(f.type==='range')f.nextElementSibling.value=f.value
    }
    for(const b of keys)b.setAttribute('aria-pressed',String(!!state[b.dataset.do]))
   }
   function reset(){state={...initial};sync()}
   function bind(cue){
    function set(id){action(state,id);sync();cue(0)}
    for(const b of keys)b.onclick=()=>set(b.dataset.do)
    for(const f of fields)f.oninput=()=>{state[f.dataset.val]=+f.value;set(f.dataset.val)}
   }
   const {bg,label,rect,glass,focus,path,ripple,glow,shakeAt,C,Y,R,M,W,L}=k
   function card(x,y,w,a,b,c){
    glass(x-w/2,y-33,w,66,c,.65)
    label(a,x,y-12,M,15);label(b,x,y+13,c,18)
   }
   function beam(x,y,X,Z,p,c,bend=0){path(x,y,X,Z,c,p,bend);ripple(X,Z,c,(p-.98)*2.5)}
   function draw(t,lab,less){
    const z=lab?t:t/3,n=Math.min(5,Math.floor(z)),u=z-n
    bg(400,191,C)
    const [msg,bad]=render({...k,card,beam,t,lab,less,n,u,z},lab?state:initial)
    if(bad&&!less){
     const x=800*k.ease(t%1.65/1.65)
     glow(x,159,146,R,.29);rect(x,0,2,380,R+'69',0)
    }
    glass(17,382,766,45,bad?R:C,.62)
    label(msg,400,405,bad?R:W,16)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1,2,3,4,5,6]}
  }
  factory.controls=()=>html
  NightLab.register(name,factory)
 }

 // At the binary32 boundary, positive encodings are exact multiples of U=2^-149.
 const N=1<<23
 install('co_denorm_gap',slider('count','步数',0,N)+button('one','最小非规格化')+
  button('big','最大非规格化')+button('normal','最小规格化')+button('flush','冲零 FTZ',true),
  {count:1,flush:false},(o,id)=>{
   if(id==='one')o.count=1
   if(id==='big')o.count=N-1
   if(id==='normal')o.count=N
   o.flush=id==='flush'?!o.flush:false
   if(o.flush&&(o.count===0||o.count===N))o.count=1
  },({n,u,z,lab,less,t,rect,label,focus,glass,glow,card,beam,path,ripple,clamp,spring,mix,ease,C,B,Y,M,L,W,R},o)=>{
   const count=lab?o.count:[N,N/2,1,2,N-1,1][n]
   const gap=!lab&&!n,flush=lab?o.flush:n===5,bad=flush&&count>0&&count<N
   const exp=Number(count>=N),frac=count%N,c=bad?R:exp?Y:C
   const kind=exp?'最小规格化':count?'非规格化':'零'
   label('binary32   /   正数边界',20,27,W,19,'left')
   label((flush?'冲零前   ':kind+'   ')+hex(count),778,27,c,18,'right')
   const word=count.toString(2).padStart(32,'0')
   for(let j=0;j<32;j++){
    const x=23+j*23.6,k=j===0?M:j<9?B:C
    rect(x,54,21,35,word[j]==='1'?k:L,4)
    label(word[j],x+10,72,word[j]==='1'?ink:k,16)
   }
   label('S',34,108,M,14);label('E = '+exp,137,108,B,16)
   label('F = '+hex(frac,6)+'   ·   隐含位 '+exp,489,108,C,16)
   if(!lab&&n===1)focus(137,82,196,75,.91,B)
   label('('+exp+' + '+frac+' / 2²³) × 2⁻¹²⁶   =   '+count+' × 2⁻¹⁴⁹',400,141,W,19)
   glass(16,163,768,123,c,.55)
   const progress=lab?clamp(z/2):u
   const chi=bad?1-ease(progress*1.33):1
   if(gap){
    label('假设仅保留正规数与零',400,185,Y,15)
    rect(66,230,668,2,L,1)
    for(const [x,s] of [[66,'0'],[734,'2⁻¹²⁶']]){
     rect(x-1,218,3,26,Y,1);label(s,x,259,Y,16)
    }
    beam(66,231,734,231,progress,Y,-23)
    label('空档宽 2²³ 个最小步长',400,259,Y,15)
   }else{
    const first=count<4||bad?0:count>N-4?N-4:count-4
    const x=m=>66+(m-first)*83
    label('局部放大   ·   每小格 2⁻¹⁴⁹   ·   刻度以格数表示',400,185,M,15)
    rect(66,230,664,2,L,1)
    for(let j=0;j<=8;j++){
     const m=first+j,xx=x(m),color=m>=N?Y:m?C:M
     rect(xx-1,218,3,25,color,1)
     if(j%2===0||m===count)label(m,xx,261,color,14)
    }
    // Long flushes switch to a compressed axis instead of drawing off-canvas.
    if(bad&&count>8){
     rect(34,202,730,76,ink,8)
     label('0',66,260,R,15);label(count,724,260,C,15)
     label('中间刻度省略',400,261,M,14)
     beam(725,230,66,230,1-chi,R)
    }else{
     const start=bad?count:Math.max(first,count-1)
     const pos=bad?count*chi:mix(start,count,ease(progress*1.48))
     beam(x(start),230,x(bad?0:count),230,progress*1.48,c,-12)
     const r=less?6:3+3*spring(progress*3)
     glow(x(pos),230,32,c,.6);rect(x(pos)-r,230-r,2*r,2*r,W,r)
    }
   }
   card(133,333,230,'有效指数','−126',B)
   card(398,333,266,'数值  /  近似',bad&&chi===0?'0':(count*2**-149).toExponential(7),c)
   card(665,333,235,bad?'强制冲零后':'编码间距',bad?'0x00000000':'2⁻¹⁴⁹',c)
   return [bad?'FTZ 示意把本可表示的微小结果写成零，丢掉了非零信息。':
    !count?'E 和 F 都为零时编码为正零。':
    exp?'0x00800000 的隐含位是 1。若没有非规格化数，零与它之间会留下空档。':
    count===N-1?'最大非规格化比最小规格化恰好少一个 2⁻¹⁴⁹，边界间距没有突变。':
    count===1?'最小非零小数位权为 2⁻²³，乘上 2⁻¹²⁶，得到最小正数 2⁻¹⁴⁹。':
    'E = 0 时去掉隐含的 1，指数仍取 −126。F 每增加 1，数值增加 2⁻¹⁴⁹。',bad]
  })

 const modes=['最近，平局取偶','向零','向正无穷','向负无穷']
 // Work in local ulps. Every example is exactly representable before
 // rounding, so the reference comparison does not introduce extra ties.
 function roundTo(x,mode){
  const a=Math.floor(x),d=x-a
  if(mode===1)return Math.trunc(x)
  if(mode===2)return Math.ceil(x)
  if(mode===3)return a
  if(d===.5)return mode===4||a%2!==0?a+1:a
  return d<.5?a:a+1
 }
 install('co_float_rounding',menu('mode','舍入模式',modes)+slider('x','数值（格）',-8,8,.25)+
  button('even','最近偶数')+button('fault','中点一律往大取',true),
  {x:2.5,mode:0,fault:false},(o,id)=>{
   if(id==='even')o.mode=0
   if(id==='fault'){o.mode=0;o.x=2.5}
   if(id!=='x')o.fault=id==='fault'
  },({n,u,z,t,lab,less,rect,label,glass,glow,focus,beam,ripple,ring,ease,mix,clamp,C,B,Y,R,W,L,M},o)=>{
   const x=lab?o.x:[2.5,3.5,-2.5,-2.5,-2.5,2.5][n]
   const mode=lab?o.fault?4:o.mode:[0,0,1,2,3,0][n]
   const result=roundTo(x,mode),a=Math.floor(x),b=a+1,bad=mode===4
   const tone=bad?R:mode?Y:C,p=lab?clamp(z/1.62):u
   label('局部舍入   /   相邻间距 = 1',21,26,W,18,'left')
   label(bad?'故障   ·   中点总往大取':modes[mode],778,26,tone,18,'right')
   const X=v=>232+336*(v-a)
   glass(17,55,765,121,tone,.61)
   rect(67,116,668,2,L,1)
   for(let j=0;j<=4;j++){
    const v=a+j*.25,xx=X(v)
    rect(xx-1,j%4?109:102,2,j%4?14:27,j%4?M:W,1)
    if(j===0||j===4)label(v+' · '+(v%2?'奇':'偶'),xx,151,v===result?tone:M,15)
   }
   label(x+' → '+result,398,76,W,18)
   if(x!==result)beam(X(x),116,X(result),116,p*1.36,tone,-20)
   ring(X(x),116,6,M,2)
   const xx=mix(X(x),X(result),ease(p*1.36))
   glow(xx,116,26,tone,.62);rect(xx-5,111,10,10,tone,5)
   label('误差 '+(result>x?'+':'')+Number((result-x).toFixed(2)),666,84,tone,15)
   const rows=bad?[0,1,2,3,4]:[0,1,2,3]
   label('正中点样本',92,201,M,15)
   const values=Array.from({length:8},(_,i)=>i+.5)
   values.forEach((v,j)=>label(v,203+50*j,201,M,14))
   label('和 / 总误差',674,201,M,15)
   rows.forEach((m,i)=>{
    const ys=bad?230+i*32:233+i*40
    const chosen=m===mode,col=chosen?tone:M
    if(chosen)rect(20,ys-14,758,29,col+'26',6)
    label(m===4?'错误规则':modes[m],92,ys,col,15)
    const all=values.map(v=>roundTo(v,m)),sum=all.reduce((v,b)=>v+b,0)
    all.forEach((v,j)=>{
     const xc=203+50*j
     label(v,xc,ys,chosen?W:M,16)
     if(chosen)ripple(xc,ys,col,(p-j*.09)*3.7)
    })
    label(sum+'   /   '+(sum>32?'+':'')+(sum-32),674,ys,col,16)
   })
   return [bad?'中点总往大取，八个样本各多半格，合计比原和 32 多了 4。':
    !lab&&n===5?'这组中点的两类平局一样多，取偶后总和仍为 32。其他分布未必抵消。':
    mode===0?x-a===.5?'两边一样近时，保留最低位为零的结果。这里用偶数刻度表示。':
     '总是先比较距离，只有正中点才需要平局规则。':
     ['','向零舍去小数部分，负数会走向数轴右侧。','向正无穷选择不小于输入的最小刻度。','向负无穷选择不大于输入的最大刻度。'][mode],bad]
  })
})()


;(()=>{
 const mint='#76ebba',ink='#07192b'
 const button=(key,title,fault=false)=>'<button type="button" data-do="'+key+'" class="'+(fault?'nFault':'')+'">'+title+'</button>'

 const menu=(key,title,list)=>'<label>'+title+' <select data-val="'+key+'">'+list.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select></label>'
 const hex=(v,w=8)=>'0x'+(v>>>0).toString(16).toUpperCase().padStart(w,'0')
 function install(name,html,initial,action,render,tap){
  function factory(root,k){
   const fields=[...root.querySelectorAll('[data-val]')],keys=[...root.querySelectorAll('[data-do]')]
   let state
   function sync(){
    for(const f of fields){
     f.value=state[f.dataset.val]
     if(f.type==='range')f.nextElementSibling.value=f.value
    }
    for(const b of keys)b.setAttribute('aria-pressed',String(!!state[b.dataset.do]))
   }
   function reset(){state={...initial};sync()}
   function bind(cue){
    function set(id){action(state,id);sync();cue(0)}
    for(const b of keys)b.onclick=()=>set(b.dataset.do)
    for(const f of fields){
     f.oninput=()=>{if(f.value!==''&&f.validity.valid){state[f.dataset.val]=+f.value;set(f.dataset.val)}}
     f.onchange=sync
    }
    if(tap){
     const canvas=root.querySelector('canvas')
     canvas.style.cursor='pointer'
     canvas.onclick=e=>{
      const r=canvas.getBoundingClientRect()
      const index=tap((e.clientX-r.left)*800/r.width,(e.clientY-r.top)*440/r.height)
      if(index<0)return
      if(root.querySelector('.labDeck').hidden)root.querySelector('[data-mode=lab]').click()
      state.index=index;set('index')
     }
    }
   }
   const {bg,label,rect,glass,focus,path,ripple,glow,shakeAt,C,Y,R,M,W,L}=k
   function card(x,y,w,a,b,c){
    glass(x-w/2,y-33,w,66,c,.65)
    label(a,x,y-12,M,15);label(b,x,y+13,c,18)
   }
   function beam(x,y,X,Z,p,c,bend=0){path(x,y,X,Z,c,p,bend);ripple(X,Z,c,(p-.98)*2.5)}
   function draw(t,lab,less){
    const z=lab?t:t/3,n=Math.min(5,Math.floor(z)),u=z-n
    bg(400,191,C)
    const [msg,bad]=render({...k,card,beam,t,lab,less,n,u,z},lab?state:initial)
    if(bad&&!less){
     const x=800*k.ease(t%1.65/1.65)
     glow(x,159,146,R,.29);rect(x,0,2,380,R+'69',0)
    }
    glass(17,382,766,45,bad?R:C,.62)
    label(msg,400,405,bad?R:W,16)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1,2,3,4,5,6]}
  }
  factory.controls=()=>html
  NightLab.register(name,factory)
 }

 // ABI names refer to the same 32 architectural registers as x0..x31.
 const abi='zero ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6'.split(' ')
 const group=j=>j<=4?j:abi[j][0]==='t'?5:abi[j][0]==='s'?6:7
 const X=j=>64+96*(j%8),H=j=>81+58*Math.floor(j/8)
 install('co_riscv_32regs',menu('index','寄存器',abi.map((s,i)=>'x'+i+' / '+s))+
  button('save','按约定保存')+button('fault','跨调用依赖 t0',true),
  {index:0,fault:false},(o,id)=>{
   o.fault=id==='fault'
   if(id==='save'||id==='fault')o.index=5
  },({lab,n,z,u,g,less,rect,glass,label,beam,glow,focus,ripple,spring,ease,clamp,C,B,M,Y,R,W,L},o)=>{
   const index=lab?o.index:[0,1,2,10,5,8][n],name=abi[index],type=group(index)
   const p=lab?z/6:u,changed=p>.34,returned=p>.73,bad=o.fault&&returned
   const colors=[M,B,Y,'#c4a7ff','#c4a7ff','#ffab8b',mint,C],tone=bad?R:colors[type]
   const assigned=['常量零','返回地址','栈指针','全局指针','线程指针','临时寄存器','被调者保存',index<12?'参数 / 返回值':'参数寄存器']
   label('RV32   /   32 × 32 bit',21,26,W,20,'left')
   label('x'+index+' = '+name+(index===8?' / fp':'')+'    '+assigned[type],779,26,tone,18,'right')
   for(let j=0;j<32;j++){
    const x=X(j),y=H(j),selected=j===index,col=selected?tone:colors[group(j)]
    const size=selected&&!less?.9+.1*spring(p*3.6):1
    g.save();g.translate(x,y);g.scale(size,size)
    rect(-43,-25,86,50,col+(group(j)===type?'3c':'17'),8)
    rect(-42,-19,3,38,col,1.5)
    label('x'+j,0,-10,M,13);label(j===8?'s0/fp':abi[j],0,10,selected?W:col,17)
    g.restore()
    if(selected){glow(x,y,30,col,.33);focus(x,y,91,55,.9,tone)}
   }
   const role=['写 42','jal @ 0x1000','建立 16 B 帧','全局数据寻址','线程局部数据','跨调用使用','借用后恢复','传入参数']
   let from=['42','0x1000','0x8000','gp','tp','7','7','7'][type]
   let to=['0','0x1004','0x7FF0','保持不变','保持不变',returned&&!o.fault?'7':'99',returned?'7':'99',index<12?'42':'可被改写'][type]
   const event=type===5?o.fault?'调用者没保存':returned?'调用者恢复':'调用前已保存':type===6?returned?'被调者恢复':'被调者临时借用':role[type]
   glass(18,294,764,75,tone,.61)
   label(event,141,331,tone,17)
   label(from,315,332,W,18)
   beam(360,332,492,332,p*2.8,tone,0)
   label(changed?'→  '+name+' = '+to:'等待写入',627,332,changed?tone:M,18)
   if(returned&&(type===5||type===6))ripple(637,330,tone,(p-.73)*3)
   return [bad?'示例子函数把 t0 改成 99。约定允许这样做，没保存的旧值 7 已丢失。':
    ['x0 的读值固定为零，写入的结果被丢弃。其他寄存器的角色由 ABI 约定。',
     '本例是 32 位 jal，ra 收到当前 PC 加 4。再次调用可能覆盖这份返回地址。',
     '分配栈帧时 sp 向低地址移动，函数返回前必须恢复原来的 sp。',
     'gp 为全局寻址保留。普通函数不应把它当作临时寄存器。',
     'tp 用于线程相关数据。普通函数不应任意改写它。',
     't0 到 t6 都可被调用破坏，仍需旧值时由调用者保存并恢复。',
     's0 到 s11 若被借用，返回前应由被调者还原。s0 还可作帧指针。',
     'a0 到 a7 传递参数，a0 和 a1 还用于返回值。调用者不能假设旧值保留。'][type],bad]
  },(x,y)=>abi.findIndex((_,i)=>Math.abs(x-X(i))<44&&Math.abs(y-H(i))<26))

 const constants={lo:-2048,hi:2047,wide:2048,neg:-2049}
 const field='<label>有符号常量 <input data-val="value" type="number" min="-2147483648" max="2147483647" step="1"></label>'
 install('co_imm_vs_reg',field+button('lo','−2048')+button('hi','+2047')+button('wide','+2048')+
  button('neg','−2049')+button('repair','正确编码')+button('bad','强截低 12 位',true),
  {value:2048,bad:false},(o,id)=>{
   if(id in constants)o.value=constants[id]
   o.bad=id==='bad'
   if(o.bad&&o.value>=-2048&&o.value<=2047)o.value=2048
  },({n,u,z,t,lab,less,rect,label,glass,beam,focus,ripple,glow,card,shakeAt,C,Y,R,M,W,L,B},o)=>{
   const target=lab?o.value:[10,10,-2048,2047,2048,2048][n]
   const low=(target<<20)>>20,upper=(target-low)/4096,wide=target!==low
   const bad=lab?o.bad:n===4,reg=!lab&&!n,split=wide&&!bad
   const tone=bad?R:split?Y:C,p=lab?z/6:u
   label('RV32I   /   '+(reg?'寄存器 add':split?'构造常数后 add':'立即数 addi'),20,27,W,19,'left')
   label('a0 = 100     常量 '+target,778,27,tone,18,'right')
   const signed=low<0?'符号扩展填 1':'符号扩展填 0'
   const bin=(low&4095).toString(2).padStart(12,'0')
   if(!reg){
    for(let j=0;j<12;j++){
     const x=24+j*37,color=j===0?Y:tone
     rect(x,63,31,45,bin[j]==='1'?color:L,5)
     label(bin[j],x+16,86,bin[j]==='1'?ink:color,19)
    }
    label('imm[11:0]    /    '+signed,243,131,M,15)
    card(636,97,275,'低 12 位按补码解释',hex(low&4095,3)+'  =  '+low,tone)
   }else{
    card(137,97,228,'rs1  /  a0','100',C)
    card(398,97,223,'rs2  /  t0','10',Y)
    card(659,97,232,'rd  /  a1','110',mint)
   }
   glass(18,161,458,205,B,.56)
   const ops=split?['lui  t0, '+hex(upper&0xfffff,5),'addi t0, t0, '+low,'add  a1, a0, t0']:
    reg?['add a1, a0, t0','100 + 10 = 110','t0 先前已经装好']:
    [bad?'addi a1, a0, '+target+'  ×':'addi a1, a0, '+target,
     bad?'若丢弃高位，会误算为':'合法范围  [−2048, 2047]',
     bad?'addi a1, a0, '+low:'十二位有符号常数']
   const row=Math.min(2,Math.floor(p*3.7))
   for(let i=0;i<3;i++){
    const y=199+60*i
    if(i===row)rect(32,y-20,428,40,tone+'2b',6)
    label(ops[i],52,y,i===row?tone:W,17,'left')
   }
   const sum=(100+(bad?low:target))|0
   card(639,205,282,split?'高位 × 4096（按 RV32）':'预期 a1',split?String((upper*4096)|0):String((100+target)|0),B)
   card(639,315,282,bad?'错误截断的假想结果':'最终 a1  /  RV32',String(sum),tone)
   beam(639,239,639,281,p*2.2,tone)
   if(bad)focus(638,315,295,79,.83,R)
   return [bad?'汇编器应拒绝越界立即数。演示中的强截会改写常量含义，无法替代拆分。':
    reg?'add 从两个寄存器取数。第二个加数已在 t0 中。':
    split?'先取带符号的低 12 位，高位按剩余量计算。最后用 add 加上 a0。':
    target<0?'立即数字段最高位为 1，符号扩展后按负数相加，最小能表示 −2048。':
    'addi 直接使用有符号 12 位常量，最大正值为 2047。',bad]
  })
})()


;(()=>{
 const mint='#76ebba',ink='#07192b'
 const button=(key,title,fault=false)=>'<button type="button" data-do="'+key+'" class="'+(fault?'nFault':'')+'">'+title+'</button>'
 const slider=(key,title,min,max,step=1)=>'<label>'+title+' <input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-val="'+key+'"><output></output></label>'
 const menu=(key,title,list)=>'<label>'+title+' <select data-val="'+key+'">'+list.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')+'</select></label>'
 const hex=(v,w=8)=>'0x'+(v>>>0).toString(16).toUpperCase().padStart(w,'0')
 function install(name,html,initial,action,render){
  function factory(root,k){
   const fields=[...root.querySelectorAll('[data-val]')],keys=[...root.querySelectorAll('[data-do]')]
   let state
   function sync(){
    for(const f of fields){
     f.value=state[f.dataset.val]
     if(f.type==='range')f.nextElementSibling.value=f.value
    }
    for(const b of keys)b.setAttribute('aria-pressed',String(!!state[b.dataset.do]))
   }
   function reset(){state={...initial};sync()}
   function bind(cue){
    function set(id){action(state,id);sync();cue(0)}
    for(const b of keys)b.onclick=()=>set(b.dataset.do)
    for(const f of fields)f.oninput=()=>{state[f.dataset.val]=+f.value;set(f.dataset.val)}
   }
   const {bg,label,rect,glass,focus,path,ripple,glow,shakeAt,C,Y,R,M,W,L}=k
   function card(x,y,w,a,b,c){
    glass(x-w/2,y-33,w,66,c,.65)
    label(a,x,y-12,M,15);label(b,x,y+13,c,18)
   }
   function beam(x,y,X,Z,p,c,bend=0){path(x,y,X,Z,c,p,bend);ripple(X,Z,c,(p-.98)*2.5)}
   function draw(t,lab,less){
    const z=lab?t:t/3,n=Math.min(5,Math.floor(z)),u=z-n
    bg(400,191,C)
    const [msg,bad]=render({...k,card,beam,t,lab,less,n,u,z},lab?state:initial)
    if(bad&&!less){
     const x=800*k.ease(t%1.65/1.65)
     glow(x,159,146,R,.29);rect(x,0,2,380,R+'69',0)
    }
    glass(17,382,766,45,bad?R:C,.62)
    label(msg,400,405,bad?R:W,16)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,start:()=>0,duration:()=>6,marks:()=>[0,1,2,3,4,5,6]}
  }
  factory.controls=()=>html
  NightLab.register(name,factory)
 }

 // One aligned 32-bit transfer per transaction in this example. This is
 // not a guarantee about the bus, latency, or the handling of traps.
 const bytes=[0xFE,0xCA,0xBA,0xB0,0x11,0x22,0x33,0x44]
 const h=b=>hex(b,2).slice(2)
 install('co_word_align',slider('offset','字节偏移',0,4)+button('aligned','对齐读取')+
  button('split','允许拆分')+button('strict','严格对齐异常',true),
  {offset:2,strict:false},(o,id)=>{
   if(id==='aligned')o.offset=0
   if(id==='strict'&&o.offset%4===0)o.offset=2
   if(id!=='offset')o.strict=id==='strict'
  },({n,u,z,lab,t,rect,label,beam,focus,glow,glass,ripple,shakeAt,C,B,Y,R,W,M,L},o)=>{
   const offset=lab?o.offset:n<2?0:2,addr=0x100+offset
   const off=offset%4,split=off!==0,bad=split&&(lab?o.strict:n===5)
   const tone=bad?R:split?Y:C
   const result=bytes.slice(offset,offset+4).reduce((s,b,j)=>s|(b<<(8*j)),0)>>>0
   const p=lab?z*.52:bad?-1:split?z-3:z-1
   const X=i=>67+93*i+(i>=4?14:0),D=i=>256+96*i
   label('lw   /   '+hex(addr,3)+'   mod 4 = '+off,20,27,W,19,'left')
   label(bad?'未对齐   ·   触发异常':split?'示意   ·   两次对齐读':'示意   ·   一次对齐读',778,27,tone,17,'right')
   for(let w=0;w<2;w++){
    const x=206+w*386,base=hex(0x100+4*w,3)
    glass(x-187,56,374,116,w?Y:C,.67)
    label('对齐字   '+base,x,77,w?Y:C,16)
    if(!bad&&p>=0&&(split?(w===0?p<1:p>=1):w===offset/4))focus(x,114,379,126,.73,w?Y:C)
   }
   for(let j=0;j<8;j++){
    const x=X(j),on=j>=offset&&j<offset+4,c=bad?R:j<4?C:Y
    rect(x-38,96,76,44,on?c:L,6)
    label(h(bytes[j]),x,118,on?ink:M,20)
    label(hex(0x100+j,3),x,154,on?W:M,14)
   }
   if(split)rect(398,66,3,124,tone,1)
   label('低地址',80,268,M,15);label('高地址',721,268,M,15)
   for(let i=0;i<4;i++){
    const j=offset+i,x=X(j),xx=D(i)
    const second=split&&j>=4,part=p-(second?1:0),c=j<4?C:Y
    const arrived=part>=.65&&!bad
    if(!bad)beam(x,175,xx,240,part/.65,c)
    else{
     beam(x,175,xx,213,u*2,R)
     rect(xx-43,215,86,4,R,2)
    }
    rect(xx-40,245,80,47,arrived?c+'40':L,7)
    label(arrived?h(bytes[j]):bad?'×':'·',xx,267,bad?R:arrived?c:M,20)
    label('bits '+(i*8+7)+':'+(i*8),xx,308,M,13)
   }
   const done=!bad&&p>=(split?1.65:.65)
   const line=bad?'本环境拒绝未对齐 lw   /   无结果写回':
    done?'小端组装   →   '+hex(result):p<0?'所选字节范围   '+hex(addr,3)+' ~ '+hex(addr+3,3):
    split&&p>=1?'第 2 次读取   ·   取次字前 '+off+' 字节':'第 1 次读取   ·   取 '+(4-off)+' 字节'
   label(line,400+(bad?shakeAt(u):0),349,tone,19)
   return [bad?'严格对齐环境可以对未对齐访问报异常。指令集没有承诺两次读取一定成功。':
    !split?'地址最低两位为 00。四个连续字节都在同一个对齐字内。':
    p<0?'选区横跨字边界。这里假设环境允许拆成两次四字节读取。':
    p<1?'先读取包含起始地址的对齐字，只保留请求范围内的后半部分。':
    '再取下一字的开头，按小端拼接。两次传送是示意，实际代价取决于实现。',bad]
  })

 const examples=['CAT','61C','Hi','RV32','']
 install('co_strcpy_asm',menu('sample','源字符串',examples.map(s=>s||'空串'))+
  button('copy','完整复制')+button('skip','漏拷终止零',true)+button('short','目标少一字节',true),
  {sample:0,skip:false,short:false},(o,id)=>{
   o.skip=id==='skip';o.short=id==='short'
   if(o.short&&o.sample===4)o.sample=0
  },({lab,n,t,z,u,rect,label,glass,glow,focus,beam,ripple,shakeAt,ease,clamp,mix,C,B,M,W,L,R,Y},o)=>{
   const text=examples[o.sample],data=[...text,'\0']
   const timeline=lab?(z-1)*data.length/4:z-1
   const init=z<1,done=z>=5,i=Math.max(0,Math.min(data.length-1,Math.floor(timeline)))
   const last=i===text.length,p=init?0:done?1:timeline-i
   const storeAt=o.skip?.51:.27,exitAt=o.skip?.27:.55
   const failed=o.short&&last&&p>=storeAt
   const omitted=o.skip&&last&&p>=exitAt
   const bad=failed||omitted,c=bad?R:last?Y:C
   const written=!init&&p>=storeAt&&!bad
   const dstIndex=i+Number(!last&&p>=.83),srcIndex=i+Number(!last&&p>=.7)
   const read=!init&&p>.15
   const ops=['copy:   mv t0,a0','again:  lbu t1,0(a1)','        sb t1,0(t0)','        beq t1,zero,finish','        addi a1,a1,1','        addi t0,t0,1','        j again','finish: ret']
   if(o.skip)[ops[2],ops[3]]=[ops[3],ops[2]]
   const pc=failed?2:done?7:init?0:last&&p>=exitAt?o.skip?2:3:
    p<.27?1:p<(o.skip?.51:.55)?2:p<.7?3:p<.83?4:p<.92?5:6
   const detail=failed?'*d = ch;  /* 越界 */':done?'return dst;':init?'d = dst;  s = src;':
    p<.27?'ch = *s;':last&&p>=exitAt?'if (!ch) break;':
    p<(o.skip?.51:.55)?o.skip?'if (!ch) break;':'*d = ch;':
    p<.7?o.skip?'*d = ch;':'if (!ch) break;':p<.83?'++s;':p<.92?'++d;':'continue;'
   label('strcpy   /   C 与 RV32I',21,27,W,19,'left')
   label('C    '+detail,778,27,c,17,'right')
   glass(16,55,318,309,B,.55)
   for(let j=0;j<ops.length;j++){
    const y=80+37*j
    if(pc===j){rect(26,y-15,298,30,c+'29',5);glow(28,y,17,c,.42)}
    label(ops[j],39,y,pc===j?c:M,16,'left')
   }
   const X=j=>400+82*j,char=j=>j===text.length?'\\0':text[j]
   const s=hex(0x100+srcIndex,3),d=hex(0x200+dstIndex,3)
   label('源   a1 = '+s,364,71,B,16,'left')
   label('目标   t0 = '+(init&&u<.42?'…':d),364,311,mint,16,'left')
   for(let j=0;j<data.length;j++){
    const x=X(j),outside=o.short&&j===text.length,wrote=j<i||j===i&&written
    const tone=j===text.length?Y:C,selected=!init&&j===i
    rect(x-32,93,64,47,selected?tone:L,7)
    label(char(j),x,117,selected?ink:W,20)
    rect(x-32,236,64,47,outside?R+'33':wrote?tone+'38':L,7)
    label(outside?'越界':wrote?char(j):'?',x,260,outside||omitted&&selected?R:wrote?tone:M,18)
    if(outside)rect(x-37,232,3,54,R,1)
    if(selected){
     beam(x,141,x,168,p/.15,tone)
     if(p>=storeAt&&!omitted)beam(x,210,x,235,(p-storeAt)/.19,failed?R:tone)
     if(written)ripple(x,259,tone,(p-storeAt-.12)*3.6)
    }
   }
   if(!init){
    const x=X(i)
    rect(x-41,169,82,40,c+'31',6)
    label(read?hex(data[i].charCodeAt(0),2):'…',x,189,c,17)
    label('t1',x>=656?x-62:x+62,189,M,15)
   }
   const result=failed?'终止字节越界   /   UB':omitted?'未写入终止零':
    done?'ret    a0 = 0x200':last&&p>=exitAt?'t1 为 0，跳到 finish':'a0 保留首地址 0x200'
   label(result,562+(bad?shakeAt(p-.3):0),349,c,17)
   return [failed?'目标必须能容下 strlen(src) + 1 字节。写终止零时越过数组边界。':
    omitted?'把 beq 提前到 sb 之前会漏写终止零，目标不能保证构成合法 C 字符串。':
    init?'把目标首指针留在 a0 作为返回值，用 t0 移动目标游标。':
    done?'ret 后调用者从 a0 拿到原目标首地址，目标串包含末尾的零字节。':
    last?'零也要先经 sb 写入，随后 beq 才结束循环，两个游标不再推进。':
    'lbu 将源字节零扩展到 t1，sb 写入其低八位。非零时两侧各前进一字节。',bad]
  })
})()

