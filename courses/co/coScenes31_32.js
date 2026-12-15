// NightLab's player seeks in either direction. Rebuild every frame from time
// and controls, including completed stores, ownership and barrier arrivals.
const seq = n => Array.from({length:n}, (_,i) => i)
const sum = a => a.reduce((x,y) => x+y, 0)
const pad = n => String(n).padStart(2,'0')

function install(key, options, initial, fault, repair, paint, faultTime, marks=[0,3,6,9,12,15,18]) {
  function factory(root, kit) {
    const buttons = [...root.querySelectorAll('[data-choice]')]
    const trigger = root.querySelector('.nFault')
    let pick, bad, startAt, reduced
    function sync() {
      buttons.forEach((b,i) => {
        b.textContent = (pick===i ? '✓ ' : '') + options[i]
        b.setAttribute('aria-pressed', String(pick===i))
      })
      trigger.textContent = bad ? repair : '破坏 · '+fault
      trigger.setAttribute('aria-pressed', String(bad))
    }
    function reset() { pick=initial; bad=false; startAt=0; sync() }
    function bind(cue) {
      buttons.forEach((b,i) => b.onclick=()=>{
        pick=i; bad=false; sync()
        cue(reduced ? 12 : 0, !reduced)
      })
      trigger.onclick=()=>{
        bad=!bad
        if (bad && key==='co_simd_lanes') pick=initial
        sync()
        cue(reduced ? 12 : faultTime/1.5, !reduced)
      }
    }
    function draw(time, lab, less) {
      reduced=less
      const t=lab ? time*1.5 : time
      const [caption, tone, report]=paint(kit, t, lab ? pick : initial, lab && bad)
      kit.glass(18,385,764,43,tone,.69,12)
      kit.label(caption,400,407,tone,17)
      return report || caption
    }
    reset()
    return {reset, bind, draw, take(t){reset(); startAt=t/1.5}, start:()=>startAt,
      duration:()=>12, marks:()=>marks.map(t=>t/1.5)}
  }
  factory.controls=()=>options.map((v,i)=>`<button data-choice="${i}">${v}</button>`).join('')+
    `<button class="nFault" aria-pressed="false">破坏 · ${fault}</button>`
  NightLab.register(key, factory)
}

function lanes(k,t,pick,bad) {
  const {C,Y,W,M,L,B,R,glass,label,rect,ring,bg,path,ripple,alarm,glow,shakeAt,clamp}=k
  const n=[8,10,11][pick], packs=Math.floor(n/4), limit=packs*4, tail=n-limit
  const ticks=t/1.5, round=Math.floor(ticks), phase=ticks-round
  const units=packs+(bad ? 0 : tail), missing=bad && ticks>=packs
  const written=Math.min(units,round+Number(phase>=.94))
  const vectorCount=4*Math.min(written,packs)+Math.max(0,written-packs)
  const scalarCount=Math.min(n,round+Number(phase>=.94))
  const x=i=>387+(i+.5)*380/n
  bg(x(Math.min(round,n-1)),206,missing ? R : C)
  label('uint32   /   b[i] = a[i] + 1',24,28,W,20,'left')
  label('N = '+n+'     示意拍  '+pad(Math.min(n,round+1))+' / '+n,776,28,M,17,'right')

  function track(vector) {
    const steps=vector ? units : n, step=Math.min(round,steps-1)
    const packed=vector && step<packs, active=round<steps
    const i=!vector ? step : packed ? step*4 : limit+step-packs
    const hue=packed ? C : vector ? Y : B, p=active ? phase : 1
    const count=vector ? vectorCount : scalarCount
    const y=vector ? 272 : 109, top=vector ? 173 : 52
    const wrong=vector && missing, ink=wrong ? R : hue
    glass(18,top,764,vector ? 194 : 105,ink,.66)
    label(vector ? 'SIMD' : 'SISD',65,y-14,ink,18)
    label((vector ? Math.min(round+1,steps) : Math.min(round+1,n))+' 拍',65,y+13,M,16)
    label(packed ? '128 位' : vector ? 'Tail' : '32 位',137,top+19,hue,15)
    label('ALU',220,top+19,M,15)
    label('写回',303,top+19,M,15)
    const laneY=j=>packed ? 222+36*j : y+(vector ? 6 : 0)
    if (packed) glass(108,201,58,151,C,.83,10)
    for (const j of seq(packed ? 4 : 1)) {
      const v=laneY(j), a=i+j+1
      const lit=p>=.23 && p<.61
      path(158,v,199,v,hue,p/.31)
      path(241,v,283,v,hue,(p-.38)/.24)
      if (active) {
        // Route stores along the bus below the array, clear of earlier cells.
        const bus=y+23, dest=x(i+j)
        path(323,v,360,bus,hue,(p-.59)/.13)
        path(360,bus,dest,bus,hue,(p-.72)/.22)
        rect(dest-1,bus-6,2,6,hue+'99',1)
      }
      rect(114,v-15,46,30,hue+'23',7)
      label(a,137,v,hue,19)
      if (lit) glow(220,v,35,hue,.5)
      rect(198,v-15,44,30,lit ? hue : L,8)
      label('+1',220,v,lit ? '#071425' : W,17)
      rect(281,v-15,44,30,hue+'1e',7)
      label(p>=.59 ? a+1 : '·',303,v,p>=.59 ? W : M,19)
    }
    if (vector && !packed) {
      label('剩余 '+tail+' 项',220,226,Y,16)
      label(active ? '每拍写一项' : '尾段完成',220,333,Y,16)
    }

    const w=380/n-4
    for (const j of seq(n)) {
      const done=j<count, leak=wrong && j>=limit
      const target=active && j>=i && j<i+(packed ? 4 : 1)
      const color=leak ? R : !vector ? B : j>=limit ? Y : C
      const X=x(j)+(leak ? shakeAt(t-packs*1.5) : 0)
      label(j,X,y-32,leak||target ? color : M,14)
      rect(X-w/2,y-18,w,36,leak ? '#333947' : done ? color+'38' : L,6)
      label(leak ? '×' : done ? j+2 : '·',X,y,leak ? R : done ? W : M,20)
      if (leak||target) rect(X-w/2,y+16,w,3,color,1)
      if (target && p>=.94) ripple(X,y,color,(p-.94)*8)
    }
    rect(387,y+28,380,4,L,2)
    if (count) rect(387,y+28,380*count/n,4,ink,2)
    if (vector) {
      label('b[ ]   /   已写 '+count+' 项',388,201,ink,16,'left')
      label(wrong ? '漏写  8、9' : '向量 × '+packs+'    标量 × '+tail,765,201,ink,16,'right')
      for (let j=0;j<packs;j++) {
        const left=x(4*j)-w/2, right=x(4*j+3)+w/2
        rect(left,316,right-left,2,C+'88',1)
        label('第 '+(j+1)+' 组',(left+right)/2,336,C,15)
      }
      if (tail) label('Tail',(x(limit)+x(n-1))/2,336,wrong ? R : Y,15)
    }
  }
  track(false); track(true)
  if (missing) {
    alarm(t-packs*1.5)
    return ['越过尾段  /  b[8] 与 b[9] 仍是旧值，漏掉了 10 和 11',R,
      '向量循环只覆盖下标 0 到 7。两个灰格从未写入。恢复 Tail 后，逐项检查最后两格。']
  }
  if (ticks>=n) return ['同一结果   /   标量 '+n+' 拍    ·    向量 '+packs+' 拍 + 尾段 '+tail+' 拍',C,
    '下轨完成了 '+packs+' 次整组加法和 '+tail+' 次标量加法。每拍代表一次循环迭代，实际耗时还受访存和指令吞吐影响。']
  if (ticks>=units) return ['下轨写完 '+n+' 项   /   上轨继续，每次只推进一个下标',C]
  if (round>=packs) return ['不足四项   /   从 i = '+limit+' 开始逐个处理，避免越界读取',Y]
  return ['同一条加法指令，四条通道同时处理下标 '+(4*round)+' 到 '+(4*round+3),C]
}

