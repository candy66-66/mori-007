// CS 61C · CALL and synchronous digital systems, projected from the NightLab clock.
const hex = (n, w=8) => '0x'+(n>>>0).toString(16).toUpperCase().padStart(w,'0')
const menu = (id,label,items) => '<label>'+label+' <select data-v="'+id+'">'+
  items.map((item,i)=>'<option value="'+i+'">'+item+'</option>').join('')+'</select></label>'
const button = (id,label,bad=false) => '<button data-act="'+id+'" class="'+(bad?'nFault':'')+'">'+label+'</button>'
const range = (id,label,min,max) => '<label>'+label+' <input type="range" data-v="'+id+'" min="'+min+'" max="'+max+'"> <output></output></label>'

function reel(initial,controls,drawScene,tap) {
  function factory(root,k) {
    const {C,W,M,R,L,g,rect,glass,label,clamp,mix,ease,spring,path,focus}=k
    const fields=[...root.querySelectorAll('[data-v]')]
    const buttons=[...root.querySelectorAll('[data-act]')]
    let data
    function sync() {
      for(const el of fields) {
        el.value=data[el.dataset.v]
        if(el.type==='range') el.nextElementSibling.textContent=el.value
      }
      for(const b of buttons) b.setAttribute('aria-pressed',String(!!data[b.dataset.act]))
    }
    function reset() {data={...initial,bad:false};sync()}
    function bind(cue) {
      function change(id,v) {data[id]=v;sync();cue(0)}
      for(const el of fields) el.oninput=()=>change(el.dataset.v,+el.value)
      for(const b of buttons) b.onclick=()=>change(b.dataset.act,!data[b.dataset.act])
      if(tap) {
        const canvas=root.querySelector('canvas')
        canvas.style.cursor='pointer'
        canvas.onclick=e=>{
          const r=canvas.getBoundingClientRect()
          const id=tap(800*(e.clientX-r.left)/r.width,440*(e.clientY-r.top)/r.height)
          if(!id)return
          if(root.querySelector('.labDeck').hidden)root.querySelector('[data-mode=lab]').click()
          change(id,+!data[id])
        }
      }
    }
    function pane(x,y,w,h,title,c=C){
      glass(x,y,w,h,c,.62)
      label(title,x+w/2,y+23,c,17)
      rect(x+11,y+43,w-22,1,L,0)
    }
    function badge(x,y,w,text,c=C,size=16) {
      rect(x-w/2,y-16,w,32,c+'23',8)
      label(text,x,y,c,size)
    }
    function animate(x,y,X,Y,c,u,s,arc=0,less=false) {
      path(x,y,X,Y,c,u,arc)
      if(!s||u<0||u>1||less)return
      const a=ease(u),z=.65+.35*spring(3*u)
      g.save()
      g.translate(mix(x,X,a),mix(y,Y,a)+arc*Math.sin(a*Math.PI))
      g.scale(z,z)
      g.globalAlpha=1-ease((u-.78)/.22)
      glass(-58,-17,116,34,c,.96)
      label(s,0,0,W,15)
      g.restore()
    }
    function spot(x,y,w,h,c,u) {
      focus(x,y,w,h,.83*Math.sin(Math.PI*clamp(u)),c)
    }
    const kit={...k,pane,animate,spot,badge}
    function draw(t,lab,less) {
      const p=clamp(t/(lab?9:18))*6
      const [msg,c=C,detail]=drawScene(kit,p,lab,lab?data:initial,less)
      if(lab&&data.bad)k.alarm(t)
      rect(16,383,768,43,'#0c1b2f',10)
      rect(16,391,4,27,c,2)
      label(msg,400,405,c,16)
      return detail||msg
    }
    reset()
    return {bind,reset,take:reset,draw,start:()=>0,duration:()=>9,marks:()=>[0,1.5,3,4.5,6,7.5,9]}
  }
  return Object.assign(factory,{controls:()=>controls})
}

