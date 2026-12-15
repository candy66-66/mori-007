// CO 19-20 · Circuits use the reader's playhead. Lab mutations happen only on input.
const bits = (x,n) => (x>>>0).toString(2).padStart(n,'0').slice(-n)
const word = x => '0x'+(x>>>0).toString(16).padStart(8,'0').toUpperCase()
const menu = (key,title,labels) =>
  '<label>'+title+' <select data-field="'+key+'">'+labels.map((s,i)=>
    '<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
const number = (key,title,min,max) =>
  '<label>'+title+' <input type="number" data-field="'+key+'" min="'+min+'" max="'+max+'" required></label>'

function reel({html,fault,init,change,render,seconds=7.2}) {
  function factory(root,k) {
    const {C,M,W,rect,label,glass,focus,clamp}=k
    const controls=[...root.querySelectorAll('[data-field]')]
    const fail=root.querySelector('.nFault')
    const start=init()
    let o
    function sync(active) {
      for(const e of controls) {
        const key=e.dataset.field
        if(o.width!=null && e.type==='number') {
          e.min=-(2**(o.width?7:3))
          e.max=2**(o.width?8:4)-1
        }
        if(e!==active) e.value=o[key]
      }
      fail.setAttribute('aria-pressed',String(!!o.bad))
      fail.textContent=o.bad?'恢复实验':fault
    }
    function reset(){o=init();sync()}
    function bind(cue,clock) {
      for(const e of controls) {
        e.oninput=()=>{
          if(e.value===''||!e.validity.valid) return
          const key=e.dataset.field
          change?.(o,key,+e.value,clock()*6/seconds)
          o[key]=+e.value
          o.bad=false
          sync(e)
          cue(0)
        }
        if(e.type==='number') e.onchange=()=>{if(!e.validity.valid) e.reportValidity();sync()}
      }
      fail.onclick=()=>{o.bad=!o.bad;sync();cue(0)}
    }
    function box(x,y,w,h,title,value,c=C,sz=17) {
      glass(x-w/2,y-h/2,w,h,c,.8,9)
      label(title,x,y-h*.19,c,15)
      label(value,x,y+h*.19,W,sz)
    }
    function flag(s,x,y,w,c=C,size=16) {
      rect(x-w/2,y-15,w,30,c+'22',7)
      label(s,x,y,c,size)
    }
    function spot(x,y,w,h,c,u) {
      focus(x,y,w,h,Math.sin(Math.PI*clamp(u)),c)
    }
    const kit={...k,box,flag,spot}
    function draw(t,lab,less) {
      const p=6*clamp(t/(lab?seconds:18))
      const state=lab?o:start
      const [note,c=C,detail]=render(kit,p,state,lab,less)
      if(state.bad)k.alarm(t)
      rect(17,385,766,43,'#0b1e32')
      rect(17,395,4,23,c,2)
      label(note,400,407,c,16)
      return detail||note
    }
    reset()
    return {draw,bind,take:reset,reset,duration:()=>seconds,start:()=>0,
      marks:()=>Array.from({length:7},(_,i)=>i*seconds/6)}
  }
  return Object.assign(factory,{controls:()=>html+'<button class="nFault">'+fault+'</button>'})
}

const names=['ADD','SUB','AND','OR','XOR','SLT']
function calculate(n,a,b,op) {
  const m=(1<<n)-1, sub=+(op===1||op===5)
  a&=m;b&=m
  const input=b^(sub?m:0)
  const carry=[sub]
  let sum=0
  for(let i=0;i<n;i++) {
    const total=((a>>i)&1)+((input>>i)&1)+carry[i]
    carry.push(total>>1)
    sum|=(total&1)<<i
  }
  const v=carry[n]^carry[n-1]
  const r=[sum,sum,a&b,a|b,a^b,(sum>>(n-1))^v][op]
  return {a,b,sub,input,carry,v,sum,r}
}

NightLab.register('co_adder_alu',reel({
  html:menu('op','运算',names)+menu('width','位宽',['4 位','8 位'])+
       number('a','A',-8,15)+number('b','B',-8,15),
  fault:'破坏 · 四位计算 7 + 2',
  init:()=>({a:11,b:1,width:0,op:0}),
  change(o,key,value) {
    if(key==='width'&&!value){o.a&=15;o.b&=15}
  },
  render(k,p,o) {
    const {C,Y,B,R,M,W,L,bg,label,rect,path,glass,flag,glow,ripple,spot}=k
    const n=o.bad?4:o.width?8:4, op=o.bad?0:o.op
    const {a,b,sub,input,carry,v,sum,r}=calculate(n,o.bad?7:o.a,o.bad?2:o.b,op)
    const signed=x=>(x<<(32-n))>>(32-n)
    const logic=op>=2&&op<=4, c=!logic&&v?R:C
    const progress=(p-2)*n/3.5
    const step=648/n, X=i=>735-(i+.5)*step
    const ready=p>=5.5
    bg(X(k.clamp(progress/n)*(n-1)),180,c)
    label(n+' 位  /  '+names[op],24,30,W,20,'left')
    flag('A  '+bits(a,n),265,30,165,C)
    flag('B  '+bits(b,n),452,30,165,B)
    flag(logic?'按位独立':('Sub = '+sub+'   C₀ = '+sub),669,30,218,logic?M:Y)
    glass(17,60,766,224,M,.38)
    for(const [title,y] of [['A',86],['B',115],['B′',146],['结果',258]])label(title,50,y,M,16)
    for(let i=0;i<n;i++) {
      const x=X(i), width=Math.min(99,step-22)
      const u=logic?(p-2)/1.8:progress-i
      const active=u>=0 && u<1, done=u>=.7
      const hi=active?Y:done?C:M
      const bit=(num)=>(num>>>i)&1
      label(bit(a),x,86,C,19)
      label(bit(b),x,115,B,19)
      if(!logic) {
        path(x,124,x,134,sub?Y:B,(p-1)*1.6)
        label(p>=1?bit(input):'·',x,146,sub?Y:B,19)
      } else label('—',x,146,M,15)
      path(x,159,x,178,hi,logic?u:(p-1.55)*2.5)
      if(active)glow(x,202,width,C,.26)
      glass(x-width/2,178,width,46,hi,active?1:.35,8)
      label(logic?names[op]:'FA '+i,x,201,hi,16)
      path(x,225,x,246,hi,(u-.2)*1.9)
      label(done?bit(logic?r:sum):'·',x,258,done?W:M,20)
      if(!logic) {
        const cx=x+step/2
        path(cx,201,x+width/2,201,hi,u*2.4)
        path(x-width/2,201,x-step/2,201,hi,(u-.3)*2)
        const show=i===0||u>=-.24
        label(show?carry[i]:'·',cx,184,show?Y:M,16)
        if(i===n-1)label(done?carry[n]:'·',x-step/2,184,c,16)
        if(active)spot(x,200,width+10,62,Y,u)
      }
      if(done)ripple(x,258,C,(u-.7)*2)
    }
    if(logic) flag('各位无需等待进位',161,331,272,B)
    else {
      flag('C'+(n-1)+' = '+(ready?carry[n-1]:'·'),75,331,110,Y)
      label('⊕',147,331,M,18)
      flag('C'+n+' = '+(ready?carry[n]:'·'),219,331,110,Y)
      label('=',289,331,M)
      flag('V = '+(ready?v:'·'),348,331,90,ready?c:M)
    }
    glass(414,297,365,70,c,.8)
    label('ALUSel   /   '+names[op],596,316,M,15)
    label(ready||logic&&p>=3.3?bits(r,n)+'   ·   补码 '+signed(r):'等待输出',596,344,c,19)
    if(op===5)return ['SLT 先做减法，差的符号位与 V 异或，只有结果最低位可能置 1。',c]
    if(logic)return ['各列独立计算 '+names[op]+'，进位线没有参与所选结果。',C]
    if(ready) {
      const math=signed(a)+(sub?-signed(b):signed(b))
      return ['数学结果 '+math+'   /   '+(v?'补码溢出，截断后为 '+signed(r):'可用 '+n+' 位补码表示')+'   ·   无符号结果 '+r,c]
    }
    if(p<2)return [sub?'B 每位异或 1，C₀ 同时置 1。':'B 每位异或 0，保持原样。最低入口为 0。',Y]
    const i=Math.min(n-1,Math.floor(progress))
    return ['第 '+i+' 位   /   '+((a>>i)&1)+' + '+((input>>i)&1)+' + '+carry[i]+'   →   和 '+((sum>>i)&1)+'   进位 '+carry[i+1],C]
  }
}))

const bank=()=>Array.from({length:32},(_,i)=>i===0?0:i===5?9:i===6?33:i*3+1)
NightLab.register('co_regfile_ports',reel({
  html:number('r1','rs1',0,31)+number('r2','rs2',0,31)+number('rd','rd',0,31)+
    number('w','DataW',-2147483648,2147483647)+menu('enable','RegWEn',['0 禁写','1 可写']),
  fault:'破坏 · 写入 x0',
  init:()=>({r1:5,r2:6,rd:5,w:42,enable:1,values:bank()}),
  change(o,key,value,phase) {
    // Latch the previous transaction only if its sampled edge was reached.
    if(phase>=4 && !o.bad && o.enable && o.rd!==0) o.values[o.rd]=o.w
  },
  render(k,p,o,lab) {
    const {C,B,Y,M,W,R,L,rect,label,bg,glass,path,chip,flag,box,ripple,spot,clamp}=k
    const rd=o.bad?0:o.rd, write=rd!==0&&o.enable, edge=p>=4
    const tone=o.bad||!rd?R:write?Y:M
    const data=j=>j===rd&&edge&&write?o.w:o.values[j]
    const x=j=>267+(j%4)*88, y=j=>86+Math.floor(j/4)*28
    bg(401,y(rd),tone)
    label('RegFile    /    32 × 32 bit',21,28,W,19,'left')
    flag('RegWEn  '+o.enable,540,28,153,o.enable?Y:M)
    flag('rd  x'+rd,701,28,140,tone)
    glass(218,58,362,259,M)
    box(97,125,158,75,'DataW',word(o.w),tone,16)
    box(97,235,158,85,'写入许可',!rd?'x0 恒为零':write?'选中 x'+rd:'关闭',tone,17)
    path(97,162,97,192,tone,(p-2)*1.5)
    path(176,235,x(rd)-40,y(rd),tone,(p-3)*1.25,14)
    for(let port=0;port<2;port++) {
      const id=port?o.r2:o.r1, row=port?239:125, c=port?B:C
      path(x(id)+40,y(id),614,row,c,lab?p*2.5:(p-.6)*1.4,port?14:-14)
      box(697,row,164,87,'rs'+(port+1)+' = x'+id,lab||p>=1?word(data(id)):'···',c,17)
      if(write&&edge&&id===rd)ripple(697,row,c,p-4)
    }
    for(let j=0;j<32;j++) {
      const xx=x(j), yy=y(j)
      const col=j===rd?tone:j===o.r1?C:j===o.r2?B:M
      rect(xx-41,yy-12,82,24,col===M?L:col+'30',5)
      label('x'+j,xx-35,yy,col,14,'left')
      label(String(data(j)).length<=5?data(j):'…'+word(data(j)).slice(-3),xx+34,yy,W,14,'right')
    }
    if(edge&&write)ripple(x(rd),y(rd),Y,p-4)
    spot(x(rd),y(rd),90,31,tone,p-3)
    label('CLK',45,348,M,16)
    path(75,359,519,359,Y)
    path(519,359,519,333,Y,(p-3.95)*6)
    path(519,333,741,333,Y)
    const scan=75+111*p
    rect(scan-1,322,2,51,tone,1)
    label('上升沿',476,338,Y,15)
    if(!rd)return ['x0 的读出线恒为零，写到 x0 不会改动任何寄存器。',R]
    if(!write)return ['RegWEn = 0   /   上升沿到达也保留所有原值。',M]
    if(!edge)return ['组合读口经过访问延迟就能读数。目标 x'+rd+' 仍然保存 '+word(data(rd))+'。',C]
    return ['时钟沿锁存    /    x'+rd+' ← '+word(o.w)+'    ·    读口随后反映新值。',Y]
  }
}))

const program=[
  {asm:'add x5, x6, x7', code:0x007302b3},
  {asm:'addi x5, x6, -12', code:0xff430293},
  {asm:'lw x5, 8(x6)', code:0x00832283}
]
NightLab.register('co_datapath_p1',reel({
  html:menu('instruction','指令',program.map(r=>r.asm))+number('unused','x20 初值',-2048,2047),
  fault:'破坏 · addi 错接 BSel = 0',
  init:()=>({instruction:0,unused:100}),
  render(k,p,o,lab) {
    const {C,Y,B,M,W,R,L,bg,rect,label,path,glass,box,flag,ripple,spot,clamp}=k
    const id=lab?(o.bad?1:o.instruction):p<3?0:p<4?1:2
    const {asm,code}=program[id], loading=id===2, immediate=id!==0
    const bs=+(immediate&&!o.bad), wb=+!loading, imm=code>>20, rs2=(code>>20)&31
    const second=[20,o.unused,0][id]
    const b=bs?imm:second, alu=4096+b, result=loading?0x12345678:alu
    const tone=o.bad?R:C
    const t=lab?p:id===0?(p<2?p*1.15:2.3+(p-2)*3.7):id===1?(p-3)*6:(p-4)*3
    const ready=t>=5.2
    bg(55+690*clamp(t/4),162,tone)
    label(asm,20,27,W,20,'left')
    label(word(code),402,27,M,18)
    flag('PC  0x100 → 0x104',675,27,212,C)
    // Routed wires are drawn behind the blocks, with a timed light pulse per segment.
    function wire(points,start,span,color=C,on=true) {
      const n=points.length-1
      for(let j=0;j<n;j++) {
        path(...points[j],...points[j+1],on?color:M,on?((t-start)/span*n-j):-1)
      }
    }
    wire([[56,154],[56,83],[127,83]],0,.52)
    wire([[223,83],[255,83],[255,51],[10,51],[10,180],[21,180]],.52,1.43)
    wire([[91,180],[114,180]],0,.7)
    wire([[232,180],[248,180],[248,143],[266,143]],.65,.72)
    wire([[186,209],[186,251],[266,251]],.65,.86,B,immediate)
    wire([[376,126],[475,126],[475,146],[488,146]],1.35,.87)
    wire([[376,164],[393,164],[393,187],[405,187]],1.35,.72,tone,!bs)
    wire([[376,251],[393,251],[393,210],[405,210]],1.48,.65,B,!!bs)
    wire([[463,198],[474,198],[474,179],[488,179]],2.05,.55,tone)
    wire([[580,161],[589,161],[589,117],[599,117]],2.65,.58,C,loading)
    wire([[694,117],[746,117],[746,149]],3.22,.76,B,loading)
    wire([[580,161],[589,161],[589,209],[708,209],[708,188],[714,188]],2.68,1.12,tone,!loading)
    wire([[745,213],[745,300],[244,300],[244,167],[266,167]],4,1.2,tone)
    box(56,180,70,52,'PC','100',C,16)
    box(175,83,96,44,'+4','104',C,15)
    box(173,180,118,58,'IMEM',word(code).slice(2),C,16)
    glass(266,107,110,78,C,.7)
    label('RegFile',321,121,C,16)
    label('x6  4096',321,145,W,15)
    label('x'+rs2+'  '+(loading?'—':second),321,167,bs?M:tone,15)
    box(321,251,110,56,'ImmGen',immediate?imm:'—',immediate?B:M)
    box(434,198,58,63,'BSel',bs,tone)
    box(534,161,92,72,'ALU +',t>=2.55?alu:'···',tone,16)
    box(646,117,96,72,'DMEM',loading&&t>=3.25?'12345678':'—',loading?B:M,15)
    box(746,181,64,64,'WB',wb,loading?B:tone)
    label('A = 4096',429,111,C,14)
    label('B = '+b,522,220,tone,15)
    flag('x5  ←  '+(ready?word(result):'待写回'),633,262,267,ready?tone:M,17)
    if(ready)ripple(321,146,tone,(t-5.2)*1.35)
    spot(434,198,70,74,tone,t-1.6)
    spot(746,181,76,77,loading?B:C,t-3.35)
    const bus=[['BSel',bs],['ALUSel','0 (+)'],['RegWEn',1],['WBSel',wb],['MemRW',0],['ImmSel',immediate?'I':'—']]
    bus.forEach(([name,val],i)=>{
      const x=82+127*i, color=!i&&o.bad?R:i===3?B:C
      rect(x-60,319,120,54,color+'1c',8)
      label(name,x,334,M,15)
      label(val,x,357,color,17)
    })
    if(o.bad)return ['BSel 误选 x20    /    4096 + ('+o.unused+') = '+alu+'，应得到 4084。',R,
      '第 24 至 20 位恰好为 10100，读口送出 x20。改变它的初值，观察错误通道对结果的影响。']
    if(ready)return ['RegWEn = 1    /    x5 收到 '+word(result)+'    ·    PC 更新到 0x104。',C]
    if(t<1.3)return ['PC 驱动 IMEM 和加四器，两路同时开始工作。',C]
    if(t<2.6)return [bs?'BSel 选中立即数 '+imm+'，忽略来自第二读口的信号。':'BSel = 0   /   读取 x6 和 x7，两路送到 ALU。',B]
    if(loading)return ['0x1008 是地址   /   WBSel = 0，写回从该地址读出的字。',B]
    return ['ALU 计算 4096 + ('+b+')   /   WBSel = 1，选择运算结果。',C]
  }
}))

// Index every source by its physical instruction bit. -1 selects a hardwired zero.
const formats=['I','S','B','U','J']
const span=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i)
const lines=[
  span(20,31),
  [...span(7,11),...span(25,31)],
  [-1,...span(8,11),...span(25,30),7,31],
  [...Array(12).fill(-1),...span(12,31)],
  [-1,...span(21,30),20,...span(12,19),31]
]
const examples=[
  ['addi 负立即数',0xff430293],
  ['lw 正偏移',0x00832283],
  ['sw 负偏移',0xfe532a23],
  ['beq 向前跳',0x00730863],
  ['lui 高位常数',0x123452b7],
  ['jal 向后跳',0xffdff0ef]
]
function immediate(code,kind,bad) {
  const map=lines[kind]
  const src=Array.from({length:32},(_,i)=>i<map.length?map[i]:bad?-1:31)
  const value=src.reduce((out,j,i)=>j<0?out:out|(((code>>>j)&1)<<i),0)
  return {src,value}
}

