// CS 61C · caches & parallelism. The reader owns the clock, scrubbing and DPR.
;(() => {
const button = (cmd, text, fault=false) =>
  '<button data-cmd="'+cmd+'"'+(fault?' class="nFault"':'')+'>'+text+'</button>'
const menu = (name, title, options) => '<label>'+title+' <select data-var="'+name+'">'+
  options.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
const slider = (name,title,min,max,step=1,unit='') =>
  '<label>'+title+' <input type="range" data-var="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'"><output data-unit="'+unit+'"></output></label>'
const fmt = (n,p=2) => String(+n.toFixed(p))
const hex = n => '0x'+n.toString(16).padStart(2,'0').toUpperCase()

function install(name, html, defaults, build) {
  function factory(root, kit) {
    const {g,C,M,W,L,rect,label,glass,clamp,stroke} = kit
    const inputs = [...root.querySelectorAll('[data-var]')]
    const buttons = [...root.querySelectorAll('[data-cmd]')]
    function bar(x,y,w,f,c,h=8) {
      rect(x,y,w,h,L,4)
      if(f>0) rect(x,y,w*clamp(f),h,c,4)
    }
    function line(x,y,X,Y,c,width=1) {
      g.beginPath(); g.moveTo(x,y); g.lineTo(X,Y); stroke(c,width)
    }
    function stat(x,y,w,title,value,c=C) {
      glass(x,y,w,64,c,.52,11)
      label(title,x+w/2,y+17,M,14)
      label(value,x+w/2,y+43,c,22)
    }
    const scene = build({...kit,bar,line,stat})
    let o
    function sync() {
      for(const el of inputs) {
        el.value=o[el.dataset.var]
        if(el.type==='range') el.nextElementSibling.textContent=el.value+el.nextElementSibling.dataset.unit
      }
      for(const el of buttons) {
        if(el.classList.contains('nFault')) el.setAttribute('aria-pressed',String(!!o[el.dataset.cmd]))
      }
    }
    function reset() {
      o={...defaults}
      scene.init?.(o)
      sync()
    }
    function bind(cue) {
      function action(cmd,value) {
        const prev={...o}
        o[cmd]=value
        scene.change?.(o,cmd,prev)
        sync()
        cue(0)
      }
      for(const el of inputs) el.oninput=()=>action(el.dataset.var,+el.value)
      for(const el of buttons) el.onclick=()=>action(el.dataset.cmd,!o[el.dataset.cmd])
    }
    function draw(t,lab,less) {
      const [msg,c=W,detail]=scene.draw(t,lab,lab?o:defaults,less)
      rect(16,383,768,43,'#0c1d31',10)
      rect(17,394,3,21,c,2)
      label(msg,400,405,c,16)
      return detail||msg
    }
    const duration=()=>scene.duration?.(o)??6
    const marks=()=>scene.marks?.(o)??Array.from({length:7},(_,i)=>duration()*i/6)
    reset()
    return {draw,bind,reset,take:reset,start:()=>0,duration,marks}
  }
  NightLab.register(name,Object.assign(factory,{controls:()=>html}))
}

// Keep physical ways stable. Age is a rank within the valid ways of one set.
// A separate, fully associative four-line LRU shadow distinguishes capacity misses.
const ping=[0,64,0,64]
const addresses=[0,64,128,192,16]
function accesses(ways,seq,random=false,draws=[]) {
  const sets=4/ways, lines=Array(4).fill(null), seen=new Set(), shadow=[]
  let cold=0,hits=0,conflicts=0,capacity=0
  return seq.map((addr,i)=>{
    const set=(addr>>4)%sets, tag=Math.floor((addr>>4)/sets)
    const start=set*ways, old=lines.slice(), group=old.slice(start,start+ways)
    const match=group.findIndex(row=>row?.tag===tag), hit=match>=0
    const empty=group.indexOf(null), eviction=!hit&&empty<0
    const choice=hit?match:!eviction?empty:random?Math.floor((draws[i]??=Math.random())*ways):
      group.findIndex(row=>row.age===ways-1)
    const slot=start+choice, victim=eviction?old[slot].addr:null
    const type=hit?'命中':!seen.has(addr)?'冷缺失':shadow.includes(addr)?'冲突缺失':'容量缺失'
    if(hit) hits++
    else if(!seen.has(addr)) cold++
    else if(shadow.includes(addr)) conflicts++
    else capacity++
    seen.add(addr)
    if(shadow.includes(addr)) shadow.splice(shadow.indexOf(addr),1)
    shadow.unshift(addr)
    if(shadow.length>4) shadow.pop()
    for(let j=start;j<start+ways;j++) {
      const row=old[j]
      if(row && row.age<(old[slot]?.age??ways)) lines[j]={...row,age:row.age+1}
    }
    lines[slot]={tag,addr,age:0}
    return {ways,sets,set,tag,addr,start,slot,victim,hit,type,old,lines:lines.slice(),hits,cold,conflicts,capacity,i}
  })
}
install('co_set_assoc',
  menu('level','路数',['1-Way','2-Way','4-Way'])+
  menu('random','替换',['LRU','Random'])+button('ping','交替访问')+
  addresses.map((a,i)=>button('addr'+i,'访问 '+hex(a))).join('')+
  button('evict','填满再替换')+button('fault','制造冲突 · 强制 1 路',true),
  {level:0,random:0,fault:false},
  ({C,Y,M,W,R,B,bg,glass,label,rect,focus,path,ripple,spring,clamp,alarm,bar})=>{
    const evictionSeq=[0,64,128,192,0,16]
    const film=[accesses(1,ping),accesses(2,ping),accesses(4,evictionSeq)]
    function init(o) {
      o.draws=[]
      o.seq=ping
      o.frames=accesses(1,ping)
      o.manual=false
    }
    function change(o,cmd,prev) {
      if(cmd==='fault') {
        if(o.fault) { o.saved=o.level; o.level=0 }
        else o.level=o.saved||1
      } else if(cmd==='level') o.fault=false
      if(cmd.startsWith('addr')) {
        const addr=addresses[+cmd.slice(4)]
        // Manual requests start cold, then retain the most recent completed state.
        o.seq=prev.manual?[...prev.seq,addr]:[addr]
        if(!prev.manual) o.draws=[]
        o.manual=true
      } else {
        if(cmd==='ping'||cmd==='fault') o.seq=ping
        if(cmd==='evict') o.seq=evictionSeq
        o.manual=false
      }
      if(!o.manual) o.draws=[]
      const history=accesses(1<<o.level,o.seq,!!o.random,o.draws)
      o.before=o.manual?history.at(-2):null
      o.frames=o.manual?history.slice(-1):history
    }
    return {init,change,duration:o=>o.frames.length*1.5,
      marks:o=>Array.from({length:o.frames.length+1},(_,i)=>i*1.5),
      draw(t,lab,o,less) {
        const part=Math.min(2,Math.floor(t/6)), frames=lab?o.frames:film[part]
        const u=lab?t/1.5:(t-part*6)*frames.length/6
        const ix=Math.min(frames.length-1,Math.floor(u)), phase=clamp(u-ix)
        const a=frames[ix], {ways,sets,set,addr,tag,start,slot,hit,type,victim}=a
        const done=phase>=.57, bad=type==='冲突缺失', tone=hit?C:bad?R:Y
        const indexBits=Math.log2(sets), tagBits=4-indexBits
        const rowY=j=>101+j*57
        const pulse=less?0:clamp(spring((phase-.52)*2.3))*(1-clamp((phase-.84)*6.25))
        bg(430,30+rowY(slot),tone)
        label(ways+'-Way   /   '+sets+' 组 × '+ways+' 路',24,32,C,20,'left')
        label('64 B   ·   16 B / 块   ·   T / I / O = '+tagBits+' / '+indexBits+' / 4',774,32,M,16,'right')
        glass(22,72,188,228,B,.55)
        label('访问  #'+(a.i+1),116,97,M,16)
        label(hex(addr),116,136,W,33)
        const bits=addr.toString(2).padStart(8,'0')
        for(let j=0;j<8;j++) {
          const x=37+20*j,c=j<tagBits?C:j<4?Y:B
          rect(x,166,18,26,c+'25',4); label(bits[j],x+9,179,c,16)
        }
        label('Tag '+tag,74,218,C,17)
        label('组 '+set,158,218,Y,17)
        label(done?type:'并行查找',116,264,done?tone:M,20)
        label('比较器',322,59,M,14)
        label('组 / 路',420,59,M,14)
        label('块首址',515,59,M,14)
        label('Tag',607,59,M,14)
        label('年龄  0 最新',705,59,M,14)
        for(let j=0;j<4;j++) {
          const active=j>=start&&j<start+ways, target=slot===j
          const row=(done?a.lines:a.old)[j], y=rowY(j)
          const tc=active?(done&&target?tone:C):M
          if(active) path(210,186,302,y,tc,(phase-.06)*2.65)
          glass(300,y-23,472,46,tc,active?(target&&done ? .98 : .5):.15,9)
          if(active) {
            rect(309,y-14,36,28,tc+'22',7)
            const result=!a.old[j]?'∅':hit&&target?'=':'≠'
            label(phase<.43?'?':done&&target&&!hit?'填':result,327,y,tc,17)
          }
          label(Math.floor(j/ways)+' / '+j%ways,420,y,tc,16)
          label(row?hex(row.addr):'空',515,y,active?W:M,17)
          label(row?row.tag.toString(2).padStart(tagBits,'0'):'—',607,y,tc,17)
          if(row) {
            label(row.age,674,y,row.age===0?C:tc,17)
            bar(695,y-4,57,(ways-row.age)/ways,row.age===0?C:B)
          }
          if(done&&target) {
            focus(536,y,476,50,pulse,tone)
            ripple(510,y,tone,(phase-.57)*2.4)
          }
        }
        const stats=done?a:(frames[ix-1]??o.before)
        const n=done?a.i+1:a.i, cold=stats?.cold??0
        const repeat=n-cold, conflict=stats?.conflicts??0
        const ratio=repeat?fmt(100*conflict/repeat,1)+'%':'—'
        glass(22,315,750,55,tone,.42,11)
        label('冷缺失 '+cold+'    命中 '+(stats?.hits??0)+'    容量 '+(stats?.capacity??0),44,343,W,16,'left')
        label('重复访问中冲突   '+conflict+' / '+repeat+'   '+ratio,748,343,bad&&done?R:C,17,'right')
        if(lab&&o.fault&&bad&&done) alarm((phase-.57)*2.8)
        const policy=lab&&o.random?'Random':'LRU'
        return [!done?'组号选出 '+ways+' 路，同时检查有效位和 Tag。未激活的组保持原状。':
          hit?hex(addr)+' 命中第 '+slot%ways+' 路，移到年龄 0。其余行按最近访问次序更新。':
          victim!==null?policy+' 替换 '+hex(victim)+'，装入 '+hex(addr)+'。'+(bad?'同容量的全相联 LRU 此时能命中。':type==='容量缺失'?'全相联 LRU 也放不下这段工作集。':'首次访问仍计为冷缺失。'):
          hex(addr)+' 首次出现，填入组 '+set+' 的空路。冷缺失不计入重复访问。',done?tone:C,
          '单击地址从空缓存开始连续访问，切换路数可重放同一串请求。'+(lab&&o.random?'随机替换时，年龄仅用于观察。':'年龄越大，越久没有访问。')]
      }
    }
  })

// Count references in a separate, deliberately small cache model. One line
// stores one scalar, one update of C counts as a single read-modify-write.
function matrixTrace(tile) {
  const cache=[], steps=[]
  let misses=0
  for(let ii=0;ii<8;ii+=tile) for(let jj=0;jj<8;jj+=tile) for(let kk=0;kk<8;kk+=tile)
    for(let i=ii;i<ii+tile;i++) for(let j=jj;j<jj+tile;j++) for(let k=kk;k<kk+tile;k++) {
      const refs=[8*i+k,8*k+j,8*i+j]
      for(let m=0;m<3;m++) {
        const cell=64*m+refs[m], pos=cache.indexOf(cell)
        if(pos<0) { misses++; if(cache.length===12) cache.pop() }
        else cache.splice(pos,1)
        cache.unshift(cell)
      }
      steps.push({refs,misses,cache:cache.slice()})
    }
  return steps
}
install('co_amat_calc',
  slider('h1','L1 命中周期',1,5)+slider('m1','L1 局部缺失率',0,50,1,'%')+
  slider('h2','L2 命中周期',4,30)+slider('m2','L2 局部缺失率',0,100,1,'%')+
  menu('matrix','矩阵分块',['AMAT 分解','朴素 i, j, k','2 × 2 分块'])+
  button('fault','把全局缺失率错当局部缺失率代入 L2',true),
  {h1:1,m1:10,h2:8,m2:20,matrix:0,fault:false},
  ({g,C,Y,M,W,R,B,L,bg,glass,label,rect,bar,path,stat,ripple,alarm,clamp,ease,focus,stroke})=>{
    const traces=[matrixTrace(8),matrixTrace(2)]
    function matrix(tile,u,less) {
      const j=tile===2?1:0, steps=traces[j]
      // Hold the first few cells, accelerate through the middle, linger on the final tile.
      const progress=less?Math.floor(u*8)/8:ease(u)
      const i=Math.min(511,Math.floor(progress*512)), {refs,misses,cache}=steps[i]
      bg(400,192,j?C:B)
      label(j?'分块乘法   /   2 × 2':'朴素乘法   /   i → j → k',24,29,C,19,'left')
      label('全相联 LRU   ·   12 个元素   ·   每行 1 个元素',776,29,M,15,'right')
      for(let m=0;m<3;m++) {
        const x=38+261*m, y=89, c=[B,Y,C][m]
        label(['A [ i, k ]','B [ k, j ]','C [ i, j ]'][m],x+100,65,c,17)
        for(let n=0;n<64;n++) {
          const a=x+(n%8)*25,b=y+Math.floor(n/8)*25
          const active=refs[m]===n, resident=cache.includes(64*m+n)
          rect(a,b,22,22,active?W:resident?c+'a0':L,4)
        }
        if(j) {
          const X=x+Math.floor((refs[m]%8)/2)*50, Y=y+Math.floor(refs[m]/16)*50
          g.beginPath(); g.roundRect(X-3,Y-3,53,53,6); stroke(c,2)
        }
      }
      label('×',267,186,W,29)
      label('→',528,186,W,29)
      label('乘加 '+(i+1)+' / 512    ·    累计缺失 '+misses,24,310,W,16,'left')
      label('白色为本次访问，彩色仍在缓存中',774,310,M,15,'right')
      for(let m=0;m<2;m++) {
        const x=23+391*m,c=m?C:B, n=traces[m][i].misses
        label(m?'分块':'朴素',x,353,c,16,'left')
        bar(x+49,348,222,n/traces[0][511].misses,c,10)
        label(n,x+334,353,c,16,'right')
      }
      return [j?'同样 512 次乘加，三块各占 4 个元素，合计刚好装下。条形比较同进度的缺失次数。':
        '朴素循环沿 A 的一行、B 的一列取数。换列再用 A 时，旧数据可能已被淘汰。',j?C:B,
        '这里单独模拟矩阵地址流。每次乘加访问 A、B、C 各一次，C 的读改写计一次。滑条只控制 AMAT 模型。']
    }
    return {
      change(o,cmd) {
        if(cmd==='matrix') o.fault=false
        else o.matrix=0
      },
      draw(t,lab,o,less) {
        if(lab?o.matrix:t>=12) return matrix(lab?(o.matrix===2?2:8):t>=15?2:8,clamp(lab?t/5.7:(t-(t>=15?15:12))/2.85),less)
        const {h1,h2}=o, m1=o.m1/100,m2=o.m2/100,global=m1*m2
        const costs=[h1,m1*h2,global*100], total=costs[0]+costs[1]+costs[2]
        const wrong=h1+m1*(h2+global*100), cpi=1+.3*(total-1)
        const fault=lab&&o.fault,c=fault?R:C
        const stage=lab?3:Math.min(3,Math.floor(t/3))
        const flow=lab?t/1.6:t/3
        const x=[125,400,675], colors=[C,B,Y]
        bg(x[Math.min(stage,2)],140,c)
        label('平均访存时间   /   每次访问的周期贡献',25,30,W,18,'left')
        label('全局缺失率  '+fmt(100*global)+'%',774,30,fault?R:Y,17,'right')
        for(let j=0;j<3;j++) {
          const active=stage>=j, tone=active?colors[j]:M
          if(j<2) {
            path(x[j]+97,110,x[j+1]-97,110,tone,flow-j-.35)
            label(fmt((j?m2:m1)*100)+'%',x[j]+137,87,tone,15)
          }
          glass(x[j]-97,60,194,98,tone,active?.85:.3,14)
          label(['L1','L2','DRAM'][j]+'    '+[h1,h2,100][j]+' 周期',x[j],85,tone,17)
          label(['每次访问','仅 L1 缺失','两层均缺失'][j],x[j],111,M,14)
          label('+'+(active?fmt(costs[j],3):'—'),x[j],136,tone,19)
          if(!lab&&stage===j) focus(x[j],109,202,105,.9*Math.sin(Math.PI*clamp(t/3-j)),tone)
        }
        rect(27,180,746,23,L,6)
        let cursor=27
        for(let j=0;j<3;j++) {
          const width=746*costs[j]/total, f=lab?1:ease((t-j*3)*.85)
          if(width*f>0) rect(cursor,180,width*f,23,colors[j],Math.min(4,width*f/2))
          if(width>0) ripple(cursor+width,191,colors[j],(flow-j-.33)*2)
          cursor+=width
        }
        label(h1+'  +  '+o.m1+'% × ('+h2+' + '+o.m2+'% × 100)  =  '+fmt(total,3)+' 周期',400,230,W,19)
        if(fault) {
          glass(24,252,365,112,C,.8)
          label('正确  /  局部 '+o.m2+'%',206,276,C,17)
          label('AMAT  '+fmt(total,3),206,312,W,24)
          label('CPI  '+fmt(cpi,4),206,342,C,16)
          glass(411,252,365,112,R,1)
          label('误代  /  全局 '+fmt(global*100)+'%',594,276,R,17)
          label('AMAT  '+fmt(wrong,3),594,312,R,24)
          label('误算 CPI  '+fmt(1+.3*(wrong-1),4),594,342,R,16)
          alarm(t)
          return ['错误式给 DRAM 贡献重复乘了一次 L1 缺失率。用全局概率时，直接乘 100 即可。',R]
        }
        stat(24,258,230,'AMAT  /  周期',fmt(total,3),C)
        stat(284,258,230,'每条指令额外周期','+'+fmt(cpi-1,4),B)
        stat(544,258,230,'总 CPI',fmt(cpi,4),Y)
        label('CPI  =  1 + 0.3 × ('+fmt(total,3)+' − 1)  =  '+fmt(cpi,4),400,350,W,17)
        return [['每次都先查 L1。命中时间这一项无需再乘命中概率。','L2 只接到 L1 转交的请求，贡献为 L1 缺失率乘 L2 命中时间。',
          '主存只接到两层都缺失的请求。两级局部缺失率相乘，再乘额外 100 周期。','取指全命中，每条指令平均访问 0.3 次数据。基础 CPI 已含数据访问的首个周期。'][stage],C]
      }
    }
  })

// Each idealized issue slot applies a brightness offset to one pixel per
// active lane. Row pairs use different offsets, shared by all three machines.
install('co_flynn_matrix',
  menu('arch','架构',['SISD · 单通道','SIMD · 8 通道','MIMD · 4 核'])+
  button('fault','制造负载不均 · MIMD',true),
  {arch:0,fault:false},
  ({C,Y,B,M,W,R,L,bg,g,label,glass,rect,bar,path,ripple,spring,focus,clamp,alarm})=>{
    const gains=[28,-24,38,-16], color=['#67ede4','#92b6ff','#ffc677','#cba6ff']
    const pixel=Array.from({length:64},(_,n)=>{
      const x=n%8,y=Math.floor(n/8)
      const lum=68+Math.round(90*Math.exp(-((x-4)**2+(y-3)**2)/10)+38*Math.cos(x-y*.75))
      const rgb=v=>'rgb('+Math.round(.36*v)+','+Math.round(.9*v)+','+v+')'
      return [rgb(Math.floor(lum*.37)),rgb(lum+gains[y>>1])]
    })
    function cycles(o) { return o.fault?40:[64,8,16][o.arch] }
    const op=row=>gains[row>>1]>0?'+'+gains[row>>1]:String(gains[row>>1])
    return {
      change(o,cmd) {
        if(cmd==='fault') o.arch=2
        else o.fault=false
      },
      duration:o=>Math.max(6,cycles(o)*.155),
      draw(t,lab,o,less) {
        const mode=lab?o.arch:Math.min(2,Math.floor(t/6)), fault=lab&&o.fault
        const vector=mode===1, multi=mode===2, ticks=lab?cycles(o):8
        const time=lab?t/Math.max(6,ticks*.155):t/6-mode
        const u=clamp(time)*ticks, tick=Math.min(ticks-1,Math.floor(u)), f=u-tick
        const issued=tick+Number(f>=.77)
        const split=fault?[0,40,48,56,64]:[0,16,32,48,64]
        const lanes=multi?4:vector?8:1, colors=multi?color:Array(lanes).fill(C)
        const base=j=>multi?split[j]:j
        const step=vector?8:1
        const end=j=>multi?split[j+1]:64
        const target=j=>base(j)+tick*step
        const count=multi?split.slice(1).reduce((n,x,j)=>n+Math.min(issued,x-split[j]),0):issued*lanes
        const idle=fault&&issued>=8
        bg(530,189,idle?R:vector?C:B)
        label(['SISD   /   逐点调亮度','SIMD   /   一条指令广播','MIMD   /   四条独立指令流'][mode],24,30,W,19,'left')
        label('第 '+(tick+1)+' 拍     已完成 '+count+' / 64',774,30,C,17,'right')
        glass(22,59,290,281,B,.48)
        for(let n=0;n<64;n++) {
          const j=multi?split.findIndex(x=>x>n)-1:vector?n%8:0
          const x=38+(n%8)*33,y=69+Math.floor(n/8)*33
          const ready=n<base(j)+issued*step, active=n===target(j)
          const c=colors[j], bump=active&&!less?2*(spring((f-.6)*3)-.5):0
          rect(x-bump,y-bump,28+2*bump,28+2*bump,pixel[n][+ready],5)
          if(active) {
            g.beginPath(); g.roundRect(x-1,y-1,30,30,5); g.lineWidth=2; g.strokeStyle=c; g.stroke()
            if(j===0) ripple(x+14,y+14,c,(f-.68)*3)
          }
        }
        if(multi) {
          for(let j=0;j<4;j++) {
            const addr=target(j), working=addr<end(j), y=88+65*j
            const c=working?color[j]:idle?R:M
            const n=end(j)-base(j)
            glass(340,y-25,180,51,c,working?.68:.27,10)
            label('核 '+j+'    '+(working?'ADD '+op(addr>>3):'等待'),430,y,c,17)
            if(working) path(520,y,612,y,c,f*1.35)
            else rect(525,y,82,1,L,0)
            label(working?'#'+addr:'—',566,y-15,M,13)
            glass(612,y-25,161,51,c,.48,10)
            label(Math.min(issued,n)+' / '+n+' 像素',693,y-5,c,16)
            bar(629,y+10,127,issued/n,c,5)
          }
          if(idle) {
            focus(555,88,445,56,.85,Y)
            alarm((u-8)*.16)
          }
        } else {
          const y=194, current=target(0)
          glass(343,140,144,108,C,.72)
          label('控制器',415,165,M,15)
          label((vector?'VADD ':'ADD ')+op(current>>3),415,195,C,19)
          label('行 '+(current>>3),415,224,W,15)
          for(let j=0;j<lanes;j++) {
            const dest=vector?77+34*j:y
            path(487,y,593,dest,C,f*1.38)
            rect(595,dest-14,176,28,f>=.72?C+'40':L,7)
            label('通道 '+j+'    像素 #'+target(j),683,dest,C,15)
          }
          if(!vector) label('同一拍只能更新一个像素',560,294,M,16)
        }
        label('完成度',23,359,M,15,'left')
        bar(86,355,422,count/64,C)
        label('全部需要 '+(fault?40:[64,8,16][mode])+' 拍',772,359,idle?R:W,16,'right')
        return [fault?'分成 40、8、8、8 个像素。三核提前结束，整批仍要等最忙的一核。':
          ['单条指令处理一个像素。四组行对分别采用不同亮度增量。','每行八个像素需要同一种运算，一条向量指令同时启动八条数据通道。',
            '每核有独立控制器，可同时执行不同的加法。这里每核分到两行。'][mode],fault?R:C,
          '一拍代表一次理想发射，忽略取数和启动成本。每种架构处理同一幅图，自由实验播放到全部完成。']
      }
    }
  })

// p describes the parallel share of the reference run for each experiment.
// h is an additive cost per extra core, in units of the reference duration.
install('co_scaling_laws',
  slider('cores','核心数 N',1,64)+slider('p','并行占比 p',10,99,1,'%')+
  slider('cost','每新增核同步成本',0,2,.05,'%')+
  button('fault','无视功耗墙强行拉高电压与频率',true),
  {cores:8,p:80,cost:0,fault:false},
  ({g,C,Y,B,M,W,R,L,bg,label,glass,rect,bar,line,path,glow,ripple,clamp,ease,mix,stroke,alarm,focus})=>{
    return {draw(t,lab,o,less) {
      const step=Math.min(5,Math.floor(t/3)), p=o.p/100, fault=lab?o.fault:step===5
      const N=lab?o.cores:Math.round(1+7*ease((t-3)/2.65)+56*ease((t-6)/2.65))
      const h=lab?o.cost/100:.005*ease((t-12)/2.35)
      const ceiling=1/(1-p)
      const strong=n=>1/(1-p+p/n+h*(n-1))
      const weak=n=>(1-p+p*n)/(1+h*(n-1))
      const z=lab?t:t-15, over=fault?ease(z*3.5):0
      const V=1+.2*over, f=1+.5*over, demand=V*V*f, throttle=demand>1.3
      const powerColor=throttle?R:C
      bg(throttle?676:272,177,powerColor)
      label('N = '+N+'    p = '+o.p+'%    h = '+fmt(100*h)+'% / 新增核',23,30,W,18,'left')
      label('同频缩放   /   功耗独立演示',775,30,M,15,'right')
      function plot(x,fn,title,c,maxY,n,showLimit) {
        const left=x+24,right=x+245,base=261,top=122
        const X=v=>mix(left,right,(v-1)/63),Y=v=>base-(base-top)*v/maxY
        glass(x,58,263,250,c,.57)
        label(title,x+131,82,c,17)
        label(fmt(fn(n))+'×',x+131,110,W,24)
        for(let j=0;j<=3;j++) {
          const y=mix(base,top,j/3)
          line(left,y,right,y,L)
        }
        if(showLimit) {
          const y=Y(ceiling)
          g.save();g.setLineDash([5,4]);line(left,y,right,y,R,1.5);g.restore()
          label('理想上限 '+fmt(ceiling,2)+'×',left+1,y-9,R,13,'left')
        } else label(fmt(maxY,1)+'×',left,top+4,M,13,'left')
        g.beginPath()
        for(let j=1;j<=64;j++) g.lineTo(X(j),Y(fn(j)))
        stroke(c+'45',2)
        g.beginPath()
        for(let j=1;j<=n;j++) g.lineTo(X(j),Y(fn(j)))
        stroke(c,2.5)
        const a=X(n),b=Y(fn(n))
        line(a,b,a,base,c+'85')
        glow(a,b,24,c,.42)
        rect(a-4,b-4,8,8,W,4)
        if(!less) ripple(a,b,c,lab?t*1.35:((t%3)-2.32)*1.55)
        label('1',left,282,M,14)
        label('核心数',x+132,282,M,14)
        label('64',right,282,M,14)
      }
      plot(20,strong,'强扩展  ·  固定题量',C,ceiling*1.18,N,true)
      const weakN=lab?N:Math.round(1+63*ease((t-9)/2.6))
      plot(298,weak,'弱扩展  ·  放大题量',B,(1-p+p*64)*1.08,weakN,false)
      if(!lab&&weakN!==N) label('N='+weakN,345,155,B,14)
      if(!lab&&step<4) focus(step===3?429:151,183,268,256,.82,step===3?B:C)
      label('串行 '+(100-o.p)+'%',23,335,Y,15,'left')
      label('并行 '+o.p+'%',554,335,C,15,'right')
      rect(23,351,531,11,C,4);rect(23,351,531*(1-p),11,Y,4)
      glass(577,58,201,309,powerColor,throttle?1:.55)
      label('动态功耗  V² f',677,83,powerColor,17)
      label('电压 ×'+fmt(V)+'   f ×'+fmt(f),677,112,M,14)
      label('需求 '+fmt(demand)+'×',677,141,powerColor,20)
      const y=293-125*clamp(demand/2.16)
      rect(600,162,18,137,L,9)
      rect(604,y,10,299-y,powerColor,5)
      glow(609,y,35,powerColor,.34)
      const capY=293-125*1.3/2.16
      line(594,capY,624,capY,R,2)
      label('上限 1.3×',694,capY,R,15)
      label('热负荷示意',695,184,M,14)
      label(throttle?'触发限频':'正常运行',694,252,powerColor,17)
      label('f ≤ '+fmt(Math.min(f,1.3/(V*V)))+'×',694,281,W,16)
      if(throttle) {
        alarm(z)
        if(z<1.5) path(612,capY,635,250,R,z-.15)
      }
      label('相对同核数基准',677,335,M,14)
      return [fault?'电压升至 1.2 倍、频率升至 1.5 倍，动态功耗需求变成 2.16 倍，超过示例散热预算。':
        lab?'同步时间 h × (N − 1) 加入两种运行时间。注意两张图的纵轴量程不同。':
        ['固定问题规模时，即使并行部分瞬间完成，也要付出串行时间。','从一核加到八核，只有并行部分的时间被除以核心数。',
          '强扩展贴近红线，增加核心获得的收益越来越小。','弱扩展扩大并行部分的工作量。相同时间内，可处理的总工作增长。',
          '每新增一核就多等基准时间的 0.5%。同步开销可能抵消并行收益。'][step],fault?R:C,
        fault?'两条曲线均按同频模型绘制。右侧单独展示动态功耗需求与按 1.3 倍功耗预算计算的限频。':
          '强扩展的参考时间为固定题量在单核上的耗时。弱扩展的参考时间为放大题量后在 N 核上的理想耗时。']
    }}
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

 const options=[4,8,16,32]
 install('co_cache_blocking',options.map(b=>btn('b'+b,'b = '+b)).join('')+btn('bad','故障 · 放大到 64 × 64',true),
  {b8:true,bad:false},(s,key)=>{
   if(key==='bad')s.bad=!s.bad
   else {s.bad=false;for(const b of options)s['b'+b]=key==='b'+b}
  },({s,p,i,u,lab,less,C,B,Y,R,M,W,L,rect,glass,label,glow,path,focus,ripple,spring,clamp,footer})=>{
   const b=s.bad?64:options.find(n=>s['b'+n])
   const kib=3*b*b*8/1024, fits=kib<=32, col=fits?C:R
   const tile=lab||p>=2
   const phase=lab?p/6:tile?(p-2)/4:p/2
   const chunks=256/b, q=phase*chunks, k=Math.floor(q)
   const t=q-k
   label('256 × 256   /   double   /   32 KiB L1',21,24,W,18,'left')
   label(tile?'固定 C 小块，沿 K 推进':'朴素点积  ·  依次读一行和一列',778,24,col,16,'right')
   const at=phase*8, h=Math.min(7,Math.floor(at))
   const colors=[B,Y,col], centers=[145,400,655]
   const dim=136, unit=dim/8
   centers.forEach((x,j)=>{
    const c=colors[j]
    const title=tile?['A[I,K]','B[K,J]','C[I,J]'][j]:['A 第 i 行','B 第 j 列','C[i,j]'][j]
    label(title,x,59,c,17)
    glass(x-76,76,152,152,c,.66,11)
    for(let r=0;r<8;r++)for(let a=0;a<8;a++){
     const on=j===0?a===h:j===1?r===h:true
     const relevant=tile||(j===0?r===3:j===1?a===4:r===3&&a===4)
     const x1=x-dim/2+a*unit, y=84+r*unit
     const fill=j===2?phase>.7?'a9':phase>.3?'77':'4a':on?'ff':'56'
     rect(x1,y,15,15,relevant?c+fill:L,3)
     if(relevant&&on&&j!==2)glow(x1+7,y+7,13,c,.23)
    }
   })
   const flow=at%1
   path(222,151,323,151,B,flow)
   path(477,151,578,151,col,flow)
   label('×',273,130,W,25)
   label('+=',528,130,W,22)
   ripple(649,157,col,(flow-.55)*2.5)
   const dy=less?0:5*(1-spring(flow*4))
   label(tile?'每个输入元素用 '+(fits?b+' 次':'几次？'):'假设输入不复用',145,249,B,15)
   label(tile?'K 段 '+(k+1)+' / '+chunks:'逐项做乘加',400,249,Y,15)
   label(tile?'保留前面部分和':'累加一个结果',655,249+dy,col,15)
   label(tile?'分块示意  ·  每块 '+b+' × '+b:'点积示意  ·  只计 A、B 的读取',22,281,W,16,'left')
   label('三块合计 '+kib+' KiB / 32 KiB',776,281,col,16,'right')
   for(let j=0;j<2;j++){
    const y=313+j*37
    label(j?'分块':'朴素',21,y,M,16,'left')
    rect(77,y-10,444,20,L,5)
    if(!j||fits)rect(77,y-10,j?444/b:444,20,j?C:B,5)
    else rect(77,y-10,444,20,R+'44',5)
    label(!j?'256 MiB':fits?(256/b)+' MiB':'复用假设失效',665,y,j?col:B,17)
   }
   if(tile)focus(655,152,168,167,.68*Math.sin(Math.PI*clamp(p-3)),col)
   if(!fits)return footer('3 × 64² × 8 B = 96 KiB，三块无法同时驻留。不能再按每块只读一次估算。',true)
   return footer(lab?'仅计 A、B，假定每对块各读一次。带宽相同且忽略计算时，读取时间比为 '+b+' 倍。':
    ['矩阵乘法共做 256³ 次乘加。这里只估计 L1 从下层取得的输入字节。',
     '假定每次乘加都重取两个 double，2 × 256³ × 8 B = 256 MiB。',
     '3 × 8² × 8 B = 1.5 KiB。再假定布局紧凑，组冲突不会提前逐出。',
     '每对输入块服务 8³ 次乘加。换 K 段时保留 C 的部分和。',
     '32³ 对小块，每对读 2 × 8² × 8 B，共 32 MiB。暂不计 C 流量。',
     '256 / 32 = 8。仅当带宽相同且只计输入搬运时才可换算时间，程序加速需实测。'][i])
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
  // Tree bits name the next victim direction. An access points every ancestor away.
  function update(prev,w,broken){
    const b=prev.slice(),side=w>>1
    b[0]=side^+!broken
    b[1+side]=(w&1)^+!broken
    return b
  }
  function victim(bits){return 2*bits[0]+bits[1+bits[0]]}
  const ways=['W0','W1','W2','W3']
  register('co_lru_hw_bits',
    menu('dual','2 路命中',ways.slice(0,2))+menu('first','4 路首次命中',ways)+menu('second','再次命中',ways),
    '破坏 · 位指向刚用的路',{dual:0,first:0,second:2},
    (k,p,{dual,first,second,bad},less)=>{
      const {C,B,Y,W,M,R,label,glass,rect,bg,ring,path,ripple,glow,focus,clamp,spring,shakeAt}=k
      const shot=Math.min(5,Math.floor(p))
      const dualBit=p<1.59?0:1-dual
      const old=[0,0,0],one=update(old,first,bad),two=update(one,second,bad)
      const bits=p<3.62?old:p<4.62?one:two
      const order=[0,1,2,3]
      for(const w of [first,second])order.push(order.splice(order.indexOf(w),1)[0])
      const evict=victim(two),next=update(two,evict,bad)
      const selected=victim(bits),active=shot===3?first:shot===4?second:selected
      const branch=active>>1,hit=shot===3||shot===4,replace=shot===5
      const col=bad?R:hit?C:Y
      bg(145+445*clamp((p-1)/2),159,col)
      label('满组替换   /   0 向左，1 向右',19,26,W,18,'left')
      label(bad?'故障   ·   4 路更新方向接反':'内部位指示牺牲方向',778,26,bad?R:M,16,'right')
      glass(15,53,246,322,B,.48)
      glass(274,53,510,322,shot>=2?col:M,.52)
      label('2 路   /   真 LRU · 1 bit',138,77,B,16)
      label('4 路   /   树 PLRU · 3 bit',530,77,B,16)
      function node(x,y,b,tone,t){
        const f=less||t<0?0:5*(1-spring(t*4))
        glow(x,y,34,tone,.27);ring(x,y,19+f,tone,2.5);label(b,x,y,tone,20)
      }
      function leaf(x,y,w,on,tone,loss){
        const dx=loss&&bad?shakeAt(p-5.63):0
        rect(x-42+dx,y-21,84,42,on?tone+'35':M+'17',7)
        label(loss?'换 W'+w:'W'+w,x+dx,y,on?tone:M,17)
      }
      for(let i=0;i<2;i++){
        const x=80+116*i,travel=shot===1&&i===dual
        path(138,155,x,235,i===dualBit?Y:M,i===dualBit&&!travel?(p<1?p:2*(p-1.59)):-1)
        if(travel)path(x,235,138,155,C,(p-1)/.57)
        leaf(x,257,i,i===dualBit,Y,false)
      }
      node(138,135,dualBit,Y,p-1.59)
      label(p<1?'初始候选 W0':'命中 W'+dual+' 后选 W'+(1-dual),138,307,W,16)
      label('仅两路，另一条就是最旧',138,346,M,15)
      const px=[350,470,590,710],bx=[410,650]
      for(let i=0;i<2;i++){
        const on=branch===i&&shot>=2,chosen=bits[0]===i
        path(530,131,bx[i],171,chosen?Y:M,chosen&&shot===2?(p-2)*2:-1)
        if(on&&hit)path(bx[i],171,530,131,col,(p-shot-.29)*3)
        if(on&&replace)path(530,131,bx[i],171,col,(p-5)*3)
        for(let low=0;low<2;low++){
          const w=2*i+low,lit=bits[i+1]===low
          path(bx[i],207,px[w],241,lit?Y:M,shot===2&&chosen&&lit?(p-2.4)*2:-1)
          if(hit&&w===active)path(px[w],241,bx[i],207,col,(p-shot)*3.3)
          if(replace&&w===active)path(bx[i],207,px[w],241,col,(p-5.29)*3)
          leaf(px[w],262,w,shot>=2&&active===w,col,replace&&w===active&&p>=5.63)
        }
        node(bx[i],189,bits[i+1],on?col:B,on&&hit?p-shot-.62:-1)
        label(bits[i+1]?'→':'←',bx[i]+36,189,Y,18)
      }
      node(530,112,bits[0],shot>=2?col:M,hit?p-shot-.62:-1)
      label(bits[0]?'→':'←',566,112,Y,18)
      label('根  左  右',336,110,M,14)
      label(bits.join('   '),336,133,W,17)
      if(hit)focus(bx[branch],189,96,53,.88,col)
      if(replace){
        ripple(px[evict],262,col,(p-5.6)*2.5)
        if(bad)k.alarm(p-5)
      }
      label(replace?'树选 W'+evict+'    /    真 LRU 选 W'+order[0]:'若此时缺失，候选 W'+selected,529,307,col,16)
      label(replace?'装入后更新为 '+next.join(''):'初始从旧到新    W0   W1   W2   W3',529,346,M,15)
      if(bad)return ['若把每一位指向访问方向，第二次命中的 W'+second+' 反而成了牺牲路。',R]
      return [[
        '同一组各路都有效。2 路只需一位就能指出下一次应当换掉哪一路。',
        '命中 W'+dual+'，把位设为 '+(1-dual)+'。下一次缺失选择另一条路。',
        '4 路树有三个内部节点。从根沿位向下走两步，000 指向 W0。',
        '命中 W'+first+'。沿路径向上更新，把两个祖先指向另一侧，得到 '+one.join('')+'。',
        '再命中 W'+second+' 得到 '+two.join('')+'。另一半子树的局部位保持原值。',
        evict===order[0]?'这次与真 LRU 一致。把两次命中换成 W3、W1，查看反例。':
          '树仅记录各子树的相对新旧，无法恢复完整访问次序。此处两种策略选路不同。'
      ][shot],col]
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
  // Fixed workload, no overlap. All coefficients are illustrative milliseconds.
  const cores=[1,2,4,8,12,13,16,24,32,48,64]
  const prices=[0,.25,.5,1,2]
  register('co_sync_overhead',
    menu('which','核数',cores)+menu('comm','通信 α · ms',prices)+menu('barrier','屏障 β · ms',prices),
    '破坏 · 漏算通信和同步',{which:10,comm:2,barrier:2},
    (k,p,{which,comm,barrier,bad},less,lab)=>{
      const {C,B,R,W,M,L,Y,bg,label,glass,rect,g,stroke,ring,ripple,focus,glow,alarm,clamp,ease,mix,spring}=k
      const shot=Math.min(5,Math.floor(p)),stage=lab?5:shot
      const alpha=prices[comm],beta=prices[barrier]
      const a=stage>=3?alpha:0,b=stage>=4?beta:0
      const times=n=>[10,90/n,a*(n-1),b*Math.log2(n)]
      const total=n=>times(n).reduce((u,v)=>u+v,0)
      const speed=n=>100/total(n),ideal=n=>100/(10+90/n)
      let peak=1
      for(let i=2;i<=64;i++)if(total(i)<total(peak))peak=i
      const scan=[1,1,8,16,32,64,64]
      const n=lab?cores[which]:Math.round(mix(scan[shot],scan[shot+1],ease(p-shot)))
      const X=i=>58+427*(i-1)/63,Yp=v=>300-19*v
      const color=bad?R:C,phase=less?1:clamp(p/3.6)
      const parts=times(n),shown=total(n),text=x=>x.toFixed(2)
      bg(X(n),Yp(speed(n)),color)
      label('固定工作量   /   单核 100 ms',19,25,W,18,'left')
      label('T = 10 + 90/n + '+a+'(n−1) + '+b+' log₂ n',778,25,Y,16,'right')
      glass(14,50,493,287,B,.44)
      label('加速比',34,70,M,14,'left')
      label(bad?'漏算预测':'无额外开销',322,70,bad?R:B,14)
      label('计入开销',439,70,C,14)
      for(let i=0;i<=10;i+=2){
        const y=Yp(i)
        rect(57,y,431,1,L,0)
        label(i+'×',35,y,M,13)
      }
      for(const i of [1,8,16,32,48,64])label(i,X(i),318,M,13)
      function curve(fn,c,w,dash){
        g.beginPath()
        for(let i=1;i<=64;i++){
          const x=X(i),y=Yp(fn(i))
          if(i===1||dash&&i%3===0)g.moveTo(x,y)
          else g.lineTo(x,y)
        }
        stroke(c,w)
      }
      curve(ideal,bad?R:B,2,true)
      curve(speed,C,3,false)
      if(lab&&phase<1){const v=1+Math.round(63*phase);glow(X(v),Yp(speed(v)),34,B,.7)}
      const end=n
      const px=X(end),py=Yp(speed(end))
      glow(px,py,52,C,.31);ring(px,py,6,C,3)
      rect(px,py+8,1,Math.max(0,292-py),C+'77',1)
      if(bad){
        ring(px,Yp(ideal(end)),6,R,3)
        rect(px-1,Yp(ideal(end))+7,2,Math.max(0,py-Yp(ideal(end))-14),R+'88',1)
        alarm(p-3.6)
      }
      if(stage===5){
        const xx=X(peak),yy=Yp(speed(peak))
        ring(xx,yy,10,Y,2)
        ripple(xx,yy,Y,lab?p-3.5:p-5)
        label('峰值 '+peak+' 核',Math.min(443,Math.max(107,xx)),yy-23,Y,14)
      }
      glass(518,50,267,287,M,.51)
      label(n+' 核   /   '+text(shown)+' ms',650,74,W,18)
      const colors=[B,C,Y,'#d3a6ff']
      const scale=Math.max(100,shown)
      for(let i=0;i<4;i++){
        const y=107+40*i,c=colors[i]
        label(['串行','并行计算','通信','树形同步'][i],535,y,c,15,'left')
        label(text(parts[i]),768,y,W,16,'right')
        rect(535,y+13,233,5,L,2)
        rect(535,y+13,233*parts[i]/scale,5,c,2)
      }
      const delta=less?0:3*(1-spring(p*1.4))
      label('实际  '+text(speed(n))+'×',651,271+delta,C,20)
      label((bad?'错误预测  ':'不计开销  ')+text(ideal(n))+'×',651,305,bad?R:B,16)
      if(stage===5)focus(651,286,242,76,.47,color)
      label('横轴为核数 n   ·   各项不重叠   ·   教学模型',19,362,M,15,'left')
      label('S = 100 / T   '+text(speed(n))+'×',777,362,color,17,'right')
      if(bad)return [alpha+beta===0?'两项成本都设为 0，漏算恰好不影响结果。调高任一成本观察误差。':
        '忽略开销会把 64 核估成 '+text(ideal(64))+'×。计入开销后，64 核只有 '+text(speed(64))+'×。',R]
      if(lab)return ['枚举 1 至 64 核，最优为 '+peak+' 核、'+text(speed(peak))+'×。当前 '+n+' 核耗时 '+text(shown)+' ms。',C]
      return [[
        '固定一份工作。单核用时 100 ms，其中 10 ms 串行，另有 90 ms 可以分摊。',
        '理想分摊只缩短并行部分。到 8 核时，这一项从 90 降到 11.25 ms。',
        '串行部分仍占 10 ms。即使不计通信和同步，整体加速也无法超过 10 倍。',
        '每多一个核，通信增加 0.5 ms。新增成本超过分摊收益后，曲线开始下弯。',
        '再用 0.5 log₂ n 毫秒近似树形屏障成本。64 核需要额外 3 ms。',
        '本例峰值在 '+peak+' 核，约 '+text(speed(peak))+' 倍。继续加到 64 核，反而只剩 '+text(speed(64))+' 倍。'
      ][shot],C]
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

 const names=['RLP','TLP','ILP','DLP','Bit-Level']
 const jobs=['相册请求分发','照片分片处理','指令重叠执行','像素向量加法','逐位掩码']
 install('co_parallel_5levels',names.map(key=>btn(key,key)).join('')+btn('bad','故障 · 一线程拖慢屏障',true),
  {RLP:true,bad:false},(s,key)=>{
    if(key==='bad')s.bad=!s.bad
    else{s.bad=false;names.forEach(n=>s[n]=n===key)}
  },({p,i,u,lab,less,s,g,C,Y,R,B,M,L,W,clamp,ease,spring,focus,path,ripple,label,rect,glass,footer})=>{
   const id=lab?(s.bad?1:names.findIndex(n=>s[n])):i
   const v=lab?clamp(p/5):u
   const palette=[B,C,Y,'#88e29f','#cfa2ff']
   const tone=s.bad?R:palette[id]||C
   label('照片处理   /   '+(jobs[id]||'五种并行可同时存在'),22,25,W,20,'left')
   label(s.bad?'屏障等待':names[id]||'全景',778,25,tone,18,'right')
   const zoom=less?1:spring(v*2.6)
   names.forEach((name,j)=>{
    const c=j===id?tone:palette[j], x=84+158*j
    glass(x-69,54,138,39,c,j===id||id===5?.93:.28,10)
    label(name,x,74,j===id||id===5?W:M,16)
   })
   if(id<5)focus(84+158*id,74,147,47,.7,tone)
   g.save()
   g.translate(400,232)
   const scale=id===5?1.16-.16*zoom:.78+.22*zoom
   g.scale(scale,scale);g.translate(-400,-232)
   const work=clamp((v-.09)/.78)
   function tile(x,y,w,text,c){
    glass(x-w/2,y-22,w,44,c,.72,10)
    label(text,x,y,W,16)
   }
   if(id===0){
    for(let j=0;j<2;j++){
     const y=176+j*120, c=palette[j]
     path(194,y,327,y,c,work*2)
     path(473,y,606,y,c,work*2-1)
     tile(119,y,150,'用户 '+(j?'乙':'甲')+' 上传',c)
     tile(400,y,146,'服务器 '+(j+1),c)
     tile(681,y,150,'相册 '+(j?'乙':'甲'),c)
     ripple(681,y,c,(v-.82)*5)
    }
   }else if(id===1){
    const elapsed=work*(s.bad?17:5)
    for(let j=0;j<4;j++){
     const dt=j===3&&s.bad?17:5, y=149+j*54, c=dt>5?R:C
     label('核 '+j+' · 行 '+j*64+'–'+(j*64+63),24,y,W,15,'left')
     rect(192,y-14,446,28,L,5)
     rect(192,y-14,446*clamp(elapsed/dt),28,c+'8e',5)
     if(s.bad&&dt===5&&elapsed>5)rect(192+446*5/17,y-14,446*(elapsed-5)/17,28,Y+'9a',4)
     const pct=clamp(elapsed/dt)
     label(elapsed>=dt?dt+' ms':Math.floor(pct*100)+'%',221,y,W,14)
     label(elapsed>=dt&&elapsed<17&&s.bad?'等待中':pct===1?'已完成':'处理中',716,y,M,15)
    }
    rect(652,125,2,214,tone,1)
    label(s.bad?'青色为有效工作，琥珀色为等待。末线程 17 ms 才到屏障。':'四个线程共享输入，各写不同的 64 行。',400,357,tone,15)
   }else if(id===2){
    const steps=['IF','ID','EX','MEM','WB']
    for(let j=0;j<2;j++){
     const y=185+j*90, c=palette[j]
     label(j?'add t1,a1,a2':'lw t0,0(a0)',25,y,W,16,'left')
     for(let h=0;h<5;h++){
      const x=191+(j+h)*94, at=6*work-h-j
      rect(x,y-23,82,46,at<0?L:at<1?c:c+'66',6)
      label(steps[h],x+41,y,at>=0&&at<1?'#0b1c2b':W,16)
     }
    }
    label('同一拍  /  访存和独立加法并行',400,347,Y,16)
    focus(514,230,94,156,.94*clamp(work*4-1),Y)
   }else if(id===3){
    label('向量加法  ·  每条通道执行 +10',400,132,Y,17)
    for(let j=0;j<8;j++){
     const x=81+91*j, n=22+29*j
     path(x,208,x,276,C,work)
     tile(x,184,71,n,B)
     tile(x,301,71,work>.93?n+10:'·',C)
     rect(x-32,337,64,14,'rgb('+[n+Math.round(work*10),n,205].join(',')+')',4)
    }
   }else if(id===4){
    const bits=n=>(n>>>0).toString(2).padStart(32,'0')
    const a=0xcda55af3, mask=0x00ff00ff
    ;[bits(a),bits(mask),bits(a&mask)].forEach((row,j)=>{
     const y=164+j*75
     label(['数据','掩码','AND'][j],16,y,M,15,'left')
     for(let h=0;h<32;h++){
      const x=81+h*21+Math.floor(h/8)*9
      const c=j<2?palette[j]:bits(mask)[h]==='1'?C:Y
      rect(x-9,y-17,18,34,c+'30',3)
      label(j===2&&work<.94?'·':row[h],x,y,c,15)
      if(j===1)path(x,y+18,x,y+57,c,work)
     }
    })
   }else{
    const caption=['两台机器各处理一份请求','四个线程各写一片图像','独立指令共用一个时间窗口','八个像素共用一条指令','32 个位同时执行 AND']
    names.forEach((name,j)=>{
     const y=136+j*49
     glass(155+j*12,y-18,490-j*10,37,palette[j],.62,9)
     label(name,170+j*12,y,palette[j],15,'left')
     label(caption[j],632,y,W,15,'right')
    })
   }
   g.restore()
   return footer(s.bad?'前三核各等 12 ms，浪费 36 核·毫秒。屏障耗时由最慢的 17 ms 决定。':
    ['两个独立请求可以分发给不同机器。共享存储仍可能限制吞吐。',
     '每个核心处理自己的图像分区，合并前等待全部线程结束。',
     'add 不使用 t0。第四拍，上一条加载在 MEM，这条加法在 EX。',
     '一条指令控制八条数据通道，每个像素都独立增加 10。',
     '掩码为 1 保留原位，为 0 则清零。AND 不会产生跨位进位。',
     '同一程序可以同时利用多层并行，速度还要看最紧张的共享资源。'][id],s.bad)
  })
})()