install('co_simd_lanes',['N = 8','N = 10','N = 11'],1,
  '数组长度 10 忘了写 Tail 尾巴循环','恢复 Tail 尾巴循环',lanes,2.4,seq(13).map(i=>1.5*i))

function mask(k,t,pick,bad) {
  const {bg,C,Y,B,R,M,L,W,rect,glass,label,path,glow,ripple,alarm,shakeAt}=k
  const a=[[-3,4,0,7],[2,4,6,8],[-8,0,-2,-1]][pick]
  const old=[11,12,13,14], test=a.map(v=>v>0)
  const lost=bad ? test.filter(pass=>!pass).length : 0
  const out=a.map((v,i)=>bad||test[i] ? 2*v : old[i])
  const error=t>=12 && lost
  bg(430,76+Math.min(270,t*17),error ? R : C)
  label('if (a[i] > 0)  b[i] = a[i] * 2',25,26,W,20,'left')
  label(bad ? '掩码已断开' : '4 × float32',774,26,bad ? R : M,17,'right')
  const rows=[['输入  a',74],['比较  > 0',120],['掩码',170],['双倍  /  旧 b',232],['选择',291],['写回  b',352]]
  for (const [s,y] of rows) label(s,26,y,M,16,'left')
  a.forEach((v,i)=>{
    const x=221+159*i, yes=test[i], color=yes ? C : Y
    const leak=bad&&!yes, useNew=yes||bad, tone=leak ? R : color
    glass(x-72,50,144,324,t>=6 ? color : B,.36)
    label(v,x,74,W,23)
    path(x,89,x,104,B,(t-3)/1.05)
    rect(x-47,105,94,30,t<4 ? L : color+'21',8)
    label(t<4 ? '?' : v+' > 0  '+(yes ? '✓' : '×'),x,120,t<4 ? M : color,16)
    path(x,136,x,152,color,(t-5.15)/1.1)
    if (t>=6) {
      if (yes) glow(x,170,47,C,.32)
      rect(x-60,152,120,43,color+'29',9)
      label(yes ? '1' : '0',x,164,color,20)
      label(yes ? '0xFFFFFFFF' : '0x00000000',x,184,color,13)
    } else label('·',x,170,M)
    for (const j of [0,1]) {
      const X=x+(j ? 33 : -33), c=j ? Y : C
      const pass=j ? !useNew : useNew
      const highlight=t>=12 && pass, ready=j||t>=10
      if (!j) path(X,197,X,215,C,(t-9)/1.05)
      rect(X-28,215,56,34,highlight ? (leak ? R : c)+'55' : L,7)
      label(ready ? j ? old[i] : 2*v : '·',X,232,!ready||t>=12&&!pass ? M : c,19)
      if (pass&&t>=12) path(X,249,x,275,tone,(t-12)/1.35)
      else if (t>=12) rect(X-11,258,22,3,M,1)
    }
    const choosing=t>=13.3
    rect(x-48,275,96,32,choosing ? tone+'2e' : L,9)
    label(choosing ? leak ? '误覆盖' : yes ? '取双倍' : '保留' : 'SELECT',x,291,choosing ? tone : M,16)
    path(x,308,x,333,tone,(t-14.05)/1.16)
    const wrote=t>=15.2
    label(wrote ? out[i] : '·',x+(leak ? shakeAt(t-15.2) : 0),351,wrote ? tone : M,24)
    if (wrote) ripple(x,351,tone,(t-15.2)/1.2)
  })
  if (error) {
    alarm(t-12); if (t>=15.2) alarm(t-15.2)
    return ['无条件写回   /   '+lost+' 条假通道的旧值'+(t<15.2 ? '将被覆盖' : '已被覆盖'),R,
      '丢弃掩码会在条件为假时也写入双倍值。正确结果应为 ['+a.map((v,i)=>test[i] ? 2*v : old[i]).join(', ')+']。']
  }
  if (bad && !lost) return ['全真输入掩盖了错误   /   换成混合输入，再断开掩码',Y]
  return [[
    '先读旧 b   /   条件为假时，要保留这些值',
    '逐道比较浮点数   /   0 不满足严格大于',
    '面板的 1 代表整条通道的 32 位全为 1',
    '先算四个候选   /   青色为双倍，琥珀色为旧值',
    '(mask & doubled) | (~mask & old)',
    'b = [ '+out.join(', ')+' ]   /   保留了 '+test.filter(v=>!v).length+' 个旧值'
  ][Math.min(5,Math.floor(t/3))],C]
}

