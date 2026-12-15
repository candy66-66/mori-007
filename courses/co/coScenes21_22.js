// CS 61C · Single-cycle RV32I. Clocks, flags and write ports derive from the playhead.
const hex = (n,d=8) => '0x'+(n>>>0).toString(16).toUpperCase().padStart(d,'0')
const bin = (n,d) => n.toString(2).padStart(d,'0')
const menu = (name,caption,items) => `<label>${caption} <select data-p="${name}">${items.map((s,n)=>`<option value="${n}">${s}</option>`).join('')}</select></label>`
const num = (name,caption,lo,hi) => `<label>${caption} <input data-p="${name}" type="number" min="${lo}" max="${hi}" required></label>`
const slider = (name,caption,lo,hi) => `<label>${caption} <input data-p="${name}" type="range" min="${lo}" max="${hi}" step="10"><output></output> ps</label>`
const codeBox = (name,title,d) => `<label>${title} <input type="text" data-p="${name}" data-d="${d}" maxlength="4" size="4" spellcheck="false" style="color:var(--txt);background:var(--bg);border:1px solid var(--edge);padding:6px;border-radius:6px;font:16px Consolas,monospace"></label>`

function film({controls,fault,initial,story,paint,change,seconds=9}) {
  function factory(root,k) {
    const {C,Y,R,M,W,L,B,clamp,ease,label,glass,rect,g}=k
    const inputs=[...root.querySelectorAll('[data-p]')]
    const alarm=root.querySelector('.nFault')
    let state
    function sync(typing) {
      for(const field of inputs){
        if(field===typing)continue
        const v=state[field.dataset.p]
        field.value=field.type==='text'?hex(v,Number(field.dataset.d)).slice(2):v
        if(field.type==='text') field.setCustomValidity('')
        if(field.type==='range')field.nextElementSibling.textContent=v
      }
      alarm.setAttribute('aria-pressed',String(state.bad))
      alarm.textContent=state.bad?'恢复电路':fault
    }
    function reset(){state={...initial,bad:false};sync()}
    function take(t){state={...initial,...story(t/3),bad:false};sync()}
    function bind(cue){
      for(const field of inputs){
        const key=field.dataset.p, text=field.type==='text'
        field.oninput=()=>{
          const s=field.value.trim()
          const v=text?parseInt(s,16):Number(s)
          if(text){
            const max=key==='f3'?7:127
            field.setCustomValidity(/^(0x)?[0-9a-f]{1,2}$/i.test(s)&&v<=max?'':'请输入 0 至 '+hex(max,1)+' 的十六进制数')
          }
          if(!s||!field.validity.valid)return
          state.bad=false
          state[key]=v
          change?.(state,key)
          sync(text||field.type==='number'?field:null)
          cue(0)
        }
        if(text||field.type==='number')field.onchange=()=>{field.reportValidity();sync()}
      }
      alarm.onclick=()=>{state.bad=!state.bad;sync();cue(0)}
    }
    function block(x,y,w,h,title,c=C){
      glass(x,y,w,h,c,.65)
      label(title,x+w/2,y+20,c,16)
      rect(x+10,y+37,w-20,1,L,0)
    }
    function tile(x,y,w,title,val,c,active=true){
      const tone=active?c:M
      glass(x-w/2,y-22,w,44,tone,active?.84:.23,9)
      label(title,x,y-9,tone,14)
      label(val,x,y+10,active?W:M,15)
    }
    // Routes use orthogonal segments. Traverse distance, not segment count.
    function wire(nodes,t,c,active=true){
      let len=0
      const steps=[]
      g.beginPath()
      nodes.forEach(([x,y],i)=>{
        if(!i){g.moveTo(x,y);return}
        const [u,v]=nodes[i-1], d=Math.hypot(x-u,y-v)
        steps.push([u,v,x,y,len,d])
        len+=d
        g.lineTo(x,y)
      })
      k.stroke(active?c+(t>0?'a0':'51'):L,active?2:1.4)
      if(!active||t<0||t>1.32)return
      for(const [u,v,x,y,start,d] of steps){
        const a=(t*len-start)/d
        if(a>=0&&a<=1.25)k.path(u,v,x,y,c,a)
      }
    }
    const kit={...k,block,tile,wire}
    function draw(t,lab,less){
      const p=6*clamp(t/(lab?seconds:18))
      const s=lab?state:{...initial,...story(p)}
      const [caption,tone=C,report]=paint(kit,p,s,lab,less)
      if(s.bad) k.alarm(t)
      rect(14,389,772,40,'#0b1b31',11)
      rect(14,399,4,20,tone,2)
      label(caption,400,409,tone,16)
      return report||caption
    }
    reset()
    return {draw,take,bind,reset,start:()=>0,duration:()=>seconds,
      marks:()=>Array.from({length:7},(_,i)=>i*seconds/6)}
  }
  return Object.assign(factory,{controls:()=>controls+'<button class="nFault" aria-pressed="false">'+fault+'</button>'})
}

// Field order is shared by the interactive datapath, ROM and gate views.
const names=['PCSel','ImmSel','RegWEn','BrUn','BSel','ASel','ALUSel','MemRW','WBSel']
const widths=[1,3,1,1,1,1,4,1,2]
const operations=['ADD','SUB','SLL','SLT','SLTU','XOR','SRL','SRA','OR','AND','B']
const formats=['I','S','B','U','J']
const rel=['BEQ','BNE',null,null,'BLT','BGE','BLTU','BGEU']
const logic=['ADD','SLL','SLT','SLTU','XOR','SRL','OR','AND']
const offsets={3:['LB','LH','LW',null,'LBU','LHU'],35:['SB','SH','SW']}

