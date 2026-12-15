// CS 61C · Combinational logic and state. The reader supplies the clock and reduced-motion flag.
const toggle = (action,text,danger=false) =>
  `<button data-act="${action}" aria-pressed="false" class="${danger?'nFault':''}">${text}</button>`
const select = (key,name,items) =>
  `<label>${name} <select data-field="${key}">${items.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`
const slider = (key,name,min,max,step,unit) =>
  `<label>${name} <input data-field="${key}" type="range" min="${min}" max="${max}" step="${step}"><output></output> ${unit}</label>`
const binary = (n,w=3) => n.toString(2).padStart(w,'0')
const bit = (n,i) => (n>>>i)&1
const rowOf = p => Math.min(5,Math.floor(p))

function studio({controls,init,render,change,click,pressed,seconds=6}) {
  function factory(root,k) {
    const {g,C,M,L,W,glass,rect,label,clamp,spring,focus} = k
    const fields=[...root.querySelectorAll('[data-field]')], buttons=[...root.querySelectorAll('[data-act]')]
    let state
    function sync() {
      for (const e of fields) {
        e.value=state[e.dataset.field]
        if(e.type==='range') e.nextElementSibling.textContent=e.value
      }
      for(const btn of buttons) btn.setAttribute('aria-pressed',String(!!pressed(state,btn.dataset.act)))
    }
    function reset() {state=init();sync()}
    function bind(cue) {
      function apply(name,v) {
        change(state,name,v)
        sync()
        cue(0)
      }
      for(const el of fields) el.oninput=()=>apply(el.dataset.field,+el.value)
      for(const b of buttons) b.onclick=()=>apply(b.dataset.act)
      if(click) {
        const cv=root.querySelector('canvas')
        cv.style.cursor='pointer'
        cv.onclick=e=>{
          const box=cv.getBoundingClientRect()
          const cmd=click(800*(e.clientX-box.left)/box.width,440*(e.clientY-box.top)/box.height)
          if(!cmd)return
          if(root.querySelector('.labDeck').hidden)root.querySelector('[data-mode=lab]').click()
          apply(...cmd)
        }
      }
    }
    function panel(x,y,w,h,title,c=C) {
      glass(x,y,w,h,c,.65)
      label(title,x+w/2,y+20,c,16)
      rect(x+12,y+39,w-24,1,L,0)
    }
    function pop(x,y,s,c,w,t=1,h=32) {
      g.save()
      g.translate(x,y)
      const a=k.less?1:.86+.14*spring(clamp(t))
      g.scale(a,a)
      glass(-w/2,-h/2,w,h,c,.78,9)
      label(s,0,1,c,16)
      g.restore()
    }
    function spot(x,y,w,h,c,t) {
      focus(x,y,w,h,Math.sin(Math.PI*clamp(t)),c)
    }
    function meter(x,y,w,val,cap,c) {
      rect(x,y,w,9,L,4)
      if(val>0)rect(x,y,w*clamp(val/cap),9,c,4)
    }
    const ui={...k,panel,pop,spot,meter}
    function draw(time,lab,less) {
      k.less=less
      const p=6*clamp(time/(lab?seconds:18))
      const [msg,tone=C,report=msg]=render(ui,p,lab,state)
      rect(16,384,768,43,'#0b1c30',10)
      rect(16,395,4,21,tone,2)
      label(msg,400,406,tone,16)
      return report
    }
    reset()
    return {bind,draw,reset,take:reset,start:()=>0,duration:()=>seconds,
      marks:()=>Array.from({length:7},(_,i)=>seconds*i/6)}
  }
  return Object.assign(factory,{controls:()=>controls})
}

