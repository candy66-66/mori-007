// All traces are indexed by playback time. Rewinding never trains a predictor
// twice, commits a second write, or warms a cache by drawing an extra frame.
const green='#65efb1', faint='#50647d'
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const bin=(v,n=2)=>v.toString(2).padStart(n,'0')
const button=(key,title,danger=false)=>
 `<button data-trial="${key}" class="${danger?'nFault':''}" aria-pressed="false">${title}</button>`
const options=(titles)=>titles.map((v,i)=>button(i,v)).join('')
const marks=(n,step)=>series(n+1,i=>i*step)
function frame(t,n){
 const i=Math.max(0,Math.min(n-1,Math.floor(t)))
 return [i,Math.min(1,t-i)]
}

function install(key,html,build){
 function factory(root,kit){
  const {C,g,bg,rect,label,glass}=kit
  const buttons=[...root.querySelectorAll('[data-trial]')]
  const canvas=root.querySelector('canvas')
  let seek,time,experiment=false,highlight
  function select(key){
   if(highlight===key)return
   highlight=key
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.trial===String(key)))
  }
  function tile(x,y,w,h,text,c=C,size=16){
   rect(x-w/2,y-h/2,w,h,c+'19',7)
   kit.stroke(c+'80',1)
   label(text,x,y,c,size)
  }
  function finish(text,c=C){
   glass(19,383,762,42,c,.7,12)
   label(text,400,404,c,16)
   return text
  }
  // A local scan is also visible during film playback, when kit.alarm is muted.
  function scan(x,y,w,h,c,v){
   if(v<0||v>1)return
   const a=x+w*kit.ease(v)
   g.save()
   g.beginPath();g.rect(x,y,w,h);g.clip()
   const grad=g.createLinearGradient(a-66,0,a,0)
   grad.addColorStop(0,c+'00');grad.addColorStop(1,c+'66')
   rect(a-66,y,66,h,grad,0);rect(a-2,y,3,h,c,0)
   g.restore()
  }
  const view=build({...kit,tile,finish,scan,select})
  function reset(){view.reset();highlight=undefined;select(view.selection())}
  function press(key){
   if(!experiment)return
   const start=view.press(key,time())
   select(view.selection())
   seek(start??0)
  }
  function bind(cue,get){
   seek=cue;time=get
   for(const b of buttons)b.onclick=()=>press(b.dataset.trial)
   if(view.hit)canvas.onclick=e=>{
    const box=canvas.getBoundingClientRect()
    const key=view.hit((e.clientX-box.left)*800/box.width,(e.clientY-box.top)*440/box.height)
    if(key!=null)press(String(key))
   }
  }
  function draw(t,lab,less){
   experiment=lab
   bg(380,185,C)
   g.save()
   const msg=view.render(t,lab,less)
   g.restore()
   if(lab){
    canvas.setAttribute('aria-label',msg)
    if(view.hit)canvas.style.cursor='pointer'
   }else if(view.hit)canvas.style.cursor=''
   return msg
  }
  reset()
  return {draw,bind,reset,take:reset,start:()=>0,marks:view.marks,duration:view.duration}
 }
 factory.controls=()=>html
 NightLab.register(key,factory)
}

