// CS 61C · 35–37. Each frame is derived from the playhead, including LRU and array state.
const hex = (v, n = 8) => '0x' + v.toString(16).toUpperCase().padStart(n, '0')
const bits = (v, n) => v.toString(2).padStart(n, '0')
const menu = (key, title, labels) =>
  `<label>${title} <select data-field="${key}">${labels.map((s, i) =>
    `<option value="${i}">${s}</option>`).join('')}</select></label>`
const slider = (key, title, lo, hi, unit = '') =>
  `<label>${title} <input type="range" data-field="${key}" min="${lo}" max="${hi}"> <output></output>${unit}</label>`

function production({controls, fault, initial, seconds = 9, render, inherit, marks}) {
  function factory(root, kit) {
    const {C, W, L, M, clamp, rect, label, glass} = kit
    const fields = [...root.querySelectorAll('[data-field]')]
    const danger = root.querySelector('.nFault')
    let state

    function sync(except) {
      for (const field of fields) {
        if (field === except) continue
        const value = state[field.dataset.field]
        field.value = value
        if (field.type === 'range') field.nextElementSibling.textContent = value
        if (field.type === 'text') field.setCustomValidity('')
      }
      danger.setAttribute('aria-pressed', String(state.bad))
      danger.textContent = state.bad ? '恢复实验' : fault
    }
    function take(time) {
      state = {...initial, ...inherit?.(Math.min(5, Math.floor(time / 3))), bad:false}
      sync()
    }
    function reset() {
      state = {...initial, bad:false}
      sync()
    }
    function bind(cue) {
      for (const field of fields) {
        const address = field.type === 'text'
        field.oninput = () => {
          const v = field.value.trim()
          if (address) {
            field.setCustomValidity(/^(?:0x)?[0-9a-f]{1,8}$/i.test(v) ? '' : '请输入 1 到 8 位十六进制数，可带 0x。')
            if (!field.validity.valid) return
          }
          state[field.dataset.field] = address ? v : Number(v)
          state.bad = false
          sync(address ? field : null)
          cue(0)
        }
        if (address) field.onchange = () => {
          if (!field.reportValidity()) sync()
        }
      }
      danger.onclick = () => {
        state.bad = !state.bad
        sync()
        cue(0)
      }
    }

    function panel(x,y,w,h,title,c=C) {
      glass(x,y,w,h,c,.62)
      label(title,x+w/2,y+21,c,17)
      rect(x+13,y+40,w-26,1,L,0)
    }
    function meter(x,y,w,value,c,h=12) {
      rect(x,y,w,h,L,h/2)
      if (value>0) rect(x,y,w*clamp(value),h,c,h/2)
    }
    function status(s,x,y,c,w=108,size=16) {
      rect(x-w/2,y-15,w,30,c+'20',7)
      label(s,x,y,c,size)
    }
    function stage(i,x,y,w,h,c) {
      kit.focus(x,y,w,h,Math.sin(Math.PI*clamp(i)),c)
    }
    // Register rows keep their field widths while their values are in flight.
    function field(x,y,w,key,value,c,lit=true) {
      rect(x,y,w,61,lit?c+'1f':L+'60',9)
      label(key,x+w/2,y+16,lit?c:M,15)
      label(lit?value:'···',x+w/2,y+41,lit?W:M,19)
    }
    const tools = {...kit, panel, meter, status, stage, field}
    function draw(t, lab, less) {
      const phase = 6 * clamp(t / (lab ? seconds : 18))
      const options = lab ? state : initial
      const [msg, tone=C, detail] = render(tools, phase, lab, options, less)
      if (options.bad) kit.alarm(t)
      rect(16,384,768,42,'#0c1b2e',11)
      rect(16,394,4,22,tone,2)
      label(msg,400,405,tone,16)
      return detail || msg
    }
    reset()
    return {bind, take, reset, draw, duration:()=>seconds, start:()=>0,
      marks:()=>marks?.(state, seconds) ?? Array.from({length:7},(_,i)=>seconds*i/6)}
  }
  return Object.assign(factory,{controls:()=>controls+
    `<button class="nFault" aria-pressed="false">${fault}</button>`})
}

// 35 · A and B have separate 4 MiB linear tables. Unlisted VPNs are synthetic examples.
function mapping(vpn, proc) {
  switch (vpn) {
    case 3: return [0x0F54,'111010'] // V U R W X D
    case 4: return [0x0080,'101100']
    case 0xFFFFF: return [1,'111100']
    case 0x60000: return [2,'011100']
    case 0x12345: return [proc ? 0xCAFE : 0xBEEF,'111100']
    default: return [(proc ? 0x3000 : 0x2000) + vpn%4096,'111100']
  }
}

NightLab.register('co_vm_ptbr',production({
  controls:'<label>十六进制 VA <input data-field="va" type="text" size="11" maxlength="10" autocomplete="off" spellcheck="false" style="font:16px Consolas,monospace;color:var(--txt);background:var(--bg);border:1px solid var(--edge);border-radius:7px;padding:6px"></label>'+
    menu('proc','进程',['A','B'])+menu('op','操作',['读 lb','写 sb','取指']),
  initial:{va:'0x12345ABC',proc:0,op:0}, inherit:i=>({proc:+(i===5)}),
  fault:'破坏 · 向 W=0 代码页执行 sw',
  render(k,p,lab,o) {
    const {C,Y,B,W,M,R,L,g,rect,label,bg,path,glow,stage,panel,status,field,shakeAt}=k
    const proc = lab ? o.proc : +(p>=5)
    const va = o.bad ? 0x3450 : parseInt(o.va,16)
    const op = o.bad ? 1 : o.op
    const vpn = va>>>12, off = va&4095, base = (proc+1)*0x400000
    const [ppn,flags] = mapping(vpn,proc)
    const disk = flags[0]==='0', loaded = disk && p>=3.65
    const valid = !disk || loaded
    const denied = flags[1]!=='1' || flags[op+2]!=='1'
    const stop = valid && denied && (o.bad || p>=3)
    const done = !denied && valid && p>=4
    const c = stop ? R : proc ? Y : C
    const action = o.bad ? 'sw' : lab ? ['lb','sb','取指'][op] : 'lw'
    const request = proc?'B':'A', addr = hex(ppn*4096+off,7)
    const access = flags[1]!=='1' ? 'U=0' : 'RWX'[op]+'=0'
    bg(120+560*k.ease(p/5),200,c)
    label('CPU  /  '+request+'  '+action,23,27,c,19,'left')
    label('VA  '+hex(va),23,57,W,18,'left')
    field(206,12,243,'VPN  ·  20 位',hex(vpn,5),C)
    field(455,12,163,'Offset  ·  12 位',hex(off,3),B)
    status(o.bad?'写入测试':'用户态 U',702,42,o.bad?R:M,143)

    panel(18,105,180,167,'翻译起点',c)
    for(let j=0;j<2;j++) {
      const active=j===proc, y=167+55*j, color=active?(j?Y:C):M
      if(active) rect(26,y-13,164,50,color+'1c',8)
      label('PTBR  '+(j?'B':'A'),108,y,color,15)
      label(hex((j+1)*0x400000,7),108,y+23,active?W:M,17)
    }
    panel(236,105,300,167,'DRAM   /   页表数组 '+request,c)
    label('VPN × 4    '+hex(vpn*4,6),386,166,p>=1?W:M,17)
    path(327,74,327,104,C,p*1.6-1)
    path(198,proc?233:179,236,196,c,(p-1)*1.5)
    status(p>=1?'PTE @ '+hex(base+vpn*4,7):'PTBR + VPN × 4',386,198,c,264)
    const f = ['V','U','R','W','X','D']
    f.forEach((s,i)=>{
      const b = (i===0 && loaded)||(i===5&&done&&op===1)?'1':flags[i]
      const check = i===0||i===1||i===op+2
      const col=p<2&&!stop?M:check?(b==='1'?C:R):i===5&&b==='1'?Y:M
      label(s,271+i*46,232,col,15)
      label(p>=2||stop?b:'·',271+i*46,253,col,18)
    })
    stage(p-2,386,188,306,173,c)
    for(let j=-1;j<=1;j++) {
      const v=vpn+j, x=386+100*j, selected=j===0
      if(v<0||v>0xFFFFF) continue
      rect(x-48,278,96,26,selected?c+'35':L,5)
      label('['+hex(v,5).slice(2)+']',x,291,selected?c:M,15)
    }
    if(disk&&!loaded) {
      status('V=0   /   磁盘后备',674,188,Y,197)
      path(536,211,590,239,Y,(p-2)*1.5,14)
      label(p<2.8?'等待调页':'OS 装入框 2',674,239,Y,17)
    } else if(stop) {
      g.save()
      g.translate(669+shakeAt(p-(o.bad?0:3)),181)
      glow(0,0,107,R,.32)
      g.beginPath(); g.moveTo(0,-54);g.lineTo(53,-36);g.quadraticCurveTo(52,28,0,58)
      g.quadraticCurveTo(-52,28,-53,-36);g.closePath();k.stroke(R,4)
      label(access,0,-3,R,25)
      g.restore()
      label('Protection Fault',669,264,R,18)
    } else {
      panel(574,105,208,167,'DRAM   /   页框',Y)
      path(536,203,574,203,c,(p-2.65)*2)
      for(let j=-1;j<=1;j++) {
        const y=171+(j+1)*36, hot=j===0&&p>=3
        rect(586,y-15,184,30,hot?Y+'35':L,6)
        label(p>=3?hex(ppn+j,4)+(hot?'   ◀ PPN':''):'···',678,y,hot?Y:M,16)
      }
    }
    path(551,73,551,310,B,done?(p-4)*2:-1)
    if(!stop&&valid) path(675,273,675,310,Y,(p-3.35)*1.6)
    field(18,311,263,'PPN  ·  16 位',hex(ppn,4),Y,p>=3&&valid&&!denied)
    field(287,311,272,'Offset  ·  原样接回',hex(off,3),B,done)
    field(565,311,217,'PA  ·  28 位',addr,c,done)
    if(!lab) stage(p-5,108,219,176,89,Y)
    if(stop) return [action+'  被拒绝    /    '+access+'    ·    目标页未改动',R,'Protection Fault · '+access+'，硬件拒绝本次用户态请求，目标页未改动。']
    if(disk&&!loaded) return ['页表项无效，目标数据尚无可用物理地址。等待内核调页。',Y]
    if(done) return [request+'   '+hex(va)+'   →   '+addr+(op===1?'    /    D 置 1':loaded?'    /    调页后重试':'    /    访问获准'),c,
      request+' 的 PTE 在 '+hex(base+vpn*4,7)+'，'+action+' 访问 '+addr+'。可试虚页 3（代码）、4（内核）或 60000（调页）。']
    return [[ '高 20 位作下标，低 12 位沿蓝线旁路。','每项 4 B，页表字节距离等于 VPN 左移两位。','读出 PTE，先检查有效位和用户态许可。','核准 '+action+' 权限后，取出物理页号。'][Math.floor(p)],c]
  }
}))