NightLab.register('co_call_pipeline',reel(
  {view:0,size:0},
  menu('view','跟踪模块',['main.c · 引用者','util.c · 提供者'])+
  menu('size','主模块代码',['64 B','80 B','96 B'])+
  button('bad','破坏 · 缺失外部符号定义',true),
  (k,p,lab,o,less)=>{
    const {C,Y,B,R,W,M,L,bg,glass,rect,label,spot,animate,pane,badge,shakeAt}=k
    const helper=0x10040+16*o.size, jump=helper-0x1000C
    const fail=o.bad&&p>=3, bound=!o.bad&&p>=3.55
    const step=Math.min(fail?3:5,Math.floor(p))
    const names=['源文件','Compiler','Assembler','Linker','a.out','Loader']
    const artifacts=[['main.c','util.c'],['main.s','util.s'],['main.o','util.o'],['查符号','排地址'],['.text','.data'],['PC','sp']]
    const hue=fail?R:step<3?C:Y
    bg(75+130*step,137,hue)
    for(let j=0;j<6;j++) {
      const x=79+j*128, active=j===step, c=active?hue:j<step?C:M
      if(j>0) animate(x-71,70,x-57,70,c,p-j+.5)
      glass(x-56,18,112,102,c,active?.98:.38)
      label(names[j],x,42,c,16)
      for(let i=0;i<2;i++) {
        const y=74+i*27
        if(active&&i===o.view) rect(x-48,y-12,96,24,c+'33',6)
        label(fail&&active?'×':artifacts[j][i],x,y,j>step?L:i===o.view?W:M,15)
      }
    }
    spot(79+128*step,69,119,110,hue,p-step)
    const cards=[
      [19,'main.o   /   引用',C,'main   .text + 0','helper   UND','bonus   UND'],
      [284,'util.o   /   定义',Y,o.bad?'helper   —':'helper  .text + 0','bonus  .data + 0','无外部引用']
    ]
    for(const [x,title,c,s1,s2,s3] of cards) {
      const h=x===19?0:1
      pane(x,155,229,205,p<2?(h?'util':'main')+(p>=1?'.s':'.c'):title,h===o.view?c:M)
      const rows=p<1?h?['int bonus = 3',o.bad?'缺少函数体':'int helper(int x)',o.bad?'—':'return x + 1']:['#include "util.h"','helper(7)','+ bonus']:
        p<2?h?['.data   bonus',o.bad?'—':'addi a0, a0, 1',o.bad?'—':'ret']:['li a0, 7','call helper','la t0, bonus']:[s1,s2,s3]
      rows.forEach((s,i)=>label(s,x+114,223+33*i,h&&i===0&&o.bad&&p>=2?R:i===1?c:W,16))
      badge(x+114,329,201,p<2?'独立翻译单元':h?'符号表 · 已定义':'重定位 · JAL +0x0C',c,15)
    }
    pane(551,155,230,205,fail?'Linker Error':p>=5?'运行时映射':'输出文件',hue)
    label('helper  /  目标 VA',666,223,M,16)
    badge(666+shakeAt(fail?p-3:-1),258,201,fail?'未定义':bound?hex(helper):'???',hue,19)
    label(fail?'undefined reference':p>=4?'JAL   +'+jump+' B':'等待修补',666,294,fail?R:W,16)
    label(fail?'无法装载':p>=5?'_start → main':p>=4?'入口已记录':'···',666,331,hue,16)
    animate(247,255,284,224,fail?R:C,(p-2.35)*1.5,'helper',-47,less)
    if(!fail) animate(513,225,551,258,Y,(p-3)*1.8,hex(helper),-44,less)
    if(fail) return ['Linker Error   /   undefined reference to helper',R,'已知调用的位置，却没有可见的定义。链接中止，装载器不会启动。']
    return [[
      '一个模块发出调用，另一个模块实现函数。',
      '编译器知道类型和调用约定，汇编里还可以有伪指令。',
      '主模块记录待修补的引用，工具模块提供定义。',
      '代码从 0x00010000 起排    /    helper = 基址 + '+(64+16*o.size)+' B',
      hex(helper)+' − 0x0001000C = '+jump+' B    /    把位移写回 J 型指令',
      '建立虚拟地址空间，设置初始栈，控制权从入口交给程序。'
    ][step],hue]
  }
))