// A repeated token denotes a held instruction, never a second issue.
const stages=['IF','ID','EX','MEM','WB']
function pipeline(mode){
 const stall=mode===1, scheduled=mode===2
 const rows=[
  {op:mode?'lw  t0,0(s0)':'add t0,a0,a1',name:'t0 ← 42',trace:'01234',kind:0},
  {op:'add t1,t0,s1',name:'t1 ← t0+5',trace:scheduled?'..01234':stall?'.011234':'.01234',kind:1},
  {op:'addi t2,t2,1',name:'t2 ← t2+1',trace:scheduled?'.01234':stall?'..001234':'..01234',kind:2}
 ]
 if(scheduled)rows.push(rows.splice(1,1)[0])
 if(stall)rows.push({name:'○ 气泡',trace:'...234',kind:3})
 return {rows,count:stall?8:7,useCycle:scheduled||stall?5:4}
}
const pipes=series(4,pipeline)
install('co_forwarding_stall',
 options(['ALU → ALU','lw → ALU','重排 · 插入 addi'])+button(3,'破坏 · 关闭 Load-Use 停顿',true),
 ({label,rect,glass,tile,finish,path,glow,focus,alarm,scan,mix,spring,ripple,W,M,Y,C,R,B})=>{
 let selected
 const x=i=>100+150*i
 return {
  reset:()=>{selected=0}, selection:()=>selected,
  press:k=>{selected=Number(k)},
  duration:()=>pipes[selected].count*1.2,marks:()=>marks(pipes[selected].count,1.2),
  render(t,lab,less){
   const mode=lab?selected:Math.min(2,Math.floor(t/6))
   const {rows,count,useCycle}=pipes[mode]
   const [i,v]=frame(lab?t/1.2:(t-6*mode)*count/6,count)
   const cycle=i+1,u=less?1:v,bad=mode===3&&cycle>=4
   const stalled=mode===1&&cycle===4,forward=cycle===useCycle
   const colors=[C,green,B,Y]
   label('第 '+cycle+' / '+count+' 拍',28,27,W,19,'left')
   label(['连续算术','加载依赖','独立指令填空','强行放行'][mode],28,54,bad?R:C,15,'left')
   // Producers now in MEM/WB offer the previous tick's EX/MEM outputs.
   for(const j of [3,4]){
    const active=forward&&j===(mode===0?3:4)&&!bad
    const impossible=bad&&forward&&j===3
    const c=impossible?R:active?Y:'#a08656'
    path(x(j),108,400,108,c,impossible?Math.min(.48,u):active?(u-.14)*1.65:-1,j===3?-43:-83)
    label(impossible?'× 同拍逆行':j===3?'EX → EX':'MEM → EX',j===3?475:565,j===3?52:13,c,14)
    if(active){
     glow(400,119,50,Y,.23)
     tile(316,75,118,29,'t0 = 42',Y)
    }
   }
   label('停顿 '+(mode===1&&cycle>=4?1:0)+' 拍',772,39,bad?R:Y,15,'right')
   if(stalled)label('PC、IF/ID 冻结',28,84,Y,14,'left')
   else label('旧 t0 = 9   s1 = 5',28,84,M,14,'left')
   for(let s=0;s<5;s++){
    const here=rows.find(r=>r.trace[i]===String(s))
    const c=here?(bad&&here.kind===1?R:colors[here.kind]):faint
    const from=Number(here?.trace[i-1])
    const X=here&&Number.isInteger(from)&&from<s?mix(x(from),x(s),spring(u*3.3)):x(s)
    glass(x(s)-66,113,132,71,c,here ? .85 : .26,11)
    label(stages[s],x(s),131,c,16)
    if(here){
     // Show an address (not a speculative load value) in EX.
     let text=here.name
     if(here.kind===0){
      if(s<2)text=mode?'lw t0,…':'add t0,…'
      else if(mode&&s===2)text='地址 s0+0'
      else if(mode&&s===3)text='拍末出 42'
     }else if(here.kind===1){
      text=s<2?'add t1,…':s===2?(bad?'9 + 5':'42 + 5'):(bad?'t1 ← 14':'t1 ← 47')
     }
     tile(X,160,124,32,(stalled&&s<2?'Ⅱ ':'')+text,c,15)
     if(!less&&s!==from)ripple(x(s),160,c,(v-.31)*2)
    }else label('·',x(s),160,M,16)
   }
   if(stalled)focus(400,149,137,81,1,Y)
   if(bad&&forward){alarm(u);if(!less)scan(330,110,140,80,R,u)}
   // The timetable remains visible as the playhead moves, including the ID hold.
   const at=n=>254+n*69
   label('指令顺序',30,215,M,14,'left')
   rect(at(i)-30,198,60,166,(bad?R:Y)+'15',9)
   for(let j=0;j<count;j++)label(j+1,at(j),215,j===i?Y:M,15)
   rows.slice(0,3).forEach((row,k)=>{
    const y=248+k*42,c=bad&&row.kind===1?R:colors[row.kind]
    label(row.op,30,y,c,17,'left')
    Array.from(row.trace).forEach((s,j)=>{
     if(s==='.')return
     const hold=s===row.trace[j-1]
     const tint=hold?Y:j===i?c:j<i?M:faint
     tile(at(j),y,57,32,hold?'Ⅱ '+stages[s]:stages[s],tint,14)
    })
   })
   if(stalled)label('ID/EX ← 0',400,366,Y,14)
   if(bad)return finish('错误放行  ·  MEM 末尾才有 42，EX 已用旧值 9 算出 14，正确值应为 47',R)
   if(stalled)return finish('暂停 1 拍  ·  PC 与 IF/ID 保持，清空 ID/EX 的控制位，lw 继续访存',Y)
   if(mode===1&&cycle===3)return finish('检测到 EX 的 lw 要写 t0，而 ID 的 add 下一拍就要使用 t0',Y)
   if(mode===2&&cycle===4)return finish('独立的 addi 占用 EX，lw 在 MEM 取回 42，无需停顿',B)
   if(cycle>=useCycle){
    const src=mode===0?'EX/MEM':'MEM/WB'
    return finish((cycle===count?'三条完成  ·  共 '+count+' 拍':'第 '+useCycle+' 拍  ·  '+src+' 前递')+'    t1 = 42 + 5 = 47',forward?Y:green)
   }
   return finish(mode?'先算访存地址  ·  地址不能作为加载结果前递':'a0 = 40   a1 = 2  ·  第 3 拍 EX 算出 42，下一拍可用')
  }
 }
})