NightLab.register('co_cache_vs_vm',production({
  controls:slider('ms','一次后备 I/O',1,10,'ms')+slider('writes','同页写入',1,100,'次'),
  initial:{ms:5,writes:100}, fault:'破坏 · 每次都直写磁盘',
  render(k,p,lab,o) {
    const {C,Y,M,W,R,B,L,bg,label,meter,rect,stage,panel,clamp,ease,path,status}=k
    const d = o.ms*1e6, cost = o.ms*(o.bad?o.writes:1), tone=o.bad?R:Y
    bg(400,127+200*ease(p/5),tone)
    panel(18,15,370,217,'L1  /  处理器 ↔ 下一级',C)
    panel(412,15,370,217,'虚拟内存  /  DRAM ↔ 磁盘',tone)
    const fraction = ease(p-.45)
    // One tile represents a complete 64-byte cache line.
    for(let j=0;j<64;j++) {
      const a=j%8,b=Math.floor(j/8)
      rect(38+11*a,70+b*11,9,9,j===0?C:L,2)
      rect(432+11*a,70+b*11,9,9,j<Math.max(1,64*fraction)?tone:L,2)
    }
    label('64 B  /  1 行',252,83,W,19)
    label('4 KiB  /  64 行',645,83,W,19)
    for(let j=0;j<4;j++) {
      rect(161+j*46,111,40,26,j===2?C+'55':L,5)
      label(j,181+j*46,124,j===2?C:M,15)
      for(let i=0;i<2;i++) {
        const hot=j===1&&i===1
        rect(556+j*46,103+i*22,40,18,hot?tone:L,4)
      }
    }
    path(273,99,273,112,C,(p-2)*2)
    path(702,96,622,132,tone,(p-2.25)*2,15)
    label('四路组相联 · 组内选一路',203,178,p>=2?C:M,16)
    label('全相联放置 · 空闲框可选',597,178,p>=2?tone:M,16)
    status('Miss  →  硬件补行',203,208,p>=3?C:M,320)
    status('缺页  →  OS 调页',597,208,p>=3?tone:M,320)
    stage(p-1,400,114,756,102,C)
    stage(p-3,400,207,755,44,Y)

    // The horizontal axis is logarithmic in ns. All three points use the same scale.
    const position = ns => 65+681*Math.log10(ns)/7
    label('延迟  /  ns  ·  对数刻度',25,260,M,15,'left')
    label('读盘 ÷ 命中    '+o.ms*100+' 万倍',775,260,tone,17,'right')
    meter(65,294,681,1,L,4)
    for(let j=0;j<=7;j++) {
      const x=position(10**j)
      rect(x-1,289,2,14,M,1)
      label(['1','10','100','1k','10k','100k','1M','10M'][j],x,316,M,14)
    }
    for(const [n,s,c] of [[1,'命中',C],[50,'补行 +50',B],[d,'调页 +'+o.ms+' ms',tone]]) {
      const x=position(n),a=65+(x-65)*ease(p-3.45)
      k.glow(a,296,27,c,.44)
      rect(a-5,291,10,10,c,5)
      if(n===1||p>=4.2) label(s,x,278,c,15)
    }
    const n=lab?o.writes:1+Math.round(99*ease((p-5)*1.5))
    status('同页 '+n+' 次写',103,356,B,166)
    const total=o.bad?n:1
    for(let i=0;i<25;i++)rect(205+12*i,349,9,14,i<Math.ceil(total/4)?tone:L,3)
    label((o.bad?'直写':'合并写回')+'   '+total+' 笔 · '+cost+' ms',648,356,tone,17)
    if(o.bad) return ['直写让每次修改都等后备 I/O    /    串行等待 '+cost+' ms',R,
      '假定每笔写耗时相同。直写等 '+cost+' ms，合并到逐出时只写一次，等 '+o.ms+' ms。']
    if(lab||p>=5) return ['同页反复修改，逐出时只写回一次。直写要等 '+n*o.ms+' ms。',Y]
    return [['同样利用局部性，两层缓存面对的下一级不同。','一枚小格代表一个 64 B 块，整页一次带来 64 块。','L1 先选组，页表能把虚页指向任一合适的框。','数据缺失由硬件补行，访问磁盘需要内核安排。','5 ms = 5,000,000 ns    /    是 50 ns 补行开销的十万倍。'][Math.floor(p)],C]
  }
}))