// Validate the full encoding before discarding the bits not used by the main ROM.
function accepts(op,f3,f7) {
  if(op===0x33)return f7===0||(f7===32&&(f3===0||f3===5))
  if(op===0x13)return f3===1?f7===0:f3===5?f7===0||f7===32:true
  if(op===0x67)return f3===0
  if(op===0x63)return !!rel[f3]
  if(offsets[op])return !!offsets[op][f3]
  return [0x37,0x17,0x6F].includes(op)
}
function decode(op,f3,bit30,eq,lt) {
  const r=op===0x33, i=op===0x13, load=op===3, store=op===0x23, branch=op===0x63
  const jal=op===0x6F, jr=op===0x67, lui=op===0x37, auipc=op===0x17
  const jump=jal||jr, write=r||i||load||jump||lui||auipc
  const taken=branch&&((f3&4?lt:eq)^(f3&1))
  const alu=lui?'B':r||i?(r&&f3===0&&bit30?'SUB':f3===5&&bit30?'SRA':logic[f3]):'ADD'
  const inst=r?alu:i?(alu==='SLTU'?'SLTIU':alu+'I'):load||store?offsets[op][f3]:branch?rel[f3]:
    jal?'JAL':jr?'JALR':lui?'LUI':auipc?'AUIPC':'—'
  const format=r?'*':store?'S':branch?'B':lui||auipc?'U':jal?'J':'I'
  const signals=[+(jump||taken),format,+write,branch&&(f3&4)?(f3>>1)&1:'*',
    +!r,lui?'*':+(branch||jal||auipc),alu,+store,write?(jump?2:load?0:1):'*']
  return {inst,signals}
}
const rom=Array.from({length:2048},(_,n)=>decode(((n>>2&31)<<2)|3,n>>7&7,n>>10,n>>1&1,n&1))
function bus(k,signals,active,broken) {
  const {rect,C,Y,W,M,L,R,label}=k
  names.forEach((key,i)=>{
    const x=17+i*85.5, v=signals[i]
    const c=broken&&i===2?R:v==='*'?M:active.includes(i)?Y:C
    rect(x,331,81,50,c+'22',8)
    label(key,x+40.5,345,c,14)
    label(v,x+40.5,366,c===M?M:c===R?R:W,17)
  })
}

const program=[
  ['add x5, x6, x7',0x33,0,9,4,0,13,0],
  ['lw x14, 36(x2)',3,2,4096,0,36,4132,0],
  ['sw x14, 36(x2)',0x23,2,4096,0x12345678,36,4132,0],
  ['beq x6, x7, +24',0x63,0,7,7,24,280,1],
  ['beq x6, x7, +24',0x63,0,7,8,24,280,0],
  ['jal x1, +64',0x6F,0,0,0,64,320,0],
  ['lui x5, 0x12345',0x37,0,0,0,0x12345000,0x12345000,0]
]
NightLab.register('co_full_datapath',film({
  controls:menu('op','指令',['add','lw','sw','beq · 跳','beq · 不跳','jal','lui']),
  fault:'破坏 · sw 误开 RegWEn', initial:{op:2},story:()=>({op:2}),
  paint(k,p,o){
    const {C,Y,B,R,W,L,M,tile,wire,bg,label,rect,focus,clamp,ring,glow}=k
    const mode=o.bad?2:o.op
    const [line,op,f3,a,b,imm,alu,eq]=program[mode]
    const {signals:s}=decode(op,f3,0,eq,+(a<b))
    if(o.bad){s[2]=1;s[8]=1}
    const branch=op===0x63, load=mode===1, store=mode===2, reg=mode<=4
    const jump=mode===5, dest=load?'x14':jump?'x1':o.bad?'x4':'x5'
    const next=s[0]?alu:260, result=load?0x12345678:jump?260:alu
    const warn=o.bad?R:Y
    const num=v=>v<100?String(v):hex(v,3)
    const short=v=>v>0xFFFF?hex(v).slice(2):num(v)
    bg(70+655*clamp(p/4.4),153,o.bad?R:C)
    label('PC 0x100    /    '+line,21,22,C,18,'left')
    label(o.bad?'故障注入  ·  写使能卡高':'RV32I   /   单周期',778,22,o.bad?R:M,16,'right')

    // Each fork is drawn separately so an unused read port can still feed DMEM.
    wire([[60,113],[60,86]],5.2-p,C,false)
    wire([[103,136],[111,136]],p*2,C)
    wire([[99,127],[111,127],[111,65],[121,65]],p*1.4,C)
    wire([[122,65],[100,65]],p*1.5-1,C,!s[0])
    wire([[60,87],[60,114]],p-4.6,C)
    wire([[201,135],[225,135]],p-.6,C,reg)
    wire([[156,157],[156,236],[225,236]],p-1,B,mode!==0)
    wire([[337,122],[377,122],[377,146],[395,146]],p-1.4,C,s[5]===0)
    wire([[337,150],[355,150],[355,215],[395,215]],p-1.45,C,mode===0)
    wire([[337,236],[379,236],[379,222],[395,222]],p-1.85,B,!!s[4])
    wire([[103,141],[106,141],[106,97],[379,97],[379,136],[395,136]],p-1.25,B,s[5]===1)
    wire([[282,113],[282,65],[360,65]],p-1.25,Y,branch)
    wire([[314,113],[314,78],[360,78]],p-1.4,Y,branch)
    wire([[361,51],[345,51],[345,38],[59,38],[59,44]],p-2.4,Y,branch)
    wire([[470,146],[494,146],[494,167],[513,167]],p-2.2,C,mode!==6)
    wire([[470,215],[494,215],[494,193],[513,193]],p-2.3,B)
    wire([[562,157],[562,40],[79,40],[79,44]],p-3.2,C,branch||jump)
    wire([[616,181],[717,181],[717,205]],p-3,C,load||store)
    wire([[311,157],[311,181],[346,181],[346,269],[689,269],[689,249]],p-2,Y,store)
    wire([[206,65],[234,65],[234,91],[649,91],[649,74],[660,74]],p-1,C,jump)
    wire([[617,172],[635,172],[635,68],[660,68]],p-3.1,warn,s[8]===1)
    wire([[748,205],[748,87]],p-3.6,Y,load)
    wire([[660,57],[650,57],[650,105],[299,105],[299,113]],p-4.1,warn,!!s[2])

    tile(60,65,82,'PCSel',s[0]?'目标':'+4',C)
    tile(60,135,86,'PC',p>=5.3?hex(next,3):'0x100',C)
    tile(164,65,84,'+4','0x104',C)
    tile(156,135,90,'IMEM',line.split(' ')[0],C)
    tile(281,135,112,'RegFile',reg?(store?'x2 · x14':load?'x2':'x6 · x7'):'—',C,reg||!!s[2])
    tile(281,236,112,'ImmGen',mode?short(imm):'—',B,mode!==0)
    tile(430,65,140,'BranchComp',branch?'BrEq = '+eq:'—',Y,branch)
    tile(433,145,76,'ASel',s[5]===1?'PC':s[5]===0?short(a):'—',C,mode!==6)
    tile(433,215,76,'BSel',s[4]?short(imm):short(b),B)
    tile(564,180,104,'ALU · '+s[6],p>=2.65?short(alu):'···',C)
    tile(716,227,124,'DMEM',load||store?'12345678':'—',Y,load||store)
    tile(718,65,118,'WBSel',s[2]?short(result):'禁写',warn,!!s[2])
    if(p<5.5){
      const [x,y,w]=[[156,135,98],[281,135,121],[433,215,87],[564,180,116],[716,227,136],[60,65,95]][Math.floor(p)]
      focus(x,y,w,54,Math.sin(Math.PI*(p%1))*.76,o.bad?R:C)
    }
    if(o.bad)glow(281,136,67,R,.22)
    const effect=store?'M[0x1024] ← 0x12345678':branch?'BrEq = '+eq:dest+' ← '+hex(result)
    label(effect,24,304,W,16,'left')
    label(o.bad?'x4 ← 0x1024':store?'x4 保持':branch?(eq?'跳转':'顺序'):'写回 '+dest,436,304,o.bad?R:Y,16)
    label('下拍 PC  '+hex(next,3),777,304,C,16,'right')
    bus(k,s,[[0],[1],[4,5],[6],[2,7,8],[0,2]][Math.min(5,Math.floor(p))],o.bad)
    if(o.bad)return ['错误写回    /    偏移 36 的低五位选中 x4，WBSel = 1 使它收到地址 0x1024。',R]
    return [[
      '两份读数进入 ALU，和 13 经 WBSel 的 1 号口写回。',
      '先算地址 0x1024，再取内存中的字。WBSel 必须为 0。',
      'DataR2 分路给 DMEM，BSel 选立即数，RegWEn 关闭。',
      '两个 7 相等，PCSel 选中 0x100 + 24。','7 与 8 不等，目标虽已算好，PC 仍选顺序地址。',
      '目标送给 PC，PC+4 同时经写回口 2 送给 x1。','ALU 传递 B，A 口不参与计算。'
    ][mode],C]
  }
}))