install('co_simd_mask',['正负混合','全部为正','全部非正'],0,
  '丢弃掩码，全部写回','重新接上掩码',mask,10.5)

// Static blocks contain three iterations. Dynamic,1 dispatches to the first
// available worker. Break ties by thread ID so seeking always replays one trace.
function schedule(dynamic, race) {
  const ends=[0,0,0,0], jobs=ends.map(()=>[])
  for (let i=0;i<12;i++) {
    const id=dynamic ? ends.indexOf(Math.min(...ends)) : Math.floor(i/3)
    const start=ends[id], end=start+(!race && i<3 ? 4 : 1)
    jobs[id].push({start,end,value:i+1})
    ends[id]=end
  }
  return {jobs,ends,span:Math.max(...ends)}
}

function forkjoin(k,t,dynamic,race) {
  const {bg,C,Y,W,M,L,B,R,label,glass,rect,path,ring,glow,ripple,alarm,shakeAt,ease,clamp}=k
  const {jobs,ends,span}=schedule(dynamic,race)
  const plan=dynamic ? 'dynamic,1' : 'static'
  const timing=race ? '等时任务' : '工作 '+span+' 拍'
  const stamp=clamp((t-3)/(span*.625))*span
  const merge=t-(3+span*.625), tone=race ? R : C
  const y=id=>105+71*id, colors=[C,B,'#9ce8b4',Y]
  const x0=181, dx=race ? 98 : 24.5
  // In the faulty trace all four threads read the same sum. T3 stores last
  // in each of three rounds. This is one possible interleaving only.
  const turns=clamp((t-3)/9)*3, round=Math.min(2,Math.floor(turns))
  const p=turns-round, write=p>=.85
  const old=sum(jobs[3].slice(0,round).map(job=>job.value))
  const now=old+(write ? jobs[3][round].value : 0)
  const work=race ? round+Number(write) : stamp
  const parts=jobs.map(row=>sum(row.filter(j=>j.end<=work).map(j=>j.value)))
  const groupSum=sum(parts)
  bg(65+650*ease(t/15),208,tone)
  label(race ? 'sum += a[i]     /     无同步' : 'parallel for   reduction(+:sum)',24,27,tone,20,'left')
  label(plan+'   ·   '+timing,777,27,W,17,'right')
  label('线程',135,61,M,15)
  label('格内是 a[i]    /    格宽代表用时',328,61,M,15)
  label(race ? '待写' : '私有和',529,61,M,15)
  label(race ? '并发写入' : '屏障',604,61,race ? R : M,15)
  label(race ? '共享 sum' : '归约',722,61,tone,15)

  if (!race) {
    rect(593,77,5,273,merge>=0 ? C : L,2)
    if (merge>=0) glow(595,211,75,C,.13)
  }
  const fly=(p-.45)/.4
  for (const id of seq(4)) {
    const Y0=y(id), c=colors[id], ready=t>=3 && work>=ends[id]
    const launch=(t-id*.19)/1.7
    path(60,211,117,Y0,c,launch)
    if (launch>=1) {
      glow(135,Y0,36,c,.17)
      ring(135,Y0,21,c,2)
      label('T'+id,135,Y0,c,17)
    }
    rect(x0,Y0-21,294,42,'#101e2e',7)
    for (const job of jobs[id]) {
      const {value,start,end}=job
      const x=x0+start*dx, width=dx*(end-start)-2
      const done=work>=end
      const progress=clamp(((race ? turns : work)-start)/(end-start))
      const opacity=done ? '49' : progress>0 ? '36' : '12'
      rect(x,Y0-20,width,40,c+opacity,5)
      if (progress) rect(x,Y0+16,width*progress,4,c,2)
      label(value,x+width/2,Y0,done ? c : progress ? W : M,16)
      if (!race && done) ripple(x+width/2,Y0,c,(stamp-end)*1.55+Math.max(0,merge))
    }
    if (!race && work>ends[id]) {
      const x=x0+dx*ends[id], wait=(work-ends[id])*dx
      rect(x,Y0-20,wait,40,Y+'14',6)
      if (wait>75) label('等 '+Math.floor(work-ends[id])+' 拍',x+wait/2,Y0,Y,16)
    }
    const value=race ? old+jobs[id][round].value : parts[id]
    glass(499,Y0-22,60,44,race ? R : c,.76,10)
    label(race && (t<3||p<.2) ? '·' : value,529,Y0,race ? R : c,20)
    if (race) {
      path(560,Y0,690,211,R,t>=3 ? fly : -1)
      if (write) ripple(692,211,R,(p-.85)/.15)
    } else {
      path(559,Y0,595,Y0,c,ready ? (t-3-.625*ends[id])/.43 : -1)
      if (ready) {
        ring(595,Y0,8,C,3)
        rect(592,Y0-3,6,6,W,3)
      }
      path(601,Y0,691,211,c,(merge-1.5)/2.1)
    }
  }
  glass(25,185,67,52,C,.97)
  label('主线程',58,211,C,15)
  const joined=!race && merge>=3.6
  const impact=t-(3+round*3+.85*3)
  const shake=race && write ? shakeAt(impact) : 0
  const center=723+shake
  glow(center,211,63,tone,race && write ? .62 : .21)
  ring(center,211,39,tone,2.5)
  label(race ? now : joined ? groupSum : '+',center,211,tone,26)
  label(race ? '应得 78' : merge>=4.5 ? '主线程继续' : 'sum',723,275,tone,16)
  if (race) {
    if (write) alarm(impact)
    label('同读 '+old,723,151,R,16)
    const msg=t<3 ? '四人各拿三项，这次把每项耗时都设为一拍' :
      t>=12 ? '只剩 T3 的三次贡献   /   sum = '+now+'，少了 '+(78-now) :
      '第 '+(round+1)+' 轮   /   四人同读 '+old+'，各自相加，T3 最后写回 '+(old+jobs[3][round].value)
    return [msg,R,'竞态的一种交错。'+msg+'。实际结果还取决于执行顺序，屏障无法补回丢失的更新。']
  }
  if (joined) ripple(723,211,C,(merge-3.6)/.9)
  if (t<3) return ['Fork   /   主线程成为 T0，队伍共四人',C]
  if (merge<0) {
    const wait=ends.filter(v=>v<=work).length
    return [plan+'    工作进度 '+Math.floor(work)+' / '+span+' 拍    ·    '+wait+' 人已到屏障',C,
      dynamic ? '有空就领下一项，同拍按线程号先后领取。图中忽略领任务开销。' :
      '每人连续三项。前三项各花四拍，其他各一拍。观察 T1 到 T3 的等待区。']
  }
  if (merge<1.5) return ['Barrier   /   四人全部抵达    ·    私有和 '+parts.join('、'),C]
  if (!joined) return ['合并示意   /   '+parts.join(' + ')+' = '+groupSum,C,
    '用加法合并四份私有和。图中只演示一种实现，OpenMP 允许选择不同的合并时机和顺序。']
  return ['Join   /   sum = '+groupSum+'    ·    '+plan+' 耗时 '+span+' 拍（仅计循环工作）',C,
    '两种调度结果均为 78。忽略调度、归约和组队开销时，static 需要 12 拍，dynamic,1 需要 6 拍。']
}