// A known target (e.g. BTB hit) is available at fetch. The two-bit direction
// counter is updated only after the prediction is evaluated in EX.
function train(dynamic){
 let state=1,correct=0
 return series(10,i=>{
  const actual=i%5!==4,predict=dynamic&&state>=2,prior=state
  if(predict===actual)correct++
  if(dynamic)state=Math.max(0,Math.min(3,state+(actual?1:-1)))
  return {actual,predict,prior,state,correct}
 })
}
const predictions=[train(false),train(true)]
install('co_branch_flush',options(['总猜不跳','2-bit 动态预测'])+button(2,'破坏 · 禁止冲刷',true),
 ({label,glass,rect,tile,path,hex,focus,scan,alarm,ripple,finish,mix,spring,C,Y,B,R,W,M,L})=>{
 let selected
 return {
  reset:()=>{selected=0},selection:()=>selected,
  press:k=>{selected=Number(k)},
  duration:()=>selected===2?3:20,marks:()=>selected===2?[0,1,2,3]:marks(10,2),
  render(t,lab,less){
   const dynamic=lab?selected===1:t>=12
   const broken=lab&&selected===2
   const progress=lab?(broken?t/3:t/2):t<9?t/9:dynamic?(t-12)*10/6:(t-9)*10/3
   const [i,v]=frame(progress,broken?1:10)
   const u=less?1:v
   const trace=predictions[+dynamic],row=trace[i]
   const {actual,predict,prior,state}=row
   const miss=actual!==predict,resolve=u>=.36,next=u>=.76,flush=resolve&&miss&&!broken
   const bad=broken&&resolve,cleared=flush&&u>=.57
   const base=predict?0x80:0x104,target=actual?0x80:0x104
   const c=!resolve?B:miss?R:green
   label('beq  t0,t1,Loop     PC 0x100',24,27,W,18,'left')
   label((dynamic?'2-bit 饱和计数器':'总猜不跳')+'   ·   第 '+(i+1)+' 次',772,27,C,16,'right')
   tile(135,68,215,35,'预测 '+(predict?'T':'N')+'  →  '+hex(base,3),B)
   path(245,68,308,68,B,u*3.1)
   tile(397,68,166,35,resolve?'EX 证实 '+(actual?'T 跳转':'N 顺序'):'EX 比较中',c)
   path(487,68,549,68,c,(u-.36)*3.1)
   tile(661,68,218,35,resolve?(bad?'错误路径仍有效':miss?'冲刷 2 条':'预测命中'):'等待分支结果',c)
   const pos=s=>117+s*188
   const before=[hex(base+4,3),hex(base,3),'beq','—']
   const after=[hex((broken||!miss)?base+8:target,3),cleared?'○ 气泡':before[0],cleared?'○ 气泡':before[1],'beq']
   ;['IF','ID','EX','MEM'].forEach((stage,j)=>{
    const wrong=resolve&&miss&&(next?j===1||j===2:j<=1)
    const tone=wrong?(bad||!cleared?R:Y):next&&j===0?green:j===(next?3:2)?C:M
    glass(pos(j)-85,101,170,81,tone,.68,12)
    label(stage,pos(j),121,tone,15)
    const text=next?after[j]:cleared&&j<=1?'○ 气泡':before[j]
    const x=next?mix(pos(j)-50,pos(j),spring((u-.76)*5)):pos(j)
    label(text,x,154,tone,20)
   })
   if(flush&&!next){
    if(!less)scan(31,99,360,85,R,(u-.36)/.22)
    focus(210,142,370,91,1,R)
   }
   if(next&&flush)ripple(pos(0),152,green,(u-.76)*4)
   if(bad)alarm(u-.36)
   label('N 不跳    T 跳转    ·    循环轨迹',23,209,M,14,'left')
   label('方向状态',604,209,M,14)
   const total=i+Number(resolve),hits=total?trace[total-1].correct:0
   for(const [k,title] of ['实际','预测'].entries()){
    const y=241+k*36
    label(title,49,y,M,15)
    trace.forEach((r,j)=>{
     const visible=k?j<=i:j<total
     const bit=k?r.predict:r.actual
     const shade=j<total?(r.actual===r.predict?green:R):j===i?B:L
     tile(99+34*j,y,29,30,visible?bit?'T':'N':'·',shade,15)
    })
   }
   if(dynamic){
    for(let k=0;k<4;k++){
     const cur=k===(resolve?state:prior)
     tile(487+77*k,249,67,41,bin(k),cur?Y:M,17)
     label(['强 N','弱 N','弱 T','强 T'][k],487+77*k,287,cur?Y:M,13)
    }
    if(resolve&&prior!==state)path(487+77*prior,224,487+77*state,224,Y,(u-.36)*3,-9)
   }else{
    label('固定预测 N',602,249,B,20)
    label('不根据结果更新',602,277,M,14)
   }
   const rate=total?hits/total:0
   rect(26,325,444,13,L,6)
   if(hits)rect(26,325,444*rate,13,green,6)
   label('正确 '+hits+' / '+total+'    '+(total?Math.round(rate*100)+'%':'—'),610,332,W,18)
   label(bad?'指令流失效  ·  立即停止统计':'误判 '+(total-hits)+' 次  ×  2 拍  =  '+2*(total-hits)+' 拍额外代价',400,362,bad?R:M,15)
   if(bad)return finish('未冲刷  ·  0x104 与 0x108 将继续执行，错误路径可能改写状态',R)
   if(!resolve)return finish('按预测方向取两条  ·  若预测跳转，假设已有目标地址 0x080',B)
   if(total===10)return finish(dynamic?'2-bit 记住循环方向  ·  猜对 7 次，额外 6 拍':'静态猜不跳  ·  仅两次退出猜对，额外 16 拍',dynamic?green:Y)
   return finish(miss?'清除 IF、ID 的有效位  ·  从 '+hex(target,3)+' 重新取指':'无需冲刷，保留预测路径上的两条年轻指令',miss?Y:green)
  }
 }
})