NightLab.register('co_branch_comp',film({
  controls:num('a','rs1',-2147483648,4294967295)+num('b','rs2',-2147483648,4294967295)+
    menu('relation','条件',['小于','大于等于','相等','不相等'])+menu('unsigned','BrUn',['0 · 有符号','1 · 无符号']),
  fault:'破坏 · BrLT 卡在零', initial:{a:-1,b:1,relation:0,unsigned:0}, story:p=>({unsigned:+(p>=4)}),
  paint(k,p,o,lab) {
    const {C,Y,B,R,W,M,L,glass,block,bg,label,path,wire,rect,focus,ring,glow}=k
    const a=o.unsigned?o.a>>>0:o.a|0,b=o.unsigned?o.b>>>0:o.b|0
    const E=+(a===b), actual=+(a<b), Lout=o.bad?0:actual
    const f=[4+2*o.unsigned,5+2*o.unsigned,0,1][o.relation]
    const pick=(f&4?Lout:E)^(f&1)
    const correct=(f&4?actual:E)^(f&1)
    const wrong=pick!==correct
    const t=lab?p:p>=4?(p-4)*3:p*1.45
    const color=wrong?R:pick?C:Y
    bg(140+560*k.ease(t/5),166,color)
    label(rel[f]+'    /    PC 0x100    ·    偏移 +24',25,30,W,18,'left')
    label(o.unsigned?'BrUn = 1    无符号':'BrUn = 0    有符号',775,30,B,17,'right')
    for(const [i,n] of [a,b].entries()){
      const y=62+i*145
      block(18,y,221,127,'rs'+(i+1)+'  /  '+hex(n),i?B:C)
      label(n,128,y+62,W,21)
      for(let j=0;j<32;j++){
        const v=(n>>>(31-j))&1
        rect(33+6*j,y+88,4,19,v?(i?B:C):L,1)
      }
      path(239,y+60,295,158+i*70,i?B:C,t*.96)
    }
    block(295,83,198,223,'Branch Comparator',C)
    for(const i of [0,1]){
      const y=157+70*i,c=i&&o.bad?R:i?Y:C
      rect(309,y-21,170,42,c+'20',8)
      label(i?'BrLT':'BrEq',325,y,c,16,'left')
      label(t>=i+.7?(i?Lout:E):'·',448,y,W,22)
      wire([[493,y],[527,y],[527,192],[556,192]],t-1.45,c,i===+(f>=4))
    }
    label(['L','!L','E','!E'][o.relation]+'   →   PCSel',394,278,M,16)
    for(let j=0;j<2;j++){
      const y=j?287:100,c=j?C:Y,on=pick===j
      wire([[609,192],[634,192],[634,y],[653,y]],t-2.65,c,on)
      glass(653,y-36,130,72,on?color:M,on?.95:.18)
      label(j?'PC + Imm':'PC + 4',718,y-13,on?c:M,15)
      label(j?'0x118':'0x104',718,y+13,on?W:M,19)
      if(on&&t>=3)glow(718,y,67,color,.25)
    }
    ring(582,192,26,color,3)
    label(t>=2?pick:'·',582,192,color,20)
    label('PCSel',582,147,color,15)
    focus(393,193,208,235,Math.sin(Math.PI*k.clamp(t-1)),C)
    label('正确 BrLT = '+actual+'    /    实际 BrLT = '+Lout,28,359,o.bad?R:M,16,'left')
    label('下拍 PC   '+(t>=3?(pick?'0x118':'0x104'):'···'),770,359,color,19,'right')
    if(o.bad)return [wrong?'错误分支   /   正确目标为 '+(correct?'0x118':'0x104')+'，故障使比较结果翻转。':'BrLT 已卡在 0。本次没有改变结果，试试有符号的 −1 与 1 比小于。',R]
    return [rel[f]+'    /    '+a+[' < ',' ≥ ',' = ',' ≠ '][o.relation]+b+(pick?'    成立，走目标地址。':'    不成立，顺序执行。'),color]
  }
}))