// 36 · Serial PIPT model. First attempt on a nonresident page never queries the L1.
const routes = [
  'TLB 命中 · L1 命中','TLB 命中 · L1 缺失','走表 · L1 命中',
  '走表 · L1 缺失','缺页 · 调入后重试'
]
NightLab.register('co_vm_cache_combo',production({
  controls:menu('route','访问路径',routes)+menu('offset','页内偏移',['0xABC','0x000','0xFFC']),
  initial:{route:2,offset:0}, seconds:12, fault:'破坏 · 缺页却要求 L1 命中',
  render(k,p,lab,o) {
    const {C,Y,B,R,W,M,L,bg,rect,status,field,label,stage,path,glow,panel}=k
    const r=o.bad?4:o.route, hit=r<2, disk=r===4, miss=(r%2===1)||disk
    const off=[0xABC,0,0xFFC][o.offset], va=0x12345000+off
    const vpn=va>>>12, idx=vpn&15, tag=vpn>>>4
    const ppn=0xBEEF, pa=ppn*4096+off, set=(pa>>>6)&63, within=pa&63
    const restored=disk&&!o.bad&&p>=3.45
    const ready=hit?p>=1.9:disk?restored:p>=3
    const split=ready&&p>=4, read=split&&p>=5
    const tone=o.bad?R:disk?Y:C
    const time=1+(hit?0:100)+(disk?5000001:0)+2+(miss?50:0)
    const cost=time.toLocaleString('en-US')+' ns'
    const word=['0x12345678','0x0000002A','0x13579BDF'][o.offset]
    bg(110+560*k.ease(p/5),181,tone)
    label('CPU    /    lw',22,27,C,18,'left')
    label(hex(va),22,58,W,19,'left')
    field(175,12,269,'TLB Tag  ·  16',bits(tag,16),C)
    field(450,12,102,'Idx  ·  4',bits(idx,4),Y)
    field(558,12,224,'Offset  ·  12',bits(off,12),B)
    stage(p-.6,364,42,389,73,C)
    panel(17,105,222,172,'TLB   /   组 '+idx,C)
    panel(280,105,239,172,hit?'页表   /   旁路':'两级页表   /   10 + 10',hit?M:disk?Y:B)
    panel(560,105,223,172,'L1   /   '+(split?'组 '+set:'等待 PA'),o.bad?R:split?C:M)
    path(308,74,126,105,C,(p-.48)*2)
    const refill = !hit&&ready
    for(let j=0;j<4;j++) {
      const candidate=j===1
      const match=candidate&&(hit||refill)
      const y=166+j*26, col=match&&p>=1?C:M
      rect(30,y-11,196,23,match?C+'26':L,5)
      label(j+'   '+(candidate?hex(tag,4):hex(0x1261+11*j,4))+'   '+(match?'BEEF':candidate?'V=0':'····'),128,y,col,15)
      if(o.bad) continue
      const resident=j===2&&(!miss||p>=5.55)
      const yes=read&&resident
      rect(573,y-11,197,23,yes?C+'33':L,5)
      label(!split?'—':j+'   '+(resident?'BEEF':hex(0x3050+j,4).slice(2))+'   '+(!read?'·':yes?'匹配':'×'),672,y,yes?C:M,15)
    }
    if(hit) {
      label('无需走表',400,184,M,19)
      label('PPN 与权限已缓存',400,227,C,16)
      path(126,277,126,306,C,(p-1.25)*1.5)
    } else {
      path(239,169,280,169,B,(p-1.4)*1.7)
      label('根 [72]   '+(p>=2?'0x1000120':'···'),400,166,p>=2?B:M,16)
      label('叶 [837]  '+(p>=2.45?'0x2000D14':'···'),400,198,p>=2.45?B:M,16)
      const waiting=disk&&!restored
      const state=p<2.45?'每级 50 ns':waiting?o.bad?'V=0   ×   无 PPN':'V=0  →  OS 读盘':restored?'已调入 · 重试 TLB':'V R U   →   BEEF'
      status(state,400,244,waiting?tone:C,215)
      if(disk&&p>=2.5&&!restored) k.ring(400,289,10,tone,3,(p-2.5)*1.1)
      if(!o.bad) path(348,277,166,306,disk?Y:B,(p-(disk?3.1:2.55))*2.4)
      if(refill) path(280,244,239,192,C,(p-(disk?3.45:3))*2)
    }
    if(o.bad) {
      glow(663,204,112,R,.25)
      label('物理标签  =  ?',672,171,M,16)
      status('禁止检索   ×',672+k.shakeAt(p-2.5),205,R,187,19)
      label('没有目标数据请求',672,247,R,16)
      status('缺少有效翻译，不能构造物理标签',400,339,R,614,19)
      return ['不可能的路径    /    缺页时没有向物理 L1 发出的目标数据请求。',R,
        '页内偏移只能给出组号和块内位置。缺少本次映射的有效 PPN，无法证明物理标签匹配。']
    }
    if(split) {
      const a=k.ease((p-4)*1.9)
      field(18,306,323,'Cache Tag  ·  16',bits(pa>>>12,16),Y)
      // Split the twelve bypassed bits in place. The high six select a set.
      const edge=k.mix(450,557,a)
      field(347,306,edge-350,'Index  ·  6',bits(set,6)+(a>.6?'  /  '+set:''),C)
      field(edge+3,306,779-edge,'块内 Offset  ·  6',bits(within,6)+(a>.6?'  /  '+within:''),B)
      glow(edge,335,34,C,(1-a)*.45)
      path(450,306,672,277,C,(p-4.35)*1.55)
      if(read&&miss) path(782,232,767,219,Y,(p-5)*1.9)
    } else {
      field(18,306,324,'PPN  ·  16',hex(ppn,4),Y,ready)
      field(348,306,206,'Offset  ·  12',hex(off,3),B)
      field(560,306,222,'PA  ·  28',hex(pa,7),C,ready)
    }
    stage(p-4,400,336,780,73,C)
    if(read) {
      if(miss&&p<5.55) return ['L1 未命中   /   从下一级补入 64 B，额外等待 50 ns。',Y]
      return [(miss?'补行后取字':'第 2 路命中')+'   →   '+word+'     /     '+cost,C,
        routes[r]+'。'+['1 + 2','1 + 2 + 50','1 + 100 + 2','1 + 100 + 2 + 50','1 + 100 + 5,000,000 + 1 + 2 + 50'][r]+' = '+cost+'。']
    }
    if(disk&&p>=2.45&&!restored) return ['缺页   /   暂停本次访问，OS 花 5 ms 装页并预填 TLB。',Y]
    return [['32 位虚址   '+hex(va)+'    /    VPN '+hex(vpn,5),hit?'TLB 命中，选出 0xBEEF 和读权限。':'TLB 第 5 组未命中，启动页表遍历。',hit?'跳过两次 50 ns 的页表读取。':'0x048 → 0x345   /   根据根项找到下一张表。',restored?'重试命中 TLB，获得物理地址 '+hex(pa,7):'重新拼接   /   '+hex(ppn,4)+' 与 '+hex(off,3)+' → '+hex(pa,7),'PA '+hex(pa,7)+'   →   第 '+set+' 组   /   从第 '+within+' 字节开始'][Math.floor(p)],tone]
  }
}))


// The two working sets together fit exactly. Within each slice VPNs repeat 0,1,2,3.
function tlbTrace(quantum, tagged, stale=false) {
  const states=[]
  let slots=Array(8).fill(null), hits=0
  for (let i=0;i<100*quantum;i++) {
    const slice=Math.floor(i/quantum), owner=slice%2, number=(i%quantum)%4
    const flush = !tagged && !stale && i%quantum===0 && i>0
    if (flush) slots=Array(8).fill(null)
    const blank=slots.slice()
    const slot = number+(tagged?owner*4:0)
    const prior=slots[slot], wrong=prior!==null && prior!==owner
    const hit=prior!==null&&!wrong
    if(hit) hits++
    if(!wrong) slots[slot]=owner
    states.push({slice,owner,number,flush,blank,slot,wrong,hit,hits,slots:slots.slice()})
    if(wrong) break
  }
  return states
}
const traces = new Map()
function trace(q,mode) {
  const key = q+'-'+mode
  if (!traces.has(key)) traces.set(key,tlbTrace(q,mode===1,mode===2))
  return traces.get(key)
}
NightLab.register('co_tlb_flush_cost',production({
  controls:menu('mode','跟踪策略',['切换时清空','开启 ASID'])+
    menu('size','每片访问',['4 次','8 次','16 次','32 次']),
  initial:{mode:0,size:1}, inherit:i=>({mode:+(i>=3)}), seconds:12,
  fault:'破坏 · 无 ASID 也不刷新',
  render(k,p,lab,o) {
    const {C,Y,R,M,W,L,label,rect,panel,meter,status,bg,path,stage}=k
    const q=[4,8,16,32][o.size], mode=o.bad?2:lab?o.mode:+(p>=3)
    // Slow down the first few slices, then zoom out to the entire 100-slice run.
    const sliceAt = lab ? (o.bad?p/3:p<4?p:4+96*(p-4)/2)
      : p<3?p:p<4?(p-3)*2:p<5?p-2:3+97*(p-5)
    const steps=trace(q,mode), pos=Math.min(steps.length,sliceAt*q)
    const i=Math.min(steps.length-1,Math.floor(pos)), a=pos-i, event=steps[i]
    const {owner,number,slice,slot,hit,wrong}=event
    const ownerName=owner?'B':'A'
    const arriving=a<.32&&!wrong, count=i+Number(!arriving)
    const c=wrong?R:owner?Y:C
    const frame=(client,n)=>hex((client?0xB0:0xA0)+n,2)
    bg(owner?663:129,120,c)
    label('时间片 '+(slice+1)+' / 100',23,32,W,18,'left')
    status(ownerName+'   ·   VPN '+number,400,32,c,206,18)
    label('已发起 '+count+' / '+100*q+' 次',778,32,M,16,'right')
    for(let j=0;j<24;j++) {
      const n=Math.max(0,Math.min(76,slice-11))+j
      const col=n===slice?W:n>slice?L:n%2?Y:C
      rect(24+j*31.5,61,27,8,col,4)
    }
    for(let j=0;j<2;j++) {
      const policy=j===0&&o.bad?2:j
      const t=trace(q,policy), e=t[i], x=18+394*j
      const col=policy===2?R:j?C:Y
      panel(x,86,370,270,policy===2?'错误策略   /   不标记也不清空':j?'带 ASID   /   身份与 VPN 同查':'无标签   /   切换即清空',mode===policy?col:M)
      if(mode===policy) stage(p%1,x+185,221,376,275,col)
      for(let h=0;h<8;h++) {
        const left=x+13+(h%4)*87, y=140+Math.floor(h/4)*62
        const v=(arriving?e.blank:e.slots)[h]
        const active=h===e.slot, ink=v===null?L:active&&e.wrong?R:v?Y:C
        rect(left,y,81,54,v===null?'#060d19':ink+'25',8)
        if(active) k.stroke(e.wrong?R:W,1.6)
        if(v!==null) {
          label((j?'ID '+(v+1)+' · ':'VPN ')+(h%4),left+40,y+15,ink,14)
          label('→ '+frame(v,h%4),left+40,y+37,W,16)
        } else label('—',left+40,y+26,M,17)
        if(active&&!arriving&&a<.8) k.ripple(left+40,y+27,ink,(a-.32)*2)
      }
      if(e.flush&&arriving) {
        rect(x+14,138,342,119,'#030812ee',8)
        label('全部失效',x+185,197,M,20)
      }
      const n=e.hits-Number(arriving&&e.hit), rate=count?n/count:0
      const result=e.wrong?'错误匹配':arriving?'查询中':e.hit?'命中':'冷失'
      label(result,x+17,278,e.wrong?R:e.hit?C:Y,16,'left')
      label(e.wrong?'B 误用 A 的翻译':n+' / '+count+'    '+(100*rate).toFixed(1)+'%',x+352,278,W,17,'right')
      meter(x+16,298,338,rate,col)
      for(let h=0;h<32;h++) {
        const n=count-32+h
        rect(x+16+10.6*h,323,8,15,n<0?L:t[n].wrong?R:t[n].hit?C:Y,2)
      }
    }
    const chosen=mode===1?597:203
    path(400,49,chosen,86,c,Math.min(1.3,a*2))
    label('最近 32 次    /    青色命中    橙色走表',400,370,M,14)
    if(wrong) return ['B 想要 '+frame(1,number)+'，旧条目却返回 '+frame(0,number)+'   /   隔离失效',R,
      'B 的首次访问误中 A 的页。必须刷新旧条目，或把 ASID 纳入匹配。错误匹配不能算性能收益。']
    if(count===q*100) return ['同一访问序列    /    清空 '+(100-400/q)+'%    ·    ASID '+(100-8/q)+'%',C,
      '共 '+count+' 次。逐片清空要走表 400 次，ASID 只需 8 次。此例八项恰好容纳两个工作集。']
    return [ownerName+' 访问页 '+number+'   /   '+(mode===1?'比较 ASID '+(owner+1)+' 和页号':mode===2?'未启用地址空间标识':'每次切换清空旧条目')+'   ·   '+(arriving?'查询中':hit?'直接命中':'走表填入 '+frame(owner,number)),c]
  }
}))