NightLab.register('co_reloc_patch',reel(
  {kind:1,extra:0},
  menu('kind','观察引用',['beq · 局部标签','jal · 外部函数','la · 全局地址'])+
  menu('extra','a.text 长度',['0x40','0x50','0x60','0x80'])+
  button('bad','破坏 · 只拼接，不重定位',true),
  (k,p,lab,o,less)=>{
    const {C,Y,R,B,M,L,W,bg,rect,label,pane,badge,animate,spot,glow,shakeAt}=k
    const len=[64,80,96,128][o.extra], target=0x10000+len, distance=len-20
    const kind=o.bad?1:lab?o.kind:p<2?0:p<4?1:2
    const jp=hex(((distance>>>1)<<21)|0xEF)
    const failed=o.bad&&p>=3
    const tone=failed?R:[C,Y,B][kind]
    bg(420,95+kind*75,tone)
    pane(17,15,216,141,'a.o',C)
    label('.text   '+hex(len,2)+' B',125,80,W,16)
    label('.data   0x10 B',125,110,W,16)
    label('Skip   T + 0x20',125,137,C,16)
    pane(17,208,216,157,'b.o',Y)
    label('.text   0x20 B',125,276,W,16)
    label('helper   T + 0',125,307,Y,16)
    label('bonus   D + 4',125,339,B,16)
    pane(282,15,500,350,'a.out   /   代码与数据布局',tone)
    const rows=[
      ['0x10010','beq   →  Skip','0x00028863'],
      ['0x10014','jal   →  helper',o.bad?'0x014000EF':jp],
      ['0x10018','la   →  bonus',o.bad?'未修补':'0x21 / −2028']
    ]
    rows.forEach(([a,op,code],j)=>{
      const y=84+j*43, c=kind===j?tone:M
      rect(296,y-17,472,35,kind===j?c+'26':L+'44',6)
      label(a,345,y,c,16)
      label(op,493,y,c,16)
      const ready=j===0||o.bad||p>=(lab?2.5:j===1?3:4.5)
      label(ready?code:'???',683,y,ready?c:M,16)
    })
    const calc=[
      ['0x10020 − 0x10010 = +16 B','imm[4:1] = 1000   ·   保留'],
      [hex(target,5)+' − 0x10014 = +'+distance+' B','imm[10:1] = '+hex(distance>>>1,3)+'   ·   写入'],
      ['0x20800 + 0x10 + 4 = 0x20814','0x21000 + (−2028) = 0x20814']
    ][kind]
    label(calc[0],532,218,W,17)
    badge(532,254,440,failed?'错误占位位移 +20 B   →   0x10028':calc[1],tone,17)
    const end=failed?'0x10028   /   非法指令':kind===0?'Skip   0x10020':kind===1?'helper   '+hex(target,5):'bonus   0x20814'
    if(failed)glow(533,323,90,R,.25)
    badge(532+shakeAt(failed?p-3:-1),320,366,end,tone,18)
    const phase=lab?p/2:kind===0?p:kind===1?p-2:p-4
    animate(233,kind===0?136:kind===1?309:339,282,84+kind*43,tone,phase*1.6,kind===0?'本地':kind===1?'S − P':'D + 4',-13,less)
    animate(532,271,532,304,tone,(phase-.65)*1.55)
    spot(532,84+kind*43,480,41,tone,phase-.3)
    if(o.bad)return ['跳过重定位    /    示例残留 +20 B，误跳进 0x10028 的全零填充区。',R,
      '实验特设未修补位域为 +20，实际占位形式可能不同。目标落在全零填充字，无法作为本题 RV32I 指令执行。']
    return [['源与目标整体移动，相对距离不变。','目标跟着 a.text 的长度移动，必须重新计算 J 型立即数。','绝对地址低 12 位的最高位是 1，高 20 位需要进一。'][kind],tone]
  }
))