install('co_omp_forkjoin',['static','dynamic,1'],0,
  '直接把 sum += a[i] 共享不加归约','恢复 reduction(+:sum)',forkjoin,3)

function smt(k,t,pick,bad) {
  const {C,Y,B,L,W,R,M,label,glass,rect,glow,path,ring,bg,alarm,ripple,clamp}=k
  const stall=[2,5,7][pick], last=3+stall
  // Fixed twelve-cycle observation window. A has one ready operation in
  // cycles 2 and 11 and none while the load from cycle 3 is outstanding.
  const cap=seq(12).map(i=>i>=3 && i<last ? 0 : i===1 || i===10 ? 1 : 2)
  const smt=t>=9, local=smt ? t-9 : t
  const pos=local<=3 ? local : local<=6 ? 3+stall*(local-3)/3 :
    last+(12-last)*clamp((local-6)/2.65)
  const cursor=Math.min(11,Math.floor(pos)), slow=pos>=3 && pos<last, blocked=bad && smt && slow
  const color=blocked ? R : slow ? Y : C, x=i=>168+i*50
  bg(x(cursor),smt ? 315 : 195,color)
  label('单个物理核    /    每拍两个发射槽',24,25,W,19,'left')
  label('等待 '+stall+' 拍   ·   第 '+pad(cursor+1)+' 拍',774,25,color,17,'right')
  for (const id of [0,1]) {
    const y=id ? 97 : 59, active=id ? smt : true
    const halted=id ? blocked : slow, c=!active||halted ? M : id ? Y : C
    rect(26,y-16,189,32,c+'21',9)
    label(id ? smt ? 'B    PC + 寄存器' : 'B    未启用' : 'A    PC + 寄存器',120,y,c,16)
    const count=id ? 2-cap[cursor] : cap[cursor]
    path(216,y,335,78,c,active&&!halted&&count ? pos%1 : -1)
  }
  glass(335,44,142,69,B,.76,12)
  label('共享发射端',406,60,B,15)
  for (const j of [0,1]) {
    const a=j<cap[cursor], b=smt&&!a&&!blocked, c=a ? C : b ? Y : M
    rect(352+j*58,76,50,28,c+'39',6)
    label(a ? 'A' : b ? 'B' : '·',377+j*58,90,c,17)
  }
  path(477,78,600,78,slow ? color : M,local<3 ? (local-2.2)/.8 : -1)
  if (local>=5.2) path(600,78,477,78,C,(local-5.2)/.8)
  glass(600,45,173,67,color,.75,12)
  label(slow ? 'L3 未命中' : local<3 ? '加载请求' : '数据已返回',687,65,color,17)
  label(blocked ? 'A、B 都在等' : slow ? 'A 等待内存' : 'A 可发射',687,92,W,15)

  label('拍号',71,140,M,15)
  for (let i=0;i<12;i++) label(i+1,x(i)+20,140,cursor===i ? W : M,16)
  for (const id of [0,1]) {
    const y=id ? 279 : 157, extent=!id&&smt ? 12 : id&&!smt ? 0 : pos
    const countTo=Math.min(12,Math.floor(extent))
    let used=0
    for (let i=0;i<12;i++) {
      const X=x(i), stalled=!cap[i], past=i<countTo
      const here=id===Number(smt) && cursor===i && pos<12
      for (const j of [0,1]) {
        const top=y+j*36, a=j<cap[i], b=id&&!a&&(!bad||!stalled)
        const tone=a ? C : b ? Y : id&&stalled&&bad ? R : M
        const filled=(past||here) && (a||b)
        if (past && filled) used++
        rect(X,top,42,32,filled ? tone+'37' : past&&stalled&&id ? R+'18' : '#111e30',6)
        if (filled) {
          if (here) glow(X+21,top+16,24,tone,.32)
          label(a ? 'A' : 'B',X+21,top+16,tone,17)
        } else if (past||here) ring(X+21,top+16,5,tone,1.5)
      }
      if (here) rect(X,y+69,42*clamp(pos%1),3,color,1)
    }
    const hue=id ? bad ? R : Y : C
    label(id ? 'SMT' : '仅 A',76,y+11,hue,18)
    label(used+' / 24',76,y+37,W,18)
    rect(24,y+59,105,5,L,2)
    if (used) rect(24,y+59,105*used/24,5,hue,2)
    const width=stall*50-8
    rect(x(3),y+78,width,2,hue+'aa',1)
    label(!id ? 'A 等待 '+stall+' 拍' : !smt ? '等待回放' : bad ? '共同停顿' : 'B 填空',x(3)+width/2,y+94,hue,15)
  }
  if (blocked) alarm(local-3)
  if (local>=6) ripple(604,78,C,local-6)
  if (!smt) return [local<3 ? '先看仅有线程 A 的情形   /   第 3 拍发出加载请求' :
    slow ? '空圈代表空闲槽   /   A 的后续操作都依赖这次加载' :
    '数据返回   /   A 从第 '+(last+1)+' 拍恢复发射',C]
  if (pos===12) return [
    '同样 12 拍   /   仅 A 用了 '+sum(cap)+' 槽，SMT 用了 '+(bad ? 24-2*stall : 24)+' 槽',bad ? R : Y,
    bad ? 'B 也要等这笔数据，内存停顿期间没有就绪操作。只有第 2、11 拍的零散空槽被 B 填上。' :
    '假定 B 总有独立的就绪操作。填满发射槽提高了总吞吐，A 的等待仍有 '+stall+' 拍。']
  return [blocked ? 'B 也依赖同一笔数据   /   两条线程同时停顿' :
    slow ? 'B 使用 A 闲置的发射槽   /   A 的内存访问仍在进行' :
    '同一拍可以同时发射 A、B 的操作   /   总容量仍是两槽',blocked ? R : Y]
}