// 37 · Weight-stationary array. Row k consumes a partial sum one cycle after row k-1.
const weight=(k,j)=>k===j?2:1
function cell(t,k,j,rows,bad) {
  const i=t-j-(bad?0:k)
  let sum=0
  // Follow the incoming vertical pipeline back through all preceding cells.
  for(let r=0;r<=k;r++) {
    const inputRow=t-(k-r)-j-(bad?0:r)
    if(inputRow>=0&&inputRow<rows) sum+=(inputRow+r+1)*weight(r,j)
  }
  return {i, sum, active:i>=0&&i<rows}
}
NightLab.register('co_systolic_ai',production({
  controls:slider('rows','矩阵 A 的行数',1,16,'行'),
  initial:{rows:8}, seconds:14, fault:'破坏 · 取消输入错拍',
  marks:(o,s)=>Array.from({length:o.rows+7},(_,i)=>s*i/(o.rows+6)),
  render(k,p,lab,o) {
    const {C,Y,B,M,W,R,L,bg,label,rect,glow,glass,panel,meter,path,status,clamp}=k
    const cycles=o.rows+6, work=o.rows*16
    // The film lingers on the first output, then shows the two fully occupied clocks.
    const keys=[0,1,3,6,8,11,14], phase=Math.min(5,Math.floor(p))
    const pos=lab?p*cycles/6:k.mix(keys[phase],keys[phase+1],p-phase)
    const tick=Math.min(cycles-1,Math.floor(pos+1e-8)), u=clamp(pos-tick)
    const ink=o.bad?R:C
    bg(380+tick*24,125+tick*9,ink)
    panel(16,13,267,355,'CPU   /   单路标量',Y)
    panel(296,13,488,355,'TPU 教学阵列   /   第 '+tick+' 拍',ink)
    const row=Math.floor(tick/16), column=Math.floor(tick/4)%4, term=tick%4
    const a=row+term+1, b=weight(term,column)
    let acc=0
    for(let m=0;m<=term;m++) acc+=(row+m+1)*weight(m,column)
    label('L1   /   两次操作数读取',149,77,M,16)
    for(let h=0;h<2;h++) {
      const x=87+h*124
      status(h?'B = '+b:'A = '+a,x,114,h?Y:B,104,18)
      path(x,131,149,164,h?Y:B,u*1.6,h?-9:0)
    }
    glass(47,164,205,71,Y,.74)
    label('C['+row+','+column+']   ·   k = '+term,149,183,M,15)
    label((acc-a*b)+' + '+a+' × '+b+' = '+acc,149,212,W,19)
    label('完成 '+(tick+1)+' / '+work+' MAC',149,259,Y,16)
    meter(38,276,223,(tick+1)/work,Y)
    label('累计读取 '+2*(tick+1)+' 次',149,310,W,16)
    label('全批需要 '+work+' 拍',149,341,M,16)

    label('输入 →',347,72,B,15)
    label('权重固定',473,72,Y,15)
    label('部分和 ↓',595,72,ink,15)
    let busy=0, finished=0
    for(let r=0;r<4;r++) {
      const y=111+62*r
      const first=cell(tick,r,0,o.rows,o.bad)
      label(first.active?'A'+first.i:'·',329,y,first.active?B:M,15)
      for(let j=0;j<4;j++) {
        const x=406+94*j, w=weight(r,j)
        const {i,active,sum}=cell(tick,r,j,o.rows,o.bad)
        const mixed=o.bad&&r>0&&sum>0
        const on=active||mixed
        const col=mixed?R:i===0&&active?Y:ink
        if(active) busy++
        finished+=Math.min(o.rows,Math.max(0,i+1))
        path(x-56,y,x-38,y,B,active?u:-1)
        if(r>0) {
          const prev=cell(tick-1,r-1,j,o.rows,o.bad)
          path(x,y-40,x,y-22,col,prev.sum?u:-1)
        }
        if(on) glow(x,y,46,col,.22)
        rect(x-38,y-22,76,44,on?col+'2a':L+'9a',8)
        if(on) k.stroke(col,1.25)
        label((active?i+r+1:'·')+' × '+w,x,y-8,on?W:M,15)
        label(on?'Σ '+sum:'—',x,y+11,on?col:M,15)
        if(r===3) {
          path(x,y+22,x,334,col,on?u:-1)
          const out=tick-3-j
          label(out>=0&&out<o.rows?'C['+out+','+j+']='+sum:'·',x,347,on?col:M,15)
        }
      }
    }
    status(busy+' MAC',713,72,ink,105,16)
    if(o.bad) {
      const got=cell(3,3,0,o.rows,true).sum
      return ['取消错拍    /    第 3 拍左下输出 '+got+'，正确的 C[0,0] 为 11。',R,
        '各行同时注入输入，向下传的和却仍然每级迟一拍。第 1 拍第二行拿不到与上方同属地点 0 的特征。']
    }
    if(tick===cycles-1) return [work+' MAC   /   '+cycles+' 拍    ·    同频加速 '+(work/cycles).toFixed(2)+'×    ·    利用率 '+(100*o.rows/cycles).toFixed(1)+'%',C,
      '全批 '+work+' 次乘加。标量读取 '+work*2+' 个操作数，阵列预装 16 个权重，再输入 '+o.rows*4+' 个激活值。未计预装和输出开销。']
    return ['第 '+tick+' 拍    /    本拍 '+busy+' 个单元工作    ·    累计 '+finished+' / '+work+' MAC',C,
      tick<4?'沿第一列追踪 C[0,0]，部分和走到 '+[2,4,7,11][tick]+'。金色标出地点 0。':'蓝色输入向右，部分和向下。每格下方显示这一拍交出的和，累计 '+finished+' 次乘加。']
  }
}))