const gates=['NOT','NAND','AND','XOR']
const logic=(gate,a,b)=>[1-a,1-(a&b),a&b,a^b][gate]
NightLab.register('co_cmos_gates',reel(
  {gate:1,a:0,b:1,noise:0},
  menu('gate','逻辑门',gates)+button('a','翻转 A')+button('b','翻转 B')+
  menu('noise','注入幅度',['0.4 V · 容限内','2.2 V · 越界'])+
  button('bad','注入 A 端噪声',true),
  (k,p,lab,o,less)=>{
    const {C,Y,B,R,M,L,W,g,bg,label,rect,pane,badge,ring,glow,spot,path,stroke,clamp}=k
    const step=Math.min(5,Math.floor(p))
    const [gate,ideal,b]=lab?[o.gate,+o.a,+o.b]:[[0,0,0],[0,1,0],[1,0,1],[1,1,1],[2,1,1],[3,0,1]][step]
    const noisy=o.bad&&o.noise===1
    const a=noisy?1-ideal:ideal, result=logic(gate,a,b)
    const voltage=o.bad?ideal?o.noise?.6:2.4:o.noise?2.4:.6:ideal?3:0
    const mid=gate===2?1-result:result
    const tone=noisy?R:result?C:B
    bg(400,180,tone)
    pane(16,16,145,349,'输入端',o.bad?R:B)
    label('点击切换',88,86,M,15)
    for(const [id,y,v] of [['A',140,a],['B',231,b]]) {
      const hidden=id==='B'&&gate===0, c=hidden?L:id==='A'&&noisy?R:v?C:M
      if(!hidden&&v)glow(88,y,48,c,.32)
      ring(88,y,33,c,2.5)
      label(hidden?'—':id+' '+v,88,y,c,20)
      label(hidden?'未接入':id==='A'?voltage.toFixed(1)+' V':v?'3 V':'0 V',88,y+49,c,15)
    }
    badge(88,328,123,o.bad?noisy?'越界':'仍可识别':'VDD  3 V',o.bad?noisy?R:Y:M,15)

    pane(177,16,382,349,gates[gate]+'   /   互补网络',tone)
    // Each inner array describes a series chain. Chains in a network are parallel.
    const values={A:a,B:b,'¬A':1-a,'¬B':1-b}
    const upper=gate===0?[['A']]:gate===3?[['A','¬B'],['¬A','B']]:[['A'],['B']]
    const lower=gate===0?[['A']]:gate===3?[['A','B'],['¬A','¬B']]:[['A','B']]
    const center=gate===2?292:332
    const t=lab?p%2:p-step
    function wire(x,y,X,Y,c,w=2){
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);stroke(c,w)
    }
    function network(chains,top) {
      const rail=top?95:313, out=204, color=top?C:B
      const active=top?mid:1-mid
      const left=center-(chains.length-1)*54
      wire(center-74,rail,center+74,rail,color,3)
      label(top?'VDD  3 V':'GND  0 V',center,top?76:336,color,15)
      chains.forEach((chain,i)=>{
        const x=left+108*i, run=chain.every(name=>values[name]===Number(!top))
        const ink=run?color:L
        wire(x,out,center,out,ink,3)
        let y0=rail
        const dir=top?1:-1
        chain.forEach((name,j)=>{
          const on=values[name]===Number(!top)
          const y=rail+dir*(j+.5)*109/chain.length
          const col=on?color:M
          wire(x,y0,x,y-dir*14,ink,2.8)
          wire(x,y-dir*14,x+(on?0:18),y+dir*14,col,3)
          ring(x,y-dir*14,2.6,col,1.6)
          ring(x,y+dir*14,2.6,col,1.6)
          label((top?'P':'N')+'('+name+')',x+24,y,col,14,'left')
          if(top)ring(x-9,y,3.5,col,1.3)
          y0=y+dir*14
        })
        wire(x,y0,x,out,ink,2.8)
        if(run)path(x,top?rail:out,x,top?out:rail,color,t*1.45)
      })
    }
    network(upper,true)
    network(lower,false)
    const railColor=mid?C:B
    wire(center,204,gate===2?401:513,204,railColor,3)
    if(gate===2){
      g.beginPath();g.moveTo(402,185);g.lineTo(435,204);g.lineTo(402,223);g.closePath();stroke(Y,2)
      ring(440,204,5,Y)
      wire(446,204,513,204,tone,3)
      label('NOT',427,168,Y,15)
    }
    if(gate===3) label('¬ 取反',502,81,M,14)
    if(gate===0)label('B 未接入',474,111,M,15)
    glow(515,204,40,tone,.35)
    rect(492,185,46,38,'#102133',12)
    label('Y'+result,515,204,tone,17)
    k.ripple(515,204,tone,t-.35)
    pane(575,16,208,349,'真值表',tone)
    label(gate===0?'A      Y':'A    B    Y',679,89,M,18)
    const count=gate===0?2:4, row=gate===0?a:a*2+b
    for(let j=0;j<count;j++){
      const aa=gate===0?j:j>>1, bb=j&1, out=logic(gate,aa,bb)
      const y=126+j*41
      if(row===j)rect(593,y-16,172,32,tone+'31',7)
      label(gate===0?aa+'      '+out:aa+'    '+bb+'    '+out,679,y,row===j?tone:M,19)
    }
    badge(679,313,173,'Y = '+result+(noisy?'   原值 '+logic(gate,ideal,b):''),tone,17)
    spot(679,126+row*41,178,38,tone,t-.25)
    if(o.bad) return ['A 原为 '+ideal+'   /   输入 '+voltage.toFixed(1)+' V，接收端判为 '+a+(noisy?'   ·   已翻转':'   ·   仍正确'),noisy?R:C,
      '噪声从最差驱动电平 '+(ideal?'2.8':'0.2')+' V 起算。'+(noisy?'A 被误认，最终输出是否改变还取决于逻辑门和 B。':'0.4 V 小于 0.6 V 的保证容限。')]
    return [[
      '互补开关中恰有一只导通，输出与 A 相反。',
      '下拉串联，上拉并联。只有两输入同为 1 才能接地。',
      '先得到 NAND 的 '+mid+'，经过右侧反相器，变成 '+result+'。',
      '¬A 与 ¬B 由前级反相器提供。输入不同时，上拉有完整通路。'
    ][gate],tone,'P 低通，N 高通。光点表示切换时的充放电方向，稳定时无需持续的直通电流。']
  },
  (x,y)=>Math.hypot(x-88,y-140)<42?'a':Math.hypot(x-88,y-231)<42?'b':null
))