// Every three-input product is a cube. A/B/C have mask bits 4,2,1.
// Intersecting the input with care gives the exact set of rows covered by the product.
const cubes=[]
for(let care=0;care<8;care++) for(let value=0;value<8;value++) {
  if((value&care)!==value)continue
  let rows=0,expr='',literals=0
  for(let row=0;row<8;row++)if((row&care)===value)rows|=1<<row
  for(let i=0;i<3;i++)if(bit(care,2-i)) {
    expr+='ABC'[i]+(bit(value,2-i)?'':"′")
    literals++
  }
  cubes.push({care,value,rows,expr:expr||'1',literals,neg:care^value})
}
function circuit(terms) {
  const neg=terms.reduce((n,t)=>n|t.neg,0)
  const not=bit(neg,0)+bit(neg,1)+bit(neg,2)
  const and=terms.filter(t=>t.literals>1).length
  const or=Number(terms.length>1)
  const depth=Math.max(0,...terms.map(t=>Number(t.neg!==0)+Number(t.literals>1)))+or
  // Re-evaluate the selected terms on all eight input vectors.
  let word=0
  for(let row=0;row<8;row++) if(terms.some(t=>(row&t.care)===t.value))word|=1<<row
  return {terms,not,and,or,depth,gates:not+and+or,word}
}
const designs=new Map()
function synthesize(word) {
  if(designs.has(word))return designs.get(word)
  const valid=cubes.filter(t=>(t.rows&word)===t.rows)
  const full=circuit(valid.filter(t=>t.care===7))
  // A product contained by a larger legal cube can be enlarged without adding literals.
  const prime=valid.filter(t=>!valid.some(u=>t!==u && (t.rows&u.rows)===t.rows))
  let small=full
  function cover(left,chosen) {
    if(!left) {
      const cand=circuit(chosen)
      if(cand.gates<small.gates || (cand.gates===small.gates&&cand.depth<small.depth)) small=cand
      return
    }
    for(const t of prime)if(t.rows & (left & -left))cover(left&~t.rows,[...chosen,t])
  }
  cover(word,[])
  designs.set(word,[full,small])
  return designs.get(word)
}
const masks=[0x3f,0xe8,0x96,0xfa]
NightLab.register('co_bool_simplify',studio({
  controls:select('example','规格',['十门化简','多数表决','奇校验','A + C','手动修改'])+
    select('row','输入 ABC',Array.from({length:8},(_,i)=>binary(i)))+
    toggle('small','原式 ⇄ 化简')+toggle('bad','破坏 · 将输出接反',true),
  init:()=>({word:63,example:0,row:3,small:false,bad:false}),
  pressed:(o,key)=>o[key],
  click(x,y) {
    if(y>=96&&y<352&&x>=25&&x<225) {
      const i=Math.floor((y-96)/32)
      return [x<105?'row':'flip',i]
    }
  },
  change(o,key,v) {
    if(key==='example') {o.example=v;if(v<masks.length)o.word=masks[v]}
    else if(key==='flip'){o.word^=1<<v;o.example=4;o.row=v}
    else if(key==='row')o.row=v
    else o[key]=!o[key]
  },
  render(k,p,lab,o) {
    const {C,W,Y,R,L,B,M,bg,label,rect,panel,pop,path,glow,spot,meter,clamp}=k
    const word=lab?o.word:63, useSmall=lab?o.small:p>=3, bad=lab&&o.bad
    const [full,small]=synthesize(word), active=useSmall?small:full
    const row=lab?o.row:Math.floor(Math.min(7.99,p<5?(p*1.6):(p-5)*8))
    const calculated=active.word^(bad?255:0)
    const tone=bad?R:useSmall?C:Y
    const matches=Array.from({length:8},(_,i)=>bit(word,i)===bit(calculated,i))
    const count=matches.filter(Boolean).length
    bg(100+550*k.ease(p/5),130,tone)
    panel(16,15,207,354,'真值表   /   点 Y 翻转',C)
    label('ABC',65,77,M,16);label('Y',131,77,C,16);label('实测',187,77,M,15)
    for(let i=0;i<8;i++){
      const y=112+32*i, ink=matches[i]?C:R
      if(i===row)rect(25,y-14,188,28,tone+'24',6)
      label(binary(i),65,y,i===row?W:M,16)
      rect(113,y-12,36,24,bit(word,i)?C+'33':L,5)
      label(bit(word,i),131,y,bit(word,i)?C:M,17)
      label(bit(calculated,i)+' '+(matches[i]?'✓':'×'),187,y,ink,16)
    }
    panel(240,15,340,354,useSmall?'化简后   /   合并相邻最小项':'规范 SOP   /   一行一项',tone)
    label('ABC   '+binary(row),315,78,W,18)
    label('Y = '+bit(calculated,row),516,78,tone,18)
    const n=active.terms.length
    const u=(p%1)*1.65
    for(let j=0;j<n;j++) {
      const t=active.terms[j], y=222+(j-(n-1)/2)*Math.min(58,232/n)
      const on=bit(t.rows,row), ink=on?C:M
      path(355,y,391,y,ink,on?u:-1)
      path(439,y,484,221,ink,on?u-.25:-1)
      if(on)glow(416,y,32,C,.23)
      rect(252,y-13,103,26,on?C+'24':L,5)
      label(t.expr,304,y,ink,16)
      rect(392,y-13,47,26,on?C+'40':L,5)
      label(t.literals>1?'AND':'线',415,y,on?W:M,14)
    }
    if(!n)label('常量 0',363,221,W,18)
    path(539,221,572,221,tone,u-.6)
    pop(512,221,n>1?'OR':'直连',tone,57,p%1*3)
    label('非 '+active.not+'    与 '+active.and+'    或 '+active.or,410,353,M,15)
    panel(595,15,188,354,'穷举验算',tone)
    label(count+' / 8',689,90,tone,26)
    for(let i=0;i<8;i++)rect(615+i*19,117,15,9,matches[i]?C:R,3)
    for(const [i,v] of [full,small].entries()) {
      const y=156+82*i, c=i?C:Y
      label((i?'化简':'原式')+'   '+v.gates+' 门',689,y,c,17)
      meter(611,y+18,154,v.gates,12,c)
      label('最长 '+v.depth+' 级',689,y+48,M,15)
    }
    pop(689,333,'省 '+(full.gates-small.gates)+' 门',tone,149,p*2)
    if(!lab) {
      spot(120,190,214,360,C,p)
      spot(410,192,348,360,Y,p-1)
      spot(410,192,348,360,C,p-3)
      spot(689,99,178,87,C,p-5)
    }
    if(bad)k.alarm(p)
    if(bad)return ['输出端接反    /    '+binary(row)+' 应为 '+bit(word,row)+'，实测 '+bit(calculated,row)+'。',R]
    const expression=word===63?'A′ + B′ = (AB)′   ·   德摩根定律':small.terms.map(t=>t.expr).join(' + ')||'0'
    const text=lab||p>=3?'化简式   Y = '+expression:'输入为 '+binary(row)+'    /    选中的最小项对应第 '+row+' 行'
    return [text,tone,'8 组输入已逐行比较。门数 '+full.gates+' → '+small.gates+'，最长路径 '+full.depth+' → '+small.depth+' 级。反相器可共享，每级按一个时间单位计算。']
  }
}))


// D0 is the bit addressed by 00. A stuck-low S1 diverts channels 2 and 3.
const logicNames=['常量 0','NOR','B 且非 A','非 A','A 且非 B','非 B','XOR','NAND',
  'AND','XNOR','B','A → B','A','B → A','OR','常量 1']