const timingRows=[['add',[0,1,2,4]],['beq',[0,1,2]],['sw',[0,1,2,3]],['lw',[0,1,2,3,4]]]
NightLab.register('co_single_timing',film({
  controls:slider('period','统一周期',400,1150)+slider('mem','MEM 延迟',100,500),
  initial:{period:800,mem:200},fault:'破坏 · 按 add 定周期',story:()=>({}),
  paint(k,p,o,lab) {
    const {C,B,Y,W,R,M,L,rect,label,clamp,glow,ring,stroke,g,bg}=k
    const period=o.bad?600:o.period, costs=[200,100,200,o.mem,100], need=600+o.mem
    const ok=period>=need, tint=ok?C:R
    const colors=[B,'#b099fa',C,Y,'#9ad773'], phases=['IF','ID','EX','MEM','WB']
    const times=[0,200,500,600,700,800,800]
    const shot=Math.min(5,Math.floor(p))
    const now=lab?need*clamp(p/5):k.mix(times[shot],times[shot+1],p-shot)
    const max=Math.max(900,period+30,need+30), x=v=>87+v*568/max
    bg(x(now),197,tint)
    label('T_clk  '+period+' ps    /    '+(1000/period).toFixed(3)+' GHz',21,28,tint,18,'left')
    label('最长路径  '+need+' ps    ·    '+(1000/need).toFixed(3)+' GHz 上限',779,28,W,17,'right')
    phases.forEach((name,i)=>{
      const left=38+i*151
      rect(left,56,12,12,colors[i],3)
      label(name+'  '+costs[i],left+24,63,colors[i],16,'left')
    })
    for(let tick=0;tick<max;tick+=100){
      const cx=x(tick)
      rect(cx,106,1,232,L,0)
      if(tick%200===0)label(tick,cx,93,M,14)
    }
    label('余量 / ps',722,93,M,15)
    for(const [i,[name,seq]] of timingRows.entries()){
      const y=135+i*58
      label(name,45,y,W,18)
      let elapsed=0
      rect(x(0),y-17,x(period)-x(0),34,L,6)
      for(const index of seq){
        const cost=costs[index],left=x(elapsed),width=x(elapsed+cost)-left
        const f=clamp((now-elapsed)/cost)
        rect(left,y-17,width-1,34,colors[index]+'40',4)
        if(f>0)rect(left,y-17,(width-1)*f,34,colors[index],4)
        label(phases[index],left+width/2,y,f>.52?'#061624':M,14)
        elapsed+=cost
      }
      const slack=period-elapsed
      if(slack<0){
        rect(x(period),y-18,x(elapsed)-x(period),36,R+'99',3)
        g.beginPath()
        for(let z=x(period);z<x(elapsed)-7;z+=9){g.moveTo(z,y+16);g.lineTo(z+7,y-16)}
        stroke(R,1.5)
      }
      if(now>=elapsed)k.ripple(x(elapsed),y,slack<0?R:C,(now-elapsed)/120)
      label((slack>0?'+':'')+slack,721,y,slack<0?R:slack===0?Y:C,19)
    }
    glow(x(period),221,85,tint,.16)
    rect(x(period)-1,105,3,232,tint,1)
    rect(x(now)-1,109,2,224,W+'99',1)
    label('已过 '+Math.round(now)+' ps',24,361,M,16,'left')
    label('时钟沿  '+period+' ps',x(period),361,tint,16)
    return [ok?'全部指令按时交付。最小周期 '+need+' ps，加载余量 '+(period-need)+' ps。':
      '采样过早   /   lw 还缺 '+(need-period)+' ps，不能保证写回正确。',tint]
  }
}))

// ROM has 11 address lines and 15 output bits. Gate view evaluates the same equations directly.
const presets=[
  ['add',0x33,0,0,0,0],['sub',0x33,0,32,0,0],['sw',0x23,2,1,0,0],
  ['beq',0x63,0,0,1,0],['bltu',0x63,6,0,0,1],['jalr',0x67,0,0,0,0],
  ['lui',0x37,0,0,0,0],['lw',3,2,0,0,0]
]
function preset(index) {
  const [,op,f3,f7,eq,lt]=presets[index]
  return {index,op,f3,f7,eq,lt}
}
function packed(s){
  return s.map((v,i)=>bin(v==='*'?0:i===1?formats.indexOf(v):i===6?operations.indexOf(v):v,widths[i]))
}
NightLab.register('co_control_rom',film({
  controls:menu('mode','实现',['ROM 查表','组合逻辑门'])+
    menu('index','载入示例',[...presets.map(a=>a[0]),'自定义'])+
    codeBox('op','opcode',2)+codeBox('f3','funct3',1)+codeBox('f7','funct7',2)+
    menu('eq','BrEq',['0','1'])+menu('lt','BrLT',['0','1']),
  initial:{...preset(0),mode:0},fault:'破坏 · 打开 sw 写寄存器许可',
  story:p=>({...preset(p<3?0:p<5?1:3),eq:+((p>=2&&p<3)||p>=5),mode:+(p>=4)}),
  change(s,key){
    if(key==='index'&&s.index<presets.length)Object.assign(s,preset(s.index))
    if(key!=='index'&&key!=='mode')s.index=presets.length
  },
  paint(k,p,o,lab) {
    const {C,B,Y,R,W,L,M,rect,label,bg,block,wire,path,glass,clamp,focus}=k
    const {op,f3,f7,eq,lt}=o.bad?preset(2):o
    const bit=f7>>5&1,addr=bit<<10|f3<<7|(op>>2)<<2|eq<<1|lt
    const valid=accepts(op,f3,f7)
    const {inst,signals}=o.mode?decode(op,f3,bit,eq,lt):rom[addr]
    const s=valid?[...signals]:['*','*',0,'*','*','*','*',0,'*']
    if(o.bad)s[2]=1
    const color=o.bad||!valid?R:o.mode?C:B
    const t=lab?p:p<2?p*1.7:2+4*(p%1)
    bg(130+560*k.ease(t/4),155,color)
    label(o.mode?'硬连线   /   组合逻辑':'ROM   /   2048 × 15 bit',22,27,color,18,'left')
    label(valid?inst+'    ·    十六进制输入':'未支持编码   /   禁止写入',777,27,valid?Y:R,18,'right')
    block(17,55,226,199,'指令与标志',C)
    const fields=[['opcode',bin(op,7)],['funct3',bin(f3,3)],['funct7',bin(f7,7)],['E / L',eq+'  '+lt]]
    fields.forEach(([name,value],i)=>{
      const y=115+38*i
      label(name,33,y,M,16,'left')
      label(value,225,y,W,17,'right')
      wire([[243,y],[260,y],[260,132+i*15],[285,132+i*15]],t-.12*i,color)
    })
    block(285,55,222,199,o.mode?'类别 → 条件 → 控制':'11 位 ROM 地址',color)
    if(o.mode){
      const branch=op===0x63
      const group=branch?'Branch':op===35?'Store':op===3?'Load':op===51?'R':op===19?'OpImm':'其他'
      label('译码   '+group,396,116,W,17)
      label('BrUn = B ∧ i13',396,151,B,16)
      label(branch?'PCSel = '+(f3&1?'!':'')+(f3&4?'L':'E'):'RegWEn = '+s[2],396,187,color,18)
      label(valid?inst+'   /   ALU '+s[6]:'不属于普通整数路径',396,226,Y,15)
    }else{
      label([bit,bin(f3,3),bin(op>>2,5),''+eq+lt].join(' '),396,118,W,16)
      for(let i=-1;i<=1;i++){
        const y=187+i*36,a=addr+i
        if(a<0||a>=rom.length)continue
        rect(302,y-15,188,30,i===0?color+'50':L,6)
        label('行 '+a,314,y,i===0?W:M,15,'left')
        label(i===0&&!valid?'禁用':rom[a].inst||'—',478,y,i===0?Y:M,15,'right')
      }
    }
    path(507,151,546,151,color,t-1.3)
    block(546,55,237,199,'输出   /   '+(valid?'控制字':'拦截'),color)
    const groups=packed(s)
    label(groups.slice(0,6).join(' '),665,119,C,18)
    label(groups.slice(6).join(' '),665,153,Y,18)
    label('15 位  ·  * 按 0 填',665,191,M,15)
    label(!valid?'需另行处理':o.bad?'错误写寄存器':o.mode?'直接计算':'地址  '+addr,665,225,color,17)
    for(let i=0;i<9;i++){
      const x=57.5+i*85.5
      wire([[665,254],[665,274],[x,274],[x,328]],t-2.1-i*.14,o.bad&&i===2?R:i%2?B:C)
      rect(x-22,288,44,26,'#0b1a2e',6)
      label(groups[i],x,301,W,14)
    }
    focus(396,156,230,208,Math.sin(Math.PI*clamp(t-1)),color)
    bus(k,s,op===99?[0,3]:[2,6,8],o.bad)
    if(!valid)return ['该编码不在此整数译码表中，未向普通写端放行。',R]
    if(o.bad)return ['sw 只许写内存。误开 RegWEn 后，偏移低五位还会被当成 rd。',R]
    if(eq&&lt)return ['E 和 L 同为 1，普通比较器不会产生这组输入。表中仍有这一行。',Y]
    return [inst+'   /   11 位地址 '+addr+'   ·   PCSel = '+s[0]+'   ·   RegWEn = '+s[2]+'   ·   MemRW = '+s[7],color,
      (o.mode?'组合逻辑直接求值':'读取 ROM 第 '+addr+' 行')+'。九组输出共 15 位，星号位按零填充。支持普通整数运算、访存、分支与跳转。']
  }
}))