// One aligned row = one 64-byte line. A serialized teaching model, no
// prefetching or overlap. Both caches start cold for every traversal.
function walk(order){
 const l1=Array(2).fill(-1),l2=Array(4).fill(-1)
 let hits=0,ns=0,dram=0
 return series(128,i=>{
  const r=order===1?i%8:i>>4, col=order===1?i>>3:i%16
  const j=r%2,k=r%4,old=l1[j]
  const level=order===2?3:l1[j]===r?1:l2[k]===r?2:3
  if(level===1)hits++
  if(level===3)dram++
  if(order!==2){l1[j]=r;l2[k]=r}
  const cost=level===1?1:level===2?5:25
  ns+=cost
  return {r,col,old,level,cost,hits,ns,dram}
 })
}
const traversals=series(3,walk)
install('co_mem_pyramid',options(['按行 · 连续 4 B','按列 · 跨步 64 B'])+button(2,'破坏 · 按行但强制未命中',true),
 ({g,rect,stroke,label,path,scan,focus,alarm,finish,ripple,C,Y,R,W,B,M,L})=>{
 let selected
 const layers=[['Reg','寄存器'],['L1','2 槽   1 ns'],['L2','4 槽  +4 ns'],['DRAM','8 GiB   +20 ns'],['SSD','1 TiB   不访问']]
 return {
  reset:()=>{selected=0},selection:()=>selected,press:k=>{selected=Number(k)},
  duration:()=>16,marks:()=>marks(128,.125),
  render(t,lab,less){
   const mode=lab?selected:t<9?0:1,bypass=mode===2
   const overview=!lab&&t<3,done=!lab&&t>=15
   // Slow the first row/column down, then show the full trace.
   const phase=mode?t-9:t-3
   const progress=lab?t*8:phase<=0?0:phase<3?phase*(mode?8:16)/3:
    (mode?8:16)+(phase-3)*(mode?120:112)/3
   const [i,v]=frame(progress,128),u=less?1:v
   const trace=traversals[mode]
   const step=trace[i],{r,col,old,level,cost,hits,ns,dram}=step
   const c=overview?C:bypass?Y:level===1?green:R
   label('存储层次   /   教学模型',183,27,W,18)
   label('行主序 int32[8][16]    ·    每行 64 B',584,27,W,17)
   const h=j=>75+j*47
   layers.forEach(([name,info],j)=>{
    const y=h(j),w=64+j*24,active=overview||j<=level
    const tint=!active?M:j===level&&!overview?c:[C,green,B,Y,M][j]
    g.beginPath();g.moveTo(185-w,y-20);g.lineTo(185+w,y-20)
    g.lineTo(195+w,y+20);g.lineTo(175-w,y+20);g.closePath()
    g.fillStyle=tint+(active?'24':'08');g.fill();stroke(tint+(active?'bc':'40'),1)
    label(name+'   '+info,185,y,tint,j<2?14:16)
    if(!overview&&j<=level)
     rect(185+w+10,y,362-185-w-10,1,tint,0)
   })
   if(!overview){
    path(363,h(0),363,h(level),c,u*1.9)
    path(371,h(level),371,h(0),c,(u-.47)*2)
    ripple(363,h(level),c,(u-.5)*2)
   }
   label('越靠下越大、越慢    ·    数据已驻留主存',195,298,M,14)
   // Each cell records the outcome of its first (and only) array access.
   const X=j=>426+21*j,Yr=j=>83+j*24
   for(let j=0;j<16;j++)label(j,X(j),57,M,11)
   for(let row=0;row<8;row++){
    label(row,399,Yr(row),M,13)
    for(let k=0;k<16;k++){
     const index=mode===1?k*8+row:row*16+k
     const current=index===i&&!overview,visited=index<=i&&!overview
     const tone=!visited?L:bypass?Y:trace[index].level===1?green:R
     rect(X(k)-9,Yr(row)-10,18,20,tone+(current?'bf':'30'),4)
     if(current)stroke(W,1.5)
     if(visited)label(bypass?'×':trace[index].level===1?'H':'M',X(k),Yr(row),current?'#081621':tone,13)
    }
   }
   if(!overview&&!done&&!less&&level===3&&!bypass)scan(416,Yr(r)-10,336,20,c,u)
   if(bypass)alarm(t)
   if(overview){
    label('64 B 一块    ·    一块容纳 16 个整数',580,288,C,15)
    focus(185,h(Math.min(4,Math.floor(t*5/3))),358,45,.9,C)
   }else{
    label('A['+r+']['+col+']  ·  '+(bypass?'强制 Miss':level===1?'Hit':'Miss')+'  ·  '+cost+' ns',580,288,c,17)
   }
   label((mode===1?'按列':'按行')+'   '+(overview?0:i+1)+'/128',29,331,W,16,'left')
   label('L1 命中 '+(overview?0:hits),284,331,green,16)
   label('DRAM '+(overview?0:dram)+' 次',485,331,R,16)
   label((overview?0:ns)+' ns',761,331,W,18,'right')
   rect(29,355,732,10,L,5)
   if(!overview)rect(29,355,732*ns/3200,10,c,5)
   rect(101,350,2,20,Y,0)
   if(overview)return finish('数组起点按块对齐  ·  L1、L2 直接映射，初始为空，访存时间逐项累加')
   if(bypass)return finish('强制两级未命中  ·  即使紧挨着访问，也要付出完整的 25 ns 路径成本',Y)
   if(done||i===127)return finish('按行 320 ns    /    按列 3200 ns    ·    本模型相差 10 倍',Y)
   if(level===1)return finish('块 '+r+' 已在 L1 槽 '+(r%2)+'  ·  后续相邻元素只需 1 ns',green)
   return finish('块 '+r+' → L1 槽 '+(r%2)+(old<0?' 空置':' 顶替块 '+old)+'   ·   L2 也未命中，从 DRAM 搬回 64 B',R)
  }
 }
})