NightLab.register('co_immgen_extract',reel({
  html:menu('sample','指令样本',examples.map(([s])=>s))+menu('format','ImmSel',formats.map(s=>s+' 型')),
  init:()=>({sample:0,format:0}),
  change(o,key,value) {
    if(key==='sample')o.format=Math.max(0,value-1)
  },
  fault:'破坏 · 负数误用零扩展',
  render(k,p,o) {
    const {C,Y,R,B,W,M,L,bg,label,flag,path,rect,ripple,spot,ease,clamp}=k
    const code=examples[o.bad?0:o.sample][1], kind=o.bad?0:o.format
    const {src,value}=immediate(code,kind,o.bad)
    const n=lines[kind].length, sign=code>>>31, c=o.bad?R:Y
    const x=i=>756.5-i*23
    bg(110+550*ease(p/5),179,o.bad?R:C)
    label('ImmGen   /   '+word(code),23,26,W,19,'left')
    flag('ImmSel   '+formats[kind],409,26,140,C)
    label('inst[31] = '+sign,775,26,c,17,'right')
    function row(i,y,v,col) {
      const a=x(i)
      rect(a-10,y-17,20,34,col+'2b',4)
      label(v,a,y,col,18)
      if(i%4===0 || i===31) label(i,a,y+(y<150?-31:31),M,13)
    }
    const used=new Set(src)
    for(let i=0;i<32;i++) row(i,95,(code>>>i)&1,used.has(i)?i===31?Y:C:M)
    for(let i=0;i<32;i++) {
      const j=src[i], beyond=i>=n
      const col=beyond?c:j<0?B:C
      const t=beyond?4+(31-i)*.025:1.35+(n-1-i)*.018
      const fade=(p-t)/(beyond?.6:1.25), visible=fade>=.95 || p>5.35
      if(j>=0)path(x(j),113,x(i),236,col,fade)
      else {
        if(i%4===0)label('0',x(i),201,col,14)
        path(x(i),213,x(i),236,col,fade)
      }
      row(i,254,visible?(value>>>i)&1:'·',visible?col:M)
    }
    if(p>=3&&n<32)ripple(x(31),95,c,p-3)
    if(kind===0)spot((x(20)+x(31))/2,95,280,49,C,p-1)
    if(n<32)spot(x(31),95,32,44,c,p-3)
    flag(n+' 位原数',104,324,166,C)
    flag(n===32?'低 12 位接零':o.bad?'错误地补零':'复制符号 '+(32-n)+' 次',311,324,222,n===32?B:c)
    flag(p>=5.35?word(value)+'  /  '+value:'输出 32 位',611,324,331,p>=5.35?c:M,17)
    label('青色 · 取指令位       金色 · 符号复制       蓝色 · 固定零',400,364,M,15)
    if(o.bad)return ['错误结果 0x00000FF4 = 4084    /    正确的 −12 应写成 0xFFFFFFF4。',R]
    if(p>=5.35)return [formats[kind]+' 型接线得到 '+word(value)+'   /   补码值 '+value,C]
    if(p<1.35)return ['选择样本与 ImmSel，沿着上方指令位追到下方输出位。',C]
    if(p<3)return ['每条线只传一位。重排位段不会启动加法器。',C]
    if(n===32)return ['U 型高二十位直连，低十二位接零。',B]
    return ['inst[31] 为 '+sign+'，将它复制到 '+(32-n)+' 个高位，保持补码数值。',Y]
  }
}))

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