// Extra views for lecture 21. One register edge ends each example.
;(()=>{
  function sink(k,x,y,name,val,t,c,less,broken=false) {
    const {ripple,shakeAt,spring,tile}=k
    const dx=broken?shakeAt(t):0
    const dy=less||t<0?0:9*(1-spring(t*3))
    tile(x+dx,y+dy,135,name,t<0?'等待 ↑':val,c,t>=0)
    ripple(x,y,c,t*2)
  }
  NightLab.register('co_jal_jalr_wb',film({
    controls:menu('jr','指令',['jal','jalr'])+num('off','偏移（字节）',-128,128),
    fault:'破坏 · WBSel 错选 ALU',initial:{jr:0,off:32},seconds:5.4,
    story:p=>p<3?{jr:0,off:32}:{jr:1,off:5},
    change:(s,key)=>{if(key==='jr')s.off=s.jr?5:32},
    paint(k,p,{jr,off,bad},lab,less) {
      const {bg,tile,wire,label,glass,focus,C,B,R,M,Y,W,rect,clamp,alarm}=k
      const t=lab?p/2:jr?p-3:p
      const sum=(jr?0x2000:0x1000)+off, target=jr?sum&~1:sum
      const odd=!jr&&(off&1), trap=!!(target&2), stop=odd||trap
      const link=bad?sum:0x1004, warn=bad?R:Y, pcColor=stop?R:C
      const delta=off>=0?'+'+off:String(off), h=n=>hex(n,4)
      const code=jr?'jalr ra, '+off+'(t0)':'jal ra, '+delta
      bg(118+566*clamp(t/2.5),157,bad||stop?R:C)
      label(code,22,28,W,21,'left')
      label(stop?'RV32I   /   '+(odd?'J 型偏移不可编码':'指令地址未对齐'):'单周期   /   两条并行加法路径',778,28,stop?R:M,16,'right')
      if(stop&&lab)alarm(t)
      wire([[157,88],[186,88],[186,135],[230,135]],t*1.25,C,!jr)
      wire([[157,160],[186,160],[186,135],[230,135]],t*1.25,C,!!jr)
      wire([[157,231],[205,231],[205,161],[230,161]],t*1.25,B,!odd)
      wire([[95,110],[95,120],[12,120],[12,299],[230,299]],t*1.25,Y)
      wire([[365,148],[436,148]],(t-1)*1.6,pcColor,!odd)
      wire([[365,299],[436,299]],(t-1)*1.6,Y,!bad)
      wire([[365,148],[393,148],[393,278],[436,278]],(t-1)*1.6,R,bad&&!odd)
      wire([[579,148],[644,148]],(t-1.7)/.68,pcColor,!stop)
      wire([[579,299],[644,299]],(t-1.7)/.68,warn,!stop)
      tile(95,88,124,'当前 PC','0x1000',jr?Y:C)
      tile(95,160,124,'t0','0x2000',C,!!jr)
      tile(95,231,124,'ImmGen · '+(jr?'I':'J'),odd?'需偶数':delta,odd?R:B)
      tile(298,148,135,'ALU · 加',t>=.8&&!odd?h(sum):'A + B',C)
      tile(298,299,135,'独立加四器',t>=.8?'0x1004':'PC + 4',Y)
      label('ASel = '+(jr?0:1)+'   BSel = 1',298,94,B,15)
      label('基址取 '+(jr?'t0':'PC'),298,197,C,15)
      for(const [y,title,value,tone] of [
        [148,'PCSel = 1',odd?'—':h(target),pcColor],
        [299,'WBSel = '+(bad?1:2),h(link),warn]
      ]){
        glass(436,y-37,143,74,tone,.78)
        label(title,507,y-14,tone,16)
        label(t>=1.6&&!odd?value:'···',507,y+14,W,19)
      }
      label(jr?'和的 bit 0 清零':'目标直接通过',507,90,pcColor,15)
      label(bad?'来源 1 · ALU':'来源 2 · PC+4',507,240,warn,15)
      sink(k,711,148,'下一 PC',h(target),stop?-1:t-2.38,C,less)
      sink(k,711,299,'ra  /  x1',h(link),stop?-1:t-2.38,warn,less,bad)
      if(stop)for(const y of [148,299])label('×',609,y,R,26)
      const edge=t>=2.38&&!stop
      rect(679,207,29,3,edge?C:M,1)
      rect(707,190,3,20,edge?C:M,1)
      rect(707,190,30,3,edge?C:M,1)
      label(stop?'禁止提交':edge?'同沿锁存':'等待边沿',709,230,stop?R:edge?C:M,15)
      label('PC ← '+(jr?'(t0 + imm) & ~1':'PC + imm'),22,363,pcColor,17,'left')
      label('ra ← '+(bad?'ALU':'PC + 4')+'   /   RegWEn = 1',778,363,warn,17,'right')
      focus(298,222,164,228,Math.sin(Math.PI*clamp(t-.3)),C)
      focus(711,223,157,244,Math.sin(Math.PI*clamp((t-2)/.98)),warn)
      if(odd)return ['jal 的偏移最低位固定为 0，奇数偏移无法编码。请改用 4 的倍数。',R]
      if(trap)return [h(target)+' 的 bit 1 仍为 1。本例无压缩指令，触发对齐异常，ra 不写入。',R]
      if(bad)return [sum===0x1004?'两路恰好都是 0x1004，换个偏移就会暴露错误。':'误取 ALU 原始和 '+h(sum)+'，返回地址应为 0x1004。目标通路仍然正确。',R]
      return [t<.85?(jr?'jalr 用 t0 作基址。加四器仍读取当前 PC。':'jal 从当前 PC 出发。偏移量和常数 4 分别进入两条加法路径。'):
        t<1.95?(jr?h(sum)+' 清最低位得到 '+h(target)+'。加四器同时算出 0x1004。':'ALU 算得 '+h(target)+'。另一条路同时算出 0x1004。'):
        '同一上升沿，PC 取 '+h(target)+'，ra 通过 WBSel=2 取回 0x1004。',C]
    }
  }))

  NightLab.register('co_lui_auipc_path',film({
    controls:menu('au','指令',['lui','auipc'])+
      menu('base','PC',['0x1000','0x101C','0x7000','0xFFFC'])+
      menu('field','高 20 位',['0x12345','0x00000','0x80000','0xFFFFF']),
    fault:'破坏 · auipc 错取 PC+4',initial:{au:0,base:0,field:0},seconds:5.4,
    story:p=>({au:+(p>=3)}),
    paint(k,p,{au,base,field,bad},lab,less) {
      const {bg,tile,wire,label,focus,C,B,R,M,Y,W,rect,clamp,spring}=k
      const bypass=bad&&!au
      bad=bad&&!!au
      const t=lab?p/2:au?p-3:p
      const pc=[0x1000,0x101C,0x7000,0xFFFC][base]
      const high=[0x12345,0,0x80000,0xfffff][field], imm=high<<12
      const a=pc+(bad?4:0), out=au?a+imm:imm, tone=bad?R:au?Y:C
      const pcHex=n=>hex(n,4)
      bg(143+515*clamp(t/2.42),194,tone)
      label((au?'auipc':'lui')+' x5, '+hex(high,5),22,25,W,20,'left')
      label('ImmSel = U   /   BSel = 1   /   WBSel = 1',778,25,M,15,'right')
      label('inst[31:12]  原位保留',257,61,B,16)
      label(t<.62?'rd  ·  opcode':'低 12 位接零',625,61,t<.62?M:C,16)
      const bits=bin(high,20)+bin((5<<7)|(au?0x17:0x37),12)
      for(let j=0;j<32;j++){
        const x=26+j*23.4, dt=t-.5-.021*(j-20)
        const zero=j>=20&&dt>=0, color=j<20?B:zero?C:M
        const y=79+(zero&&!less?11*(1-spring(dt*4)):0)
        rect(x,y,20,29,color+'2e',4)
        label(zero?'0':bits[j],x+10,y+15,color,17)
      }
      wire([[104,113],[104,153]],(t-.73)*3.4,B)
      wire([[178,175],[272,175],[272,206],[336,206]],(t-1)*1.95,B)
      wire([[178,286],[212,286],[212,240],[336,240]],t*1.65,Y,!!au&&!bad)
      wire([[178,286],[266,286],[266,323],[336,323]],t*1.35,C)
      wire([[410,301],[410,269]],(t-.77)*2.2,R,bad)
      wire([[484,223],[641,223]],(t-1.7)/.68,tone)
      wire([[484,323],[641,323]],(t-1.7)/.68,C)
      tile(104,175,148,'ImmGen · U',t>.95?hex(imm):'拼接中',B)
      tile(104,286,148,'当前 PC',pcHex(pc),Y)
      label('B · 立即数',250,151,B,15)
      label(!au?'A · 无关':bad?'A · 错接加四器':'A · 当前 PC',254,217,!au?M:tone,15)
      k.glass(336,177,148,92,tone,.87)
      label('ALU · '+(au?'A + B':'传 B'),410,202,tone,17)
      label(t<1.55?'···':hex(out),410,237,W,19)
      tile(410,323,148,'PC + 4',pcHex(pc+4),C)
      label('WBSel = 1',562,201,tone,15)
      label('PCSel = 0',562,301,C,15)
      sink(k,709,223,'x5',hex(out),t-2.38,tone,less,bad)
      sink(k,709,323,'下一 PC',pcHex(pc+4),t-2.38,C,less)
      label('ASel = '+(au?1:'*')+'    RegWEn = 1    MemRW = 0',22,369,M,15,'left')
      label(bypass?'A 端误接 · lui 忽略 A':bad?'结果偏大 4':'复用 ImmGen 与 ALU',778,369,tone,15,'right')
      focus(626,94,296,50,Math.sin(Math.PI*clamp(t)),C)
      focus(410,223,170,115,Math.sin(Math.PI*clamp(t-1)),tone)
      if(bypass)return ['A 端误接 PC+4，lui 只传 B，结果保持正确。选 auipc 后再次注入故障。',Y]
      if(bad)return ['误接 PC+4 得到 '+hex(out)+'，正确值为 '+hex(pc+imm)+'。下一 PC 不受影响。',R]
      return [t<1?(au?'auipc 取当前 PC '+pcHex(pc)+'，另一路继续生成 U 型立即数。':'上端 20 位原样保留。低 12 位接零，rd 和 opcode 不进入立即数。'):
        t<2?(au?pcHex(pc)+' + '+hex(imm)+' = '+hex(out)+'，只保留低 32 位。':'ImmGen 输出 '+hex(imm)+'。ALU 传 B，不需要读出零寄存器。'):
        'x5 ← '+hex(out)+'，PC ← '+pcHex(pc+4)+'。原 ALU 已支持传 B 和加法，无需新增部件。',tone]
    }
  }))
})()