install('co_smt_threads',['等待 2 拍','等待 5 拍','等待 7 拍'],1,
  'B 也等同一笔数据','让 B 执行独立任务',smt,10.5,[0,3,6,9,12,15,17.7,18])

// One fully pipelined vector adder. Issue time and availability are distinct.
// A reduction starts only after all streams finish, then joins adjacent pairs.
function reductionPlan(n) {
  const ready=Array(n).fill(0), values=Array(n).fill(0), jobs=[]
  let next=0
  for(let i=0;i<8;i++){
    const lane=i%n, at=Math.max(next,ready[lane])
    ready[lane]=at+4
    values[lane]+=i+1
    jobs.push({at,end:at+4,lane,value:values[lane],input:i+1})
    next=at+1
  }
  const loop=Math.max(...ready)
  next=loop
  for(let d=1;d<n;d*=2) for(let i=0;i<n;i+=d*2){
    const at=Math.max(next,ready[i],ready[i+d])
    ready[i]=at+4
    values[i]+=values[i+d]
    jobs.push({at,end:at+4,lane:i,value:values[i],from:i+d})
    next=at+1
  }
  return {jobs,loop,total:ready[0]}
}
const plans=[1,2,4].map(reductionPlan)

function unroll(k,t,pick,bad) {
  const {C,M,B,Y,R,W,L,glass,bg,rect,label,clamp,path,spring,focus,ripple,glow,alarm}=k
  const demo=pick===0&&!bad
  const idx=bad?0:demo?(t<6?0:2):Math.max(0,pick-1), n=1<<idx
  const {jobs,loop,total}=plans[idx]
  const now=demo?(t<6?32*clamp(t/5.85):11*clamp((t-6)/5.85)+9*clamp((t-12)/4.2)):
    total*clamp(t/16.5)
  const tone=bad?R:C, palette=[C,B,Y,'#cbacff']
  const current=jobs.find(j=>now>=j.at&&now<j.at+1)
  const waiting=now<total&&!current
  const done=now>=total
  bg(400,waiting?285:163,bad?R:C)
  label(bad?'展开四次，仍然更新 S0':'向量加法   /   '+n+' 个独立累加器',24,28,bad?R:W,20,'left')
  label('延迟 4 拍    ·    每拍可发射 1 条',776,28,M,16,'right')
  for(const [i,j] of jobs.slice(0,8).entries()) {
    const x=66+95*i, a=now-j.at, c=bad?R:palette[j.lane]
    const dest=115+j.lane*190
    path(x,100,dest,151,c,a>=0&&a<1.25?a:-1)
    const b=4*(spring(a)-1)
    glass(x-42-b,54-b,84+2*b,46+2*b,c,a<0?.24:a<1?.94:.48,10)
    label('V'+(i+1),x,67,a<0?M:c,14)
    label([i+1,i+1,i+1,i+1].join(' '),x,88,a<0?M:W,16)
  }
  for(const i of seq(4)){
    const x=115+i*190, c=bad?R:palette[i]
    const stream=jobs.filter(j=>j.lane===i&&j.at<=now)
    const value=stream.filter(j=>j.end<=now).at(-1)?.value??0
    const job=stream.at(-1), locked=job&&job.end>now
    const labelColor=i>=n?M:locked?Y:c
    if(locked) glow(x,185,70,c,.17)
    glass(x-85,151,170,75,i<n?c:M,i<n?.74:.15,11)
    label('S'+i+'   '+(i<n?value:'—'),x,172,labelColor,20)
    label(i>=n?'空闲':locked?(job.input?'+ V'+job.input:'+ S'+job.from)+'   余 '+Math.ceil(job.end-now)+' 拍':
      done&&i?'已合并':'可读',x,200,labelColor,15)
    if(locked)rect(x-71,215,142*clamp((now-job.at)/4),3,c,1)
    if(job)ripple(x,171,c,(now-job.end)*1.8)
  }
  for(const j of jobs) if(j.from!==undefined&&now>=j.at&&now<j.at+1.4)
    path(115+j.from*190,150,115+j.lane*190,150,Y,now-j.at,-28)
  label('发射槽    /    第 '+Math.min(total,Math.floor(now)+1)+' 拍',25,247,W,16,'left')
  label('彩色为输入     + 为合并     暗格为空槽',775,247,M,15,'right')
  const dx=23.5
  for(const i of seq(32)){
    const x=24+dx*i,j=jobs.find(e=>e.at===i)
    const c=j?(bad?R:palette[j.lane]):M, live=Math.floor(now)===i&&!done
    rect(x,265,dx-3,31,i>=total?'#0c1623':j?c+(i<=now?'55':'19'):L,5)
    label(j?j.input||'+':i>=total?'':'·',x+10,280,i<=now?c:M,15)
    if(live) {
      rect(x,297,dx-3,3,waiting?Y:tone,1)
      if(waiting&&bad)focus(x+10,280,25,37,.85,R)
    }
  }
  if(now>0)rect(24,306,now*dx-3*clamp(now),3,tone,1)
  glass(22,320,756,52,tone,.52,12)
  label('循环 '+loop+' 拍   +   合并 '+(total-loop)+' 拍',42,346,W,17,'left')
  label('共 '+total+' 拍',400,346,tone,19)
  label(done?'每道和 36':waiting?'等待结果':'发射  '+(current.input?'V'+current.input:'合并'),750,346,done?C:waiting?Y:tone,17,'right')
  if(bad) alarm(t-.48)
  const msg=bad?'四次都读写同一小计，下一条仍要等满四拍。八次加法用时 32 拍。':
    done?'单链基准 32 拍   /   当前 '+total+' 拍，向量结果 [36, 36, 36, 36]。':
    now>=loop?'先等各路小计就绪，再两两相加。合并也要占用发射槽。':
    n===1?'下一条加法需要上一条的结果。暗格里，加法器可以接收别的工作。':
    '按 S0 到 S'+(n-1)+' 轮转。新操作需要的小计已经写回，才可以再次发射。'
  return [msg,tone,'8 个四通道向量，每道从 1 累加到 8。只计向量加法时间，不含加载与最后的跨通道求和。']
}
install('co_simd_unroll',['先单链再展开','1 个累加器','2 个累加器','4 个累加器'],0,
  '展开后仍写同一个和','恢复独立累加器',unroll,0)