install('co_cla_fast_carry',slider('a','A',0,255)+slider('b','B',0,255)+btn('cin',0,'C₀ = 0')+btn('cin',1,'C₀ = 1')+
 btn('fault',1,'破坏 · 前缀 P3 卡 0',true)+btn('fault',0,'修复 P3'),
 {a:255,b:0,cin:1,fault:0},({label,badge,line,path,focus,ripple,sweep,spring,mix,rect,C,Y,R,M,W},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const carry=[s.cin]
 const initial=seq(8,j=>{
  const p=((s.a^s.b)>>j)&1,g=((s.a&s.b)>>j)&1
  carry.push(g|(p&carry[j]))
  return {p,g}
 })
 // Prefix composition of adjacent blocks, with snapshots for all three depths.
 const levels=[initial.map(({p,g},j)=>({p:j===3&&s.fault?0:p,g}))]
 for(const gap of [1,2,4]){
  const prev=levels.at(-1)
  levels.push(prev.map(({p,g},i)=>i<gap?{p,g}:
    {p:p&prev[i-gap].p,g:g|(p&prev[i-gap].g)}))
 }
 const fast=[s.cin,...levels.at(-1).map(({p,g})=>g|(p&s.cin))]
 const total=initial.reduce((acc,{p},i)=>acc|((p^fast[i])<<i),fast[8]<<8)
 const wrong=total!==s.a+s.b+s.cin
 const x=j=>176+j*77
 const step=Math.max(0,(u-1)*2),progress=j=>step-j
 label('串行   C0='+s.cin,79,86,Y,15)
 for(let j=0;j<8;j++){
  const p=progress(j),tone=p>=1?Y:M
  const here=x(j)
  label('位 '+j,here,56,M,13)
  if(j>0)path(x(j-1)+25,86,here-25,86,Y,p)
  badge(here,mix(90,86,spring(p)),49,p<1?'·':carry[j+1],tone,16)
  if(p>=1)ripple(here,86,Y,p-1)
 }
 label('并行  GP',78,148,C,15)
 for(let level=0;level<4;level++){
  const y=148+53*level
  if(level)label('跨 '+(1<<(level-1))+' 位',79,y,M,15)
  if(level&&k<=level)continue
  if(level){
   const gap=1<<(level-1)
   for(let j=0;j<8;j++){
    line([x(j),y-40],[x(j),y-14],M+'7f')
    if(j>=gap)path(x(j-gap),y-40,x(j),y-14,C,k===level+1?v*1.5:-1)
   }
  }
  levels[level].forEach(({g,p},j)=>{
   const c=s.fault&&j===3&&level===0?R:C
   badge(x(j),y,51,''+g+p,c,15,26)
  })
 }
 if(k>=2&&k<5)focus(440,148+(k-1)*53,626,43,.81,C)
 if(s.fault)sweep(t,lab)
 const answer=k===5?'C8 = '+fast[8]+'    低字节 '+hx(total&255,2)+'    /    参考值 '+hx(s.a+s.b+s.cin,3):
 '每格依次显示 G、P   ·   组 G = G高 ∨ (P高 ∧ G低)'
 label(answer,406,353,wrong?R:W,16)
 return ['串行进位与并行前缀',bits(s.a,8)+' + '+bits(s.b,8)+' + '+s.cin,
 s.fault?wrong?'第 3 位传播被截断，前缀网络输出错误':'卡零故障在本输入下被掩盖，尝试全传播且 C0 为 1':
 ['局部生成 G = A ∧ B，传播 P = A ⊕ B。最低位放在最左端',
 '串行链每次只能从上一列获得进位，图中展示最坏依赖深度',
 '第一轮并行合并相邻两列，得到跨度最多两位的区间',
 '第二轮连接距离为 2 的伙伴，区间覆盖最多四位',
 '第三轮再跨四位，每列得到从第零位开始的前缀',
 '串行深度 8 级，前缀网络 3 轮合并，另计预处理、入口进位与求和延迟'][k],wrong?R:C]
 })