// Component model of lecture 22, independently of the bundled stage estimates.
;(()=>{
  const ops=['add','sw','beq','lw']
  NightLab.register('co_crit_path_calc',film({
    controls:menu('op','追踪指令',ops)+slider('rf','寄存器读',50,100)+slider('mem','内存读',60,200),
    fault:'超频 · 周期压至 600 ps',initial:{op:3,rf:100,mem:200},
    story:p=>({op:[0,0,1,2,3,3][Math.min(5,Math.floor(p))]}),seconds:4.5,
    paint(k,p,{op,rf,mem,bad},lab,less){
      const {bg,label,rect,glass,clamp,spring,ripple,path,glow,focus,C,Y,R,B,W,M,L}=k
      const read=210+rf, addr=Math.max(read,280)+20+170
      const sel=Math.max(read,280)+70+20
      const totals=[addr+50,addr+150,Math.max(470,sel)+50,addr+mem+50]
      const limit=Math.max(...totals), period=bad?600:limit
      const critical=ops.filter((_,i)=>totals[i]===limit).join(' / ')
      const stage=Math.min(5,Math.floor(p))
      const u=lab?p/6:stage===5?1:p-stage
      const phase=clamp(u*1.26), hot=totals[op]>period?R:C
      const parts=[['PC.Q',30],['IMEM',180],op===2||read<280?['译码',70]:['RF',rf],
        ['MUX',20],['ALU',170]]
      if(op===1)parts.push(['写存',150])
      else{
        if(op===3)parts.push(['读存',mem])
        parts.push([op===2?'选 PC':'写回',20],['建立',30])
      }
      bg(80+625*phase,125,bad?R:C)
      label(ops[op]+'   /   关键路径分解',22,25,W,19,'left')
      label('单位 ps   ·   上行增量   /   下行累计',779,25,M,15,'right')
      const w=752/parts.length
      let at=0
      parts.forEach(([part,cost],i)=>{
        const x=25+w*(i+.5), dt=phase*parts.length-i
        const col=dt<0?M:at+cost>period?R:i===2?Y:B
        const y=87+(less||dt<0?0:7*(1-spring(dt*2)))
        glass(x-w/2+4,y-36,w-8,72,col,dt>=0?.86:.24,10)
        label(part,x,y-16,col,16)
        label('+'+cost,x,y+9,W,16)
        at+=cost
        path(x-w/2,115,x+w/2,115,col,dt)
        label(at,x,141,dt>=1?col:M,16)
        ripple(x,140,col,(dt-1)*1.9)
      })
      const note=['两个读口并行，ALU 在 '+addr+' ps 交付。写回选择和建立再用 50 ps。',
        '写口等 max('+addr+', '+read+', 280) 再加 150。写入时间已含采样余量。',
        '目标 470，PCSel 为 '+sel+'。跳转 520，不跳 '+(sel+50)+'，取较慢方向。',
        '地址 '+addr+'，读数 '+(addr+mem)+'。写回再用 20，最后留下 30 建立时间。']
      label(!lab&&stage===0?'机器码在 210 ps 就绪。寄存器读到 310，立即数到 270，主译码到 280。':note[op],400,172,W,16)
      const x0=82, scale=.735, end=x0+period*scale
      label('周期 '+period+' ps',end,205,bad?R:Y,15)
      label('最慢  '+critical,22,205,Y,16,'left')
      label('余量',750,205,M,15)
      totals.forEach((d,i)=>{
        const y=235+i*39, x=x0+d*scale, active=i===op
        const col=d>period?R:d===limit?Y:active?C:B
        label(ops[i],25,y,active?W:M,17,'left')
        rect(x0,y-11,564,22,L,5)
        rect(x0,y-11,d*scale,22,col+'50',5)
        if(active){
          path(x0,y,x,y,col,phase)
          glow(x0+scale*d*k.ease(phase),y,24,col,.45)
        }
        if(d>period)rect(end,y-11,x-end,22,R+'ac',4)
        label(d,x-25,y,W,15)
        label((d<period?'+':'')+(period-d),750,y,col,17)
      })
      rect(end-1,218,2,152,bad?R:Y,1)
      focus(398,235+op*39,761,36,.85*Math.sin(Math.PI*phase),hot)
      if(bad)return ['600 ps 时，'+ops.filter((_,i)=>totals[i]>period).join('、')+' 超时。最慢一路还缺 '+(limit-period)+' ps。',R]
      return ['T ≥ '+limit+' ps    /    f ≤ 1000 ÷ '+limit+' ≈ '+(1000/limit).toFixed(3)+' GHz    /    '+critical+' 限制主频',Y]
    }
  }))
})()