NightLab.register('co_wave_timing',reel(
  {period:10,delay:1,late:6},
  range('period','周期 ns',5,12)+range('delay','门延迟 ns',1,3)+
  range('late','B 上升 ns',5,8)+button('bad','破坏 · 让上升沿撞进毛刺',true),
  (k,p,lab,o)=>{
    const {C,Y,R,B,M,L,W,g,bg,label,rect,glass,badge,stroke,clamp,ease,mix,glow}=k
    const start=4+o.delay, end=o.late+o.delay
    const period=o.bad?(start+end)/2:lab?o.period:p>=4&&p<5?6:o.period
    const hit=period>start&&period<end, edge=period===start||period===end
    const tone=hit||edge?R:C
    const timeKeys=[0,3.7,5.1,6.5,7.6,9.5,12]
    const j=Math.min(5,Math.floor(p))
    const now=lab?p*2:mix(timeKeys[j],timeKeys[j+1],p-j)
    const x=ns=>140+50*ns
    bg(x(now),232,tone)
    label('示波器    /    Y = A OR B',25,31,W,19,'left')
    badge(469,32,170,'Δt = '+o.delay+' ns',B)
    badge(671,32,205,'T = '+period+' ns',tone)
    glass(15,63,770,302,M,.46)
    for(let i=0;i<=12;i++){
      rect(x(i),79,1,242,i%2===0?L:L+'80',0)
      label(i,x(i),342,M,14)
    }
    label('t / ns',77,342,M,15)
    rect(x(start),255,x(end)-x(start),65,R+'2d',4)
    rect(x(4),139,x(o.late)-x(4),109,Y+'15',4)
    function wave(name,y,initial,events,c){
      label(name,73,y,c,16)
      const height=a=>a?y-17:y+17
      function plot(endTime,color,weight){
        let v=initial
        g.beginPath();g.moveTo(x(0),height(v))
        for(const t of events) {
          if(t>endTime)break
          g.lineTo(x(t),height(v));v=!v
          g.lineTo(x(t),height(v))
        }
        g.lineTo(x(endTime),height(v));stroke(color,weight)
        return height(v)
      }
      plot(12,c+'78',2)
      const h=plot(now,c,3)
      glow(x(now),h,20,c,.53)
      rect(x(now)-3,h-3,6,6,W,3)
    }
    const edges=[]
    for(let t=period/2;t<=12;t+=period/2)edges.push(t)
    wave('CLK',107,1,edges,W)
    wave('Input A',165,1,[4],B)
    wave('Input B',223,0,[o.late],Y)
    wave('Y',285,1,[start,end],C)
    rect(x(now)-.7,79,1.4,239,W+'78',0)
    g.save()
    g.setLineDash([5,4])
    g.beginPath();g.moveTo(x(period),78);g.lineTo(x(period),320);stroke(tone,2)
    g.restore()
    const yy=hit?302:268
    k.ring(x(period),yy,9,tone,3)
    k.ripple(x(period),yy,tone,(now-period)*.9)
    const result=edge?'变化边界 · 采样无保证':hit?'采样得到 0':'采样得到 1'
    const msg='毛刺 '+start+' ～ '+end+' ns    /    首个后续上升沿 '+period+' ns    ·    '+result
    return [msg,tone,edge?'时钟沿与输出变化同时到达，无法确定捕获值。':hit?'采样时落入低脉冲，寄存器会在理想采样模型中记下 0。':'输入交接仍有空档。输出低脉冲持续 '+(end-start)+' ns，首个后续上升沿避开了它。']
  }
))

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