// Keep the four slot snapshots for each click. The old tag remains visible
// until refill completes, including when stepping backwards in the reader.
function powerUp(broken=false){
 return series(4,j=>({valid:+(broken&&j===0),tag:0,block:null}))
}
function access(before,block){
 const index=block%4,tag=block>>2,old=before[index]
 const hit=!!old.valid&&old.tag===tag
 const after=before.slice()
 if(!hit)after[index]={valid:1,tag,block}
 return {before,after,block,index,tag,old,hit,corrupt:hit&&old.block===null}
}
const demo=[]
for(const n of [0,4,4,9])demo.push(access(demo.at(-1)?.after??powerUp(),n))
demo.push(access(powerUp(true),0),access(powerUp(),0))
const bx=k=>58+k*71,by=j=>97+55*j
install('co_dm_intro',button('boot','冷启动 · 全部失效')+
 button('fault','破坏 · 忘清 Valid 并读取块 0',true)+
 series(16,i=>button(i,'块 '+i)).join(''),
 ({label,rect,glass,tile,path,focus,scan,alarm,finish,ripple,select,hex,C,Y,R,B,W,M})=>{
 const span=1.8
 let history,pick
 function reset(){history=[];pick='boot'}
 function data(n){return n===null?'0xE7':hex(64+n,2)}
 return {
  reset,selection:()=>pick,
  duration:()=>Math.max(1,history.length)*span,
  marks:()=>marks(Math.max(1,history.length),span),
  hit(x,y){
   const col=Math.round((x-bx(0))/71),row=Math.round((y-by(0))/55)
   if(col>=0&&col<4&&row>=0&&row<4&&Math.abs(x-bx(col))<=31&&Math.abs(y-by(row))<=23)return row*4+col
  },
  press(key,t){
   pick=key
   if(key==='boot'){reset();return 0}
   if(key==='fault'){history=[access(powerUp(true),0)];return 0}
   const count=Math.min(history.length,Math.max(0,Math.ceil(t/span-1e-6)))
   history.length=count
   history.push(access(history.at(-1)?.after??powerUp(),Number(key)))
   return count*span
  },
  render(t,lab,less){
   const entries=lab?history:demo
   const cursor=t/(lab?span:3)
   const [i,v]=frame(cursor,Math.max(1,entries.length))
   const a=entries[i],u=less?1:v
   const ready=u>=.42,updated=u>=.76
   const c=!a||!ready?C:a.corrupt?R:a.hit?green:Y
   const table=a?(updated?a.after:a.before):powerUp()
   if(lab)select(!a?'boot':a.corrupt?'fault':String(a.block))
   label('主存块  /  0 – 15',25,26,W,18,'left')
   label('直接映射缓存   ·   4 槽',780,26,W,18,'right')
   for(let j=0;j<4;j++){
    label('槽 '+j,bx(j),56,M,14)
    for(let k=0;k<4;k++){
     const n=4*k+j
     const active=a?.block===n,color=active?c:a?.index===j?B:M
     if(active)glass(bx(j)-32,by(k)-23,64,46,color,.9,9)
     else rect(bx(j)-31,by(k)-22,62,44,color+'13',8)
     label(n,bx(j),by(k)-6,color,17)
     label(data(n),bx(j),by(k)+11,active?W:M,11)
    }
   }
   const cols=[481,544,615,713]
   ;['槽','Valid','Tag','Data'].forEach((title,j)=>label(title,cols[j],56,M,14))
   table.forEach((row,j)=>{
    const target=a?.index===j,tone=target?c:row.valid?B:faint
    const y=by(j)
    glass(454,y-23,326,46,tone,target ? .82 : .28,10)
    label(j,cols[0],y,tone,17)
    label(row.valid,cols[1],y,row.valid?green:M,17)
    label(bin(row.tag),cols[2],y,tone,17)
    label(row.valid?data(row.block):'—',cols[3],y,row.valid?(row.block===null?R:W):M,17)
   })
   if(!a){
    label('块号 mod 4',379,152,C,16)
    label('→',379,186,C,32)
    label('同列的四个块只能进入同一个槽。Tag 保存块号的高两位。',400,322,W,17)
    label('示例用一个字节代表每块内容，初始 Tag 恰好为 00。',400,353,M,15)
    return finish('点击左侧主存块或下方按钮，试试依次访问 0、4、4、0')
   }
   const {block,index,tag,old,hit,corrupt}=a
   const sy=by(tag),dy=by(index)
   // Skip across the other memory columns without obscuring their labels.
   path(308,sy,449,dy,c,u*2.45)
   tile(378,Math.max(sy,dy)<180?252:93,127,33,block+' % 4 = '+index,C,15)
   if(ready){
    if(!less&&corrupt)scan(454,dy-23,326,46,R,(u-.42)*2)
    if(corrupt)alarm((u-.42)*2)
    if(!hit)path(449,dy+21,723,dy+21,Y,(u-.42)*3)
    if(updated)ripple(cols[3],dy,c,(u-.76)*4)
    if(!updated)focus(580,dy,146,49,.86,c)
   }
   label('块 '+bin(block,4)+'    →    Tag '+bin(tag)+'    |    Index '+bin(index),400,308,C,17)
   label('原 Valid = '+old.valid+'    ·    原 Tag '+bin(old.tag)+' '+(tag===old.tag?'=':'≠')+' '+bin(tag)+'    →    '+
    (!ready?'比较中':corrupt?'假命中':hit?'Hit':'Miss'),400,352,c,18)
   if(!ready)return finish('先用低两位选槽 '+index+'，再同时检查 Valid 和 Tag')
   if(corrupt)return finish('上电残留 Valid = 1 与 Tag = 00  ·  误读 0xE7，块 0 的真值是 0x40',R)
   if(hit)return finish('有效且标签匹配  ·  直接读出 '+data(block)+'，无需替换',green)
   const reason=old.valid?'Tag 不同，顶替块 '+(old.block??'残留'):'Valid 为 0，旧标签无效'
   return finish(reason+'  ·  '+(updated?'已装入':'正在装入')+'块 '+block+' 的 '+data(block)+'，Valid 置 1',Y)
  }
 }
})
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
  register('co_2bit_predictor',
    menu('trip','每轮结果',['TTN','TTTN','TTTTTN'])+
    menu('cold','初态（1 位 / 2 位）',['预热 N / 10','冷起 N / 00','偏跳 T / 11']),
    '破坏 · 遇 N 直接清零',{trip:1,cold:0},
    (k,p,{trip,cold,bad},less,lab)=>{
      const {C,Y,B,M,W,R,L,label,bg,rect,glass,glow,ring,path,ripple,focus,mix,ease,spring,clamp}=k
      const size=[3,4,6][trip],n=2*size,init=[2,0,3][cold]
      const binary=v=>v.toString(2).padStart(2,'0'),dir=v=>v?'T':'N'
      let last=+(cold===2),counter=init
      const seq=[]
      for(let j=0;j<n;j++){
        const actual=+(j%size!==size-1)
        const after=bad&&!actual?0:Math.min(3,Math.max(0,counter+(actual?1:-1)))
        seq.push({actual,a:last,b:counter>>1,before:counter,after})
        last=actual;counter=after
      }
      const index=Math.min(5,Math.floor(p))
      const beats=[0,0,1,3,4,5,8]
      const now=lab?n*clamp(p/5.65):mix(beats[index],beats[index+1],p-index)
      const done=Math.min(n,Math.floor(now)),j=Math.min(done,n-1),step=seq[j]
      const u=done===n?1:now-j
      const start=lab||p>=1,c=bad?R:B
      const x=i=>139+(i+.5)*536/n,dist=536/n
      const pos=i=>104+i*149
      bg(x(j),135,c)
      label('同一条回跳   /   '+('T'.repeat(size-1)+'N')+' × 2',20,25,W,18,'left')
      label('初态    1 位 '+dir(cold===2)+'    2 位 '+binary(init),778,25,M,16,'right')
      glass(13,49,774,159,B,.36)
      const titles=['实际','1 位预测','2 位预测']
      for(let a=0;a<3;a++)label(titles[a],31,82+a*45,a===0?W:a===1?Y:B,15,'left')
      const mistakes=[0,0],second=[0,0]
      for(let i=0;i<n;i++){
        const r=seq[i],current=start&&j===i
        const known=i<done||current&&u>=.58
        for(let a=0;a<3;a++){
          const value=[r.actual,r.a,r.b][a],shown=a?current||i<done:known
          const miss=value!==r.actual
          if(known&&a&&miss){mistakes[a-1]++;if(i>=size)second[a-1]++}
          const tone=!shown?M:!a?W:!known?(a===1?Y:B):miss?R:C
          const y=82+45*a,dy=current&&known&&!less?4*(1-spring((u-.58)*4)):0
          rect(x(i)-dist*.45,y-17+dy,dist*.9,34,tone+(shown?'28':'0d'),6)
          label(shown?dir(value):'·',x(i),y+dy,tone,18)
          if(known&&miss)rect(x(i)-10,y+12,20,2,R,1)
        }
      }
      rect(406,55,2,143,Y+'80',1)
      label('误判',731,82,M,15)
      mistakes.forEach((v,i)=>label(v,731,127+45*i,v?R:C,20))
      if(start)focus(x(j),127,dist*.95,145,.74,c)
      label('实际 N 左移    /    实际 T 右移    /    两端饱和',22,233,M,15,'left')
      label(bad?'N → 00  故障':'高位决定方向',777,233,c,16,'right')
      const moving=start&&u>=.58,from=step.before,to=step.after,f=(u-.58)/.4
      const live=moving?to:from
      for(let i=0;i<3;i++)path(pos(i)+31,295,pos(i+1)-31,295,M)
      if(moving&&from!==to)path(pos(from),295,pos(to),295,bad&&!step.actual?R:B,f,bad&&!step.actual?-47:0)
      for(let i=0;i<4;i++){
        const xx=pos(i),tone=i===live?c:M
        if(i===live)glow(xx,295,70,tone,.32)
        ring(xx,295,29,tone,i===live?4:2)
        label(binary(i),xx,295,i===live?W:M,19)
        label(['强 N','弱 N','弱 T','强 T'][i],xx,345,tone,16)
      }
      if(moving)ripple(pos(to),295,c,(f-.72)*2)
      glass(622,262,155,107,c,.62)
      label(done===n?'第 2 轮错数':'2 位计数器',700,284,M,15)
      label(done===n?second[0]+' vs '+second[1]:binary(from)+(moving?' → '+binary(to):''),700,314,W,19)
      label(done===n?'1 位 / 2 位':start?'预测 '+dir(step.b):'初态',700,345,c,15)
      if(bad&&moving&&!step.actual)k.alarm(f)
      if(bad)return ['一次退出就把计数器清成 00。重入后的前两次 T 都可能被预测为 N。',R]
      if(lab)return [done===n?'第 2 轮共 '+size+' 次，1 位错 '+second[0]+' 次，2 位错 '+second[1]+' 次。首轮表现取决于初态。':
        '先看旧状态的高位作预测，等结果揭晓再更新。红色下划线表示猜错。',B]
      return [[
        '内层循环重复执行，每轮三次回跳、一次退出。上一轮刚结束，计数器停在弱 T。',
        '重新进入循环。1 位照搬末次 N，2 位从 10 猜 T，只有 1 位出错。',
        '连续 T 将计数器推到 11。再遇 T 保持强跳转，不会溢出到 00。',
        '退出时两者都猜错。1 位变为 N，2 位只从 11 退到 10。',
        '下一轮首次回跳，10 的高位仍是 1。2 位预测器保住这次命中。',
        '稳态每轮 4 次判断，1 位在重入和退出各错一次，2 位只错退出。'][index],B]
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

 install('co_fwd_priority',btn('dual','双命中 · t0')+btn('zero','零号测试 · x0')+
   btn('bad','破坏 · 旧值优先 / 放行 x0',true),{dual:true,zero:false,bad:false},
   (s,key)=>{if(key==='bad')s.bad=!s.bad
     else {s.dual=key==='dual';s.zero=!s.dual;s.bad=false}},
   ({p,t,lab,s,less,C,Y,R,B,W,M,L,bg,label,rect,path,glass,spring,focus,ripple,alarm,clamp,footer})=>{
    const zero=lab?s.zero:p>=4, bad=s.bad
    const v=lab?p/1.5:zero?(p-4)*2:p
    const a=zero?(bad?12:0):(bad?4:7), b=zero?2:a
    const ans=zero?a-b:a+b, sel=bad?R:zero?B:C
    bg(120+550*clamp(v/3.2),166,sel)
    label(zero?'sub t1, x0, a2':'C5   add t1, t0, t0',23,27,W,21,'left')
    label(zero?'前驱  add x0, a0, a1':'先 addi t0,x0,4   →   再 addi t0,t0,3',777,27,M,16,'right')
    const srcA=zero?!bad:bad
    const srcB=zero||bad
    for(let q=0;q<2;q++){
      const low=q?srcB:srcA, y=q?252:126
      const color=q&&zero?B:sel
      for(let h=0;h<2;h++){
        const on=+low===h, sy=(h?252:126)+(q?13:-13)
        const ey=y+(h?13:-13)
        if(zero&&q&&!h)continue
        path(207,sy,398,ey,on?color:M,on?(v-1.25)*1.05:-1)
      }
      path(526,y,638,189,color,(v-2.27)*1.45)
    }
    const cards=zero?[
       ['EX/MEM','rd = x0','ALU = 12',bad?R:M],
       ['ID/EX','x0 = 0','a2 = 2',B]
    ]:[
       ['EX/MEM · 近','rd = t0','4 + 3 = 7',bad?M:C],
       ['MEM/WB · 远','rd = t0','写回值 4',bad?R:Y]
    ]
    cards.forEach(([stage,name,val,c],j)=>{
      const y=j?252:126
      glass(21,y-51,186,102,c,.75)
      label(stage,114,y-30,c,17)
      label(name,114,y-2,M,15)
      label(val,114,y+26,W,20)
    })
    label(zero?(bad?'错误放行':'rd = 0 禁用'):'名称匹配',301,84,zero?sel:C,15)
    label(zero?'寄存器读数':bad?'旧值抢占':'同名也让路',301,295,bad&&!zero?R:M,15)
    for(let j=0;j<2;j++){
      const y=j?252:126, c=j&&zero?B:sel
      const source=zero?(j||!bad?'ID/EX':'EX/MEM'):bad?'MEM/WB':'EX/MEM'
      glass(398,y-45,128,90,c,.74)
      label((j?'B':'A')+'  ·  '+(zero?(j?'a2':'x0'):'t0'),462,y-25,c,16)
      label(v<2.21?'—':j?b:a,462,y,W,21)
      label(source,462,y+26,M,14)
      ripple(398,y,c,(v-2.17)*2)
    }
    glass(638,124,141,130,sel,.9)
    label(zero?'ALU · SUB':'ALU · ADD',708,149,sel,17)
    label(v<2.93?'···':a+(zero?' − ':' + ')+b,708,183,W,20)
    label(v<2.97?'—':ans,708,222,sel,26+(less||v<2.97?0:7*(1-spring((v-2.97)*3))))
    ripple(708,222,sel,v-2.96)
    focus(113,126,201,114,.86*Math.sin(Math.PI*clamp(v-1)),sel)
    focus(462,189,151,245,.9*Math.sin(Math.PI*clamp(v-1.95)),sel)
    rect(21,326,758,39,L,8)
    label(zero?'有效命中 = 写使能 ∧ rd ≠ x0 ∧ rd 匹配源编号':
     '两端独立判优   /   两份结果都已就绪时，选程序顺序中较晚的写入',400,346,bad?R:W,16)
    if(bad){
      if(v>=2.95)alarm(t-2.95*1.5)
      return footer(zero?'零号旁路泄漏了 12，误算成 10。x0 应恒为 0，正确结果 −2。':
       '两个口都选旧版，4 + 4 = 8。若只错一侧会得 11，两侧都取 7 才是 14。',true)
    }
    return footer(zero?(v<2?'即使 ALU 的输出是 12，写 x0 的指令也不提供可前递的版本。':'两个输入保留原值，x0 − a2 = 0 − 2 = −2。'):
       ['第一次写 t0 得 4，下一次在此基础上加 3，得到更新的 7。',
        '两处 rd 都等于 t0，两个比较器都报匹配。只看编号分不出新旧。',
        'EX/MEM 中的写入更晚。应当同时压住 A、B 两端的远路。',
        '两端都收到 7，送入 ALU，t1 得到 14。'][Math.min(3,Math.floor(v))])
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
  register('co_cache_anatomy',
    menu('cap','直映数据容量',['1 KiB','4 KiB','16 KiB'])+
    menu('off','块内字节',['0','13','31','63']),
    '破坏 · 写入后漏置脏位',{cap:1,off:1},
    (k,p,{cap,off,bad},less)=>{
      const {bg,rect,glass,label,path,focus,glow,spring,shakeAt,ripple,alarm,C,B,Y,R,M,W}=k
      const ib=4+2*cap,tb=26-ib,lines=2**ib,bytes=lines*64,bits=514+tb
      const base=0x12345680,i=[0,13,31,63][off],idx=(base>>>6)%lines,tag=base>>>(6+ib)
      const h=(n,w=2)=>n.toString(16).toUpperCase().padStart(w,'0')
      const pos=a=>[48+a%16*46.9,151+35*Math.floor(a/16)]
      const [xp,yp]=pos(i),v=p>=2.76,modified=p>=4.64,flushed=p>=5.56,replaced=p>=5.91
      const dirty=modified&&!bad&&!flushed,wrong=bad&&modified
      const original=h(i+16),dram=flushed&&!bad?'A5':original
      const c=wrong?R:dirty?Y:C
      bg(xp,yp,c)
      label('直映 · 写回   '+bytes/1024+' KiB  /  64 B = '+lines+' 行',21,24,W,17,'left')
      label('0x'+h(base+i,8)+'   /   T '+tb+'   I '+ib+'   O 6',777,24,B,17,'right')
      const parts=[['Valid · 1',+v,C,88],['Dirty · 1',+dirty,wrong?R:Y,88],
        ['Tag · '+tb,v?'0x'+h(tag+Number(replaced),Math.ceil(tb/4)):'—',B,156],
        ['Data Block · 64 × 8 = 512 bit','行 '+idx+'     /     '+(v?'0x'+h(base+(replaced?bytes:0),8):'等待填充'),C,400]]
      let x=20
      parts.forEach(([name,val,color,w],a)=>{
        const dx=wrong&&a===1?shakeAt(p-4.64):0
        glass(x+dx,48,w,62,color,.7,10)
        label(name,x+w/2+dx,65,color,15)
        label(val,x+w/2+dx,91,W,18)
        x+=w+8
      })
      if(p>=1&&p<2)focus(194,79,358,72,.84,Y)
      glass(17,122,766,161,B,.34)
      for(let j=0;j<64;j++){
        const [xx,yy]=pos(j),selected=j===i&&p>=3&&p<5.91
        const t=p-2-.009*j,show=t>=0||v
        const dy=less||!show?0:5*(1-spring(t*6))
        const tone=selected?c:!show?M:replaced?B:C
        const val=replaced?h(j+128):modified&&j===i?'A5':h(j+16)
        rect(xx-20,yy-14+dy,40,28,tone+(selected?'da':show?'25':'0b'),6)
        label(show?val:'·',xx,yy+dy,selected?'#061321':tone,16)
      }
      if(p>=2&&p<3)path(633,338,598,267,C,(p-2)/.75)
      if(p>=3&&p<4.64)path(130,315,xp,yp,c,p-3,-29)
      if(modified&&!replaced){
        ripple(xp,yp,c,(p-4.64)*2)
        if(!bad)path(xp,yp,655,313,Y,(p-5)/.55,23)
        else alarm((p-4.64)*.85)
      }
      const info=[
        ['偏移 · '+i.toString(2).padStart(6,'0'),'第 '+(1+Math.floor(i/16))+' 行 · 第 '+(1+i%16)+' 列',B],
        ['物理位数 · 不含 ECC',bits+' × '+lines+' = '+bits*lines,Y],
        ['原块主存 ['+i+']','0x'+dram+(wrong&&replaced?'  丢失':'  保留'),c]]
      info.forEach(([s,t,col],a)=>{
        const xx=141+259*a
        glass(xx-122,298,244,76,col,.53)
        label(s,xx,319,col,15)
        label(t,xx,351,W,18)
      })
      if(wrong)return [replaced?'新块已经覆盖原行。0xA5 从未写回，主存只剩旧值 0x'+original+'。':
        '缓存已改为 0xA5，Dirty 却仍为 0。换出逻辑会跳过写回。',R]
      return [[
        '每行装 64 字节。低 6 位选字节，再用 '+ib+' 位选行，剩余 '+tb+' 位作标记。',
        '元数据包含 1 位有效、1 位脏和标记。加上 512 位数据，一行需要 '+bits+' 位。',
        '有效位为 0 时不可能命中。从块首开始填满 64 字节，再设 Valid=1。',
        '标记匹配。以 0 起算的偏移 '+i+' 选出 0x'+original+'，下方网格每格表示一个字节。',
        '处理器写入 0xA5。写回策略先改缓存并置脏，主存仍保留旧值。',
        '相隔 '+bytes+' B 的新块也映射到第 '+idx+' 行。旧块先按原 Tag 写回，再安装新块。'
      ][Math.min(5,Math.floor(p))],c]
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

 install('co_locality_matrix',btn('row','按行读')+btn('column','按列读')+btn('eight','L2 扩至 8 槽')+
  btn('bad','故障 · 改为跨行步长，L2 仅 4 槽',true),
  {row:true,column:false,eight:false,bad:false},
  (s,key)=>{
   if(key==='bad'){s.bad=!s.bad;return}
   s.bad=false
   if(key==='eight')s.eight=!s.eight
   else {s.row=key==='row';s.column=!s.row}
  },({p,lab,s,i,u,less,clamp,glass,rect,label,path,ripple,spring,focus,glow,footer,C,Y,R,W,B,M,L})=>{
   const col=lab?s.bad||s.column:p>=3
   const cap=(lab?s.eight&&!s.bad:p>=5)?8:4
   const q=lab?16*clamp(p/2)+112*clamp((p-2)/3.65):
      [u,1+15*u,16+112*clamp(u*1.24),8*u,8+120*clamp(u*1.24),128*clamp(u*1.27)][i]
   const count=Math.min(128,1+Math.floor(q))
   const l1=[-1,-1], l2=Array(cap).fill(-1), seen=[], hits=[0,0,0]
   let r,c,level,victim
   for(let j=0;j<count;j++){
    r=col?j%8:j>>4
    c=col?j>>3:j%16
    victim=l2[r%cap]
    level=l1[r%2]===r?0:victim===r?1:2
    hits[level]++
    if(level>0)l1[r%2]=r
    if(level===2)l2[r%cap]=r
    seen[r*16+c]=level
   }
   const colors=[C,Y,R], tone=colors[level]
   const time=hits[0]+5*hits[1]+25*hits[2]
   label((col?'按列  /  步长 64 B':'按行  /  步长 4 B')+'    A['+r+']['+c+']',22,25,W,19,'left')
   label('行主序  ·  8 × 16  ·  每行独占一块 64 B',779,25,M,15,'right')
   const x=54+26*c,y=89+29*r
   const f=q%1
   for(let j=0;j<16;j++)label(j,54+26*j,58,M,13)
   for(let a=0;a<8;a++){
    label(a,22,89+29*a,M,14)
    for(let b=0;b<16;b++){
     const k=a*16+b, data=seen[k], t=colors[data]
     const now=a===r&&b===c
     const lift=now&&!less&&q<128?4*(1-spring(f*2)):0
     rect(43+26*b,77+29*a+lift,22,24,data===undefined?L:t+(now?'ff':'61'),5)
     if(data!==undefined)label(['1','2','M'][data],54+26*b,89+29*a+lift,now?'#071625':W,13)
    }
   }
   glow(x,y,31,tone,.33)
   const line1=94+(r%2)*51, line2=74+(r%cap)*25
   const travel=lab&&p<1||!lab&&(i<2||i===3)?f:-1
   path(457,y,500,line1,tone,travel)
   if(level>0)path(606,line1,662,line2,tone,travel)
   label('L1 · 2 槽',553,48,C,16)
   label('L2 · '+cap+' 槽',716,48,Y,16)
   l1.forEach((value,j)=>{
    const yy=94+j*51
    glass(500,yy-20,106,40,value===r?tone:M,.68,9)
    label(j+' → '+(value<0?'—':'块 '+value),553,yy,value===r?tone:M,15)
   })
   l2.forEach((value,j)=>{
    const yy=74+j*25
    rect(662,yy-11,108,22,value===r&&level>0?tone+'55':L,4)
    label(j+' → '+(value<0?'—':'块 '+value),716,yy,value===r?W:M,14)
   })
   if(travel>=0)ripple(553,line1,tone,travel)
   const status=level===0?'L1 命中':level===1?'L2 命中':victim===-1?'冷填入':'换出块 '+victim
   label(status,553,203,tone,17)
   label('本次 '+[1,5,25][level]+' ns',553,233,W,15)
   label('累计 '+count+' / 128 次    '+time+' ns',636,294,W,17)
   if(!lab&&i===1)focus(249,89,425,32,Math.sin(Math.PI*u),C)
   if(!lab&&i===3)focus(54,190,30,240,Math.sin(Math.PI*u),R)
   const terms=['1 · L1 命中','2 · L2 命中','M · 访问主存']
   hits.forEach((num,j)=>{
    rect(21+j*254,326,244,40,colors[j]+'17',9)
    label(terms[j]+'   '+num+' × '+[1,5,25][j],143+254*j,346,colors[j],16)
   })
   if(s.bad)return footer('列扫时，下一列再次需要块 0 之前，块 4 已将它逐出 L2。128 次都得读主存。',true)
   return footer(lab?'直接映射   /   块号取槽数的余数。当前 L1 命中率 '+(100*hits[0]/count).toFixed(2)+'%，主存传入 '+hits[2]*64+' B。':
     ['一个整数 4 B。读第一个元素时，同时装入这一行的另外 15 个整数。',
      '连续访问同一块，行内余下 15 次都直接命中 L1。','8 次读主存，120 次 L1 命中。总计 320 ns。',
      '交换循环顺序。每次跨 64 B，第一列就要接触 8 个块。','两级缓存都留不住一整列用过的块。128 次各耗 25 ns，总计 3200 ns。',
      'L2 扩到 8 槽，首列之后全在 L2 命中。8 × 25 + 120 × 5 = 800 ns。'][i])
  })
})()