// A stride of two cache lines makes every load touch fresh lines. No overlap
// credit, no prefetch, no stores. Only useful payload counts as throughput.
function alignBandwidth(k,t,pick,bad) {
  const {W,C,M,B,R,Y,L,bg,glass,label,rect,path,glow,focus,ripple,alarm,clamp,spring}=k
  const demo=pick===0&&!bad, segment=demo?(t<6?0:t<9?1:2):3
  const offset=bad?48:demo?[0,16,48][segment]:[0,0,16,32,48][pick]
  const u=t-[0,6,9,0][segment], split=offset+32>64
  const lines=split?2:1, bus=bad?32:64, bytes=64*lines, throughput=Math.min(2,bus/bytes)
  const hue=bad?R:split?Y:C, unit=5.6, start=42
  const first=start+unit*offset, w=unit*32, cut=start+unit*64
  const age=demo?u*(segment===1?1.9:1):u*.68
  bg(first+w/2,140,hue)
  label('32 B 加载    /    起点 +'+offset+' B',24,28,W,20,'left')
  label('步幅 128 B   ·   每行 64 B   ·   全冷',776,28,M,16,'right')
  for(const i of seq(2)){
    const x=start+64*i*unit,c=i===0?C:Y
    label('缓存行 '+i+'     ['+i*64+' … '+(i*64+63)+']',x+32*unit,69,c,17)
    glass(x+1,90,64*unit-3,53,c,i>=lines?.18:.72,9)
    for(const j of seq(16)){
      const pos=i*64+j*4, covered=pos>=offset&&pos<offset+32
      const progress=clamp((age-.12-.06*((pos-offset)/4))*2.8)
      rect(x+j*4*unit+3,99,4*unit-5,35,covered&&progress?c+'75':L,3)
      if(covered&&progress>0)rect(x+j*4*unit+3,131,17*progress,3,c,1)
    }
  }
  const p=clamp(spring(u*.75))
  rect(first,86,w,3,hue,1)
  for(const x of [first,first+w-2])rect(x,85,2,62,hue,1)
  if(age<1.1)focus(first+w/2,117,w+7,66,.65*p,hue)
  if(split){rect(cut-1,80,2,73,hue,1);glow(cut,116,47,hue,.35)}
  label('请求字节 '+offset+' … '+(offset+31),first+w/2,167,hue,16)
  for(const i of seq(lines)){
    const x=start+64*i*unit+32*unit
    path(x,182,x,224,i?Y:C,(age-1.3-i*.72)/.78)
    ripple(x,224,i?Y:C,(age-2.08-i*.72)*1.5)
  }
  const transferred=64*sum(seq(lines).map(i=>clamp((age-1.3-i*.72)/.78)))
  glass(25,224,750,57,hue,.6,11)
  label('行填充  '+Math.round(transferred)+' / '+bytes+' B',43,252,W,17,'left')
  label('有效 32 B    ·    利用率 '+(3200/bytes)+'%',756,252,hue,17,'right')
  const bars=[['计算上限',2,B],['带宽上限',throughput,hue]]
  for(const [i,[s,v,c]] of bars.entries()){
    const y=309+i*41, width=430*v/2
    label(s,26,y,c,16,'left')
    rect(121,y-8,430,16,L,5)
    const extent=clamp((age-2.4-i*.45)/1.1)
    if(extent)rect(121,y-8,width*extent,16,c,5)
    label(v+' 次/拍   ·   '+32*v+' B/拍',769,y,c,17,'right')
  }
  if(bad)alarm(t-1)
  const cap=bus+' B/拍 ÷ '+bytes+' B/次 = '+throughput+' 次/拍'
  return [bad?'带宽受限    /    '+cap+'，有效数据仅 '+32*throughput+' B/拍。':
    age<1.3?(split?'跨越 64 B 分界线，两边各需要 16 B。':offset%32?'起点未对齐，但请求仍在同一行。':'起点按 32 B 对齐，只触及一行。'):
    cap+'    /    每次只取其中 32 B。',hue,
    '使用支持非对齐的加载。假设每次都读新的冷行，填充带宽 '+bus+' B/拍。图示上限忽略启动延迟和其他流量。']
}
install('co_simd_align_bw',['对照回放','偏移 0','偏移 16','偏移 32','偏移 48'],0,
  '跨行读取并把带宽压到 32 B/拍','恢复 64 B/拍',alignBandwidth,0)