function performanceModel(opt, branch, miss, depth) {
  const ic=1-opt/100 // billions
  const period=.2+4/depth // ns
  const control=.2*branch/100*(depth-2)
  const memory=.25*miss/100*40/period
  const cpi=1+control+memory
  return {ic,period,cpi,control,memory, total:ic*cpi*period,
    parts:[ic*period,ic*control*period,ic*memory*period]}
}
function settings(shot) {
  return {opt:shot>=1?20:0, branch:shot>=2?10:0, miss:shot>=3?4:0, depth:shot>=4?10:5}
}
NightLab.register('co_iron_law',production({
  controls:slider('opt','编译减少 IC',0,50,'%')+slider('branch','分支误判',0,40,'%')+
    slider('miss','L1 缺失',0,25,'%')+slider('depth','流水深度',3,24,'级'),
  initial:settings(3), inherit:settings, seconds:6, fault:'破坏 · L1 缺失升至 40%',
  render(k,p,lab,o) {
    const {C,Y,R,B,W,M,L,bg,label,glass,rect,stage,panel,meter,path,ease}=k
    const shot=Math.min(5,Math.floor(p))
    const {opt,branch,miss,depth}=lab?o:settings(shot)
    const loss=o.bad?40:miss
    const model=d=>performanceModel(opt,branch,loss,d)
    const {ic,period,cpi,control,memory,total,parts}=model(depth)
    const color=o.bad?R:total>1?Y:C
    const colors=[C,Y,o.bad?R:B]
    bg(91+shot*125,117,color)
    const cards=[
      ['IC  /  亿条',(ic*10).toFixed(1),C],
      ['CPI  /  拍每条',cpi.toFixed(3),Y],
      ['T_clk  /  ns',period.toFixed(3),B],
      ['CPU Time  /  s',total.toFixed(4),color]
    ]
    cards.forEach(([s,v,c],i)=>{
      const x=101+199*i
      glass(x-83,13,166,84,c,.73)
      label(s,x,36,c,16)
      label(v,x,70,W,25)
      if(i<3) label(i===2?'=':'×',x+100,56,M,20)
    })
    const focus=lab?Math.min(3,Math.floor(p/1.5)):[3,0,1,1,2,3][shot]
    stage(lab?(p/1.5)%1:p-shot,101+199*focus,55,177,94,cards[focus][2])
    const max=Math.max(1.35,total*1.06)
    label('基线  1 s',24,127,M,15,'left')
    meter(136,121,628,1/max,M,11)
    const baseX=136+628/max
    rect(baseX-1,115,2,65,W+'99',1)
    label('本次',24,161,W,16,'left')
    let start=136
    const progress=ease((lab?p:p-shot)*2.3)
    const previous=lab?settings(0):settings(Math.max(0,shot-1))
    const from=performanceModel(previous.opt,previous.branch,previous.miss,previous.depth).parts
    parts.forEach((s,i)=>{
      const width=628*k.mix(from[i],s,progress)/max
      if(width>0) rect(start,148,width,26,colors[i],3)
      start+=width
      const x=29+i*255
      rect(x,199,11,11,colors[i],3)
      label(['执行','分支','访存'][i]+'   '+s.toFixed(4)+' s',x+19,205,colors[i],16,'left')
    })

    panel(18,230,357,142,'CPI = 1 + 分支停顿 + 访存停顿',Y)
    label('误判 '+branch+'%  ×  '+(depth-2)+' 拍',33,293,M,16,'left')
    label('+'+control.toFixed(3),357,293,Y,17,'right')
    label('缺失 '+loss+'%  ×  40 ns',33,322,M,16,'left')
    label('+'+memory.toFixed(3),357,322,colors[2],17,'right')
    label('分支占 20%   /   访存占 25%',196,351,W,15)

    const times=Array.from({length:22},(_,j)=>model(j+3).total)
    const low=Math.min(...times), high=Math.max(...times)
    panel(390,230,392,142,'同一负载   /   流水深度与秒数',C)
    const points=times.map((v,j)=>[416+16*j,336-48*(v-low)/(high-low)])
    points.forEach(([x,y],j)=>{
      const selected=depth===j+3
      rect(x-4,y,8,341-y,selected?color:L,3)
      if(j>0) path(...points[j-1],x,y,C,selected?progress:-1)
      if(selected) {
        k.glow(x,y,30,color,.36)
        k.ring(x,y,6,color,3)
      }
    })
    label('3 级',414,355,M,14)
    label('24 级',749,355,M,14)
    label('当前 '+depth+' 级   ·   最短 '+(times.indexOf(low)+3)+' 级',582,354,W,15)
    if(o.bad) return ['L1 缺失 40%   /   内存等待占总时间 '+(100*parts[2]/total).toFixed(1)+'%，缩短周期无法削减这段等待。',R]
    return ['相对 1 s 基线    /    速度为 '+(1/total).toFixed(3)+'×    ·    IC × CPI × T_clk = '+total.toFixed(4)+' s',color,
      '流水线 '+depth+' 级。每次误判损失 '+(depth-2)+' 拍，一次数据缺失约等于 '+(40/period).toFixed(2)+' 拍。独立调节参数，观察三段时间。']
  }
}))


// Additional microscope views use the same seekable film clock as the first six.
const vaField35 = '<label>十六进制 VA <input type="text" size="11" maxlength="10" data-field="va" autocomplete="off" spellcheck="false" style="font:16px Consolas,monospace;color:var(--txt);background:var(--bg);border:1px solid var(--edge);border-radius:7px;padding:6px"></label>'

// Sv32, 4 KiB leaves only. Synthetic tables implement a deterministic mapping
// for every input. Both levels use physical byte addresses and 4-byte PTEs.
NightLab.register('co_sv32_walk',production({
  controls:vaField35+menu('space','地址空间',['A','B']),
  initial:{va:'0x12345ABC',space:0},
  fault:'清空根项 V 位',
  render(k,p,lab,o,less) {
    const {C,Y,B,R,W,M,L,bg,field,panel,label,path,ripple,status,stage,rect,clamp,spring}=k
    const va=parseInt(o.va,16), high=va>>>22, low=(va>>>12)&1023, off=va&4095
    const root=o.space?0x1800:0x1000, satp=0x80000000+root
    const rootAddr=root*4096+high*4
    const child=(o.space?0x2800:0x2000)+(high^72)
    const rootPTE=child*1024+(o.bad?0:1)
    const leafAddr=child*4096+low*4, ppn=(o.space?0xCAFE:0xBEEF)^low^837
    const leafPTE=ppn*1024+0x53, pa=ppn*4096+off
    const broken=o.bad&&p>=2.35, ready=!o.bad&&p>=5.27
    const color=broken?R:ready?C:Y
    bg(broken?308:125+526*clamp(p/5),165,color)
    label('Sv32  /  4 KiB 页',21,31,C,18,'left')
    label('VA   '+hex(va),21,62,W,17,'left')
    field(210,13,181,'VPN[1]   10 位',bits(high,10),C)
    field(396,13,181,'VPN[0]   10 位',bits(low,10),Y)
    field(582,13,195,'偏移   12 位',bits(off,12),B)
    panel(20,114,220,166,'satp   /   '+(o.space?'B':'A'),B)
    panel(289,114,220,166,'根表   [ '+high+' ]',broken?R:C)
    panel(558,114,220,166,'下级表   [ '+low+' ]',o.bad?M:Y)
    path(300,74,335,114,C,(p-1.55)*1.7)
    path(487,74,602,114,o.bad?M:Y,o.bad?-1:(p-2.64)*1.74)
    path(240,196,289,196,C,(p-1.51)*1.8)
    path(509,196,558,196,o.bad?M:Y,o.bad?-1:(p-2.6)*1.9)
    // Offset bypasses the walker. It joins only the final physical address.
    path(681,74,789,95,B,o.bad?-1:(p-4.45)*4)
    path(789,95,789,303,B,o.bad?-1:(p-4.7)*3.2)
    path(789,303,716,321,B,o.bad?-1:(p-5.0125)*4)
    label(hex(satp),130,177,W,19)
    label('取低 22 位，再左移 12',130,210,M,15)
    status(p>=1?'根 '+hex(root*4096,7):'satp.PPN',130,248,B,193,17)
    const table=(x,first,at,addr,value,result,c)=>{
      const disabled=!first&&o.bad
      label(disabled?'未访问':p<at?'基址 + 下标 × 4':hex(addr,7),x,177,p>=at&&!disabled?W:M,17)
      label(!disabled&&p>=at+.35?hex(value):'PTE  ···',x,210,!disabled&&p>=at+.35?c:M,18)
      status(disabled?'无可用指针':p>=at+.35?result:'等待取回',x,248,disabled||p<at+.35?M:c,194,16)
      if(!disabled)ripple(x,212,c,(p-at-.35)*3)
    }
    table(399,true,2,rootAddr,rootPTE,broken?'V=0  ·  停止':'表 '+hex(child*4096,7),broken?R:C)
    table(668,false,3,leafAddr,leafPTE,p>=4?'PPN  '+hex(ppn,4):'V R U A  =  1',Y)
    if(p>=1&&p<2) stage(p-1,130,197,227,172,B)
    if(p>=2&&p<3) stage(p-2,399,197,227,172,broken?R:C)
    if(p>=3&&!o.bad) stage(p-3,668,197,227,172,Y)
    const a=p-4.35
    path(669,280,353,320,o.bad?M:Y,o.bad?-1:a*1.55)
    rect(21,321,757,47, color+'14',11)
    if(broken) {
      label('根项无效   /   触发缺页异常，未得到下一级页表地址',400,345,R,19)
      k.alarm((p-2.35)*2)
      return ['V 为 0，后面的位不能当作有效页号。硬件不会带着这个地址继续查表。',R]
    }
    label('PPN  '+(p>=4?hex(ppn,4):'····'),112,345,p>=4?Y:M,18)
    label('拼接',229,345,M,16)
    label('偏移  '+hex(off,3),336,345,B,18)
    path(425,345,488,345,C,(p-4.77)*2)
    label('PA   '+(ready?hex(pa,7):'·······'),627,345,ready?C:M,ready&&!less?18+3*spring((p-5.27)*2):20)
    if(ready) ripple(628,345,C,(p-5.27)*2)
    return ['下标 '+high+' 与 '+low+' 分别乘 4 找表项，页号左移 12 还原物理页基址。',C,
      '实验为各地址构造示例映射。根表页号 '+hex(root,4)+'，两次读表都是物理访问。页内偏移 '+hex(off,3)+' 保持不变。']
  }
}))