NightLab.register('co_mux_router',studio({
  controls:select('word','数据端',logicNames)+toggle('hi','拨动 S1')+toggle('lo','拨动 S0')+
    [0,1,2,3].map(i=>toggle('d'+i,'D'+i)).join('')+toggle('bad','破坏 · S1 卡在 0',true),
  init:()=>({word:6,s:0,bad:false}),
  pressed:(o,key)=>key==='hi'?bit(o.s,1):key==='lo'?bit(o.s,0):key==='bad'?o.bad:bit(o.word,+key[1]),
  click(x,y) {
    if(y>=92&&y<324&&x<122)return ['d'+Math.floor((y-92)/58)]
    if(x>125&&x<333&&y>310&&y<373)return [x<227?'hi':'lo']
  },
  change(o,key,v) {
    if(key==='word')o.word=v
    else if(key==='bad') {o.bad=!o.bad;if(o.bad)o.s|=2}
    else if(key[0]==='d')o.word^=1<<Number(key[1])
    else o.s^=key==='hi'?2:1
  },
  render(k,p,lab,o) {
    const {C,W,B,R,L,M,label,pop,path,rect,glass,glow,bg,panel,spot}=k
    const word=lab?o.word:p<5?6:9, s=lab?o.s:p<4?Math.floor(p):Math.floor(p*4)%4
    const bad=lab&&o.bad, actual=bad?s&1:s, out=bit(word,actual), tone=actual!==s?R:C
    const u=(lab||p>=4?p*4:p)%1
    bg(170+430*k.ease(u),120+actual*58,tone)
    label('4 选 1    /    '+logicNames[word],25,29,W,19,'left')
    label('请求  '+binary(s,2)+'   →   实际  '+binary(actual,2),774,29,tone,17,'right')
    label('数据端',65,70,M,16); label('2 → 4 译码',220,70,B,16)
    label('逐路相与',385,70,M,16);label('或门',490,70,M,16)
    glass(147,89,146,227,B,.53)
    for(let i=0;i<4;i++) {
      const y=121+i*58, value=bit(word,i), chosen=i===actual, c=chosen?tone:M
      const enabled=chosen&&value
      path(107,y-15,356,y-15,chosen?tone:L,chosen?u*2.3:-1,-5)
      path(286,y+9,356,y+9,c,chosen?u*2.3:-1)
      path(412,y,466,207,c,chosen?u*2.2-.85:-1)
      if(chosen)glow(385,y,50,c,.35)
      pop(65,y,'D'+i+'  '+value,value?C:M,82)
      rect(157,y-6,127,31,chosen?c+'33':L,6)
      label('E'+i+'   '+binary(i,2)+'   '+Number(chosen),220,y+10,c,15)
      rect(356,y-19,56,38,chosen?c+'33':L,8)
      label('&  '+Number(enabled),384,y,chosen?W:M,16)
    }
    pop(491,207,'≥1',tone,52,u*3)
    path(518,207,555,207,tone,u*2.2-1.18)
    panel(555,59,228,295,'S1 S0   →   输出',tone)
    for(let j=0;j<4;j++) {
      const y=129+j*39, c=j===actual?tone:M
      if(j===actual)rect(566,y-16,206,32,c+'23',6)
      label(binary(j,2)+'    D'+j+'    '+bit(word,j),669,y,c,17)
    }
    glow(669,303,51,tone,.22)
    pop(669,303,'Y = '+out,tone,163,u*2)
    for(let j=0;j<2;j++) {
      const x=174+94*j
      path(x,333,x,315,j===0&&bad?R:B,u*3)
      pop(x,349,'S'+(1-j)+'  '+bit(s,1-j),j===0&&bad?R:B,84)
    }
    label('选通 D'+actual,413,349,tone,17)
    if(!lab)spot(669,208,231,300,C,p-4)
    if(bad) {
      k.alarm(p)
      return [actual===s?'当前 S1 恰好为 0，故障潜伏。拨到 1 再看。':'S1 卡在低电平    /    请求 D'+s+'，实际选中 D'+actual+'。',R,
        '请求输出 '+bit(word,s)+'，实际输出 '+out+'。即使这两个数据位相同，选通线路也要检查。']
    }
    return ['D0 → D3    '+binary(word,4).split('').reverse().join('  ')+'     /     选择 '+binary(s,2)+' ，Y = D'+actual+' = '+out,C,
      '当前函数为 '+logicNames[word]+'，A 对应 S1，B 对应 S0。点击左侧四个 D 端可改任意一行。']
  }
}))