﻿
;(()=>{
  // Render the gate symbol and propagate a value only after its input pulse arrives.
  function gate(k,x,y,op,c) {
    const {g,stroke,label,ring,rect}=k
    g.beginPath()
    if(op==='AND'){
      g.moveTo(x-32,y-23);g.lineTo(x+6,y-23)
      g.arc(x+6,y,23,-Math.PI/2,Math.PI/2)
      g.lineTo(x-32,y+23);g.closePath()
    }else{
      g.moveTo(x-36,y-23)
      g.quadraticCurveTo(x+5,y-25,x+27,y)
      g.quadraticCurveTo(x+5,y+25,x-36,y+23)
      g.quadraticCurveTo(x-17,y,x-36,y-23)
    }
    g.fillStyle='#10253a';g.fill();stroke(c,2)
    label(op,x-3,y,c,14)
    if(op==='NOR')ring(x+32,y,5,c,2)
  }
  function badge(k,x,y,title,n,t,c,less,broken=false){
    const {glass,label,ripple,spring,shakeAt,M,W}=k
    const a=t>=0?c:M
    const dx=broken?shakeAt(t):0
    const dy=t>=0&&!less?7*(1-spring(t*3)):0
    glass(x-60+dx,y-26+dy,120,52,a,.77,11)
    label(title,x-49+dx,y+dy,a,15,'left')
    label(t>=0?n:'·',x+40+dx,y+dy,t>=0?W:M,21)
    ripple(x+40,y,c,t*2.5)
  }

  // A restricted RV32I table. R-type examples all use funct7=0.
  const families=[
    ['Branch',0x63,['beq','bne',null,null,'blt','bge','bltu','bgeu']],
    ['Store',0x23,['sb','sh','sw']],
    ['Load',0x03,['lb','lh','lw',null,'lbu','lhu']],
    ['OP',0x33,['add','sll','slt','sltu','xor','srl','or','and']]
  ]
  const rows=[
    ['beq / bne','*',0,0],['blt / bge',0,0,0],['bltu / bgeu',1,0,0],
    ['Store','*',0,1],['Load','*',1,0],['OP','*',1,0],['非法','*',0,0]
  ]
  const shots=[[0,4],[0,6],[1,2],[2,2],[3,0],[0,2]]
  const bits=(n,w)=>n.toString(2).padStart(w,'0')
  NightLab.register('co_ctrl_bool_gates',film({
    controls:menu('group','指令类',families.map(([s])=>s))+
      menu('fn','funct3',Array.from({length:8},(_,i)=>bits(i,3))),
    fault:'破坏 · 翻转 MemRW',seconds:5.4,initial:{group:2,fn:2},
    story(p){
      const [group,fn]=shots[Math.min(5,Math.floor(p))]
      return {group,fn}
    },
    paint(k,p,{group,fn,bad},lab,less){
      const {C,Y,M,W,L,R,B,bg,glass,rect,label,wire,focus,clamp,spring,g,stroke}=k
      const [family,op,ops]=families[group],name=ops[fn],V=+!!name
      const br=+(V&&group===0),st=+(V&&group===1),i13=(fn>>1)&1
      const U=br&i13,allow=1-(br|st),write=V&allow,mem=st^(+!!bad)
      const idx=!V?6:br?(fn<4?0:1+i13):group+2
      const t=lab?p:6*(p>=6?1:p%1)
      const warn=bad?R:Y
      bg(90+600*clamp(t/4.4),180,bad?R:C)
      label((name||'非法').toUpperCase()+'   /   '+family,20,25,V?C:R,19,'left')
      label('inst[6:2]  '+bits(op>>2,5)+'     funct3  '+bits(fn,3)+'     i13 = '+i13,780,25,W,16,'right')
      glass(14,53,251,291,B,.45,13)
      for(const [txt,x] of [['输入',64],['BrUn',132],['RegW',185],['Mem',236]])label(txt,x,74,B,14)
      rows.forEach(([title,u,r,m],i)=>{
        const y=108+35*i,on=idx===i,c=on?C:M
        if(on){
          rect(19,y-16,240,32,c+'26',7)
          rect(20,y-11,3,22,c,1)
        }
        label(title,28,y,c,14,'left')
        ;[u,r,m].forEach((v,j)=>label(v,[132,185,236][j],y,on&&v!=='*'?W:M,16))
      })
      label('* 无关位按 0 实现',139,364,M,15)
      focus(139,108+idx*35,246,34,Math.sin(Math.PI*clamp(t)),C)

      function pin(x,y,text,v,c){
        const color=v?c:M
        rect(x-35,y-13,70,26,color+'23',6)
        label(text+' '+v,x,y,color,14)
      }
      label('BrUn = B ∧ i13',286,63,B,16,'left')
      pin(322,97,'B',br,B);pin(322,129,'i13',i13,B)
      for(const y of [97,129])wire([[357,y],[459,y]],(t-.33)/1.24,B)
      gate(k,491,113,'AND',B)
      wire([[520,113],[653,113]],(t-1.57)/2.27,B)
      badge(k,714,113,'BrUn',U,t-3.84,B,less)
      label('RegWEn = V ∧ ¬(B ∨ S)',286,167,C,16,'left')
      pin(322,199,'V',V,C);pin(322,231,'B',br,C);pin(322,263,'S',st,C)
      for(const y of [231,263])wire([[357,y],[404,y]],(t-.33)/.9,C)
      gate(k,434,247,'NOR',C)
      wire([[471,247],[490,247],[490,231],[517,231]],(t-1.23)/1.03,C)
      wire([[357,199],[517,199]],(t-.33)/1.93,C)
      gate(k,549,215,'AND',C)
      label(t<1.23?'·':allow,486,268,C,15)
      wire([[578,215],[653,215]],(t-2.26)/1.58,C)
      badge(k,714,215,'RegWEn',write,t-3.84,C,less)
      label(bad?'MemRW = ¬S  ·  错接反相器':'MemRW = S',286,291,warn,16,'left')
      pin(322,323,'S',st,Y)
      if(bad){
        wire([[357,323],[455,323]],(t-.33)/1.24,Y)
        g.beginPath();g.moveTo(456,305);g.lineTo(456,341);g.lineTo(494,323);g.closePath()
        stroke(R,2);k.ring(500,323,5,R)
        wire([[505,323],[653,323]],(t-1.57)/2.27,R)
        k.alarm((t-3.84)*.75)
      }else wire([[357,323],[653,323]],(t-.33)/3.51,Y)
      badge(k,714,323,'MemRW',mem,t-3.84,warn,less,!!bad)
      label('V 合法    B 有效分支    S 有效存储    OP 取 funct7 = 0',286,365,M,15,'left')
      focus(714,323,129,61,bad?.89:Math.sin(Math.PI*clamp(t-3.84)),warn)
      if(bad)return [st?'MemRW 错变为 0，存储指令的写操作丢失。':'MemRW 错变为 1，存储器写端在非存储指令上被错误打开。',R]
      if(!V)return ['此 funct3 在当前类中无效。V=0 屏蔽寄存器写入，S=0 关闭内存写端。',R]
      if(br)return [fn<4?'相等判断不使用有无符号信息。两种写使能都关闭。':
        i13?'BLTU / BGEU 的 i13 为 1，比较器按无符号数比较。':'BLT / BGE 的 i13 为 0，比较器按补码比较。',B]
      if(st)return ['存储类只打开 MemRW。S=1 使 NOR 输出 0，寄存器写端关闭。',Y]
      return [group===2?'Load 写回寄存器，MemRW=0。即使 i13 为 1，B=0 也能阻断 BrUn。':
        'OP 有效且既非分支也非存储。NOR 输出 1，通过 V 的检查后写回。',C]
    }
  }))
})()