// Sv32 leaf encoding. U-mode fetch/load/store with MXR disabled.
// The A/D policy may request a software trap instead of hardware updates.
const flagBits35 = ['D','A','G','U','X','W','R','V']
const guardCases35 = [0x13,0x13,0x13,0x17,0x17,0x19]
const guardOps35 = [0,0,1,1,2,2]
const guardValues35=i=>Object.fromEntries(flagBits35.map((key,j)=>[key,(guardCases35[i]>>(7-j))&1]))
NightLab.register('co_pte_bits_guard',production({
  controls:menu('op','U 态请求',['读取','写入','取指'])+
    flagBits35.filter(f=>f!=='G').map(f=>menu(f,f,['0','1'])).join('')+
    menu('soft','A/D 管理',['硬件更新','软件处理']),
  initial:{...guardValues35(0),op:0,soft:0},
  inherit:i=>({...guardValues35(i),op:guardOps35[i]}),
  seconds:6,
  fault:'强制 W=1、R=0 非法编码',
  render(k,p,lab,o,less) {
    const {C,Y,B,R,W,M,L,bg,rect,glass,label,path,clamp,stage,spring,ripple,status}=k
    const shot=Math.min(5,Math.floor(p)), op=lab?o.op:guardOps35[shot]
    const t=lab?p/6:shot<2?p/2:p-shot
    const original=lab?{...o}:guardValues35(shot)
    if(o.bad) Object.assign(original,{V:1,W:1,R:0})
    const {V,R:read,W:write,X,U,A,D}=original
    const checks=[
      ['编码',!V?'V = 0':write&&!read?'W 且非 R':!read&&!X?'末级非叶':'合法叶项',!!V&&!!(read||X)&&!(write&&!read)],
      ['特权级','U = '+U,!!U],
      ['操作许可','RWX'[op]+' = '+[read,write,X][op],!![read,write,X][op]],
      ['A / D',(!A||op===1&&!D)?o.soft?'需要软件':'硬件置位':'位已满足',!o.soft||!!A&&(op!==1||!!D)]
    ]
    const bad=checks.findIndex(row=>!row[2]), error=bad>=0
    const pos=i=>101+199*i, at=i=>.06+i*.18
    const fail=error&&t>=at(bad), done=!error&&t>=.79
    const tone=fail?R:done?C:B
    const next={...original}
    if(done){next.A=1;if(op===1)next.D=1}
    bg(pos(error?bad:Math.min(3,Math.floor(t*4))),205,tone)
    label('U 态  /  '+['读取','写入','取指'][op],21,29,W,19,'left')
    label('4 KiB 叶页   ·   MXR = 0   ·   '+(o.soft?'A/D 软件处理':'A/D 硬件更新'),775,29,M,16,'right')
    const low=flags=>flagBits35.reduce((v,key)=>v*2+flags[key],0)
    for(let i=0;i<8;i++) {
      const key=flagBits35[i],x=65+96*i
      const changed=next[key]!==original[key], focused=fail&&(['VRWX','U','RWX'[op],'AD'][bad].includes(key))
      const c=focused?R:changed?Y:key==='G'?M:original[key]?C:B
      glass(x-41,55,82,78,c,focused||changed?1:.47,11)
      label(key+' ['+(7-i)+']',x,76,c,15)
      label(String(next[key]),x,108,changed||focused?c:W,changed&&!less?21+6*spring((t-.79)*7):24)
      if(changed)ripple(x,107,Y,(t-.79)*5)
    }
    checks.forEach(([name,detail,ok],i)=>{
      const x=pos(i), stop=error&&i>bad, active=!stop&&t>=at(i)
      const c=active?ok?C:R:M
      glass(x-80,181,160,96,c,active?.9:.27,13)
      label(name,x,202,c,17)
      label(stop?'未执行':detail,x,235,active?W:M,17)
      rect(x-52,257,104,4,c,2)
      if(i<3)path(x+80,229,x+119,229,c,stop||!ok?-1:(t-at(i))/.18)
      if(active)stage((t-at(i))/.18,x,229,167,103,c)
    })
    const text=fail?['无效表项或保留编码','用户权限不足','请求的权限为 0','进入软件 A/D 处理'][bad]:done?'允许访问':'依次检查'
    if(fail) {
      k.alarm((t-at(bad))*4)
      if(!less) k.glow(pos(bad),234,130,R,.22)
    }
    label('PTE 低 8 位',22,315,M,15,'left')
    label(hex(low(original),2)+'  →  '+hex(low(next),2),22,348,W,21,'left')
    status(text,400,335,tone,332,18)
    label('A 访问    D 写脏',770,315,M,15,'right')
    label('A = '+next.A+'    D = '+next.D,770,348,tone,19,'right')
    const problem=!V?'无效映射':write&&!read?'Sv32 保留了 W=1、R=0 的编码':!read&&!X?'末级表项无法再指向下一张表':
      !U?'U=0 拦截用户请求':bad===2?'操作权限不满足':'先由系统软件处理 A/D，再重试'
    return [fail?problem+'，本次访问触发页异常。':done?'本次访问成功。A 记录访问，D 只在写入时置位，读取不会清除旧的 D。':
      '先检验编码，再检查 U 和操作权限，最后检查 A 与 D。',tone,
      o.bad?'故障强制 V=1、W=1、R=0。此组合对读取、写入和取指都非法。':
      '按 U 态和 MXR=0 判断。G 固定为 0。每次调整都从所选初值重新模拟一次访问。']
  }
}))


// 36 · Assume a stable readable mapping. PT means residency, not a PT read.
// For the fault row, "cold" is the retried data lookup; no target lookup on fault.
function vmRoute36(i) {
  const tlb=!(i&4), valid=!(i&2), hit=!(i&1)
  const contradiction=!valid&&(tlb||hit)
  const reason=tlb&&!valid?'成功翻译要求本页驻留。':!valid&&hit?'缺少物理页号，不能确认目标行命中。':''
  const operations=[['查 TLB',1]]
  if(tlb&&!valid) operations.push(['驻留条件矛盾',null])
  if(!tlb) operations.push(['查根表',50],['查叶表',50])
  if(!tlb&&!valid) {
    if(hit) operations.push(['没有目标 PA',null])
    else operations.push(['调页并预填',5000000],['重试 TLB',1])
  }
  if(!contradiction) {
    operations.push([hit?'L1 命中':'查 L1',2])
    if(!hit)operations.push(['填充数据行',50])
  }
  const total=contradiction?null:operations.reduce((s,row)=>s+row[1],0)
  return {tlb,valid,hit,operations,reason,total}
}
const vmCases36=Array.from({length:8},(_,i)=>vmRoute36(i))
const vmShots36=[0,1,4,5,7,6]
const comboFactory36=production({
  controls:menu('combo','TLB / 页表 / 数据 L1',vmCases36.map(({tlb,valid,hit},i)=>
    (i+1)+' · '+(tlb?'中':'失')+' / '+(valid?'驻留':'缺页')+' / '+(hit?'中':'失'))),
  initial:{combo:0}, inherit:i=>({combo:i===5?7:vmShots36[i]}),
  fault:'强制缺页却声称 L1 命中',
  seconds:6,
  render(k,p,lab,o,less) {
    const {C,Y,R,W,B,M,L,label,rect,bg,glass,path,clamp,ripple,stage,status}=k
    const shot=Math.min(5,Math.floor(p)), index=lab?o.bad?6:o.combo:vmShots36[shot]
    const t=lab?p/6:p-shot
    const {tlb,valid,hit,operations,reason,total}=vmCases36[index]
    const color=total==null?R:!valid?Y:C
    bg(238,100+index*32,color)
    label('8 种组合   /   5 条可行路径',19,28,W,19,'left')
    label(lab?'点选左侧任意一行验证':'同一地址空间  ·  映射已同步',776,28,lab?C:M,16,'right')
    glass(17,56,366,317,B,.5)
    ;['#','TLB','页表','数据 L1','判定'].forEach((title,j)=>label(title,[44,99,174,258,340][j],78,M,15))
    vmCases36.forEach((row,i)=>{
      const y=111+i*34, active=i===index, tint=row.total==null?R:row.valid?C:Y
      if(active){
        rect(24,y-15,352,30,tint+'21',7)
        rect(24,y-13,3,26,tint,2)
      } else rect(31,y+16,338,1,L,0)
      const c=active?W:M
      label(String(i+1),44,y,active?tint:M,15)
      label(row.tlb?'命中':'未中',99,y,c,16)
      label(row.valid?'驻留':'缺页',174,y,c,16)
      label(row.hit?'命中':i===7?'重试冷':'未中',258,y,c,16)
      label(row.total==null?'矛盾':'可行',340,y,tint,15)
    })
    path(383,111+index*34,423,109,color,t*5)
    glass(423,56,359,317,color,.66)
    label('第 '+(index+1)+' 行    /    串行开销',441,79,W,16,'left')
    label('ns',756,79,M,16,'right')
    let sum=0
    const u=clamp((t-.04)/.82)*operations.length
    operations.forEach(([name,cost],j)=>{
      const y=112+j*29, c=cost==null?R:cost>=5000000?Y:C
      const active=u>=j, complete=u>=j+1
      if(complete) sum+=cost??0
      if(j>0)path(449,y-24,449,y-5,c,u-j)
      rect(445,y-4,8,8,active?c:L,4)
      label(name,470,y,active?cost==null?R:W:M,16,'left')
      label(cost==null?'停止':cost.toLocaleString('en-US'),758,y,active?c:M,16,'right')
      if(active&&!complete)rect(469,y+11,280*(u-j),2,c,1)
      if(complete)ripple(449,y,c,(u-j-1)*1.6)
    })
    if(!valid&&index===7) label('首次缺页时不查目标 L1',603,308,Y,15)
    if(reason) {
      label(reason,603,267,R,16)
      label(tlb?'TLB 的结果与页表冲突':'猜中组号也不等于命中',603,294,M,15)
    }
    status(total==null?'不成立  /  无有效时延':'累计   '+sum.toLocaleString('en-US')+' ns',603,344,color,310,18)
    if(t>.84)stage((t-.84)*6,603,344,316,41,color)
    if(total==null&&lab) k.alarm(t*3)
    const explanation=reason||(!valid?'首次停在翻译。调入后预填 TLB，重试按数据冷未命中计。':
      (tlb?'复用翻译，不再访表。':'走两级页表取得翻译。')+(hit?'目标行还在 L1。':'再从下层补数据行。'))
    return [explanation,color,'第 '+(index+1)+' 行。'+explanation+(total==null?'':' 总计 '+total.toLocaleString('en-US')+' ns。')]
  }
})