// One launch at t=0. The min/max envelope spans possible arrival times, not oscillations.
const timingInit=()=>({mhz:1000,slow:640,fast:40,over:false,short:false})
const fmtPs=n=>String(Math.round(n*10)/10)
NightLab.register('co_reg_timing',studio({
  controls:slider('mhz','频率',500,2000,10,'MHz')+slider('slow','最长 CL',400,850,10,'ps')+
    slider('fast','最短 CL',0,120,5,'ps')+toggle('over','破坏 · 超频违反 Setup',true)+
    toggle('short','破坏 · 缩短路径违反 Hold',true),
  init:timingInit,seconds:8,
  pressed:(o,key)=>o[key],
  change(o,key,v) {
    if(key==='over'||key==='short') {
      const field=key==='over'?'mhz':'fast'
      if(o[key])o[field]=o['old'+field]
      else {
        o['old'+field]=o[field]
        o[field]=key==='over'?2000:10
      }
      o[key]=!o[key]
    } else {
      o[key]=v
      if(key==='mhz')o.over=false
      if(key==='fast')o.short=false
    }
  },
  render(k,p,lab,o) {
    const {W,C,B,M,Y,R,L,g,bg,glow,label,rect,path,pop,stroke,spot,glass,ease,clamp}=k
    const hz=lab?o.mhz:p<4?1000:p<5?1250:500
    const fast=lab?o.fast:p<5?40:10, slow=lab?o.slow:640
    const T=1e6/hz, earliest=30+fast, latest=80+slow
    const setupSlack=T-80-latest, holdSlack=earliest-60
    const failed=setupSlack<0||holdSlack<0, color=failed?R:C
    const pos=lab?clamp(p/5.4):clamp(p/4)
    bg(97+580*pos,160,color)
    pop(104,46,'Reg1    Q',B,163)
    path(186,46,275,46,B,p*1.2)
    path(525,46,613,46,color,(p-2)*1.15)
    glass(275,13,250,67,C,.6)
    label('组合逻辑   CL',400,33,C,17)
    label(fast+' – '+slow+' ps',400,59,W,17)
    pop(698+k.shakeAt(p-3)*Number(failed),46,failed?'Reg2    X ?':'Reg2    D',color,164)
    label('cq    30 – 80 ps',104,87,M,15)
    label('T = '+fmtPs(T)+' ps    /    '+hz+' MHz',400,98,W,16)
    label('建立 80   保持 60 ps',690,87,M,15)
    const x=t=>116+t*627/Math.max(T,latest,800)
    const guide=(t,c)=>{
      g.beginPath();g.moveTo(x(t),134);g.lineTo(x(t),294);stroke(c,1.6)
    }
    // The two shaded windows are measured from different edges.
    rect(x(0),134,x(60)-x(0),160,(holdSlack<0?R:Y)+'32',2)
    rect(x(T-80),134,x(T)-x(T-80),160,(setupSlack<0?R:B)+'33',2)
    guide(0,C);guide(T,C);guide(60,holdSlack<0?R:Y);guide(T-80,setupSlack<0?R:B)
    label('0   →   Hold 60',x(0)-4,120,holdSlack<0?R:Y,14,'left')
    label('Setup 80   →   T',x(T)+3,120,setupSlack<0?R:B,14,'right')
    for (const [s,y] of [['CLK',165],['Q1',220],['D2',274]]) {
      label(s,49,y,W,17)
      rect(88,y,688,1,L,0)
    }
    g.beginPath();g.moveTo(88,177)
    for(const [time,y] of [[0,177],[0,153],[T/2,153],[T/2,177],[T,177],[T,153]])g.lineTo(x(time),y)
    g.lineTo(Math.min(775,x(T)+28),153);stroke(C,2.6)
    function envelope(y,min,max,c) {
      const l=x(min),r=x(max)
      rect(l,y-13,r-l,26,c+'24',2)
      g.beginPath();g.moveTo(88,y+12);g.lineTo(l,y+12);g.lineTo(r,y-12);g.lineTo(Math.max(763,r+12),y-12);stroke(c,2)
      g.beginPath();g.moveTo(l,y-12);g.lineTo(r,y+12);stroke(c+'aa',1.5)
      rect(l-1,y-14,2,28,c,0);rect(r-1,y-14,2,28,c,0)
    }
    envelope(220,30,80,B)
    label('最早 30   /   最晚 80 ps',x(80)+16,223,B,15,'left')
    envelope(274,earliest,latest,color)
    label('最早 '+earliest,x(earliest),306,holdSlack<0?R:Y,14)
    label('最晚 '+latest,x(latest),306,setupSlack<0?R:C,14)
    const now=x(pos*Math.max(T,latest))
    if(p<5.5) {
      glow(now,211,54,W,.13)
      rect(now-1,134,2,156,W+'99',0)
      k.ripple(x(latest),262,color,(pos*Math.max(T,latest)-latest)/150)
    }
    pop(204,348,'保持余量   '+fmtPs(holdSlack)+' ps',holdSlack<0?R:Y,358)
    pop(596,348,'建立余量   '+fmtPs(setupSlack)+' ps',setupSlack<0?R:C,358)
    if(!lab) {
      spot(205,218,368,48,B,p-1)
      spot(398,275,746,66,C,p-2)
      spot(596,348,367,51,C,p-4)
    }
    if(failed) {
      k.alarm(p)
      if(holdSlack<0)glow(x(earliest),274,48,R,.51)
      if(setupSlack<0)glow(x(latest),274,48,R,.51)
    }
    const msg=holdSlack<0?(setupSlack<0?'两项都违例。既要延长周期，又要延缓最早变化。':'保持违例   /   新信号过早到达，同一个时钟沿仍在采集旧值。')
      :setupSlack<0?'建立违例   /   下一个上升沿来得太早，采样结果无法保证。'
      :'两项满足    /    最小周期 '+(latest+80)+' ps    ·    主频上限 '+(1000/(latest+80)).toFixed(3)+' GHz'
    return [msg,color,'Hold = 30 + '+fast+' − 60 = '+fmtPs(holdSlack)+' ps。Setup = '+fmtPs(T)+' − 80 − '+slow+' − 80 = '+fmtPs(setupSlack)+' ps。阴影为保护窗口，交叉带表示可能变化的范围。']
  }
}))