// A concrete interleaving illustrates a race. Unsynchronized C/OpenMP code
// with a data race has no promised output. Private copies start uninitialized.
function tempScope(k,t,pick,bad){
  const {C,B,M,Y,W,L,R,bg,label,glass,rect,path,focus,glow,shakeAt,ripple,spring,alarm}=k
  const demo=pick===0&&!bad, shared=bad||(demo&&t<9)
  const u=demo?t%9+(t===18?9:0):t/2
  const first=pick===2?1:0, last=1-first
  const endWrite=i=>i===first?2.38:4.62
  const data=[4,10], local=data.map(v=>v*2), expected=local.map(v=>v+1)
  const changed=shared&&u>=endWrite(last)
  const tint=changed?R:shared?Y:C
  const row=i=>i?282:124, ink=i=>i?B:C, who=i=>i?'乙':'甲'
  const slot=i=>shared?203:row(i)
  bg(410,changed?203:row(first),tint)
  label(shared?'shared(tmp)    /    共用一个地址':'private(tmp)    /    每线程一份',24,28,tint,19,'left')
  label('tmp = 2 × a[i]       b[i] = tmp + 1',778,28,W,17,'right')
  for(const [x,s] of [[91,'各读一项'],[230,'乘二'],[410,'临时变量'],[570,'加一'],[708,'分开写回']])
    label(s,x,68,M,15)
  for(const i of seq(2)){
    const y=row(i), c=ink(i), pos=slot(i)
    const write=endWrite(i), fetched=u>write-1.2, arrival=6.58+i*.42, ready=u>=arrival
    const value=shared?local[last]:local[i], output=value+1
    const wrong=shared&&i===first, color=changed&&wrong?R:c
    path(158,y,194,y,c,(u-write+1.95)/.75)
    path(266,y,336,pos,c,(u-write+1.14)/1.14)
    path(484,pos,536,y,color,(u-arrival+1.18)/1.18)
    path(604,y,642,y,color,(u-arrival)/.78)
    glass(24,y-31,134,62,c,.7,11)
    label('线程'+who(i)+'   T'+i,91,y-12,c,15)
    label('a['+i+'] = '+data[i],91,y+12,W,18)
    glass(194,y-23,72,46,c,fetched?.82:.27,10)
    label(fetched?local[i]:'× 2',230,y,fetched?W:M,19)
    glass(536,y-23,68,46,color,ready?.85:.27,10)
    label(ready?value+'+1':'+ 1',570,y,ready?color:M,17)
    const dt=u-arrival-.78, show=dt>=0
    const x=708+(wrong&&show?shakeAt(dt):0)
    glass(x-66,y-31,132,62,color,show?.9:.35,11)
    label('b['+i+']',x,y-12,M,15)
    label(show?output+(wrong?'  错':'  对'):'—',x,y+11,show?color:M,20)
    label('应为 '+expected[i],708,y+50,wrong&&show?R:M,14)
    if(show)ripple(x,y,color,dt*1.6)
  }
  for(const i of seq(shared?1:2)){
    const owner=shared?(changed?last:first):i, dt=u-endWrite(owner)
    const y=slot(i), hue=changed?R:ink(owner), entered=dt>=0
    const kick=entered?4*(spring(dt*1.5)-1):0
    if(entered)glow(410,y,72,hue,.19)
    glass(336-kick,y-40-kick,148+kick*2,80+kick*2,hue,entered?.9:.32,12)
    label(shared?'tmp':'tmp   /   T'+i,410,y-18,hue,15)
    label(entered?local[owner]:'未赋值',410,y+11,entered?W:M,entered?26:15)
    if(entered)ripple(410,y,hue,dt*1.6)
  }
  if(changed){
    const age=u-endWrite(last)
    label(local[first]+' → '+local[last],410,141,R,17)
    if(age<1.1)focus(410,203,156,87,.84,R)
    alarm(age)
  }
  if(!shared) {
    rect(335,202,150,2,L,1)
    label('地址不同',410,184,C,14)
  }
  const final=shared?[local[last]+1,local[last]+1]:expected
  const message=u<endWrite(first)?'线程'+who(first)+'先算 2 × '+data[first]+'，结果准备写入 tmp。':
    u<endWrite(last)?'线程'+who(first)+'写入 '+local[first]+'，暂时还没有读回这个值。':
    u<6?shared?'线程'+who(last)+'覆盖了同一格。线程'+who(first)+'稍后将读到错误的值。':'两份私有副本各自保存结果，互不覆盖。':
    u<7.8?shared?'两个线程都读回 '+local[last]+'，再分别加一。':'两线程从各自的地址取回临时值，再加一。':
    'b = [ '+final.join(', ')+' ]     '+(shared?'一项写错':'两项都正确')
  label(message,400,357,tint,17)
  return [shared?'一次可能的交错    /    分开写 b[i]，仍然可能在 tmp 上发生数据竞争。':
    'private(tmp)    /    每一轮先赋值再使用，也可以把临时变量声明移入循环体。',tint,
    shared?'这是对一次读写交错的示意。数据竞争没有固定结果，改变先手即可看到另一种错误。':
    '每个线程各有一份 tmp，初值未指定。这里先写后读，两个线程的结果与先后次序无关。']
}
install('co_omp_scope_bug',['共享与私有对照','私有 · 甲先写','私有 · 乙先写'],0,
  '忘设 private(tmp)','改用 private(tmp)',tempScope,0)