// The select remains a keyboard-accessible alternative to the matrix.
NightLab.register('co_vm_8combos',Object.assign((root,kit)=>{
  const scene=comboFactory36(root,kit), cv=root.querySelector('canvas')
  const draw=scene.draw
  let lab=false
  scene.draw=(t,on,less)=>{
    if(on!==lab) {
      lab=on
      cv.style.cursor=on?'pointer':''
    }
    return draw(t,on,less)
  }
  cv.onclick=ev=>{
    if(!lab)return
    const box=cv.getBoundingClientRect(),x=(ev.clientX-box.left)*800/box.width
    const i=Math.floor(((ev.clientY-box.top)*440/box.height-94)/34)
    if(x<17||x>383||i<0||i>7)return
    const field=root.querySelector('[data-field="combo"]')
    field.value=String(i)
    field.oninput()
  }
  return scene
},{controls:comboFactory36.controls}))

NightLab.register('co_vm_end2end_bits',production({
  controls:vaField35+menu('hit','翻译',['TLB 未命中，走表','TLB 命中']),
  initial:{va:'0x12345ABC',hit:0},
  fault:'把 VA 最低四位当作 TLB 组号',
  render(k,p,lab,o,less) {
    const {C,Y,B,R,W,L,M,bg,label,glass,rect,path,clamp,stage,ripple,spring}=k
    const va=parseInt(o.va,16), vpn=va>>>12, off=va&4095, tlbTag=vpn>>>4
    const correct=vpn&15, index=o.bad?va&15:correct
    const wrong=o.bad&&index!==correct
    const ppn=0xBEEF^((vpn^0x12345)&0xFFFF), pa=ppn*4096+off
    const set=(pa>>>6)&63, byte=pa&63, word=byte%4===0
    const stop=wrong&&p>=1.18, reveal=stop?-1:p
    const tone=o.bad?R:C
    bg(387,105+clamp(p/5)*213,tone)
    label('VA   '+hex(va),22,28,W,18,'left')
    label('64 项 / 4 路 TLB     ·     16 KiB / 4 路 L1',778,28,M,15,'right')
    const strip=(y,n,fields,active=true)=>{
      let shift=n
      const dx=21.5, left=400-n*dx/2
      fields.forEach(([value,len,title,c])=>{
        const x=left+(n-shift)*dx
        shift-=len
        const color=active?c:M
        if(active) label(title,x+len*dx/2,y+9,color,15)
        const v=bits(value,len)
        for(let i=0;i<len;i++) {
          const bit=x+i*dx
          rect(bit+1,y+25,dx-2,29,active?c+'24':L,4)
          label(active?v[i]:'·',bit+dx/2,y+40,active?W:M,17)
        }
      })
    }
    strip(48,32,[[tlbTag,16,'TLB Tag   '+hex(tlbTag,4),C],[correct,4,'组 '+correct,Y],[off,12,'偏移   '+hex(off,3),B]])
    const selected=o.bad?701:443
    if(p>=1) {
      rect(selected-42,105,84,3,o.bad?R:Y,1)
      path(selected,108,345,154,o.bad?R:Y,(p-1)*1.35)
    }
    path(228,103,122,154,C,(p-.5)*1.22)
    glass(23,154,411,69,stop?R:Y,.72,12)
    label('标签  '+hex(tlbTag,4)+'    实查组  '+index,228,174,stop?R:W,17)
    const source=o.hit?'TLB 命中':'TLB 未中，读取两级页表'
    label(stop?'所选组来自页内偏移':o.bad?'碰巧相等，位段仍然选错':source,228,201,stop||o.bad?R:M,15)
    if(!stop)path(434,189,523,189,C,(p-1.88)*1.65)
    glass(523,154,253,69,stop?R:C,.78,12)
    label('PPN   '+(reveal>=2.48?hex(ppn,4):'····'),649,174,stop?M:C,18)
    label(reveal>=2.48?bits(ppn,16):'等待有效翻译',649,202,stop?R:M,15)
    if(!stop) {
      path(600,223,315,250,C,(p-2.57)*1.5)
      path(740,103,789,141,B,(p-2.32)*3)
      path(789,141,789,229,B,(p-2.65)*3)
      path(789,229,610,250,B,(p-2.98)*3)
    }
    if(reveal>=3&&p<4) {
      label('PA  '+hex(pa,7)+'    /    页内偏移原样保留',400,262,W,16)
      strip(266,28,[[ppn,16,'',C],[off,12,'',B]])
    } else strip(266,28,[[ppn,16,'L1 Tag   '+hex(ppn,4),C],[set,6,'组 '+set,Y],[byte,6,'字节 '+byte,B]],reveal>=4)
    if(stop) {
      label('组号应来自 VA[15:12]，本次停止取数',400,253,R,17)
      k.alarm((p-1.18)*2)
    }
    if(reveal>=4)stage(p-4,400,292,615,70,C)
    const lineStart=pa-byte
    if(reveal>=5) {
      const final=word?'78 56 34 12    →    s5 = 0x12345678':'lbu   78   →   s5 = 0x78'
      label('路 2   /   '+hex(lineStart,7)+' 起',23,353,Y,16,'left')
      label(final,777,353,C,!less?15+2*spring((p-5)*3):17,'right')
      ripple(648,353,C,(p-5)*1.55)
    } else label(stop?'错误索引 '+index+'    /    正确索引 '+correct:
      reveal>=3?'PA   '+hex(pa,7)+'    /    物理索引，物理标记':'每页 4 KiB，低 12 位不参与 TLB 选组',400,352,stop?R:M,16)
    const summary=o.bad?wrong?'同一页内移动不该更换 TLB 组。请用 VPN 的低四位。':'组号碰巧相同。把最低位翻转，再看错误取位为何不可靠。':
      reveal>=5?'假设组 '+set+' 路 2 命中，在行内偏移 '+byte+(word?' 起读取四个示例字节，按小端拼接。':' 取一个示例字节。'):
      'VA 拆成 16 + 4 + 12 位，翻译后的 28 位 PA 再切成 16 + 6 + 6 位。'
    return [summary,tone,o.bad?summary:'示例映射与路 2 命中按输入构造。'+(word?'按对齐 lw 读取。':'地址未按字对齐，改用 lbu 取单字节。')+' 低 12 位依次分给组选和行内偏移。']
  }
}))