install('co_two_pass_asm',slider('nop','跳转前额外 nop 数',0,3)+slider('base','.text 基址 ÷ 4096',0,8)+
 btn('fault',1,'破坏 · 相对 PC+4',true)+btn('fault',2,'破坏 · 标签占一字',true)+btn('fault',0,'按当前 PC 回填'),
 {base:0,nop:0,fault:0},({label,badge,rect,glass,path,focus,spring,mix,ripple,sweep,C,Y,R,W,M},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const base=s.base*4096,jpc=base+8+s.nop*4,end=jpc+4
 const d=end-base+(s.fault===1?-4:s.fault===2?4:0)
 const back=base-jpc-(s.fault===1?4:0)
 const bword=((d>>>12&1)<<31)|((d>>>5&63)<<25)|(5<<15)|((d>>>1&15)<<8)|((d>>>11&1)<<7)|99
 const jword=((back>>>20&1)<<31)|((back>>>1&1023)<<21)|((back>>>11&1)<<20)|((back>>>12&255)<<12)|111
 const wrong=s.fault&&k>=3,c=wrong?R:k<3?Y:C
 const rows=['Loop: beq x5,x0,Done','addi x5,x5,-1',...seq(s.nop,()=> 'nop'),'jal x0,Loop','Done: ret']
 const at=j=>119+36*j,last=rows.length-1
 const probe=[0,1+Math.floor(v*(last-1)),last,0,last-1,last][k]
 glass(24,63,374,303,c,.54)
 label('地址',83,87,M,15);label('源程序   /   每条 4 B',252,87,M,15)
 const seen=k===0?0:k===1?probe:last
 rows.forEach((row,j)=>{
  const active=j===probe,tone=active?c:j<=seen?W:dim
  label(j<=seen?hx(base+4*j):'···',82,at(j),tone,15)
  label(row,143,at(j),tone,16,'left')
 })
 label('▶',128,mix(at(probe)+6,at(probe),spring(v*2)),c,13)
 focus(210,at(probe),355,34,.72,c)
 glass(441,63,336,144,Y,.5)
 label('符号表   /   .text 内定位',609,89,Y,16)
 const found=seen===last
 for(let j=0;j<2;j++){
  const yy=130+j*48
  const val=j?found?hx(end+(s.fault===2?4:0)):'待登记':hx(base)
  badge(609,yy,250,(j?'Done':'Loop')+'   →   '+val,j&&s.fault===2?R:Y)
  if(k===2*j)path(393,at(j*last),480,yy,Y,v*1.4)
 }
 glass(441,221,336,145,c,.6)
 label('同段定距   /   RV32I',609,246,c,16)
 ;[bword,jword].forEach((w,j)=>{
  const y=286+j*47
  const ready=k>=3+j
  label(['beq','jal'][j],485,y,M,16)
  label(ready?(j?back:'+'+d):'?',545,y,c,16)
  badge(671,y,155,ready?hx(w,8):'未回填',ready?c:M)
  if(k===3+j){path(480,130+j*48,400,at(probe),c,v*1.52);ripple(671,y,c,(v-.5)*2)}
 })
 if(wrong)sweep(u-3,lab)
 return ['两遍汇编   /   前向引用',k<3?'第一遍   ·   登记标签':'第二遍   ·   填写位移',
 wrong?s.fault===1?'相对下一条计算使两次跳转均早 4 B，beq 落在 jal 上':'把 Done 标签多算一字，前向偏移错到 ret 之后':
 ['先记 Loop 的地址，前方的 Done 尚未定义','按展开后的长度推进地址，标签不额外占字节','看到 Done，登记当前 ret 的地址 '+hx(end),
 '前向分支   '+hx(end)+' − '+hx(base)+' = +'+d+' B',
 '回跳   '+hx(base)+' − '+hx(jpc)+' = '+back+' B，按 J 型重新排列',
 '两条相对位移均已回填，整段一起平移不会改变它们'][k],c]
 })