install('co_barrel_shifter',slider('amount','移位量',0,31)+btn('op',0,'SLL')+btn('op',1,'SRL')+btn('op',2,'SRA')+
 btn('word',0,'0x80000003')+btn('word',1,'0xAA551234')+
 slider('level','故障层号',0,4)+btn('fault',1,'破坏 · 翻转该层选择位',true)+btn('fault',0,'修复'),
 {amount:13,op:0,word:0,level:2,fault:0},({badge,label,line,path,rect,ripple,focus,spring,mix,sweep,C,Y,R,W,M},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const x=j=>174+j*15.4,y=j=>85+j*49
 const op=['SLL','SRL','SRA'][s.op],input=s.word?0xaa551234:0x80000003
 const amount=s.amount^(s.fault?1<<s.level:0)
 const shift=(n,d)=>(s.op===0?n<<d:s.op===1?n>>>d:n>>d)>>>0
 const rows=[input]
 for(let j=0;j<5;j++)rows.push(shift(rows.at(-1),amount&(1<<j)))
 const mismatch=rows[5]!==shift(input,s.amount),c=s.fault?R:C
 for(let j=0;j<6;j++){
  const delta=j?amount&(1<<(j-1)):0
  const tone=s.fault&&j===s.level+1?R:delta?Y:C
  const visible=j<=k
  badge(81,y(j),126,j===0?'原始输入':'L'+(j-1)+'   '+(delta?'移 '+delta:'直通'),visible?tone:dim,15)
  label(visible?hx(rows[j],8):'···',718,y(j),visible?tone:M,15)
  if(j===k&&j>0){
   for(let b=0;b<32;b++){
    const src=b+(s.op===0?delta:-delta)
    if(src<0||src>31){
     if(s.op===2)path(x(0),y(j-1)+12,x(b),y(j)-12,Y,v*1.45)
     else line([x(b),y(j)-23],[x(b),y(j)-12],M)
    }else if(b%4===0||(rows[j]>>>(31-b))&1)path(x(src),y(j-1)+12,x(b),y(j)-12,tone,v*1.45)
   }
  }
  const output=bits(rows[j],32)
  for(let b=0;b<32;b++){
   const bit=output[b],fill=delta&&(s.op===0?b>=32-delta:b<delta)
   const shade=fill?Y:tone
   rect(x(b)-7,y(j)-11,14,22,visible?shade+'25':'#1a2b3f',3)
   if(visible)label(bit,x(b),mix(y(j)+3,y(j),spring(v*2)),bit==='1'?W:fill?Y:M,13)
  }
 }
 focus(404,y(k),766,39,.68,c)
 if(s.fault)sweep(t,lab)
 ripple(711,y(k),c,v*1.35)
 label('实际选择 '+bits(amount,5)+'    /    正确结果 '+hx(shift(input,s.amount),8),399,364,W,15)
 const d=k?1<<(k-1):0
 return ['桶形移位器   /   '+op,'要求移位 '+s.amount+'    ·    shamt = '+bits(s.amount,5),
 s.fault?'第 '+s.level+' 层选择翻转，实际移位 '+amount+' 位'+(mismatch?'，输出错误':'，当前数据恰好掩盖错误'):
 !k?'五级字宽 MUX 是一条组合路径，动画分层不代表五个时钟周期':
 '第 '+(k-1)+' 位控制距离 '+d+'，本层'+(d&amount?'执行移位，'+(s.op===2?'高位补符号':'空位补零'):'原样直通')+(k===5?'，合计 '+s.amount+' 位':''),c]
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

install('co_five_stages_map',btn('op',0,'add')+btn('op',1,'addi')+btn('op',2,'lw')+
 slider('period','周期（10 ps）',80,150)+btn('fault',1,'破坏 · 写回选错来源',true)+btn('fault',0,'修复 WBSel'),
 {op:2,period:128,fault:0},({glass,badge,label,rect,line,path,ripple,focus,sweep,spring,mix,C,Y,R,M,W},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const op=s.op,load=op===2,n=load?8:op===1?-12:20
 const w=[0x007302b3,0xff430293,0x00832283][op]
 const addr=0x1000+n,pickMem=load!==!!s.fault
 const data=pickMem?load?'0x12345678':'无有效读数':hx(addr)
 // Integer units of 10 ps avoid rounding the exact setup boundary.
 const exIn=op===0?65:61,alu=exIn+22,mem=alu+35
 const wb=(pickMem?mem:alu)+4,required=wb+6,late=s.period<required
 const bad=s.fault||late,c=bad?R:C
 const step=[0,8,43,exIn,alu,pickMem?mem:wb,s.period]
 const now=Math.min(s.period,k===5?mix(step[5],s.period,v):mix(step[k],step[k+1],v))
 const edge=now>=s.period-.001
 const X=j=>92+154*j
 const nodes=['IF','ID','EX','MEM','WB']
 const note=[hx(w,8),'x6 = 0x1000',hx(addr),load?'0x12345678':'旁通','写 x5']
 const starts=[8,43,exIn,alu,pickMem?mem:alu],ends=[43,exIn,alu,mem,wb]
 const active=starts.findIndex((a,j)=>now>=a&&now<ends[j]&&(j!==3||load))
 label('PC  0x0100',89,71,W,16)
 path(149,71,295,71,Y,(now-8)/12)
 badge(341,71,84,'+4',Y)
 path(386,71,588,71,Y,(now-20)/35)
 badge(685,71,175,now<55?'等待 PCSel':'D = 0x0104',Y)
 line([89,85],[89,127],C,2)
 for(let j=0;j<5;j++){
  const x=X(j),skip=j===3&&!load
  const tone=skip?dim:j===4&&bad?R:C
  if(j>0&&!skip&&!(j===4&&!pickMem))path(x-89,169,x-66,169,tone,(now-starts[j])/4+.3)
  glass(x-65,126,130,86,tone,.7)
  label(nodes[j],x,148,tone,17)
  label(now>=ends[j]||skip?note[j]:'···',x,185,skip?M:W,14)
  if(active===j)focus(x,169,136,91,.85,tone)
 }
 if(!pickMem)path(X(2),213,X(4),213,c,(now-alu)/4,36)
 const blocks=[
  ['读口','0.61 ns'],['译码','0.51 ns'],['ImmGen','0.55 ns']
 ]
 blocks.forEach(([name,d],j)=>{
  const y=247+31*j
  path(116,212,179,y,j===2&&!op?dim:Y,(now-43)/[18,8,12][j],12)
  badge(262,y,160,name+' @ '+d,j===2&&!op?dim:Y,14,25)
 })
 const show=now>=wb
 badge(580,283,370,'DataW   '+(show?data:'等待稳定'),c,16,32)
 label(edge?late?'建立时间不足，不能保证采样':s.fault?'写回来源错误':'PC 与 x5 同沿提交':'周期末统一采样    ·    setup = 0.06 ns',580,314,c,15)
 const xx=n=>43+n*4.56
 rect(43,348,684,7,'#2a3d54',3)
 rect(43,348,Math.max(1,4.56*now),7,c,3)
 rect(xx(s.period)-2,336,4,28,Y,1)
 label('▲',xx(now),mix(371,364,spring(v)),c,12)
 label('0',23,352,M,13);label('1.5 ns',764,351,M,13)
 if(bad&&k===5)sweep(u-5,lab)
 if(edge)ripple(683,173,c,.18)
 return ['单周期   /   '+['add x5,x6,x7','addi x5,x6,−12','lw x5,8(x6)'][op],
  't = '+(now/100).toFixed(2)+' ns    /    T = '+(s.period/100).toFixed(2)+' ns',
  s.fault?load?'写回选成 ALU，拿到了地址而非内容':'错误选择内存读口，算术结果未送至写回端':
  late?'选中通路至少需要 '+required/100+' ns；提前采样无法保证 x5 正确':
  ['PC 输出稳定后，指令存储器和加四器同时获得地址','IMEM 给出指令；顺序下一地址已经在另一条通路上计算',
   '寄存器读取、译码和立即数生成可以重叠，最晚输入决定 EX 启动',
   'EX 计算 0x1000 + ('+n+') = '+hx(addr),load?'有效地址进入数据存储器，等待返回一个字':'算术指令绕开数据存储器，直接选择 ALU 结果',
   'IF、ID、EX、MEM、WB 之间没有四次额外时钟，结束沿统一提交'][k],c]
 })
install('co_imem_pc_plus4',slider('row','起始字行（十进制）',62,67)+
 btn('fault',0,'正常 +4')+btn('fault',1,'破坏 · 不移位',true)+btn('fault',2,'破坏 · 只加 1',true)+btn('fault',3,'暂停时钟',true),
 {row:64,fault:0},({label,path,rect,line,focus,badge,glass,spring,mix,ripple,sweep,C,Y,R,M,W},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const hold=s.fault===3,unscaled=s.fault===1,byte=s.fault===2,change=k>=4&&!hold
 const inc=byte?1:4,initial=s.row*4,q=initial+(change?inc:0),d=q+inc
 const index=unscaled?q:q>>>2,mis=!!(q&3),bad=unscaled||mis,tone=bad?R:hold?Y:C
 const codes=[0x00000293,0x005303b3,0x003100b3,0x007302b3,0xff430293,0x00832283,0x00000013]
 glass(31,89,171,162,C,.6)
 label('PC 寄存器',116,112,W,17)
 label('Q   '+hx(q),116,159,C,18)
 label('D   '+(k>=2?hx(d):'···'),116,217,Y,17)
 path(202,155,268,155,C,k===0?v*1.62:k===4?v*1.45:-1)
 rect(266,151,8,8,C,3)
 path(270,155,329,106,C,k===1?v*1.6:k===5?v*1.5:-1)
 badge(407,104,154,unscaled?'直接取 PC':'PC >> 2',bad?R:C)
 path(486,104,543,104,tone,k===1||k===5?v*1.5:-1)
 path(270,155,332,218,Y,k===1||k===4?v*1.6:-1)
 badge(395,218,118,'+ '+inc,byte?R:Y,17,42)
 path(393,241,393,282,Y,(u-2)*2)
 path(393,282,114,282,Y,(u-2)*2-.53)
 path(114,282,114,251,Y,(u-2)*2-.93)
 label('反馈到 D   ·   组合逻辑',256,306,Y,15)
 glass(549,59,229,264,tone,.55)
 label('字行号       IMEM 内容',663,80,W,15)
 for(let j=0;j<7;j++){
  const y=110+30*j,col=index===62+j&&!mis?tone:M
  label(hx(62+j,2),589,y,col,14)
  label(hx(codes[j],8),700,y,col,15)
  if(col!==M)focus(664,y,210,29,.75,col)
 }
 label(mis?'地址低位非零，未对齐':unscaled?'超出示例字行':'字行 '+hx(index,2),417,149,tone,15)
 for(let j=0;j<2;j++)line([74+337*j,j&&change?338:359],[411+337*j,j&&change?338:359],C,2)
 if(change)line([411,359],[411,338],C,2)
 rect(mix(74,411,Math.min(1,u/4))+Math.max(0,u-4)*168-2,329,4,37,Y,1)
 label('CLK',42,359,M,14)
 label(hold?'无上升沿':change?'Q ← 旧 D':'Q 保持旧值',269,343,W,14)
 if(change&&k===4)ripple(116,158,tone,v)
 if(bad)sweep(unscaled?t:u-4,lab)
 return ['PC 反馈   /   按字组织的 IMEM','PC = '+hx(q)+'   ·   行号从地址 0 起算',
 unscaled?'把字节地址直接当作行号，访问位置放大四倍':
 byte?'只加一会进入原指令内部，纯 RV32I 顺序下一条必须按 4 B 对齐':
 hold?'没有有效边沿，D 虽已改变，Q 和取指地址仍不动':
 ['Q 同时驱动取指和专用加四器','按字节地址除以 4，读取行 '+hx(index,2),'加四器形成 '+hx(d)+'，反馈到寄存器 D 端',
 '上升沿未到，Q 不跟随 D 连续变化','上升沿采样原来的 D，随后 Q 变为 '+hx(q),
 '下一周期读取行 '+hx(index,2)+'，又准备好下一地址 '+hx(d)][k],tone]
 })
})()