// 37 · A d-dimensional hypercube with 2^d nodes, each with 1024 arithmetic
// units. A reduction here sends only from the 1 side to the 0 side per bit.
// The screen projects three dimensions, re-centering on active subcubes.
NightLab.register('co_hpc_interconnect',production({
  controls:slider('dim','超立方体维数',3,10)+menu('parallel','通信与独立计算',['重叠','串行']),
  initial:{dim:10,parallel:0}, seconds:12,
  fault:'阻塞最后一轮跨组消息',
  render(k,p,lab,o,less) {
    const {C,Y,B,M,W,R,L,clamp,spring,rect,path,glass,label,status,bg,meter,ripple,glow,stage}=k
    const d=o.dim, n=1<<d, total=n*1024
    const u=d*clamp((p-2)/3.62), bit=Math.min(d-1,Math.floor(u)), f=u-bit
    const stall=o.bad&&bit===d-1&&f>=.45, done=!o.bad&&u===d
    const rounds=done?d:bit, parts=1<<rounds, pairs=done?0:n>>(bit+1)
    const color=stall?R:done?C:Y
    bg(190+390*clamp(p/5),178,color)
    label('超立方体   /   '+d+' 维',21,29,W,19,'left')
    label(n+' 节点 × 1,024 单元 = '+total.toLocaleString('en-US')+' 个计算单元',775,29,C,16,'right')
    glass(18,58,378,311,C,.48)
    if(p<1) {
      const w=1<<Math.ceil(d/2),h=n/w
      const dx=Math.min(37,302/w,205/h)
      label('每个光点代表一个计算节点',207,84,M,15)
      for(let i=0;i<n;i++) {
        const x=207+((i%w)-(w-1)/2)*dx
        const y=205+(Math.floor(i/w)-(h-1)/2)*dx
        const c=i===0?Y:i<=clamp(p*1.4)*n?C:L
        const size=dx*.62
        rect(x-size/2,y-size/2,size,size,c,Math.min(4,size*.3))
      }
      label('先在各节点内部计算局部和',207,342,W,16)
    } else {
      const base=Math.min(d-3,Math.floor(bit/3)*3), shift=bit-base
      const xyz=i=>[93+(i&1)*153+(i&4)*18,163+(i&2)*66-(i&4)*13]
      label('三维投影    /    编号位 '+(base+2)+'、'+(base+1)+'、'+base,207,81,M,15)
      for(let i=0;i<8;i++)for(let j=0;j<3;j++) {
        if(i&(1<<j)) continue
        const a=i|(1<<j),active=p>=2&&!done&&j===shift&&!(i&((1<<shift)-1))
        if(!active)path(...xyz(a),...xyz(i),L)
      }
      for(let i=0;i<8;i++) {
        if(i&((2<<shift)-1)||done||p<2)continue
        const source=xyz(i|(1<<shift)),dest=xyz(i)
        path(...source,...dest,stall?R:Y,stall?.48:f*1.2)
        if(stall) {
          const x=(source[0]+dest[0])/2,y=(source[1]+dest[1])/2
          glow(x,y,53,R,.71);label('×',x,y,W,26)
        }
      }
      for(let i=7;i>=0;i--) {
        const [x,y]=xyz(i),id=i<<base
        const alive=id%parts===0,send=alive&&!done&&!!(id&(1<<bit))
        const c=stall&&alive?R:send?Y:alive?C:M
        const h=alive&&!send&&!less?4*(1-spring(f*5)):0
        glass(x-25-h,y-14-h,50+2*h,28+2*h,c,alive?.94:.2,8)
        label(String(id),x,y,c,15)
        if(alive&&!send&&p>=2&&bit>0)ripple(x,y,C,f*2.8)
      }
      label(done?'0 号节点拿到完整结果':stall?'最后一条消息未到，归约暂停':
        p<2?'相邻节点的编号只差一个比特':'翻转第 '+bit+' 位   ·   '+(1<<bit)+' 号 → 0 号',207,342,color,16)
    }
    glass(414,58,368,311,color,.52)
    label('归约到节点 0',433,83,W,17,'left')
    label('完成 '+rounds+' / '+d+' 轮',763,83,color,16,'right')
    const width=321/d
    for(let i=0;i<d;i++)rect(436+i*width,108,width-4,9,i<rounds?C:i===bit&&p>=2?color:L,4)
    label('根节点已合并',437,148,M,16,'left')
    label((p<1?0:parts)+' / '+n+' 份',760,148,C,20,'right')
    label('本轮并发消息',437,185,M,16,'left')
    label(p<2?'准备中':stall?'阻塞 1 条':pairs+' 条',760,185,color,17,'right')
    if(stall)k.alarm(f-.45)
    rect(435,213,326,1,L,0)
    label('独立工作 4 拍，通信每轮 1 拍',437,238,W,15,'left')
    const scale=233/(d+4)
    label('计算',436,271,B,15,'left')
    rect(501,263,scale*4,13,B,5)
    label('通信',436,300,color,15,'left')
    const start=501+(o.parallel?scale*4:0)
    rect(start,293,d*scale,13,L,5)
    if(u>0)rect(start,293,scale*(stall?d-.5:u),13,color,5)
    const elapsed=o.parallel?4+d:Math.max(4,d)
    status(stall?'等待消息   /   暂无完成时间':(o.parallel?'串行相加':'理想重叠')+'    '+elapsed+' 拍',597,342,color,322,17)
    if(done)stage((p-5.62)*2.5,595,148,337,47,C)
    return [stall?'跨组消息受阻，0 号只汇总了一半，不能拿局部和冒充全局结果。':
      done?d+' 轮后，0 号节点汇总 '+n+' 份局部和。若所有节点都要结果，还要广播。':
      p<1?'这是规模示意，每个节点有自己的内存。计算单元数并不等于独立处理器数。':
      '每轮把两份部分和合成一份，有效节点数减半。金色是发送方，青色是接收方。',color,
      '左图只展示通信步骤。右图比较同一归约与另一份独立计算的时间，忽略启动和争用。'+(stall?' 第 '+d+' 轮停在传输中。':'')]
  }
}))

// One additive boundary contribution gives a visible duplicate effect.
// Only an application acknowledgement is dropped. The retry is another
// application request with the same ID, not a duplicated TCP stream byte.
NightLab.register('co_61c_to_162_bridge',production({
  controls:menu('lost','应用回执',['按时返回','首次丢失'])+menu('dedup','请求号记录',['不保存','保存并查重']),
  initial:{lost:1,dedup:1},seconds:10,
  fault:'丢回执并关闭去重',
  render(k,p,lab,o,less) {
    const {C,Y,B,M,W,R,L,rect,glass,label,path,clamp,stage,bg,status,glow,ripple,spring}=k
    const lost=o.bad||o.lost, guard=!o.bad&&o.dedup
    const sent=p>=2, arrived=p>=3, committed=p>=3.74, dropped=lost&&p>=4.38
    const retry=lost&&p>=5, again=lost&&p>=5.66, duplicate=again&&!guard
    const ack=lost?p>=5.93:p>=4.72, count=Number(committed)+Number(duplicate)
    const tone=duplicate?R:ack?C:dropped?Y:B
    bg(arrived?610:178,150,tone)
    label('发送节点   /   网格边界',25,27,W,18,'left')
    label('接收节点   /   累加贡献',775,27,W,18,'right')
    const nodes=[['CS 61C','硬件'],['CS 162','操作系统'],['CS 168','网络协议']]
    const sx=160,rx=640,y=i=>85+100*i
    const flow=(x,from,to,t,c)=>path(x,y(from)+Math.sign(to-from)*32,x,y(to)-Math.sign(to-from)*32,c,t)
    flow(sx,0,1,retry?-1:(p-.77)*2.15,C)
    flow(sx,1,2,retry?(p-4.75)*4:(p-1.45)*2.05,Y)
    flow(rx,2,1,retry?(p-5.37)*7:(p-2.91)*2.6,Y)
    flow(rx,1,0,retry&&guard?-1:retry?(p-5.51)*7:(p-3.32)*2.4,C)
    const left=['ALU 计算边界值 20',p>=1?retry?'超时，重试同一请求':'打包并写入套接字':'等待结果',sent?'请求 #7   ·   +20':'等待发送']
    const right=[committed?'累计值   '+count*20:'累计值   0',
      again?guard?'已有 #7，返回旧结果':'无记录，再执行一次':committed?guard?'已记下请求 #7':'未记录请求号':arrived?'唤醒接收线程':'等待输入',
      retry?p>=5.37?'同一编号再次抵达':'等待重试':arrived?'请求 #7 已抵达':'等待分组']
    for(let i=0;i<3;i++) {
      const base=[C,Y,B][i]
      for(const tx of [true,false]) {
        const x=tx?sx:rx, active=tx?p>=i:p>=[3.74,3,2.88][i]
        const c=!tx&&duplicate&&i<2?R:active?base:M
        glass(x-135,y(i)-32,270,64,c,active?.76:.22,11)
        label(nodes[i][0]+'   ·   '+nodes[i][1],x,y(i)-13,c,15)
        label((tx?left:right)[i],x,y(i)+11,active?W:M,17)
      }
    }
    const move=retry?(p-5)*2.7:(p-2)*1.14
    path(295,285,505,285,retry?Y:B,move)
    label(retry?'重试 #7':'发送 #7',400,258,retry?Y:B,16)
    const ret=(p-4)/.72
    path(505,185,295,185,dropped?R:C,again?(p-5.66)/.27:dropped?-1:ret)
    if(dropped&&!again) {
      glow(400,185,68,R,.52)
      label('×',400,185,R,26)
      ripple(400,185,R,(p-4.38)*1.9)
    }
    label(again?'重发确认':dropped?'回执丢失':'应用确认',400,158,dropped&&!again?R:C,16)
    const scale=less?1:spring(clamp((p-(duplicate?5.66:3.74))*4))
    label('提交次数',400,62,M,15)
    label(String(count),400,95,duplicate?R:C,28+5*scale)
    if(committed)ripple(rx,85,C,(p-3.74)*3)
    if(again) {
      stage((p-5.66)*2.8,rx,guard?185:85,278,70,duplicate?R:C)
      if(duplicate) k.alarm((p-5.66)*3)
    }
    status(duplicate?'重复生效   /   20 + 20 = 40':ack?'已确认   /   只累计一次':dropped?'等待编号 #7 的结果':committed?'结果已提交，发送端尚未确认':'传递边界数据    +20',400,353,tone,526,17)
    const sentence=duplicate?'接收方忘记请求号，把同一个 +20 执行了两遍。':
      again?'查到请求 #7 已完成。即便应用重试，累计值仍是 20。':
      dropped?'发送端尚不知道结果。超时后仍用 #7 发起应用级重试。':
      ack?'收到应用确认，本次只提交了一份边界数据。':
      committed?'接收端先完成本地更新，再向对端发出应用确认。':
      arrived?'网卡交付数据，内核唤醒接收线程。':
      sent?'IP 负责转发，业务编号 #7 随应用内容一起送达。':
      p>=1?'操作系统管理缓冲区和套接字，把边界值交给网络。':'处理器先完成本地计算，要把贡献值 20 送到另一台机器。'
    return [sentence,tone,(lost?'只丢第一次应用回执，发送端会重试同一编号。':'当前回执正常。')+
      (guard?'接收端在重试期内保留请求号与结果。':'接收端不会检查重复请求。')]
  }
}))