install('co_static_vs_dyn_link',slider('n','不同应用数量',2,5)+btn('scenario',0,'延迟绑定')+
 btn('scenario',1,'启动时绑定')+btn('scenario',2,'破坏 · 缺少必需 .so',true),
 {n:3,scenario:0},({label,glass,rect,focus,path,arrow,badge,ripple,sweep,spring,mix,C,Y,R,W,M},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const lost=s.scenario===2,early=s.scenario===1,n=s.n
 const tone=lost?R:C,bound=!lost&&(early?k>=2:k>=4)
 const yy=j=>110+j*33
 glass(22,60,366,295,Y,.45)
 glass(409,60,369,295,tone,.56)
 label('静态   /   各自并入',205,82,Y,17)
 label('动态   /   同一共享对象',594,82,tone,17)
 function pages(x,y,w,n,c){
  for(let j=0;j<n;j++){
   rect(x+j*(w+4),y-10,w,20,c+'39',4)
   rect(x+j*(w+4)+4,y-6,3,12,c,1)
  }
 }
 for(let j=0;j<n;j++){
  const y=yy(j)+9
  for(const x of [50,440]){
   label('P'+(j+1),x,y,M,14)
   pages(x+20,y,24,2,C)
  }
  if(k>0)pages(205,y,30,4,Y)
  if(k===1)path(125,y,199,y,Y,v*1.4)
  if(k>=2&&!lost)path(518,y,626,177,C,(u-2)*1.65-j*.1)
 }
 if(k>=2){
  if(!lost){
   pages(mix(596,635,spring((u-2)*1.8)),177,24,4,Y)
   label('lib.so',689,142,Y,15)
   label('只读代码页',689,210,Y,14)
   if(k===2)ripple(691,177,Y,v)
  }else badge(683,177,129,'找不到 .so',R)
 }
 label('2 × '+n+' + 4 × '+n+' = '+6*n+' 页',205,290,Y,16)
 label(lost?'装载中止':'2 × '+n+' + 4 = '+(2*n+4)+' 页',594,290,tone,16)
 if(k>=3&&!lost){
  rect(22,314,755,59,'#0e2035',11)
  const xs=[101,295,492,690]
  const phases=['P1 调用','PLT',bound?'GOT = f':'GOT → 解析器',bound?'库函数 f':'解析符号 f']
  for(let j=0;j<3;j++)path(xs[j]+69,343,xs[j+1]-69,343,C,v*3.5-j)
  phases.forEach((a,j)=>badge(xs[j],343,139,a,j>1?Y:C))
  if(k===4&&!early){
   path(690,326,492,326,Y,v*1.4,-22)
   focus(492,343,152,43,.85,Y)
  }
 }else{
  label('每程序 2 页私有代码',205,330,M,14)
  label('仅计示例代码页，忽略元数据',594,330,M,14)
 }
 if(lost)sweep(u-2,lab)
 return ['静态与动态链接','不同可执行文件   ·   '+n+' 个进程',
 lost?'动态装载找不到必需的库，程序可能在启动时就失败':
 early&&k>=2?'立即绑定在装载时解析符号，首次调用不再触发延迟解析':
 ['假设各程序都实际使用相同的四页库代码','静态链接把所需库代码放进各自的可执行文件','多个进程可共享同一 .so 的只读代码页，GOT 等可写部分独立',
 'P1 首次经 PLT 查 GOT，尚未绑定的表项把控制权导向解析器','解析器将实际地址写回 P1 的 GOT，然后转入库函数',
 '再次调用仍可经过 PLT 和 GOT，无需重复解析'][k],tone]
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

install('co_noise_margin',slider('mv','扰动 / mV',0,1200)+btn('mode',0,'两端最坏方向')+
 btn('mode',1,'只抬高低电平')+btn('mode',2,'只压低高电平')+
 btn('mv',900,'破坏 · 注入 900 mV',true)+btn('mv',300,'恢复 300 mV'),
 {mv:300,mode:0},({label,line,rect,path,glass,badge,sweep,focus,ripple,mix,spring,C,Y,W,M,R},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const m=lab?s.mv:[0,0,0,300,600,300][k]
 // Integer millivolts preserve equality at exactly VIL and VIH.
 const levels=[400+(s.mode===2?0:m),2800-(s.mode===1?0:m)]
 const levelsOK=[levels[0]<=800,levels[1]>=2000],issue=levelsOK.includes(false)
 const y=mv=>268-190*mv/3300,x=i=>127+i*99
 const data=[0,1,1,0,1,0],tone=issue?R:C
 rect(111,y(3300),605,y(2000)-y(3300),col+'15',4)
 rect(111,y(2000),605,y(800)-y(2000),Y+'1f',4)
 rect(111,y(800),605,y(0)-y(800),C+'14',4)
 for(const [mv,txt,c] of [[3300,'3.3 V',M],[2800,'VOH 2.8',M],[2000,'VIH 2.0',col],[800,'VIL 0.8',C],[400,'VOL 0.4',M],[0,'0 V',M]]){
  label(txt,95,y(mv),c,14,'right');line([110,y(mv)],[717,y(mv)],c+'8c',1)
 }
 label('1',749,y(2570),col,18);label('灰区',749,y(1400),Y,15);label('0',749,y(500),C,18)
 const j=Math.min(5,Math.floor(v*6)),frac=v*6-j
 data.forEach((bit,i)=>{
  const X=x(i),L=levels[bit],c=levelsOK[bit]?bit?col:C:R
  if(i)line([X,y(levels[data[i-1]])],[X,y(L)],M,2)
  line([X,y(L)],[X+98,y(L)],c,2.3)
  if(i===j)path(X,y(L),X+98,y(L),c,frac*1.3)
  const safe=levelsOK[bit]
  label(bit,X+42,60,M,15)
  badge(X+42,326,77,safe?String(bit):'?',c,16)
  if(i===j){
   const start=y(L)+(bit?8:-8)
   rect(X+40,mix(start,302,spring(frac)),5,5,c,2)
   ripple(X+42,326,c,frac)
  }
  if(safe){
   const out=bit?291:306
   line([X,out],[X+96,out],c,2)
   if(i&&levelsOK[data[i-1]])line([X-3,data[i-1]?291:306],[X,out],c,1.6)
  }
 })
 label('整形输出',94,324,W,15,'right')
 label('低端  '+levels[0]+' mV   /   裕量 400 mV',213,363,levelsOK[0]?C:R,15)
 label('高端  '+levels[1]+' mV   /   裕量 800 mV',594,363,levelsOK[1]?col:R,15)
 if(issue){
  sweep(lab?t:t-12,lab)
  focus(415,y(1400),625,73,.78,R)
 }
 return ['电平判决与噪声容限','3.3 V 教学模型    ·    扰动 '+m+' mV',
 issue?'灰区输入无法保证判决结果；问号表示不确定，不代表必然翻转':
 !lab&&k<3?['发送端承诺低电平不高于 0.4 V，高电平不低于 2.8 V','按接收门限判决，0.8 V 与 2.0 V 之间不作承诺','低端裕量 0.8 − 0.4，高端裕量 2.8 − 2.0，单位 V'][k]:
 '采样稳定段均满足门限，缓冲器按原逻辑值再生波形，图中忽略传播延迟',tone]
 })

const ops=['NOT','AND','OR','XOR','NAND']
// Each edge names the output of an earlier primitive. All truth-table rows
// run through the same NAND network including the selected stuck-at fault.
function network(op,a,b,fault){
 const spec=[
 [['A','A']],
 [['A','B'],['1','1']],
 [['A','A'],['B','B'],['1','2']],
 [['A','B'],['A','1'],['1','B'],['2','3']],
 [['A','B']]
 ][op]
 const signals={A:a,B:b}
 spec.forEach(([x,y],j)=>{
  signals[j+1]=j===0&&fault?fault-1:1-(signals[x]&signals[y])
 })
 return {signals,spec,result:signals[spec.length],ideal:[1-a,a&b,a|b,a^b,1-(a&b)][op]}
}
install('co_nand_universal',ops.map((v,i)=>btn('op',i,v)).join('')+
 btn('a',0,'A=0')+btn('a',1,'A=1')+btn('b',0,'B=0')+btn('b',1,'B=1')+
 btn('bad',1,'破坏 · 门 1 卡 0',true)+btn('bad',2,'卡 1',true)+btn('bad',0,'修复门 1'),
 {op:3,a:1,b:0,bad:0},({label,rect,dot,path,line,glass,focus,ripple,mix,spring,badge,sweep,C,Y,M,W,R},s,t,lab)=>{
 const u=phase(t,lab),k=Math.min(5,Math.floor(u)),v=u-k
 const op=lab?s.op:[4,0,1,2,3,3][k],pair=lab?s.a*2+s.b:k===5?Math.min(3,Math.floor(v*4)):2
 const a=pair>>1,b=pair&1
 const {signals,spec,result,ideal}=network(op,a,b,s.bad)
 const wrong=ideal!==result,tone=wrong?R:C
 const geometry=[
 [[303,199]],[[213,199],[402,199]],[[209,126],[209,272],[405,199]],
 [[184,199],[312,119],[312,279],[453,199]],[[302,199]]
 ][op]
 const points={A:[61,119],B:[61,279]}
 for(let i=0;i<spec.length;i++)points[i+1]=geometry[i]
 label('输入',58,81,M,14);label('每框均为 NAND   ·   输出带反相圆点',326,70,W,15)
 spec.forEach((inputs,j)=>{
  const [X,Z]=points[j+1]
  inputs.forEach((src,index)=>{
   const [x,y]=points[src],c=signals[src]?Y:C
   const offset=index?12:-12
   path(x+(src==='A'||src==='B'?20:43),y,X-40,Z+offset,c,v*5-j,offset*.65)
  })
 })
 ;['A','B'].forEach(n=>dot(points[n],n+signals[n],signals[n]?Y:C,21,v))
 geometry.forEach(([x,y],i)=>{
  const val=signals[i+1],c=!i&&s.bad?R:val?Y:C
  glass(x-40,y-25,80,50,c,.74)
  label('N'+(i+1)+' = '+val,x,mix(y+6,y,spring(v*5-i)),c,15)
  dot([x+42,y],'',c,5)
  ripple(x,y,c,v*5-i-.8)
 })
 const [lastX,lastY]=geometry.at(-1)
 path(lastX+46,lastY,532,199,tone,v*5-spec.length)
 dot([549,199],result,tone,18)
 label('结果',548,244,tone,14)
 glass(585,71,194,267,C,.45)
 label('A   B   应得   实得',682,103,W,15)
 let failures=0
 for(let j=0;j<4;j++){
  const {result:r,ideal:g}=network(op,j>>1,j&1,s.bad)
  if(r!==g)failures++
  const y=149+j*50
  ;[j>>1,j&1,g,r].forEach((z,i)=>label(z,[609,644,690,745][i],y,r===g?C:R,17))
  if(j===pair)focus(681,y,181,39,.79,tone)
 }
 label('N1 = ¬('+spec[0].join(' ∧ ')+')      共 '+spec.length+' 个 NAND      错误 '+failures+'/4',303,352,W,15)
 if(s.bad)sweep(t,lab)
 return ['单一门型搭建逻辑   /   '+ops[op],'输入 '+a+b+'    ·    输出 '+result,
 s.bad?wrong?'门 1 卡死，当前输入暴露错误，理想输出应为 '+ideal:'当前输入掩盖故障，检查真值表全部四行':
 ['同一输入接两脚，¬(A ∧ A) = ¬A','把第一次 NAND 的输出再次反相，得到 AND',
 '先分别反相，再利用德摩根律得到 OR','N1 同时送给 N2、N3，再对两个输出做 NAND 得到 XOR',
 '只有两个输入都为 1 时，NAND 的输出才是 0'][op],tone]
 })
})()