// Mealy detector. Y is the value sampled on the edge, before the PS register changes.
function transition(ps,x,overlap) {
  return {ps,x,next:!x||ps===3?0:ps===2?(overlap?2:0):ps+1,y:Number(ps===2&&x===1)}
}
function initialFSM() {
  return {q:0,x:1,overlap:false,bad:false,edge:null,inputs:'',outputs:''}
}
NightLab.register('co_fsm_machine',studio({
  controls:toggle('zero','输入 0')+toggle('one','输入 1')+toggle('tick','↑ 触发时钟沿')+
    toggle('overlap','允许重叠')+toggle('bad','破坏 · 注入非法态 11',true),
  init:initialFSM,seconds:3,
  pressed:(o,key)=>key==='zero'?!o.x:key==='one'?o.x:o[key],
  change(o,key) {
    if(key==='tick') {
      o.edge=transition(o.q,o.x,o.overlap)
      o.q=o.edge.next
      o.inputs=(o.inputs+o.x).slice(-12)
      o.outputs=(o.outputs+o.edge.y).slice(-12)
      o.bad=false
    } else {
      o.edge=null
      if(key==='bad'){o.bad=!o.bad; o.q=o.bad?3:0}
      if(key==='one'||key==='zero')o.x=Number(key==='one')
      if(key==='overlap')Object.assign(o,initialFSM(),{overlap:!o.overlap})
    }
  },
  render(k,p,lab,o) {
    const {g,W,C,R,B,Y,M,L,rect,stroke,label,glow,ring,glass,bg,path,pop,panel,spot,ease,clamp}=k
    const shot=rowOf(p), u=lab?p/6:p-shot
    const sequence='110111', from=[0,1,2,0,1,2]
    const overlap=lab&&o.overlap
    const edge=lab?(o.edge||transition(o.q,o.x,overlap)):transition(from[shot],+sequence[shot],false)
    const {ps,x,next,y}=edge
    const armed=!lab||!!o.edge, fired=armed&&u>=.67, bad=ps===3
    const current=fired?next:ps, t=armed?(u-.26)/.41:-1
    const tone=bad&&!fired?R:y?Y:C
    const lamp=fired&&y
    const trail=lab?o.inputs:sequence.slice(0,shot+1)
    const reports=lab?o.outputs:'000001'.slice(0,shot+1)
    bg(145+435*ease(t),188,tone)
    panel(16,14,372,309,overlap?'允许重叠    /    输入 X  ·  输出 Y':'不重叠    /    输入 X  ·  输出 Y',C)
    panel(404,14,380,309,'状态寄存器与组合逻辑',tone)
    const centers=[[105,147],[301,147],[202,262]]
    function arrow(start,end,caption,cx,cy,x0,y0,ax,ay,bx,by,x1,y1) {
      const selected=ps===start&&x===end
      const ink=selected?tone:M
      g.beginPath();g.moveTo(x0,y0)
      g.bezierCurveTo(ax,ay,bx,by,x1,y1)
      stroke(selected?ink:ink+'82',selected?3:1.6)
      const angle=Math.atan2(y1-by,x1-bx)
      g.save();g.translate(x1,y1);g.rotate(angle)
      g.beginPath();g.moveTo(-10,-5);g.lineTo(0,0);g.lineTo(-10,5);stroke(ink,2);g.restore()
      label(caption,cx,cy,ink,15)
      if(!selected||t<0||t>1)return
      const a=ease(t),b=1-a
      const curve=(d,e,f,h)=>b*b*b*d+3*b*b*a*e+3*b*a*a*f+a*a*a*h
      const X=curve(x0,ax,bx,x1),Z=curve(y0,ay,by,y1)
      glow(X,Z,28,tone,.6);ring(X,Z,5,W,3)
    }
    arrow(0,1,'1/0',203,164,142,147,175,147,229,147,264,147)
    arrow(1,0,'0/0',203,77,279,119,237,76,170,76,128,119)
    arrow(0,0,'0/0',61,224,74,168,23,185,50,222,99,184)
    arrow(1,1,'1/0',288,226,277,175,266,194,242,212,225,234)
    arrow(2,0,'0/0',156,198,179,234,164,213,141,195,129,175)
    if(overlap)arrow(2,1,'1/1',309,277,236,272,321,307,307,213,237,248)
    else arrow(2,1,'1/1',89,270,166,269,118,286,83,246,102,184)
    centers.forEach(([a,b],idx)=>{
      const selected=idx===current, c=selected?tone:idx===next?B:M
      if(selected)glow(a,b,67,c,.35)
      ring(a,b,35,c,selected?3:1.7)
      label('S'+idx,a,b-8,c,19)
      label(binary(idx,2),a,b+14,W,15)
      if(idx===next&&armed)k.ripple(a,b,tone,(u-.67)*3.5)
    })
    if(bad&&!fired){pop(202,301,'非法态 11  →  00',R,186);k.alarm(p)}
    pop(465,96,'X = '+x,B,92)
    path(512,96,564,96,B,u*4)
    glass(565,67,198,73,C,.64)
    label('次态逻辑',664,86,C,16)
    label('D = '+binary(next,2),664,116,W,19)
    path(665,141,665,176,C,u*3.3-.67)
    glass(566,177,197,66,tone,.8)
    label('↑  状态寄存器',664,194,tone,15)
    label('Q = '+binary(current,2),664,224,W,20)
    path(566,218,537,218,Y,fired?(u-.67)*6:-1)
    path(537,218,537,122,Y,fired?(u-.78)*6:-1)
    path(537,122,565,122,Y,fired?(u-.88)*7:-1)
    path(465,113,465,165,B,u*4)
    path(537,185,518,185,Y,u*4)
    glass(417,165,101,64,Y,.55)
    label('输出逻辑',467,182,Y,15)
    label('Y = '+y,467,210,W,18)
    path(465,230,465,260,Y,armed?(u-.38)*3:-1)
    if(lamp)glow(465,281,48,Y,.74)
    ring(465,281,20,lamp?Y:M,lamp?5:2)
    label(fired?y:'·',465,282,lamp?Y:M,19)
    label(!armed?'等待时钟沿':fired?'已采样':'沿前计算',550,282,tone,16)
    const rise=armed?ease((u-.61)*9):0
    g.beginPath();g.moveTo(619,295);g.lineTo(672,295);g.lineTo(672,295-rise*28);g.lineTo(752,295-rise*28);stroke(C,2.4)
    label('CLK',643,271,M,14)
    const show=s=>(armed&&!fired?s.slice(0,-1):s)||'—'
    label('输入   '+show(trail),27,353,B,16,'left')
    label('沿上报告   '+show(reports),425,353,Y,16,'left')
    if(armed)spot(665,210,210,80,tone,(u-.5)*3)
    const desc=binary(ps,2)+'  遇 '+x+'  →  '+binary(next,2)+'     /     Y = '+y
    if(!armed)return [desc+'    ·    按 ↑ 采样',tone,bad?'非法状态的两条转移都回 00。触发一次时钟检查恢复。':'先选择输入，再触发时钟。当前只算出了候选次态，寄存器尚未更新。']
    return [desc+'    ·    '+(fired?'已提交':'等待上升沿'),tone,
      fired?(y?'本沿检测到 111，取走沿前的 Y，随后更新状态。':'本沿报告 0，状态寄存器已更新。可继续输入下一位。'):'当前沿的 D 和 Y 由沿前状态确定。']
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

const probes=btn('a',0,'A=0')+btn('a',1,'A=1')+btn('b',0,'B=0')+btn('b',1,'B=1')
function assignment(t,lab,s){
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const n=lab?2*s.a+s.b:k===5?Math.min(3,Math.floor(v*4)):2
 return [u,k,v,n,n>>>1,n&1]
}
function invert(K,x,y,val,c){
 K.g.beginPath();K.g.arc(x,y,10,0,2*Math.PI)
 K.g.fillStyle='#0c1729';K.g.fill();K.stroke(c,2.5)
}
function gate(K,x,y,isOr,s,c){
 const {g,stroke,label}=K
 g.save()
 g.translate(x,y);g.scale(s,s);g.beginPath()
 if(isOr){
  g.moveTo(-62,-63);g.bezierCurveTo(16,-63,46,-34,74,0)
  g.bezierCurveTo(46,34,16,63,-62,63)
  g.quadraticCurveTo(-24,0,-62,-63)
 }else{
  g.moveTo(-51,-63);g.lineTo(5,-63);g.arc(5,0,63,-Math.PI/2,Math.PI/2)
  g.lineTo(-51,63)
 }
 g.closePath();g.fillStyle='#13273d';g.fill();stroke(c,2.3)
 label(isOr?'OR':'AND',2,0,c,20);g.restore()
}

install('co_demorgan_bubble',probes+btn('dual',0,'反相与 → 或')+btn('dual',1,'反相或 → 与')+
 btn('bad',1,'破坏 · 忘记换门',true)+btn('bad',2,'破坏 · 漏 B 泡',true)+btn('bad',0,'恢复等价变形'),
 {a:1,b:0,dual:0,bad:0},(K,s,t,lab)=>{
 const {g,label,line,path,glass,dot,badge,focus,ripple,mix,spring,ease,sweep,C,W,Y,M,R}=K
 const [u,k,v,n,a,b]=assignment(t,lab,s)
 const oldOr=!!s.dual,newOr=s.bad===1?oldOr:!oldOr
 const op=(or,x,y)=>or?x|y:x&y
 const left=(a,b)=>1-op(oldOr,a,b)
 const right=(a,b)=>op(newOr,1-a,s.bad===2?b:1-b)
 const moving=k===2,after=k>=3,changed=after&&s.bad
 const c=changed?R:after?col:Y
 const actual=after?right(a,b):k?left(a,b):op(oldOr,a,b)
 const join=oldOr?'∨':'∧',swap=newOr?'∨':'∧'
 label('¬(A '+join+' B)   '+(changed?'≠':'≡')+'   ¬A '+swap+' '+(s.bad===2?'':'¬')+'B',276,84,c,20)
 const mid=249,y=214
 for(let j=0;j<2;j++){
  const Y1=y+(j?38:-38),X1=mid-61
  const aa=j?b:a,tone=aa?Y:C
  line([68,Y1],[220,Y1],tone+'99')
  path(71,Y1,180,Y1,tone,v*1.48)
  dot([51,Y1],(j?'B':'A')+aa,tone,21,v)
 }
 line([303,y],[456,y],c)
 gate(K,mid,y,after?newOr:oldOr,k===3?.82+.18*spring(v*1.5):1,c)
 if(k===1)invert(K,mid+80,y,1,Y)
 if(moving||after){
  for(let j=0;j<2;j++){
   if(j&&s.bad===2&&after)continue
   const xx=mid-61,yy=y+(j?38:-38),m=after?1:ease(v)
   const X=mix(mid+80,xx,m),Y1=mix(y,yy,m)+(j?65:-65)*Math.sin(m*Math.PI)
   if(moving)path(mid+80,y,xx,yy,Y,v,j?65:-65)
   invert(K,X,Y1,1,c)
   if(after){
    label((j?1-b:1-a),158,yy+(j?28:-28),c,16)
    if(k===3)ripple(xx,yy,c,v)
   }
  }
 }
 dot([466,y],moving?'·':actual,c,22,v)
 label(moving?'变形中，暂不采样':k===0?'反相前':'当前输出',461,266,c,15)
 badge(277,340,452,'原式 '+left(a,b)+'     目标式 '+right(a,b)+'     '+(left(a,b)===right(a,b)?'本行一致':'本行不等'),c,16,38)
 glass(537,62,239,302,c,.51)
 label('AB     原式    目标式',657,95,W,16)
 let errors=0
 for(let j=0;j<4;j++){
  const rowY=145+48*j,l=left(j>>1,j&1),r=right(j>>1,j&1),p=l===r?C:R
  errors+=l!==r?1:0
  label(bits(j,2),579,rowY,M,17);label(l,653,rowY,p,17);label(r,733,rowY,p,17)
  if(n===j)focus(657,rowY,216,40,.8,p)
 }
 label('不等价行数   '+errors+' / 4',656,334,errors?R:col,15)
 if(changed)sweep(u-3,lab)
 return ['德摩根定律   /   推泡泡','输入 '+bits(n,2)+'   ·   反相标记穿过门体',
 s.bad?'全表出现反例，即使当前一行恰好相等，也不能认为变形成立':
 ['先求 '+(oldOr?'OR':'AND')+' 的门输出','在输出加一个反相泡，取整个表达式的反值','输出泡向左拆到两个输入端，白线代表信号连接','与、或两类门互换，两个输入都要反相',
 '两边各自计算，比较同一组 A、B 下的结果','四行全部一致，两种组合电路实现相同函数'][k],c]
 })

const indexes=seq(4,j=>btn('truth'+j,0,'D'+j+'=0')+btn('truth'+j,1,'D'+j+'=1')).join('')
install('co_decoder_truth',probes+indexes+btn('fault',1,'破坏 · 地址线交换',true)+
 btn('fault',2,'破坏 · 同时亮两路',true)+btn('fault',0,'恢复独热'),
 {a:1,b:0,truth0:0,truth1:1,truth2:1,truth3:0,fault:0},(K,s,t,lab)=>{
 const [u,k,v,n,a,b]=assignment(t,lab,s)
 const {path,dot,glass,label,badge,ripple,focus,sweep,line,mix,spring,C,Y,W,R,M}=K
 const f=seq(4,j=>s['truth'+j]),mask=f.slice().reverse().join('')
 const j=s.fault===1?(b<<1)|a:n
 const hot=seq(4,id=>Number(id===j||s.fault===2&&id===(j^1)))
 const terms=hot.map((d,i)=>d&f[i]),result=Number(terms.some(Boolean))
 const failed=s.fault===2||n!==j,c=failed?R:C
 const yy=id=>128+51*id
 glass(24,65,159,291,C,.52)
 label('原始输入',103,94,W,16)
 for(let i=0;i<2;i++){
  const y=154+106*i,w=i?b:a
  dot([78,y],(i?'B':'A')+w,w?Y:C,22,v)
  line([101,y],[137,y],M)
  invert(K,137,y,w,C)
  label('取反 = '+(1-w),103,y+38,M,14)
 }
 label('2 → 4   译码',286,88,W,16)
 label('真值位',432,88,W,16)
 label('与门',548,88,W,16)
 for(let i=0;i<4;i++){
  const y=yy(i),on=hot[i],tint=on?failed?R:Y:M
  if(on)path(184,y,218,y,tint,v*1.6)
  badge(283,y,123,bits(i,2)+'   D'+i+'='+on,tint,15,34)
  badge(433,y,65,f[i],f[i]?C:M,16)
  path(346,y,399,y,tint,on?v*1.5:-1)
  path(465,y,518,y,tint,on?v*1.9:-1)
  badge(549,y,57,terms[i],terms[i]?Y:M)
  path(579,y,671,196,terms[i]?Y:dim,terms[i]?v*2:-1)
  if(on&&k>=2){focus(361,y,303,41,.55,tint);ripple(284,y,tint,v)}
 }
 dot([702,196],'OR',c,27,v)
 label('F = '+result,702,mix(262,243,spring(v)),c,19)
 label('独热码  '+hot.slice().reverse().join(''),315,339,c,16)
 label('理想 4:1 MUX   →   '+f[n],603,339,col,16)
 if(failed)sweep(t,lab)
 return ['译码器构造任意二输入函数','f3…f0 = '+mask+'      AB = '+bits(n,2),
  s.fault===1?'若交换地址线，01 与 10 对调。对称函数可能掩盖错误，改动单个真值位再试':
  s.fault?'同时启用两个最小项，破坏独热条件，OR 不再保证等于选中的输入':
  ['A 为地址高位，B 为低位，共四种输入组合','正反两组线组成四个最小项，按地址选择一个','只允许 D'+n+' 为 1，其他三路为零',
   '四个真值位可自由指定，合计 2⁴ 种布尔函数','四路选通结果做 OR，恰好等于 MUX 读出的 f'+n,'枚举输入 00、01、10、11，检查输出是否符合真值表'][k],c]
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

function wave(K,events,y,now,color){
 const {line,rect,label}=K,x=t=>142+t*68
 for(let j=0;j<events.length;j++){
  const [start,d]=events[j],end=events[j+1]?.[0]??9
  const sy=v=>y+(v==='?'?0:v?-13:13),p=sy(d)
  const c=d==='?'?K.R:color
  if(j)line([x(start),sy(events[j-1][1])],[x(start),p],now>=start?c:dim,2)
  line([x(start),p],[x(end),p],dim,2)
  if(start<=now)line([x(start),p],[x(Math.min(now,end)),p],c,2.5)
  if(d==='?'){
   rect(x(start),y-14,x(end)-x(start),28,K.R+'2c',4)
   label('?',(x(start)+x(end))/2,y,K.R,15)
  }
 }
 return events.filter(([t])=>t<=now).at(-1)[1]
}
install('co_dff_edge',slider('pos','低脉冲起点（ns）',2,4)+slider('width','宽度（ns）',1,2)+
 btn('bad',1,'破坏 · 在采样沿改变 D',true)+btn('bad',0,'恢复时序'),
 {pos:3,width:1,bad:0},(K,s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const cursor=[0,2,3,4,5,8,9]
 const {label,rect,line,focus,path,ripple,sweep,badge,mix,spring,C,W,Y,R,M}=K
 const now=mix(cursor[k],cursor[k+1],v)
 const begin=s.bad?2:s.pos,end=begin+s.width
 const D=[[0,0],[1,1],[begin,0],...(end<6?[[end,1]]:[]),[6,0]]
 const clk=[[0,0],[2,1],[5,0],[8,1]]
 const ff=[[0,0],[2,begin===2?'?':1],[8,0]]
 const latch=[[0,0],[2,begin===2?0:1],...(begin===2?[]:[[begin,0]]),...(end<5?[[end,1]]:end===5?[[end,'?']]:[]),[8,0]]
 const fail=begin===2&&now>=2&&now<8||end===5&&now>=5&&now<8
 const xx=t=>142+68*t
 const tint=fail?R:C
 rect(xx(2),79,3*68,235,Y+'12',3);rect(xx(8),79,68,235,Y+'12',3)
 for(let j=0;j<=9;j++){
  const x=xx(j)
  line([x,80],[x,314],j===2||j===8?C+'7a':M+'28',1)
  label(j,x,62,M,13)
 }
 ;[D,clk,latch,ff].forEach((events,j)=>{
  const y=108+j*59,c=[W,M,Y,C][j]
  const value=wave(K,events,y,now,c)
  label(['D','CLK','锁存器','D 触发器'][j],49,y,c,15)
  badge(110,y,33,value,value==='?'?R:c)
 })
 const p=xx(now)
 rect(p-1,78,2,239,tint,0)
 label('▼',p,mix(79,84,spring(v*2)),tint,15)
 if(k===1||k===5){
  path(xx(cursor[k]),120,xx(cursor[k]),280,tint,v*1.7)
  ripple(xx(cursor[k]),286,tint,(v-.54)*2)
 }
 if(k===2||k===3)focus(xx(3.5),225,213,53,.85,Y)
 if(fail)sweep((now-(begin===2?2:5))*1.6,lab)
 label('金色底纹  CLK = 1 透明区     /     青色竖线  ↑ 采样',420,348,M,16)
 return ['锁存器与上升沿触发器','理想逻辑时序    ·    '+now.toFixed(2)+' ns',
 fail?begin===2?'采样沿恰逢 D 翻转，触发器采样无保证。问号不表示固定错误值':'脉冲结束与锁存器关闭重合，保持结果不确定':
 ['低电平期间输入先变为 1，两种器件都维持初始值','2 ns 上升沿触发器采样，锁存器开启透明窗口',
 '高电平期间输入变化可直接穿过锁存器，D 触发器保持','观察短脉冲是否出现在金色输出上，触发器仍等下一上升沿',
 '5 ns 锁存器关闭，6 ns 的 D 变化不能穿透','8 ns 再次采到稳定的 0，示意图忽略器件传播延迟'][k],tint]
 })

install('co_clock_skew',slider('skew','偏斜 s（ns）',-3,3)+slider('period','周期 T（ns）',7,14)+
 slider('slow','最长组合延迟',4,9)+slider('fast','最短组合延迟',1,3)+
 btn('skew',-2,'破坏 · 捕获提前 2 ns',true)+btn('skew',2,'破坏 · 捕获滞后 2 ns',true)+btn('skew',0,'消除偏斜'),
 {skew:0,period:10,slow:7,fast:1},({rect,label,line,path,glass,focus,sweep,ripple,mix,spring,badge,C,W,M,Y,R},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const skew=lab?s.skew:[0,0,0,-2,2,0][k],T=s.period
 const limit=T+skew-1,hold=skew+.5,late=1+s.slow,early=.5+s.fast
 const slack=[limit-late,early-hold],bad=slack.some(a=>a<0)
 const x=n=>242+n*29
 label('发射沿 0',x(0),67,W,15)
 badge(614,68,287,'捕获边沿   '+skew+' 与 '+(T+skew)+' ns',Y,15)
 for(let r=0;r<2;r++){
  const y=136+150*r,d=r?early:late,edge=r?skew:T+skew,gate=r?hold:limit
  const tone=slack[r]<0?R:r?Y:C
  glass(20,y-44,760,121,tone,.4)
  label(r?'保持检查':'建立检查',77,y-13,tone,16)
  label('余量 '+slack[r],77,y+18,tone,15)
  const a=x(r?edge:gate),b=x(r?gate:edge)
  rect(a,y-23,b-a,54,Y+'40',3)
  line([x(-3.35),y],[x(17.5),y],M+'99',1.5)
  for(const e of [0,edge]){
   line([x(e),y-27],[x(e),y+24],e===0?W:Y,2)
   label('▲',x(e),y-26,e===0?W:Y,13)
  }
  line([x(gate),y-20],[x(gate),y+30],tone,1.5)
  path(x(0),y,x(d),y,tone,v*1.7,-13)
  ripple(x(d),y,tone,(v-.6)*2.4)
  rect(x(d)-5,mix(y-4,y-8,spring(v*2)),10,16,tone,3)
  label((r?'最早变化 0.5 + '+s.fast:'最晚到达 1 + '+s.slow)+' = '+d+' ns',287,y+52,W,15)
  label((r?'不得早于 ':'不得晚于 ')+gate+' ns',599,y+52,tone,16)
  if(slack[r]<0)focus(401,y+16,765,125,.85,R)
 }
 if(bad)sweep(lab?t:v*2,lab)
 return ['时钟偏斜   /   捕获减发射','T = '+T+' ns    ·    s = '+skew+' ns',
 slack[0]<0&&slack[1]<0?'两项同时违例，单独延长周期只能改变建立检查':
 slack[0]<0?'数据晚于截止时刻，建立违例；捕获提前会压缩最长路径预算':
 slack[1]<0?'新数据过早覆盖旧值，保持违例；延长周期不能修复同沿保持':
 ['捕获沿相对发射沿滞后记正，提前记负','建立余量 = T + s − 1 − 最长组合延迟 − 1','保持余量 = 0.5 + 最短组合延迟 − s − 0.5',
 '偏斜为负时，下一捕获沿也会提早','偏斜为正时，旧值必须维持更久','两项余量都非负，忽略抖动和其他不确定性'][k],bad?R:C]
 })
})()