// Critical section cost: enter, add, leave. The private plan has a barrier
// after equal-length local loops, followed by four serialized merges.
function criticalCost(k,t,pick,bad){
  const {C,Y,B,R,W,M,L,label,glass,rect,path,alarm,glow,focus,bg,ripple,clamp}=k
  const n=[32,16,32,64][pick], local=n/4, serial=n, locked=n*3, merged=local+12
  const demo=pick===0&&!bad
  const active=demo?(t<3?0:t<9?1:2):bad?1:2
  const durations=[serial,locked,merged]
  const stage=demo?[clamp(t/2.8),clamp((t-3)/5.8),clamp((t-9)/7.9)]:
    durations.map(span=>clamp((t/16.6)*locked/span))
  const elapsed=stage.map((f,i)=>f*durations[i])
  const clock=elapsed[active], viaLock=active===1, team=active>0
  const merge=active===2&&clock>=local
  const done=stage[active]===1, section=viaLock||merge
  const criticalTime=viaLock?clock:clock-local
  const index=Math.floor(criticalTime/3)
  const owner=section&&!done?index%4:-1
  const tint=active===0?B:viaLock?R:C
  const status=!team?'单核累加':viaLock?'内循环 critical':merge?'合并局部和':'线程私有累加'
  const count=i=>Math.min(n,i===0?Math.floor(elapsed[0]):
    i===1?Math.floor((elapsed[1]+1)/3):Math.max(0,Math.floor((elapsed[2]-local+1)/3))*local)
  bg(443,128,tint)
  label(status+'    /    '+n+' 项，每项 +1',24,28,W,19,'left')
  label('进锁 1   +   加法 1   +   退锁 1 拍',774,28,M,16,'right')
  for(const i of seq(4)){
    const c=!team&&i?M:owner===i?Y:section&&!done?R:C
    const x=80+i*108
    const finished=merge&&i<index
    const work=team?viaLock?Math.min(local,Math.floor((count(1)+3-i)/4)):
      Math.min(local,Math.floor(clock)):i?0:count(0)
    const state=!team&&i?'未启用':done||finished?'完成':i===owner?['进锁','加法','退锁'][Math.floor(criticalTime)%3]:
      section?'等待':'累加'
    glass(x-47,60,94,92,c,owner===i?.96:.48,11)
    label('T'+i,x,78,c,16)
    label(work,x,104,W,21)
    label(state,x,133,finished?M:c,14)
    if(owner===i){
      path(x,153,557,178,Y,(criticalTime%3)/1.5,11)
      ripple(x,105,Y,criticalTime%3-2)
    }
  }
  glass(498,68,118,83,section?tint:M,.62,12)
  label('critical',557,88,section?tint:M,16)
  label(owner<0?'空闲':'T'+owner+' 持锁',557,122,owner<0?M:Y,18)
  if(section&&!done){
    rect(555,152,3,26,Y,1)
    path(616,110,654,110,tint,(criticalTime%3)-1)
    glow(710,110,52,tint,.26)
  }
  glass(654,68,120,83,tint,.85,12)
  label('共享总和',714,89,M,15)
  label(count(active),714,122,tint,25)
  if(!section||done)label(done?'工作结束':team?'四人并行，各算各的':'单线程无需锁',241,178,tint,15)
  if(bad){alarm(t-.15);if(t<1.5)focus(557,110,125,93,.8,R)}
  label('统一时间轴   /   每格 '+local+' 拍',24,206,M,15,'left')
  label('实色为已执行   ·   轮廓为预计总用时',776,206,M,15,'right')
  const width=454, scale=width/locked
  for(const i of seq(3)){
    const y=239+i*50, c=[B,R,C][i], x=158, span=durations[i]
    label(['单核','每项加锁','局部后合并'][i],25,y,c,17,'left')
    rect(x,y-13,width,26,L,6)
    for(let j=1;j<12;j++)rect(x+width*j/12,y-12,1,24,M+'64',0)
    const length=elapsed[i]*scale
    rect(x,y-13,span*scale,26,c+'36',5)
    if(length>0)rect(x,y-12,length,24,c+'ab',4)
    if(i===2){
      for(const j of seq(5))rect(x+(local+3*j)*scale-1,y-14,2,28,Y,1)
    }
    if(i===1)for(let j=1;j<n;j++)rect(x+scale*j*3,y+5,1,6,R,0)
    label(Math.floor(elapsed[i])+' / '+span+' 拍',774,y,c,16,'right')
  }
  const text=viaLock?'每次加法都要串行通过同一把锁，'+n+' 次共 '+locked+' 拍，耗时是单核的 3 倍。':
    team?'局部 '+local+' 拍   +   4 次合并 × 3 拍   =   '+merged+' 拍。黄色刻度圈出合并阶段。':
    '单核每拍加一项，处理 '+n+' 项耗时 '+n+' 拍。'
  return [text,tint,'示意成本，忽略建队、访存和屏障时间。四核平均分工，每次只允许一个线程进入同名 critical。']
}
install('co_omp_critical_slow',['分段对照','16 项','32 项','64 项'],0,
  '在内循环每项都加锁','先局部累加再合并',criticalCost,0)
