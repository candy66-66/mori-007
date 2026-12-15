// OS 22 · A reproducible cold-read trace. Only radial motion is counted.
;(() => {
  function factory(root,k) {
    const {g,rect,label,stroke,ring,glow,glass,ripple,bg,clamp,ease,mix,C,Y,M,W,L,R,B}=k
    const blocks=root.querySelector('[data-ffs-count]')
    const display=root.querySelector('[data-ffs-value]')
    const fault=root.querySelector('[data-ffs-full]')
    const length=()=>3*(2+Number(blocks.value))
    let full,entry
    function sync(){
      display.value=blocks.value+' 块'
      fault.setAttribute('aria-pressed',String(full))
      fault.textContent=full?'恢复组内空闲块':'耗尽本组空闲块'
    }
    function reset(t=0){blocks.value=4;entry=t;full=false;sync()}
    function bind(cue){
      blocks.oninput=()=>{sync();cue(0)}
      fault.onclick=()=>{full=!full;sync();cue(0)}
      root.querySelector('[data-ffs-sum]').onclick=()=>cue(length(),false)
    }
    function line(x,y,X,Z,color,w=1){
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Z);stroke(color,w)
    }
    // Cylinder zero is near the outer rim. The head follows the same
    // interpolated radial coordinate as the cursor on the unrolled map.
    function platter(x,y,radius,t,c,less) {
      g.save();g.translate(x,y)
      const metallic=g.createRadialGradient(0,0,7,0,0,67)
      metallic.addColorStop(0,'#526882');metallic.addColorStop(.35,'#172c44')
      metallic.addColorStop(.85,'#30485e');metallic.addColorStop(1,'#0d1927')
      g.beginPath();g.arc(0,0,67,0,Math.PI*2);g.fillStyle=metallic;g.fill();stroke(M+'83',1)
      for(let j=0;j<16;j++)ring(0,0,61-2.8*j,j%4?M+'42':M+'83',1)
      g.save()
      if(!less)g.rotate(t*2.4)
      for(let j=0;j<12;j++){
        g.rotate(Math.PI/6)
        line(16,0,62,0,'#d7edff2e')
        if(j%3===1){
          g.beginPath();g.arc(0,0,40,0,.16);stroke('#ffffff17',44)
        }
      }
      g.restore()
      ring(0,0,10,'#091626',10);ring(0,0,7,M,2)
      const r=61-2.8*radius
      ring(0,0,r,c,2.2)
      line(79,49,r,0,'#020b17',11);line(79,49,r,0,'#a0b2c6',7)
      ring(79,49,6,M,4)
      glow(r,0,17,c,.8);rect(r-5,-4,10,8,W,2)
      g.restore()
    }
    function draw(t,lab,less){
      const n=lab?+blocks.value:4,bad=lab&&full
      const idx=Math.min(n+1,Math.floor(t/3)),u=t-idx*3
      const titles=['父目录块','文件 inode',...Array.from({length:n},(_,j)=>'数据 '+(j+1))]
      const p=ease((u-.12)/1.7)
      bg(180+430*clamp(t/(3*(n+2))),212,bad?R:C)
      label('冷读   /   '+titles[idx],22,26,W,20,'left')
      label('每组 4 柱面    ·    '+(idx+1)+' / '+(n+2)+' 次访问',775,26,M,17,'right')
      function row(y,seq,lower){
        const color=lower?(bad?R:C):Y
        const name=lower?(bad?'FFS   ·   组内无空块':'FFS   ·   组内优先'):'集中 inode   ·   离散数据'
        const target=seq[idx],from=seq[Math.max(0,idx-1)],head=mix(from,target,p)
        let total=0,seeks=0
        for(let j=1;j<=idx;j++){
          const d=Math.abs(seq[j]-seq[j-1])
          total+=d*(j===idx?p:1)
          if(d&&(j<idx||p===1))seeks++
        }
        glass(16,y-78,768,156,color,.62,15)
        platter(96,y,head,t,color,less)
        label(name,193,y-55,color,17,'left')
        label('换道 '+seeks+' 次    ·    移动 '+Math.round(total)+' 柱面',761,y-55,W,17,'right')
        const x=j=>214+35*j
        for(let j=0;j<4;j++){
          const xx=x(j*4)-18
          const group=lower&&j===2?bad?R:C:M
          rect(xx,y-32,137,61,group+(lower&&j===2?'1e':'0e'),6);stroke(group+'66')
          for(let h=0;h<4;h++){
            const number=j*4+h,xx=x(number)
            const here=number===target
            rect(xx-14,y-24,28,26,here?color:L,4)
            label(String(number),xx,y-10,here?'#06101f':M,15)
          }
          label(lower&&j===2&&bad?'G2 · 已满':'G'+j,xx+68,y+16,group,14)
        }
        const xx=x(head)
        if(idx&&from!==target){
          line(x(from),y+5,xx,y+5,color,2.5)
          glow(xx,y+5,21,color,.45)
        }
        rect(xx-2,y-33,4,9,W,1)
        ripple(x(target),y-11,color,(u-1.82)/1.12)
        const route=seq.slice(0,idx+1).join(' → ')
        label(route,194,y+53,W,16,'left')
        label(!idx?'起点':target===from?'同柱面':p<1?'寻道中':'已定位',762,y+53,color,16,'right')
        return Math.round(total)
      }
      const a=row(129,[9,0,13,3,14,6,15,4],false)
      const b=row(299,bad?[9,8,14,4,15,5,13,2]:[9,8,10,10,11,11,11,11],true)
      if(bad&&t>=6)k.alarm(t-6)
      const final=idx===n+1&&p===1
      const msg=bad?'本组无空块，示例中数据分散到其他组。元数据仍可留在原组。':
        final?'同一读取顺序，累计移动 '+a+' 对 '+b+' 个柱面。这里只比较寻道距离。':
        '盘面从外向内编号。观察磁头跨了几条轨道，再看组内的相邻数据。'
      label(msg,400,408,bad?R:C,17)
      return msg+' 每镜等长，起始磁头在父目录块。未模拟缓存、旋转等待、传输时间与请求重排。'
    }
    reset()
    return {draw,reset,bind,take:reset,start:()=>entry,duration:length,
      marks:()=>Array.from({length:length()/3+1},(_,i)=>i*3)}
  }
  factory.controls=()=>'<label>读取数据 <input type="range" min="2" max="6" step="1" data-ffs-count><output data-ffs-value></output></label>'+
    '<button type="button" data-ffs-sum>跳至结算</button>'+
    '<button type="button" class="nFault" data-ffs-full>耗尽本组空闲块</button>'
  NightLab.register('os_ffs_locality',factory)
})()


// OS 22 · Show logical order and allocation order together. The four-slot record is schematic.
;(()=>{
 const scattered=[40,51,43,56,45,53,41,58]
 function mft(root,k){
  const q=s=>root.querySelector(s),buttons=[...root.querySelectorAll('[data-mft]')],slider=q('[data-vcn]'),out=q('[data-vcn-label]'),cv=q('canvas')
  const {bg,label,rect,glass,path,clamp,ease,ripple,alarm,C,B,W,Y,M,R,L}=k
  let mode,entry,target
  function sync(){
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)))
   buttons[2].textContent=mode===2?'恢复连续布局':'制造碎片'
   slider.value=target;slider.disabled=mode===0
   out.textContent=mode===0?'驻留':String(target)
  }
  function reset(){mode=0;entry=0;target=5;sync()}
  function take(t){mode=Math.min(2,Math.floor(t/6));entry=t-6*mode;target=5;sync()}
  function bind(cue){
   buttons.forEach((b,i)=>b.onclick=()=>{mode=i===2&&mode===2?1:i;sync();cue(0)})
   slider.oninput=()=>{target=+slider.value;sync();cue(3.1,false)}
  }
  function draw(t,lab,less){
   const view=lab?mode:Math.min(2,Math.floor(t/6)),v=lab?t:t-view*6,sel=lab?target:5
   const resident=view===0,broken=view===2,accent=resident?C:broken?R:Y
   const seq=broken?scattered:Array.from({length:8},(_,i)=>40+i)
   const x=i=>410+47*(i%8),y=i=>138+46*Math.floor(i/8)
   bg(105+545*ease(v/5),180,accent)
   label('NTFS   /   '+['驻留属性','连续区间','碎片化'][view],24,30,W,20,'left')
   label(resident?'256 B   ·   记录内':'32 KiB   ·   8 × 4 KiB',773,30,accent,19,'right')
   rect(24,55,752,1,L,0)
   glass(23,76,301,287,accent,.72)
   label('MFT   #42',43,101,W,18,'left')
   label('示例 1 KiB',303,101,M,16,'right')
   rect(40,123,267,37,'#213653',6)
   label('记录头 · 文件名 · 其他属性',174,142,B,16)
   const progress=ease((v-.2)/1.5)
   rect(40,123,267*progress,2,B,1)
   label('$DATA',43,185,W,17,'left')
   label(resident?'驻留':'非驻留',303,185,accent,17,'right')
   let message
   if(resident){
    rect(40,207,267,132,'#0a1828',9)
    for(let j=0;j<32;j++){
     const px=53+j%8*31,py=220+Math.floor(j/8)*20,p=clamp((v-1.35-j*.035)*2)
     rect(px,py,26,15,L,3)
     if(p>0)rect(px,py,26*ease(p),15,C,3)
    }
    label('256 B  ·  文件内容',174,318,C,17)
    const flow=(v-2.85)/1.35
    path(308,260,486,172,C,flow,-24)
    glass(486,115,268,112,C,.7)
    label('应用缓冲区',620,140,W,18)
    for(let j=0;j<16;j++){
     const p=clamp((flow-.5-j*.034)*4),px=508+(j%8)*29
     rect(px,163+23*Math.floor(j/8),24,17,p>.1?C:L,4)
    }
    if(flow>1)ripple(486,172,C,flow-1)
    label('额外读取数据簇',619,278,M,18)
    label('0 次',619,321,C,32)
    message='假设 MFT 记录已经读到内存，正文就在记录里。'
   }else{
    const mapped=seq[sel],which=mapped-40
    if(broken){
     label('区间表 · 每格一簇',172,214,R,15)
     for(let j=0;j<8;j++){
      const px=45+65*(j%4),py=229+Math.floor(j/4)*74
      rect(px,py,60,31,j===sel?Y:L,5)
      label(j+'→'+seq[j],px+30,py+16,j===sel?'#102038':W,15)
     }
     label('↓  扩展记录  #81',177,281,R,16)
     alarm(v);ripple(172,281,R,(v-1.4)/.7)
    }else{
     glass(41,212,266,64,Y,.67,8)
     label('卷簇起点 40   /   长 8 簇',174,244,Y,18)
     label('一段覆盖逻辑簇 0～7',174,312,M,16)
    }
    const read=clamp((v-3.28)/2.48)*7,tip=Math.floor(read)
    const from=broken&&sel>=4?318:244
    path(309,from,x(which),y(which),Y,(v-.95)/1.68,-52)
    label('卷簇号  /  物理布局示意',572,88,W,17)
    for(let j=0;j<24;j++){
     const pos=seq.indexOf(j+40),lit=pos>=0&&v>.5+pos*.11,passed=v>=3.28&&pos>=0&&pos<=tip
     const c=j===which?Y:passed?C:lit?(broken?R:B):L
     rect(x(j)-20,y(j)-17,41,34,c,6)
     label(j+40,x(j),y(j),lit||j===which?'#091526':M,16)
    }
    if(v>=3.28){
     for(let j=0;j<7;j++){
      const a=seq[j]-40,b=seq[j+1]-40
      if(read>j)path(x(a),y(a)+16,x(b),y(b)+16,broken?R:C,read-j,-10)
     }
    }
    label(broken?'VCN '+sel+'  →  LCN '+mapped:'LCN  =  40 + '+sel+'  =  '+mapped,574,282,Y,19)
    for(let j=0;j<8;j++){
     const loaded=v>=3.28&&j<=tip
     rect(x(j)-20,304,41,33,loaded?C:L,5)
     label(j,x(j),321,loaded?'#0a1728':M,16)
    }
    label('应用读取顺序  /  逻辑簇号',574,355,M,15)
    message=broken?'8 段映射，7 处跳转。示例每条记录只画 4 段，实际容量可变。':'一个区间描述八个连续数据簇。读盘请求次数还取决于缓存和合并。'
   }
   rect(23,383,754,42,'#132338',9)
   label(message,400,404,accent,17)
   const info=resident?message:'逻辑簇 '+sel+' 对应卷簇 '+seq[sel]+'。'+message
   if(cv.getAttribute('aria-label')!==info)cv.setAttribute('aria-label',info)
   return info
  }
  reset()
  return {draw,bind,reset,take,duration:()=>6,marks:()=>[0,1,2,3,4,5,6],start:()=>entry}
 }
 mft.controls=()=>'<button type="button" data-mft="small">小文件 · 256 B</button><button type="button" data-mft="large">大文件 · 32 KiB</button><label>逻辑簇<input type="range" min="0" max="7" value="5" data-vcn><output data-vcn-label></output></label><button type="button" data-mft="fault" class="nFault" aria-pressed="false">制造碎片</button>'
 NightLab.register('os_ntfs_mft',mft)
})()

// OS 23 · Both demand reads and speculative fills update recency.
;(() => {
  function simulate(seq,enabled,capacity){
    let q=[],hits=0,io=0,waste=0
    function insert(id,spec){
      const before=q,hit=q.some(v=>v.id===id)
      if(!(spec&&hit)){
        q=[{id,spec},...q.filter(v=>v.id!==id)]
        hits+=Number(hit&&!spec)
        io+=Number(!hit)
      }
      const victim=q.length>capacity?q.pop():null
      if(victim?.spec)waste++
      return {before,q,id,spec,hit,victim,hits,io,waste}
    }
    return seq.map(id=>{
      const demand=insert(id,false)
      const read=enabled?insert(id+1,true):null
      return {demand,read}
    })
  }
  function scene(root,k){
    const {bg,g,glass,glow,label,rect,path,ripple,stroke,ease,mix,C,Y,R,M,W,L,B}=k
    const q=s=>root.querySelector(s),pre=q('[data-prefetch]'),fault=q('[data-pollute]')
    const size=q('[data-cache-slots]')
    let enabled,bad,entry
    function sync(){
      pre.setAttribute('aria-pressed',String(enabled));pre.textContent=enabled?'关闭预读':'开启预读'
      fault.setAttribute('aria-pressed',String(bad));fault.textContent=bad?'恢复顺序读取':'随机跳读 · 制造缓存污染'
      q('[data-cache-count]').value=size.value+' 块'
    }
    function reset(t=0){enabled=true;bad=false;entry=t;size.value=4;sync()}
    function bind(cue){
      pre.onclick=()=>{enabled=!enabled;sync();cue(0)}
      fault.onclick=()=>{bad=!bad;sync();cue(0)}
      size.oninput=()=>{sync();cue(0)}
      q('[data-cache-end]').onclick=()=>cue(18,false)
    }
    function draw(t,lab,less){
      const rand=lab&&bad, ahead=!lab||enabled, cap=lab?+size.value:4
      const seq=rand?[1,8,15,1,8,15]:[1,2,3,4,5,6]
      const steps=simulate(seq,ahead,cap), i=Math.min(5,Math.floor(t/3)),u=t-i*3
      const {demand,read}=steps[i],spec=ahead&&u>=1.45
      const move=spec?read:demand, f=(u-(spec?1.45:.08))/1.03,p=ease(f)
      const x=j=>147+505*(j+.5)/cap
      const prev=steps[i-1], old=spec?demand:(prev?.read||prev?.demand)
      const stats=p===1?move:old, count=i+Number(spec||p===1)
      const color=spec?B:demand.hit?C:Y
      bg(100+580*i/5,170,color)
      label('LRU   /   '+(rand?'热点跳读':'顺序流'),25,27,W,19,'left')
      label('需求序列',311,27,M,16,'right')
      seq.forEach((id,j)=>{
        const left=330+j*75,active=i===j,c=active?W:j<i?steps[j].demand.hit?C:Y:M
        rect(left,12,66,32,active?'#254462':L,8)
        label(id,left+33,28,c,18)
        if(active)rect(left+7,44,52*u/3,2,C,1)
      })
      glass(22,63,756,69,color,.57)
      label('read('+seq[i]+')',42,98,W,21,'left')
      label(demand.hit?'命中缓存':'未命中',245,98,demand.hit?C:Y,19)
      label(spec?'预读 '+read.id:!ahead?'按需读取':'随后预读 '+read.id,438,98,spec?B:M,18)
      label('设备读入 '+(stats?.io||0)+' 块',755,98,M,17,'right')
      label('最近使用',42,218,C,17,'left')
      label('最久未用',755,218,move.victim?R:M,17,'right')
      for(let j=0;j<cap;j++)rect(x(j)-34,183,68,70,'#16263a',11)
      function tile(v,a,y,fade=1){
        const c=v.spec?B:C
        g.save();g.globalAlpha=fade
        rect(a-33,y-34,66,68,'#102138',10);stroke(c,1.6)
        label(v.id,a,y-9,c,23);label(v.spec?'预读':'使用',a,y+17,W,14)
        g.restore()
      }
      for(const [j,v] of move.before.entries()){
        const dest=move.q.findIndex(item=>item.id===v.id)
        if(dest<0){
          if(p<1)tile(v,x(j)+p*58,218+p*62,1-p)
          if(!less)glow(x(j),218,50,R,Math.sin(p*Math.PI)*.55)
          continue
        }
        if(v.id===move.id&&!move.spec)continue
        tile(v,mix(x(j),x(dest),p),218)
      }
      if(!move.hit){
        path(697,132,x(0),182,color,f,-14)
        if(p>0)tile(move.q[0],mix(697,x(0),p),mix(143,218,p),p)
      }else if(!move.spec){
        const a=x(move.before.findIndex(v=>v.id===move.id))
        tile(move.q[0],mix(a,x(0),p),218-46*Math.sin(p*Math.PI))
      }
      ripple(x(0),218,color,(f-1)*3)
      const victim=move.victim
      const status=victim?'淘汰 '+victim.id+(victim.spec?'  ·  预读后从未命中':'  ·  位于队尾'):
        move.hit?'移至队首，无需设备读取':'使用空闲槽位'
      label(status,400,282,victim?R:M,17)
      const hits=stats?.hits||0,wasted=stats?.waste||0
      glass(22,308,756,59,C,.42)
      label('命中 '+hits+' / '+count,42,338,C,18,'left')
      rect(196,333,159,10,L,4)
      if(count)rect(196,333,159*hits/count,10,C,4)
      label(count?Math.round(100*hits/count)+'%':'—',410,338,W,19)
      label('未使用即淘汰的预读块  '+wasted,754,338,wasted?R:B,16,'right')
      const msg=!ahead?'只按需加载。观察热点能否留到下一次访问。':
        rand?'请求在三个热点间跳转。多读的相邻块也会更新队列，可能挤走热点。':
        '蓝色是尚未使用的预读块。命中率只统计应用发出的读取请求。'
      label(msg,400,404,rand&&ahead?Y:M,17)
      const ref=simulate(seq,!ahead,cap).at(-1)
      return msg+' 同样六次请求，'+(ahead?'关闭':'开启')+'预读时命中 '+ref.demand.hits+' 次，读入 '+(ref.read||ref.demand).io+' 块。'
    }
    reset()
    return {draw,reset,bind,take:reset,start:()=>entry,duration:()=>18,
      marks:()=>[0,...Array.from({length:6},(_,i)=>[3*i+1.2,3*i+2.6]).flat(),18]}
  }
  scene.controls=()=>'<button type="button" data-prefetch>关闭预读</button>'+
    '<label>缓存容量 <input type="range" min="2" max="6" step="1" data-cache-slots><output data-cache-count></output></label>'+
    '<button type="button" data-cache-end>跳至结算</button>'+
    '<button type="button" class="nFault" data-pollute>随机跳读 · 制造缓存污染</button>'
  NightLab.register('os_readahead_lru',scene)
})()



// OS 23 · A published tree is selectable only after its commit record becomes durable.
;(()=>{
 function cow(root,k){
  const {bg,glass,label,rect,path,alarm,ripple,glow,ease,clamp,shakeAt,C,B,Y,W,L,M,R}=k
  const cv=root.querySelector('canvas'),buttons=[...root.querySelectorAll('[data-cow]')]
  let fault,snapshot,entry
  function sync(){
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===3?snapshot:i===fault)))
  }
  function reset(){fault=0;snapshot=false;entry=0;sync()}
  function bind(cue,now){
   buttons.forEach((b,i)=>b.onclick=()=>{
    if(i===3){snapshot=!snapshot;sync();cue(now(),false);return}
    fault=i;snapshot=false;sync();cue([0,11.4,14.3][i])
   })
  }
  function draw(t,lab,less){
   const fail=lab?fault:0,cut=[Infinity,12.3,15.15][fail]
   const age=t-cut,down=age>=0&&age<.85,reboot=age>=.85
   const u=Math.min(t,cut),published=u>=14.1,old=lab&&snapshot
   const fresh=published&&!old,shared='#88e0b9',tone=down?R:fresh?Y:C
   bg(140+510*ease(u/14.1),205,tone)
   label('ZFS  /  写时复制',24,27,W,20,'left')
   label(down?'断电  ·  中断写入':old?'查看保留的快照':reboot?'重启  ·  选择有效版本':published?'已发布新版本':'更新一块数据',776,27,tone,17,'right')
   rect(24,49,752,1,L,1)
   const nodes={
    v:[145,84,'有效记录  41',0],r:[145,151,'旧根 R',0],p:[132,225,'索引 P',0],b:[90,313,'B',0],
    a:[400,313,'A  ·  共享',0],q:[400,152,'共享子树 Q',0],c:[337,224,'C',0],d:[463,224,'D',0],
    n:[705,313,'B′',3],i:[668,225,'索引 P′',6],h:[655,151,'新根 R′',9],w:[655,84,'有效记录  42',12.6]
   }
   function branch(a,b,col,progress=-1,arc=0){
    const [x,y]=nodes[a],[X,Z]=nodes[b]
    path(x,y,X,Z,col,progress,arc)
   }
   const stable=fresh?M:C,newer=fresh?Y:reboot||old?M:B
   branch('v','r',stable,u/.78)
   branch('r','p',stable,(u-.78)/.85)
   branch('p','b',stable,(u-1.63)/.85)
   branch('p','a',stable)
   branch('r','q',stable,-1,-26)
   branch('q','c',shared);branch('q','d',shared)
   if(u>=6.5){branch('i','a',newer,(u-6.5)/1.3);branch('i','n',newer,(u-6.5)/1.3)}
   if(u>=9.5){branch('h','q',newer,(u-9.5)/1.3,-26);branch('h','i',newer,(u-9.5)/1.3)}
   if(u>=12.6)branch('w','h',newer,(u-12.6)/1.5)
   if(t>=15&&!down){
    const route=fresh?['w','h','i','n']:['v','r','p','b']
    for(let i=0;i<3;i++)branch(route[i],route[i+1],tone,(t-15-i*.8)/.8)
   }
   for(const [id,[x,y,title,birth]] of Object.entries(nodes)){
    const ready=birth===0||u+1e-7>=birth+1.5,writing=!ready&&u>=birth
    const col=birth?newer:'aqcd'.includes(id)?shared:stable
    const width=['v','w'].includes(id)?196:['q','a'].includes(id)?139:['b','n','c','d'].includes(id)?77:119
    const chosen=id===(fresh?'w':'v')
    if(chosen)glow(x,y,92,tone,.31)
    glass(x-width/2,y-20,width,40,ready||writing?col:L,chosen?1:ready?.7:.25,9)
    const text=ready?title:writing?'写入中':id==='w'?'尚未发布':'空闲'
    label(text,x,y,ready||writing?col:M,17)
    if(writing)rect(x-width/2+3,y+16,(width-6)*clamp((u-birth)/1.5),3,col,2)
    if(birth>0)ripple(x,y,col,(u-birth-1.5)/.8)
   }
   label('41  →  R  →  P  →  B',165,360,stable,16)
   label(published?'42  →  R′  →  P′  →  B′':'新路径尚不可选',636,360,newer,16)
   let info=old?'保留快照 41，旧根仍能读到 B。':reboot?published?'断电发生在发布后，恢复到 42，读到 B′。':'断电发生在发布前，恢复到 41，读到 B。':u<3?'先保留版本 41，任何新写入都不覆盖原路径。':u<6?'把更新写到 B′，旧记录仍指向 B。':u<9?'复制 P 得到 P′，只替换发生变化的那条边。':u<12.6?'复制根并复用 Q，等待发布新记录。':!published?'先确认依赖块落盘，再写入新的版本记录。':'版本 42 已经有效。最新根能找到 B′，其他子树仍然共享。'
   if(down){
    alarm(age);rect(0,50,800,326,'#060b15ce',0)
    label('断电',400+shakeAt(age),208,R,40)
    info='停止写入，重启后只检查完整有效的版本记录。'
   }
   rect(24,382,752,44,'#10243a',9);label(info,400,404,tone,17)
   if(cv.getAttribute('aria-label')!==info)cv.setAttribute('aria-label',info)
   return info+' 此处只演示事务组的根提交，省略同步写日志回放。'
  }
  reset()
  return {draw,bind,reset,take:t=>{reset();entry=t},start:()=>entry,duration:()=>18,marks:()=>[0,3,4.5,6,7.5,9,10.5,12.3,13.2,14.1,15.15,16.1,18]}
 }
 cow.controls=()=>['正常提交','发布前断电','发布后断电','查看旧快照'].map((s,i)=>'<button type="button" data-cow="'+i+'" aria-pressed="false"'+(i===1||i===2?' class="nFault"':'')+'>'+s+'</button>').join('')
 NightLab.register('os_zfs_cow_tree',cow)
})()

// OS 24 · Two-account invariant and one independent snapshot query.
;(() => {
  const modes=['正常事务','提交前断电','直接扣款后断电','取消隔离，允许脏读']
  function bank(root,k){
    const {bg,glass,label,stroke,rect,path,glow,ring,ripple,alarm,clamp,ease,C,Y,R,B,M,W,L}=k
    const amount=root.querySelector('[data-transfer]')
    const buttons=modes.map((_,i)=>root.querySelector('[data-tx="'+i+'"]'))
    let mode,entry
    function sync(){
      root.querySelector('[data-sum]').value=amount.value
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===i)))
    }
    function reset(t=0){mode=0;entry=t;amount.value=100;sync()}
    function bind(cue){
      amount.oninput=()=>{sync();cue(0)}
      buttons.forEach((b,i)=>b.onclick=()=>{mode=i;sync();cue(0)})
    }
    function draw(t,lab,less){
      const m=lab?mode:0, n=lab?+amount.value:100
      const early=m===1||m===2, torn=m===2, dirty=m===3
      const crash=early?5.4:15, off=t>=crash&&t<crash+1.25
      const recovered=t>=crash+1.25, debit=t>=3&&(!early||!recovered||torn)
      const credit=!early&&t>=9,commit=!early&&t>=12.6
      const a=600-(debit?n:0),b=400+(credit?n:0)
      const stableA=commit||torn&&debit?600-n:600,stableB=commit?400+n:400
      // Keep T2's observation at the time it ran; a later commit cannot
      // retroactively fix an inconsistent answer already given to a reader.
      const queried=!early&&t>=6.6, unsafe=dirty&&queried||torn&&debit
      const tint=off||unsafe?R:commit?C:Y
      bg(188+425*ease((t-3)/6),164,tint)
      label('T1   /   A → B   '+n,23,27,W,21,'left')
      label(off?'电源中断':recovered?'恢复完成':modes[m],777,27,tint,17,'right')
      glass(20,52,760,170,off?R:M,.63)
      label(torn?'逐户直写':'T1 工作区',39,77,torn?R:Y,17,'left')
      label(off?'不可访问':commit?'已提交':recovered? torn?'缺少回滚信息':'未提交版本已丢弃':
        credit?'余额核对通过':debit?'仅完成扣款':'BEGIN',758,77,tint,17,'right')
      for(let j=0;j<2;j++){
        const x=j?637:163, col=j?Y:C, v=j?b:a
        glass(x-120,100,240,99,col,.77,11)
        label(j?'B   /   Bob':'A   /   Alice',x,123,col,17)
        label(off?'—':v,x,162,W,31)
        rect(x-100,186,200,4,L,2)
        if(!off)rect(x-100,186,v/5,4,col,2)
      }
      if(!early&&t>=3&&t<9){
        const p=clamp((t-3)/6)
        path(284,142,515,142,Y,p,-18)
        glow(284+231*ease(p),142,31,Y,.34)
      }
      label(off?'断电':debit&&!credit?'− '+n:'合计 '+(a+b),400,171,debit&&!credit?Y:W,18)
      if(!early)ripple(636,156,Y,(t-9)/1.1)
      const current=torn?'持久余额':'已提交版本'
      glass(20,238,365,118,torn&&debit?R:C,.69)
      label(current,39,263,C,17,'left')
      label(off?'离线':recovered?'重启后':commit?'COMMIT':torn?'无事务':'原值',364,263,tint,16,'right')
      label(off?'—':stableA+' + '+stableB+' = '+(stableA+stableB),202,309,torn&&debit?R:W,23)
      if(commit)ripple(202,308,C,(t-12.6)/1.05)
      if(!early&&t>=10.5){
        rect(40,340,320,4,L,2)
        rect(40,340,320*clamp((t-10.5)/2.1),4,C,2)
      }
      const queryColor=dirty&&queried?R:B
      glass(412,238,368,118,queryColor,.65)
      label('T2   /   查询结果留档',431,263,queryColor,17,'left')
      label(early?'未执行':queried?dirty?'脏读':'快照':'等待查询',759,263,queryColor,16,'right')
      label(queried?(dirty?600-n:600)+' + 400 = '+(dirty?1000-n:1000):'—',596,309,dirty&&queried?R:W,23)
      if(!early&&t>=5.8&&t<7.5){
        if(dirty)path(399,197,574,238,R,(t-5.8)/.8)
        else path(385,303,412,303,B,(t-5.8)/.8)
      }
      if(t>=crash&&t<crash+1.1)alarm(t-crash)
      const msg=off?'重启时检查持久化记录，内存中的临时修改已经丢失。':
        early&&recovered?torn?'缺少原子性保护。只扣不加，重启后余额合计仍少了 '+n+'。':
          '恢复时未找到提交标记，丢弃未提交事务，两个账户都保留原值。':
        dirty&&queried?'T2 已读到中间状态。即使 T1 最终提交，先前的错误报表也不会自动改正。':
        recovered?'持久化提交记录还在，恢复后保留两项更新。':
        commit?'确认已持久化，两个账户的新版本一起对外可见。':
        credit?'两边更新完成。校验总额后持久化更新记录和提交标记。':
        queried?'同一份已提交快照中，T2 查到的两户余额之和仍是 1000。':
        debit?torn?'直接把扣款写到持久介质，尚未给 B 入账。':'扣款仍在事务内部，对外保留上一个已提交版本。':
        '检查初始条件。两户总额为 1000，余额均非负。'
      label(msg,400,386,tint,16)
      const stages=['开始','扣款',early?'重启':'并发查询',early?'恢复检查':'入账',early?'核对余额':'提交',early?'恢复结果':'断电恢复']
      stages.forEach((s,j)=>{
        const x=80+j*128, lit=t>=j*3
        rect(x-58,409,116,3,lit?tint:L,1)
        label(s,x,426,lit?W:M,14)
      })
      return msg
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>18,
      marks:()=>[0,3,4.5,5.5,6.8,9,10.5,12.6,15,16.4,18]}
  }
  bank.controls=()=>'<label>转账额 <input type="range" min="25" max="400" step="25" data-transfer><output data-sum></output></label>'+
    modes.map((s,i)=>'<button type="button" data-tx="'+i+'"'+(i?' class="nFault"':'')+'>'+s+'</button>').join('')
  NightLab.register('os_acid_bank',bank)
})()



// OS 24 · Count the IP datagram only. No link framing, padding or TCP/IP options.
;(()=>{
 function hourglass(root,k){
  const keys=[...root.querySelectorAll('[data-hour]')],bar=root.querySelector('[data-bytes]'),out=root.querySelector('[data-length]'),cv=root.querySelector('canvas')
  const {label,rect,glass,path,bg,ease,glow,ripple,alarm,g,stroke,B,C,Y,R,L,M,W}=k
  const apps=['SMTP','HTTP','DNS','NTP'],links=['以太网','Wi-Fi','蜂窝网']
  const ax=[64,180,296,412],tx=[122,354],lx=[80,238,396]
  let selected,link,bytes,bad,entry
  function sync(){
   keys.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===7?bad:i<4?i===selected:i-4===link)))
   keys[7].textContent=bad?'恢复 IP 适配':'断开所选链路的 IP 适配'
   bar.value=bytes;out.textContent=bytes+' B'
  }
  function reset(){selected=1;link=1;bytes=800;bad=false;entry=0;sync()}
  function take(t){reset();entry=t<3?0:t>=15?(t-15)*2:(t-3)%6;bytes=t>=12?32:800;link=t>=15?2:1;sync()}
  function bind(cue,now){
   keys.forEach((b,i)=>b.onclick=()=>{
    if(i===7)bad=!bad
    else if(i<4)selected=i
    else link=i-4
    sync();cue(0)
   })
   bar.oninput=()=>{bytes=+bar.value;sync();cue(now(),false)}
  }
  function draw(t,lab,less){
   const mesh=!lab&&t<3,a=lab?selected:1,d=lab?link:t>=15?2:1,n=lab?bytes:t>=12?32:800
   const udp=+(a>=2),transport=udp?'UDP':'TCP',ts=udp?8:20,h=ts+20,total=n+h,rate=(100*h/total).toFixed(1)
   const fault=lab&&bad,step=mesh?0:lab?t:t>=15?(t-15)*2:(t-3)%6,c=fault?R:C
   bg(238,207,c)
   label(mesh?'逐对适配  /  4 × 3':'互联网沙漏  /  IP',24,30,W,20,'left')
   label(mesh?'12 种组合':apps[a]+'  →  '+links[d],772,30,mesh?Y:c,18,'right')
   rect(24,54,752,1,L,0)
   function box(x,y,s,color,w,hot){
    if(hot)glow(x,y,w*.59,color,.27)
    glass(x-w/2,y-20,w,40,color,hot?.97:.45,11)
    label(s,x,y,hot?color:W,17)
   }
   if(mesh){
    for(let i=0;i<12;i++)path(ax[Math.floor(i/3)],97,lx[i%3],336,Y,(t-i*.14)/1.15)
   }else{
    for(let j=0;j<4;j++)path(ax[j],97,tx[Math.floor(j/2)],170,j===a?Y:M,j===a?step/1.15:-1)
    for(let j=0;j<2;j++)path(tx[j],170,238,245,j===udp?C:M,j===udp?(step-1.15)/1.3:-1)
    for(let j=0;j<3;j++){
     const x=lx[j]
     if(j===d&&fault){
      const z=(step-2.45)/1.1
      path(238,245,(x+238)/2,290,R,z)
      label('×',(x+238)/2,290,R,29);ripple((x+238)/2,290,R,z-1);alarm(step-3.55)
     }else path(238,245,x,336,j===d?C:M,j===d?(step-2.45)/2.2:-1)
    }
    tx.forEach((x,i)=>box(x,170,i?'UDP':'TCP',i===udp?Y:M,107,i===udp))
    box(238,245,'IP',C,91,true)
   }
   ax.forEach((x,i)=>box(x,97,apps[i],Y,96,mesh||i===a))
   lx.forEach((x,i)=>box(x,336,links[i],i===d?c:M,112,mesh||i===d))
   glass(481,72,296,293,c,.49)
   if(mesh){
    label('应用 × 网络',628,115,Y,20)
    for(let i=0;i<12;i++){
     const lit=t>=i*.14
     rect(550+i%3*57,151+Math.floor(i/3)*35,44,23,lit?Y:L,5)
    }
    label('每格一组配对',628,319,W,17)
   }else{
    label('IPv4 数据报',505,104,W,18,'left')
    label(total+' B',754,104,C,18,'right')
    const drawBar=(s,amount,color,j,show)=>{
     const y=147+j*41
     label(s,505,y,show?color:M,16,'left');label(amount+' B',754,y,show?color:M,16,'right')
     rect(505,y+13,249,4,L,2);if(show)rect(505,y+13,249*amount/total,4,color,2)
    }
    const u=lab?step:t<9?step:t-9
    drawBar('应用载荷',n,B,0,true)
    drawBar(transport+' 首部',ts,Y,1,u>=.8)
    drawBar('IPv4 首部',20,C,2,u>=1.9)
    rect(505,271,249,20,B,4)
    rect(505,271,249*h/total,20,Y,4)
    rect(505,271,249*20/total,20,C,4)
    label('首部占比  '+rate+'%',628,327,W,20)
   }
   const msg=mesh?'每种应用分别适配三类网络，增加一种网络就要多接四条线。':fault?links[d]+' 缺少 IP 适配，其他链路仍可用。':t>=12||lab?'首部共 '+h+' B，约占 IPv4 数据报的 '+rate+'%，未计链路封装。':'不同网络共享 IP 接口，图中每种应用只展示一种传输选择。'
   label(msg,400,404,fault?R:W,17)
   if(cv.getAttribute('aria-label')!==msg)cv.setAttribute('aria-label',msg)
   return msg+' 示例假设无选项、不分片，HTTP 采用 TCP，DNS 采用 UDP。'
  }
  reset()
  return {draw,bind,reset,take,start:()=>entry,duration:()=>6,marks:()=>[0,.8,1.9,2.45,3.55,4.65,6]}
 }
 hourglass.controls=()=>['SMTP','HTTP','DNS','NTP','以太网','Wi-Fi','蜂窝网','断开所选链路的 IP 适配'].map((s,i)=>'<button type="button" data-hour="'+i+'"'+(i===7?' class="nFault"':'')+'>'+s+'</button>').join('')+'<label>载荷<input type="range" min="32" max="1440" step="16" data-bytes><output data-length></output></label>'
 NightLab.register('os_ip_hourglass',hourglass)
})()

// OS 25 · Two distinct channel models. The oral-message example has
// reliable synchronous links, a known immediate sender, and no signatures.
;(() => {
  const names=['追加一层确认','丢掉最后一条消息','提议者发出矛盾值','接收者 C 谎报','跳过转述']
  function generals(root,k){
    const {bg,glass,label,rect,stroke,ring,path,glow,chip,ripple,ease,mix,C,Y,R,W,M,L,B}=k
    const buttons=names.map((_,i)=>root.querySelector('[data-agree="'+i+'"]'))
    let model,layers,drop,entry
    function sync(){
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0?model===0:i===1?!model&&drop:model===i)))
      buttons[1].textContent=!model&&drop?'恢复末条消息':'丢掉最后一条消息'
      buttons[0].textContent=model?'返回两端确认':layers===6?'回到一层确认':'追加一层确认'
    }
    function reset(t=0){layers=3;model=t>=9?2:0;entry=t>=9?t-9:t;drop=false;sync()}
    function bind(cue){
      buttons.forEach((b,i)=>b.onclick=()=>{
        if(i===0){
          if(!model)layers=layers===6?2:layers+1
          model=0;drop=false
        }else if(i===1){drop=model?true:!drop;model=0}
        else model=i
        sync();cue(0)
      })
    }
    function ack(t,n,loss,less){
      const idx=Math.min(n-1,Math.floor(t*n/9)), u=t*n/9-idx
      const left=idx%2===0, lost=loss&&idx===n-1&&u>=.43
      const y=i=>121+i*(203/(n-1))
      const c=lost?R:left?C:Y
      bg(mix(left?156:644,left?644:156,ease(u)),y(idx),c)
      label('两端确认   /   链路可丢包',22,27,W,20,'left')
      label('确认层数 '+(n-1),777,27,c,18,'right')
      glass(21,53,758,301,c,.52)
      for(let j=0;j<2;j++){
        const x=j?644:156
        rect(x-1,90,2,249,L,0)
        chip(x,81,j?'节点 B':'节点 A',j?Y:C,125)
      }
      label('时间向下',400,79,M,15)
      for(let j=0;j<n;j++){
        const x=j%2?644:156,X=800-x,yy=y(j)
        const a=t*n/9-j,f=loss&&j===n-1,color=f?R:j%2?Y:C
        const v=f&&a>=.43?-1:a/.86
        path(x,yy,X,yy,color,v)
        ring(x,yy,5,j<=idx?color:L,3)
        if(!f&&a>=.86)ring(X,yy,5,color,3)
        if(a>=0){
          rect(339,yy-13,122,26,'#0e2035',7)
          label(j?'ACK '+j:'提议',400,yy,color,16)
          if(f&&a>=.43){
            glow(400,yy,34,R,.38)
            label('× 丢失',520,yy,R,18)
            ripple(400,yy,R,(a-.43)*2)
          }else if(a<.86){
            const xx=mix(x,X,ease(a/.86))
            if(!less)glow(xx,yy,24,color,.45)
            rect(xx-5,yy-5,10,10,W,4)
          }else label('收到',X+(j%2?-41:41),yy,color,15)
        }
      }
      const from=left?'A':'B'
      const msg=lost?'消息丢了，发送方 '+from+' 却看不出这一点。':from+' 无法仅凭发出消息，就知道另一端已经收到。'
      label(msg,400,383,c,17)
      label('无论追加多少次，只要有最后一条消息，它就可能丢失。',400,414,M,16)
      return msg+' 可靠的共同决定与保证同时行动是两个不同目标。'
    }
    function byzantine(t,option,less){
      const receiver=option===3,none=option===4, values=receiver?[1,1,1]:[1,0,1]
      const x=i=>153+247*i
      const stage=t<3?0:t<6?1:2
      bg(400,160,none?R:B)
      label('口头消息   /   4 个节点，1 个故障',21,26,W,19,'left')
      label('同步   ·   可靠   ·   无签名',777,26,B,16,'right')
      if(!stage){
        for(let j=0;j<3;j++){
          const color=values[j]?C:Y
          path(400,100,x(j),210,color,t/2.3)
          label(values[j],mix(400,x(j),.62)+18,163,color,19)
        }
      }else{
        for(let j=0;j<3;j++)for(let h=0;h<3;h++)if(h!==j&&!none){
          const a=(t-3-.15*j)/2.15
          const val=receiver&&j===2&&h===0?0:values[j]
          path(x(j),210,x(h),210,receiver&&j===2?R:val?C:Y,a,(j<h?-1:1)*(Math.abs(h-j)===2?96:44))
        }
        if(none)label('故障   /   接收者之间不交换消息',400,151,R,18)
      }
      chip(400,79,receiver?'P   ·   提议 1':'P   ·   故障提议者',receiver?C:R,207)
      for(let j=0;j<3;j++){
        const liar=receiver&&j===2, color=liar?R:values[j]?C:Y
        const xx=x(j)
        chip(xx,207,'ABC'[j]+'   ·   '+(liar?'故障':t<2.3?'待收':'收到 '+values[j]),color,153)
        glass(xx-102,253,204,111,liar||none?R:B,.61)
        const copies=values.slice()
        if(receiver&&j===0)copies[2]=0
        for(let h=0;h<3;h++){
          const show=t>=2.3&&j===h||!none&&t>=5.15+.15*h
          const c=show?copies[h]?C:Y:M
          const pos=xx+(h-1)*52
          label('ABC'[h],pos,270,M,14)
          rect(pos-21,283,42,28,show?c+'26':L,7)
          label(show?copies[h]:'·',pos,297,c,17)
        }
        const result=none?values[j]:Number(copies.reduce((acc,v)=>acc+v,0)>=2)
        const caption=liar?'不约束故障者':stage<2?'等待决定':'决定  '+result
        label(caption,xx,337,liar||none?R:stage===2?C:W,17)
        if(!liar&&!less&&stage===2)ripple(xx,337,none?R:C,t-6)
      }
      const msg=none?'只按各自直接收到的值决定，诚实接收者出现分歧。':
        receiver?'C 向 A 谎报 0。诚实的 A、B 仍都能从三条记录中得到多数 1。':
        ['P 分别给 A、B、C 发送不同的值。','按 A、B、C 编号整理直收值与另外两人的转述。','三名诚实接收者都看到 1、0、1，按多数决定 1。'][stage]
      label(msg,400,401,none?R:W,17)
      return msg+' 这里能识别直连发送者，只有诚实节点需要遵守一致决定。'
    }
    function draw(t,lab,less){
      const mode=lab?model:t>=9?2:0
      return mode?byzantine(lab?t:t-9,mode,less):ack(t,lab?layers:3,lab&&drop,less)
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>9,
      marks:()=>model?[0,2.5,3,5.6,6,9]:Array.from({length:layers+1},(_,j)=>j*9/layers)}
  }
  generals.controls=()=>names.map((s,j)=>'<button type="button" data-agree="'+j+'"'+(j===1||j===4?' class="nFault"':'')+'>'+s+'</button>').join('')
  NightLab.register('os_two_generals',generals)
})()



// OS 25 · RPC schema: op:u8, id:u32 (big-endian). An aligned C layout here occupies eight bytes.
;(()=>{
 function marshal(root,k){
  const {label,glass,rect,glow,bg,ease,clamp,mix,alarm,path,hex,C,Y,R,W,L,M,B}=k
  const buttons=[...root.querySelectorAll('[data-marshal]')],cv=root.querySelector('canvas')
  let little,id,fail,entry
  function sync(){
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0?little:i===1?id===1:fail===i)))
   buttons[0].textContent=little?'接收端 · 小端':'接收端 · 大端'
   buttons[1].textContent=id===1?'换回 0x12345678':'改用编号 1'
   buttons[2].textContent=fail===2?'恢复字节序转换':'跳过字节序转换'
   buttons[3].textContent=fail===3?'恢复按字段编码':'原样发送结构体'
  }
  function reset(){little=false;id=0x12345678;fail=entry=0;sync()}
  function bind(cue){
   buttons.forEach((b,i)=>b.onclick=()=>{
    if(!i)little=!little
    else if(i===1)id=id===1?0x12345678:1
    else fail=fail===i?0:i
    sync();cue(i<2?5.5:6)
   })
  }
  function draw(t,lab,less){
   const broken=lab?fail:0,raw=broken===3,le=lab&&little,val=lab?id:0x12345678
   const big=[24,16,8,0].map(n=>val>>>n&255),local=big.slice().reverse()
   const src=[7,null,null,null,...local]
   const wire=raw?src:[7,...(broken?local:big)]
   const read=raw?null:wire.slice(1).reduce((sum,b)=>sum*256+b,0)
   const dest=raw?[]:[7,null,null,null,...(le?wire.slice(1).reverse():wire.slice(1))]
   const tone=broken?R:C,source=i=>227+i*73,pack=i=>raw?source(i):288+i*91
   bg(485,89+241*ease(t/17),tone)
   label('RPC  /  op:u8  ·  id:u32',23,29,W,19,'left')
   label('约定 5 B  /  编号按大端编码',774,29,B,17,'right')
   rect(24,52,752,1,L,0)
   function row(y,head,sub,c){
    glass(20,y-36,760,72,c,.45,11)
    label(head,38,y-12,c,18,'left');label(sub,38,y+13,M,15,'left')
   }
   row(109,'客户端内存','小端 · 8 B',C)
   row(224,'线上请求',raw?'误发 8 B':'大端约定 · 5 B',tone)
   row(339,'服务端内存',(le?'小端':'大端')+' · 8 B',raw?R:B)
   function byte(x,y,b,c,on=true){
    const pad=b===null
    rect(x-28,y-19,56,38,on?pad?'#283950':c:L,7)
    label(!on?'·':pad?'填充':hex(b,2).slice(2),x,y,on&&!pad?'#091727':M,pad?14:18)
   }
   const colors=[Y,C,'#86d9ff','#a8acff','#d5a4ff']
   const pos=i=>i===0||raw?i:broken?i+3:8-i
   function hue(i){return !i?Y:i<4?M:colors[8-i]}
   src.forEach((v,i)=>byte(source(i),109,v,hue(i),t>=3||i>=4))
   if(t<6||t>=9)label(t<3?'低地址    ←    '+hex(val,8)+'    →    高地址':'操作码 07    /    示例填充 × 3    /    编号 × 4',472,162,M,15)
   function fly(x,y,X,Z,b,c,u){
    if(u<0||u>=1)return
    const p=ease(u),a=mix(x,X,p),h=mix(y,Z,p)
    path(x,y,X,Z,c,u)
    glow(a,h,24,c,.5);rect(a-7,h-5,14,10,c,4)
   }
   wire.forEach((v,j)=>{
    const i=pos(j),x=pack(j),c=hue(i),u=(t-6-j*.21)/1.34
    byte(x,224,v,c,u>=1)
    fly(source(i),109,x,224,v,c,u)
   })
   if(raw&&t>=12){
    alarm(t-12)
    label('长度检查失败  /  期望 5 B，收到 8 B',478,339,R,19)
   }else{
    for(let j=0;j<8;j++){
     const srcIdx=!j?0:j<4?-1:le?8-j:j-3
     const c=srcIdx<0||raw?M:hue(pos(srcIdx))
     const u=(t-12-Math.max(0,srcIdx)*.23)/1.4
     byte(source(j),339,raw?null:dest[j],c,!raw&&u>=1)
     if(!raw&&srcIdx>=0)fly(pack(srcIdx),224,source(j),339,dest[j],c,u)
    }
   }
   if(t<12||t>=15||raw)label(raw?'协议只接受约定长度':'偏移 0 取操作码  ·  偏移 1～4 取编号',473,281,tone,15)
   if(broken===2&&t>=15)alarm(t-15)
   const message=t<3?'最低有效字节先存入低地址。':t<6?'对齐产生的填充属于本机布局，协议没有给它留位置。':t<9?raw?'错误地把填充也装入请求。':broken?'跳过转换，编号仍按小端排列。':'取出字段并将编号按大端写入请求。':t<12?'按双方约定的字段宽度解释这串字节。':raw?'未通过长度检查，拒绝调用。':t<15?'先按协议还原数值，再按接收端的本机字节序存储。':'发送 '+hex(val,8)+'   →   接收 '+hex(read,8)+(read===val?'   ✓ 数值一致':'   × 编号已改变')
   label(message,400,406,tone,18)
   if(cv.getAttribute('aria-label')!==message)cv.setAttribute('aria-label',message)
   return message+' 本例只展示请求参数，其他序列化协议可约定不同字节序。'
  }
  reset()
  return {draw,reset,take:t=>{reset();entry=t},start:()=>entry,duration:()=>18,marks:()=>[0,3,6,9,12,15,18],bind}
 }
 marshal.controls=()=>['接收端 · 大端','改用编号 1','跳过字节序转换','原样发送结构体'].map((t,i)=>'<button type="button" data-marshal="'+i+'"'+(i>1?' class="nFault"':'')+'>'+t+'</button>').join('')
 NightLab.register('os_endian_marshal',marshal)
})()

// OS 26 · open() already resolved the three paths. Each read follows
// the descriptor's open-file object rather than matching the path again.
;(() => {
  const types=['ext4','NFS','procfs'],files=['/home/log','/mnt/team/log','/proc/uptime']
  function vfs(root,k){
    const {bg,label,glass,rect,path,glow,stroke,ring,ripple,C,Y,B,M,W,R,L}=k
    const keys=Array.from({length:6},(_,i)=>root.querySelector('[data-vfs="'+i+'"]'))
    let fd,cached,cut,entry
    function sync(){
      keys.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===4?cached:j===5?cut:j===fd)))
      keys[4].textContent=cached?'清空数据缓存':'让数据缓存命中'
      keys[5].textContent=cut?'恢复 NFS 网络':'断开 NFS 网络'
    }
    function reset(t=0){fd=Math.min(2,Math.floor(t/6));entry=t-6*fd;cached=cut=false;sync()}
    function bind(cue){
      keys.forEach((b,i)=>b.onclick=()=>{
        if(i===4){cached=!cached;if(fd>1)fd=0}
        else if(i===5){cut=!cut;if(cut){fd=1;cached=false}}
        else fd=i
        sync();cue(0)
      })
    }
    function draw(t,lab,less){
      const j=lab?fd:Math.min(2,Math.floor(t/6)), u=lab?t:t-6*j
      const invalid=j===3, down=lab&&cut, hit=lab&&cached&&j<2
      const timeout=j===1&&down&&!hit, failed=invalid||timeout
      const c=invalid?R:[C,B,Y][j],x=i=>142+i*258
      const id=invalid?9:j+3
      bg(invalid?200:x(j),220,failed?R:c)
      label('用户态    /    read('+id+', buf, 8)',24,28,W,20,'left')
      label(invalid?'描述符无效':files[j],772,28,c,18,'right')
      rect(21,52,758,2,L,1)
      glass(20,72,221,117,invalid?R:M,.64)
      label('进程 fd 表',130,95,W,17)
      for(let i=0;i<3;i++){
        const left=35+i*65
        rect(left,116,60,51,j===i?c+'30':L,8)
        label('fd '+(i+3),left+30,132,j===i?c:M,15)
        label('F'+i,left+30,154,j===i?W:M,15)
      }
      if(!invalid)path(65+65*j,53,65+65*j,115,c,u/.9)
      else path(130,53,130,93,R,u/.9)
      const opened=!invalid&&u>=1.22, chosen=!invalid&&u>=2.05
      path(242,128,298,128,c,invalid?-1:(u-.9)/.33)
      glass(299,72,188,117,opened?c:M,.66)
      label('struct file',393,97,opened?W:M,18)
      label(opened?'F'+j+'   ·   可读':'—',393,131,opened?c:M,19)
      label('打开文件对象',393,163,M,16)
      path(487,128,544,128,c,invalid?-1:(u-1.25)/.8)
      glass(545,72,234,117,chosen?c:M,.68)
      label('VFS  /  f_op',662,98,chosen?W:M,17)
      label(chosen?types[j]+' 读方法':'操作表',662,132,chosen?c:M,18)
      label('read 或 read_iter',662,163,M,15)
      for(let i=0;i<3;i++){
        const xx=x(i),on=j===i&&u>=3, color=on?c:M
        path(662,190,xx,242,color,i===j?(u-2.05)/.95:-1)
        glass(xx-120,243,240,117,color,on?.95:.29)
        label(types[i],xx,263,color,19)
        const backend=i===0?'本地块设备':i===1?'RPC → 文件服务器':'读取内核状态'
        const detail=i===2?'生成运行时间文本':on&&hit?'有效缓存直接返回':'数据缓存未命中'
        if(on&&u>=3){
          label(detail,xx,289,M,15)
          const broken=i===1&&timeout
          if(broken){
            glow(xx,318,54,R,.34)
            label('RPC ×  等待重试',xx,320,R,17)
            if(!less)ring(xx+90,319,10,R,3,(u-3)%1)
          }else{
            const speed=hit?.65:1.65
            path(xx-91,341,xx+91,341,color,(u-3)/speed)
            label(hit?'无需设备访问':backend,xx,317,W,17)
            ripple(xx+89,341,color,(u-3-speed)*2)
          }
        }else{
          label(backend,xx,308,i===1&&down?R:M,16)
          if(i===1&&down)label('网络已断',xx,338,R,14)
        }
      }
      const result=invalid?'fd 9 没有对应的打开对象，返回 EBADF。':
        timeout?'硬挂载示例，RPC 可能持续重试。切换到本地文件试试。':
        hit?'本次读命中仍有效的数据缓存，假设无需远程复验。':
        ['本地文件缺少缓存页，由 ext4 访问块设备。','NFS 客户端发出读取请求，等待服务器回应。','procfs 按运行时状态生成字节，无须从磁盘读文件内容。'][j]
      if(!failed&&u>=4.85){
        path(x(j),360,400,389,c,(u-4.85)/.65)
        if(u>=5.5)label('返回 8 字节    ·    '+['local:OK','share:OK','12345.67'][j],400,409,c,18)
      }else label(!invalid&&u<3?'先查 fd 表，再沿打开文件对象找到对应操作表。':result,400,402,failed?R:W,17)
      return invalid?result:result+' 已假定文件打开成功、各自从偏移零读起，返回内容为示例。'
    }
    reset()
    return {draw,reset,bind,take:reset,start:()=>entry,duration:()=>6,marks:()=>[0,.9,1.3,2.1,3,4.3,5.6,6]}
  }
  vfs.controls=()=>['fd 3 · ext4','fd 4 · NFS','fd 5 · procfs','无效 fd 9','让数据缓存命中','断开 NFS 网络'].map((s,i)=>
    '<button type="button" data-vfs="'+i+'"'+(i===3||i===5?' class="nFault"':'')+'>'+s+'</button>').join('')
  NightLab.register('os_vfs_switch',vfs)
})()



// OS 26 · Classic shared half-duplex Ethernet. Propagation and retries are slowed for visibility.
;(()=>{
 function bus(root,k){
  const keys=[...root.querySelectorAll('[data-bus]')],cv=root.querySelector('canvas')
  const {g,bg,rect,glass,label,glow,stroke,ripple,alarm,path,clamp,mix,ease,C,Y,R,M,L,W,B}=k
  let fixed,dice,entry
  function sync(){
   keys[2].setAttribute('aria-pressed',String(fixed))
   keys[2].textContent=fixed?'恢复独立抽签':'总选相同退避时间'
  }
  function reset(){fixed=false;dice=[0,2];entry=0;sync()}
  function bind(cue){
   keys.forEach((b,i)=>b.onclick=()=>{
    if(i===0)reset()
    else if(i===1){fixed=false;dice=[0,1].map(()=>Math.floor(Math.random()*4))}
    else fixed=!fixed
    sync();cue(i?11.9:0)
   })
  }
  function draw(t,lab,less){
   const bad=lab&&fixed,slots=bad?[1,1]:lab?dice:[0,2],tie=slots[0]===slots[1],first=+(slots[0]>slots[1])
   const collide=t<9?0:t<12?1:2,stage=collide===0?(t-1.6)/3:collide===1?(t-9)/1.7:(t-13.2)/2.1
   const racing=collide<2||tie,hit=racing&&stage>=.5&&stage<1.39,jam=racing&&stage>=1&&stage<1.39
   const retries=t<4.6?0:t<10.7?1:tie&&t>=15.3?3:2
   const flow=t>=15.45?1-first:first,from=flow?690:110,to=800-from
   const u=clamp(t>=15.45?(t-15.45)/2.27:(t-12.65)/2.43)
   const color=flow?Y:C,tint=hit?R:racing?B:color
   const count=tie?0:t>=17.72?2:t>=15.08?1:0
   bg(racing?400:mix(from,to,u),201,tint)
   label('CSMA/CD   /   半双工总线',24,29,W,19,'left')
   label('已检测碰撞  '+retries+' 次    交付  '+count+' / 2',774,29,tint,17,'right')
   rect(24,52,752,1,L,0)
   const tag=hit?jam?'检测冲突 · 强化信号':'传播中的冲突':racing?stage<0?'载波监听':stage<.5?'同时发送':'中止并退避':count===2?'交付完成':u<=0?'重试前侦听':u>=1?'帧间间隔':'AB'[flow]+' 正在发送'
   label(tag,400,95,tint,19)
   for(let i=0;i<2;i++){
    const x=i?690:110,c=i?Y:C
    glass(x-80,72,160,75,jam?R:c,.8)
    label('主机 '+('AB'[i]),x,96,c,18)
    const state=jam?'中止':racing?stage<0?'本地空闲':stage<1?'仍在发送':'等待重试':count===2?'已交付':i===flow?'本轮发送方':'本轮接收方'
    label(state,x,124,jam?R:W,15)
    rect(x-2,148,4,53,c+'8e',1)
   }
   rect(67,193,666,18,L,9)
   rect(67,200,666,3,M,1)
   if(racing&&stage>=0&&stage<1.39){
    const walk=580*clamp(stage)
    rect(110,192,walk,8,C,4);rect(690-walk,204,walk,8,Y,4)
    if(!less){glow(110+walk,196,23,C,.8);glow(690-walk,208,23,Y,.8)}
    if(hit){
     const span=Math.max(8,walk-290)
     rect(400-span,187,span*2,30,R+'55',6)
     g.beginPath()
     for(let j=0;j<62;j++)g.lineTo(400-span+2*span*j/61,202+Math.sin(2*j+(less?0:t*24))*11)
     stroke(R,3)
     ripple(400,202,R,(stage-.5)*3)
     if(jam){alarm((stage-1)*2);for(const x of [110,690])ripple(x,202,R,(stage-1)*2.5)}
    }
   }
   if(!racing){
    const s=mix(from,to,clamp(u*1.8)),e=mix(from,to,clamp((u-.44)/.56))
    rect(Math.min(s,e),194,Math.abs(s-e),16,color,7)
    path(from,202,to,202,color,u)
    if(u>.91)ripple(to,202,color,(u-.91)*9)
   }
   const limit=2**retries
   label(retries?'第 '+retries+' 次碰撞后，候选退避槽数  0 ～ '+(limit-1):'两个端点都尚未检测到碰撞',400,250,W,17)
   for(let i=0;i<2;i++){
    const x=48+i*370,c=i?Y:C
    const choice=retries===1?0:retries===2?slots[i]:null
    label('AB'[i]+' · K='+(choice??'—'),x,292,c,17,'left')
    for(let j=0;j<limit;j++){
     const n=Math.min(39,222/limit),active=j===choice
     rect(x+103+n*j,276,n-4,33,active?c:L,6)
     label(j,x+101+n*(j+.5),293,active?'#061323':M,15)
    }
   }
   label('退避时间 = K × 槽时间     /     画面按事件拉伸',400,347,M,16)
   const msg=t<1.6?'侦听只反映本地状态，远端信号还没到。':t<4.6?'两端边发边听，重叠区域从中间逐渐扩展。':t<9?'第一次碰撞后，两端独立抽签，恰好都抽到 0。':t<10.7?'两端同时重传，第二次发生碰撞。':t<12?'再次中止，下一次的候选值扩为四个。':tie?'两端等待相同时间，又一次同步碰撞，仍无完整帧交付。':'AB'[first]+' 先重发，另一端等退避期满、信道空闲并满足帧间间隔再发。'
   rect(23,377,754,46,'#102039',8);label(msg,400,400,hit||bad?R:W,17)
   if(cv.getAttribute('aria-label')!==msg)cv.setAttribute('aria-label',msg)
   return msg+' 这里只演示前三次冲突，现代交换式全双工链路不采用此竞争过程。'
  }
  reset()
  return {draw,bind,reset,take:t=>{reset();entry=t},start:()=>entry,duration:()=>18,marks:()=>[0,1.6,3.1,4.6,6,9,10.7,12,13.2,15.3,17.8,18]}
 }
 bus.controls=()=>'<button type="button" data-bus="demo">重演示例</button><button type="button" data-bus="dice">第二次重新抽签</button><button type="button" class="nFault" data-bus="equal" aria-pressed="false">总选相同退避时间</button>'
 NightLab.register('os_csma_cd_lan',bus)
})()

// OS 27 · Fictional DNS hierarchy and documentation-only addresses.
;(() => {
  const positions=[[69,155],[226,155],[391,111],[391,199],[564,155],[732,155]]
  function routes(root,k){
    const {bg,glass,chip,path,label,rect,ripple,glow,stroke,clamp,ease,C,Y,B,M,W,L,R}=k
    const octet=root.querySelector('[data-last-byte]')
    const keys=[0,1,2,3].map(i=>root.querySelector('[data-route-mode="'+i+'"]'))
    let option,entry
    function sync(){
      root.querySelector('[data-dest]').value='192.0.2.'+octet.value
      keys.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===option)))
    }
    function reset(t=0){option=0;entry=t;octet.value=136;sync()}
    function bind(cue){
      octet.oninput=()=>{sync();cue(option===3?0:6)}
      keys.forEach((b,i)=>b.onclick=()=>{option=i;sync();cue(i===3?0:6)})
    }
    function draw(t,lab,less){
      const mode=lab?option:0, last=lab?+octet.value:136, ip='192.0.2.'+last
      const missing=mode===3,remove=mode===1,cycle=mode===2
      const via=last>=128&&!remove?2:3
      const resolving=t<6||missing
      const step=Math.min(3,Math.max(0,Math.floor((t-6)/3)))
      const z=t-6-3*step,failed=cycle&&step===3&&z>=2.5
      const tint=missing||failed?R:resolving?B:C
      bg(93+615*ease(t/18),171,tint)
      label('www.lab.example',24,29,W,21,'left')
      label(resolving?missing&&t>=4.5?'解析超时':'DNS   /   冷缓存':'目的 IP   '+ip,777,29,tint,19,'right')
      if(resolving){
        glass(18,63,764,290,B,.58)
        const nodes=['根区','example 区','lab.example 权威']
        const cx=327
        for(let j=0;j<3;j++){
          const y=118+j*89, u=t-(.68+j*1.34),err=missing&&j===2
          const col=err&&u>0?R:u>=0?B:M
          path(cx+88,204,558,y,col,u/.62,-10)
          if(!err)path(558,y+7,cx+88,209,B,(u-.65)/.62,16)
          chip(660,y,nodes[j],col,206)
          if(u>1.18)label(err?'无应答':j<2?'返回委派':'返回地址',659,y+34,col,15)
        }
        chip(104,204,'主机',C,118);chip(cx,204,'递归解析器',B,179)
        path(163,204,237,204,C,t/.66)
        if(!missing)path(237,213,163,213,C,(t-4.85)/.95,18)
        label(missing&&t>=4.5?'未获得地址':!missing&&t>=4.65?'A 记录   '+ip:'查询 IPv4 地址',240,282,tint,17)
        const note=missing&&t>=4.5?'权威服务器无应答，重试超时。本例没有可复用的缓存地址。':
          t<3?'主机请求递归解析，解析器逐级查询并跟随委派。':'权威服务器为示例名称提供 A 记录。'
        label(note,400,398,tint,17)
        return note+(missing?' 暂无目的 IP，后续数据包无法按此域名发出。':' 域名和地址仅用于教学。')
      }
      const route=cycle?[0,1,via,1,via]:[0,1,via,4,5]
      const current=route[step],next=route[step+1]
      const ttl=4-Math.max(0,step-1)-Number(step>0&&z>=.75)
      glass(18,62,764,177,tint,.58)
      label('IP TTL  '+ttl,36,84,failed?R:M,16,'left')
      label(failed?'下一跳收到 TTL = 1，停止转发':cycle?'错误回指已启用':'逐跳重新查表',761,83,cycle?R:M,16,'right')
      const names=['主机','R1','R2','R3','R4','目标']
      for(const [a,b] of [[0,1],[1,2],[1,3],[2,4],[3,4],[4,5]]){
        const active=a===current&&b===next||a===next&&b===current
        const from=b===current?b:a,to=b===current?a:b
        const [s,y]=positions[from],[d,v]=positions[to]
        const dir=Math.sign(d-s)
        path(s+dir*42,y,d-dir*42,v,active?cycle&&step>1?R:C:M,active?(z-.75)/1.65:-1)
      }
      for(let j=0;j<6;j++){
        const [x,y]=positions[j],on=j===(z>=2.4?next:current)
        if(on&&!less)glow(x,y,54,tint,.37)
        chip(x,y,names[j],on?tint:route.slice(0,step+1).includes(j)?B:M,84)
      }
      const table=current===0?[['直连网段','本地','否'],['0.0.0.0/0','R1','是']]:
        current===1?[['0.0.0.0/0','上游','是'],['192.0.2.0/24','R3','是'],['192.0.2.128/25','R2',remove?'撤销':last>=128?'是':'否']]:
        current===4?[['0.0.0.0/0','上游','是'],['192.0.2.0/24','直连交付','是']]:
        [['0.0.0.0/0','上游','是'],['192.0.2.0/24',cycle?'R1':'R4','是']]
      const winner=table.findLastIndex(row=>row[2]==='是')
      glass(18,252,764,120,tint,.58)
      label(names[current]+' 查表',93,284,W,17)
      label('选中',93,316,M,15)
      label(table[winner][1],93,342,cycle&&step>1?R:C,17)
      table.forEach(([prefix,hop,match],j)=>{
        const y=277+35*j,c=j===winner?cycle&&step>1?R:C:M
        rect(169,y-14,587,29,j===winner?c+'1e':L+'4a',6)
        label(prefix,186,y,c,16,'left')
        label('匹配  '+match,495,y,c,16)
        label('→  '+hop,676,y,c,16)
      })
      const msg=failed?'R1 与下一跳互相回指，下一跳不再转发这个 TTL 为 1 的包。':
        ['本例目标不在本地子网，先交给默认网关。',via===2?'末字节首位是 1，匹配更具体的 /25。':remove?'撤销 /25，剩下的最长匹配为 /24。':'末字节首位是 0，匹配 /24，未命中上半段 /25。',
          cycle?'故障表项把包送回 R1，目的地址未变。':'新路由器独立查表，仍按同一个目的 IP 转发。',
          cycle?'R1 再次选择相同出口，TTL 继续递减。':'R4 的直连网段包含该地址，最后一跳送达目标。'][step]
      label(msg,400,405,tint,17)
      return msg+' 只展示单播 IPv4 选路，省略链路层地址解析。'
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>18,marks:()=>[0,1.3,2.7,4.1,5.8,6,9,12,15,18]}
  }
  routes.controls=()=>'<label>地址末段 <input type="range" min="1" max="254" data-last-byte><output data-dest></output></label>'+
    ['恢复路由','撤销 /25','制造路由环','DNS 超时'].map((s,i)=>'<button type="button" data-route-mode="'+i+'"'+(i>1?' class="nFault"':'')+'>'+s+'</button>').join('')
  NightLab.register('os_ip_routing_dns',routes)
})()


// OS 27 · SYN and FIN use one sequence number. The four-byte tail travels after the half-close.
;(()=>{
 function tcp(root,k){
  const {label,rect,glass,glow,bg,ease,path,ripple,alarm,ring,g,stroke,C,B,Y,M,W,L,R}=k
  const buttons=[...root.querySelectorAll('[data-tcp]')],cv=root.querySelector('canvas')
  const steps=[
   [0,2,1,'SYN    seq 100'],
   [2.1,4,0,'SYN + ACK    seq 500   ack 101'],
   [4.1,5.8,1,'ACK    seq 101   ack 501'],
   [6.1,7.6,1,'FIN + ACK    seq 101   ack 501'],
   [7.8,8.95,0,'ACK    seq 501   ack 102'],
   [9.15,10.45,0,'DATA    seq 501   len 4'],
   [10.6,11.9,1,'ACK    seq 102   ack 505'],
   [12.1,13.4,0,'FIN + ACK    seq 505   ack 102'],
   [13.55,14.9,1,'ACK    seq 102   ack 506'],
   [15.15,16.4,0,'重传 FIN    seq 505   ack 102'],
   [16.5,17.8,1,'补发 ACK    seq 102   ack 506']
  ]
  let lost,entry
  function sync(){
   buttons[2].setAttribute('aria-pressed',String(lost))
   buttons[2].textContent=lost?'恢复末次 ACK':'丢弃末次 ACK'
  }
  function reset(){lost=false;entry=0;sync()}
  function bind(cue){
   buttons.forEach((b,i)=>b.onclick=()=>{
    lost=i===2?!lost:false;sync()
    cue(i===0?0:i===1?6:12)
   })
  }
  function draw(t,lab,less){
   const fail=lost&&lab,failed=fail&&t>=14.4&&t<17.8
   const client=t<4?'SYN_SENT':t<6.1?'ESTABLISHED':t<8.95?'FIN_WAIT_1':t<13.4?'FIN_WAIT_2':t<18||fail?'TIME_WAIT':'CLOSED'
   const server=t<2?'LISTEN':t<5.8?'SYN_RCVD':t<7.6?'ESTABLISHED':t<12.1?'CLOSE_WAIT':t<(fail?17.8:14.9)?'LAST_ACK':'CLOSED'
   const color=failed?R:t>=13.4?Y:C
   bg(400,115+t*12,color)
   label('客户端',108,22,C,17);label('服务端',692,22,B,17)
   label(t<6?'建立双向连接':t<12?'单向关闭':t<15?'关闭另一个方向':'TIME_WAIT',400,30,color,20)
   for(const [x,s,c] of [[108,client,C],[692,server,B]]){
    glass(x-85,39,170,33,c,.76,9)
    label(s,x,56,s==='TIME_WAIT'?Y:c,16)
    rect(x-1,74,2,291,L,1)
    rect(x-1,74,2,291*t/18,c+'99',1)
   }
   const active=fail?steps:steps.slice(0,9)
   active.forEach(([at,end,dir,text],j)=>{
    if(t<at)return
    const a=dir?108:692,z=800-a,y=85+j*26,blocked=fail&&j===8
    const c=blocked?R:j===5?'#81eab5':dir?C:B,p=(t-at)/(end-at),f=blocked?.68:1
    const X=a+(z-a)*f,Y=y+16*f
    path(a,y,X,Y,c,p/f)
    if(p>=f){
     if(blocked){label('×',X,Y,R,23);ripple(X,Y,R,p-f);alarm(t-14.47)}
     else{
      g.beginPath();g.moveTo(X+(dir?-9:9),Y-5);g.lineTo(X,Y);g.lineTo(X+(dir?-9:9),Y+5);stroke(c,2)
     }
    }
    const center=blocked?309:400
    rect(center-151,y-3,302,21,'#091827',7)
    label(text,center,y+8,c,15)
    if(p<1&&!blocked){
     const x=a+(z-a)*ease(p),v=y+16*ease(p)
     glow(x,v,15,c,.65);rect(x-3,v+8,6,6,c,3)
    }
   })
   if(t>=13.4){
    const resetTimer=fail&&t>=16.4,rem=resetTimer?1-(t-16.4)/6:1-(t-13.4)/4.6
    ring(55,325,28,L,3);ring(55,325,28,Y,3,rem)
    label('2MSL',55,325,Y,15)
    if(!fail)label(t>=18?'等待期结束，可释放连接状态':'保留状态，等待旧报文消退',400,348,Y,17)
   }
   const info=t<2?'客户端提出初始序号，SYN 占一个序号。':t<4?'服务端回复 101，同时提出自己的初始序号 500。':t<6.1?'第三段确认 501，纯 ACK 不消耗序号。':t<9?'客户端的 FIN 占一个序号，服务端应答 102。':t<12.1?'半关闭仍允许反向发送，最后 4 字节为 501～504。':t<13.55?'服务端结束发送，客户端接下来期望序号 506。':failed?'最终确认丢失，服务端重发 FIN，客户端可再次确认。':fail&&t>=17.8?'补发确认已到达，客户端已重新开始等待。':t>=18?'等待期结束，双方已关闭。':'主动关闭方保留状态。计时仅为示意，未按真实时长播放。'
   rect(24,380,752,45,'#102039',9)
   label(info,400,402,color,17)
   if(cv.getAttribute('aria-label')!==info)cv.setAttribute('aria-label',info)
   return info+' 客户端 '+client+'，服务端 '+server+'。'
  }
  reset()
  return {draw,reset,take:t=>{reset();entry=t},bind,start:()=>entry,duration:()=>18,marks:()=>[0,...steps.slice(0,lost?11:9).map(s=>s[1]),18]}
 }
 tcp.controls=()=>'<button type="button" data-tcp="init">重新建连</button><button type="button" data-tcp="close">从半关闭开始</button><button type="button" class="nFault" data-tcp="fail" aria-pressed="false">丢弃末次 ACK</button>'
 NightLab.register('os_tcp_3way_4way',tcp)
})()

// OS 28 · Independent conceptual models for secrecy, certificate
// validation, and authorization. No cryptographic material is generated.
;(() => {
  const options=['公钥加密','证书链','申请读取','私钥不匹配','根不受信','名称不符','申请写入','未持有能力']
  function chain(root,k){
    const {g,glass,path,glow,ring,stroke,bg,label,chip,rect,ripple,mix,ease,clamp,C,B,Y,R,M,W,L}=k
    const buttons=options.map((_,i)=>root.querySelector('[data-cert="'+i+'"]'))
    let entry,choice
    function sync(){buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(choice===i)))}
    function reset(t=0){choice=Math.min(2,Math.floor(t/6));entry=t-choice*6;sync()}
    function bind(cue){buttons.forEach((b,i)=>b.onclick=()=>{choice=i;sync();cue(0)})}
    function draw(t,lab,less){
      const mode=lab?choice:Math.min(2,Math.floor(t/6))
      const panel=[0,1,2,0,1,1,2,2][mode],u=lab?t:t-6*panel
      const failed=mode>2, tone=failed?R:C
      bg(130+540*ease(u/6),177,tone)
      label(['01   /   一对加密密钥','02   /   证书路径验证','03   /   文件访问授权'][panel],22,28,W,20,'left')
      label(options[mode],775,28,tone,18,'right')
      let msg
      if(panel===0){
        const p=ease((u-1.6)/2.1),x=mix(157,643,p),y=196-66*Math.sin(p*Math.PI)
        for(let j=0;j<2;j++){
          const xx=j?643:157,c=j&&failed?R:j?Y:C
          glass(xx-133,75,266,258,c,.6)
          label(j?'接收端 B':'发送端 A',xx,104,W,18)
          chip(xx,283,j?failed?'其他私钥':'B 的私钥':'B 的公钥',c,178)
          path(xx,262,xx,226,c,j?(u-3.75)/.8:(u-.35)/.85)
        }
        path(289,190,511,190,B,(u-1.65)/2,-46)
        const sealed=u>=1.3&&(u<4.6||failed)
        const c=failed&&u>=4.6?R:sealed?B:C
        if(!less)glow(x,y,85,c,.36)
        glass(x-89,y-32,178,64,c,.92,12)
        label(sealed?'密文   ·   ▥ ▥ ▥':'明文   ·   你好',x,y,c,18)
        if(sealed){
          g.beginPath();g.arc(x,y-31,14,Math.PI,2*Math.PI);stroke(c,4)
          rect(x-3,y+17,6,9,c,3)
        }
        if(u>=4.6)ripple(643,196,c,(u-4.6)/1.1)
        label(u<1.3?'准备加密':u<3.7?'传输密文':u<4.6?'尝试解密':failed?'无法还原':'成功还原',400,287,c,17)
        msg=failed?'只有与接收公钥配对的私钥才能按此方案正常解密。':'收件人的公钥可以公开。任何人都能用它加密，不能据此认定发件人。'
      }else if(panel===1){
        const untrusted=mode===4,wrong=mode===5
        const x=i=>139+i*261
        const titles=['根 CA','中间 CA','站点证书']
        const states=['本地信任锚','根签发','中间 CA 签发']
        label('目标   /   files.example',400,77,W,17)
        for(let j=0;j<3;j++){
          const xx=x(j),active=u>=[.6,2.4,4.7][j]&&(!untrusted||j===0)
          const error=untrusted&&j===0||wrong&&j===2
          const color=active?error?R:C:M
          if(j)path(xx-155,197,xx-106,197,untrusted?M:C,untrusted?-1:(u-(j===1?.85:2.85))/1.3)
          glass(xx-106,114,212,173,color,active?.84:.35)
          label(titles[j],xx,142,W,18)
          label(states[j],xx,176,M,15)
          label(j<2?'公钥 K'+j:wrong?'other.example':'files.example',xx,211,color,17)
          label(!active?'待检查':error?untrusted?'不受信任':'名称不符':j===0?'预先信任':'验证通过',xx,257,color,17)
          if(active)ripple(xx,252,color,(u-[.6,2.4,4.7][j])*1.5)
        }
        label(untrusted?'停止   /   缺少本地信任锚':wrong?'链上签名可验，但目标名称不同':'检查签名、签发权限、有效期与目标名称',400,330,tone,18)
        msg=untrusted?'根的自签名不能自行建立信任。':wrong?'证书绑定的是另一个名称，不能据此接受目标站点的公钥。':
          '证书说明名称与公钥的绑定。对端还需证明自己控制配对私钥。'
      }else{
        const write=mode===6,absent=mode===7
        label('主体 A    →    '+(write?'写入':'读取')+'文件 X',400,76,W,19)
        for(let j=0;j<2;j++){
          const x=205+390*j, reject=write||j&&absent, dt=u-3*j
          const c=dt<0?M:reject?R:j?Y:C
          glass(x-182,105,364,246,c,dt<0?.25:.78)
          label(j?'能力   /   主体持有':'ACL   /   对象维护',x,132,W,18)
          label(j?'进程 A 的受保护引用':'文件 X 的访问控制表',x,163,M,16)
          for(let h=0;h<2;h++){
            const y=201+42*h
            rect(x-142,y-17,284,34,h?L:c+'28',7)
            label(j?h?'文件 Y':absent?'无引用':'文件 X':h?'用户 B':'用户 A',x-111,y,h?M:c,16,'left')
            label(h?'读 / 写':j&&absent?'—':'只读',x+111,y,h?M:c,16,'right')
          }
          if(dt>=0)path(x-127,278,x+127,278,c,dt/1.9)
          label(dt<0?'等待对照':dt<2?'检查中':reject?'拒绝':'允许',x,315,c,19)
        }
        msg=write?'两种示例配置都没有把文件 X 的写权限授给 A。':absent?'两套独立策略的结果可以不同。列在 ACL 上并不会自动得到能力凭证。':
          'ACL 核对主体与对象条目，能力机制检查受保护的对象引用与操作权限。'
      }
      label(msg,400,399,tone,16)
      return msg+' 三个实验分别展示保密、身份绑定与授权。'
    }
    reset()
    return {draw,reset,bind,take:reset,start:()=>entry,duration:()=>6,marks:()=>[0,.7,1.4,2.5,3,4,4.8,5.5,6]}
  }
  chain.controls=()=>options.map((s,i)=>'<button type="button" data-cert="'+i+'"'+(i>2?' class="nFault"':'')+'>'+s+'</button>').join('')
  NightLab.register('os_ca_cert_chain',chain)
})()


// OS 28 · Successor repair and key replication are deliberately separate.
;(()=>{
 function chord(root,k){
  const keys=[...root.querySelectorAll('[data-chord]')],cv=root.querySelector('canvas')
  const {g,rect,ring,glow,glass,label,path,bg,ease,ripple,stroke,alarm,C,B,R,Y,M,W,L}=k
  const ids=[4,15,20,32,44,50,58],pos=id=>[225+145*Math.sin(id*Math.PI/32),211-145*Math.cos(id*Math.PI/32)]
  let mode,entry
  function sync(){keys.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)))}
  function reset(){mode=0;entry=0;sync()}
  function bind(cue){keys.forEach((b,i)=>b.onclick=()=>{mode=i;sync();cue(i===0?0:14.4)})}
  function draw(t,lab,less){
   const type=lab?mode:1,dead=type!==0&&t>=15,spare=type!==2,repair=dead&&spare&&t>=16.55
   const linked=t>=9.2&&!repair,notified=t>=5.45&&!(repair&&t>=17.55)
   const col=dead?repair?C:R:t<11.55?Y:C
   bg(...pos(dead?44:50),col)
   label('Chord   /   0 ～ 63',24,29,W,20,'left')
   label(dead?repair?'备用后继已接管':'节点 50 无响应':t<11.55?'稳定化进行中':'局部指针已收敛',775,29,col,18,'right')
   rect(24,51,752,1,L,0)
   ring(225,211,145,L,2)
   for(let i=0;i<64;i++){
    const [x,y]=pos(i)
    rect(x-1,y-1,2,2,M,1)
   }
   function wire(a,b,c,phase=-1){
    const p=pos(a),q=pos(b),ang=Math.atan2(q[1]-p[1],q[0]-p[0])
    const x=q[0]-25*Math.cos(ang),y=q[1]-25*Math.sin(ang)
    path(...p,x,y,c,phase)
    g.beginPath()
    for(const sign of [-1,1]){
     g.moveTo(x,y);g.lineTo(x-9*Math.cos(ang+sign*.54),y-9*Math.sin(ang+sign*.54))
    }
    stroke(c,2)
   }
   wire(58,4,B);wire(4,15,B)
   wire(15,20,B,t/.65);wire(20,32,B,(t-.65)/.7);wire(32,44,B,(t-1.35)/.7)
   if(!linked)wire(44,58,repair?C:B,repair?(t-16.55)/.95:(t-6.1)/1.4)
   else wire(44,50,dead?R:C,(t-9.2)/2.35)
   if(t>=2.55&&!dead)wire(50,58,Y,(t-3.4)/2.05)
   if(t>=7.5&&t<9.2)wire(58,44,Y,(t-7.5)/1.7)
   if(t>=12&&t<14.6)wire(58,50,C,(t-12)/2.5)
   if(dead){alarm(t-15);ripple(...pos(50),R,(t-15)/1.1)}
   for(const id of ids){
    const [x,y]=pos(id),c=id===50?dead?R:Y:[44,58].includes(id)?C:B
    glow(x,y,37,c,.3)
    rect(x-20,y-20,40,40,dead&&id===50?'#401e28':c,20)
    label(id,x,y,dead&&id===50?R:'#081625',17)
    if(id===50&&dead){
     g.beginPath();g.moveTo(x-15,y+15);g.lineTo(x+15,y-15);stroke(R,3)
    }
   }
   label('顺时针  ↻',234,176,M,16)
   label('键 48',234,211,W,19)
   label(dead?repair?'路由到 58':'等待修复':t>=14.5?'已迁到 50':t>=12?'迁移中':'原存于 58',234,244,col,16)
   glass(423,73,353,283,col,.59)
   label('节点',478,108,M,17);label('前驱',597,108,M,17);label('后继',715,108,M,17)
   const rows=[[44,32,linked?50:58],[50,t>=11.55?44:'—',t>=2.55?58:'—'],[58,dead&&t>=15.9&&t<17.55?'—':notified?50:44,4]]
   rows.forEach((row,j)=>{
    const y=151+46*j
    rect(442,y-18,315,36,dead&&j===1?'#441f2d':'#162a40',8)
    row.forEach((v,i)=>label(dead&&j===1&&i?'离线':v,[478,597,715][i],dead&&j===1?R:i?W:C,17))
   })
   label(t<3?'find_successor(50)':t<6?'58.notify(50)':t<9.2?'50 ∈ (44, 58)':t<12?'50.notify(44)':dead?'44 的后继列表':'迁移  (44, 50]',597,286,W,18)
   label(dead?spare?'[50, 58]   →   58':'[50]   →   无备用项':t<11.55?'先查询，再更新，最后通知':'44  →  50  →  58',597,326,col,17)
   const info=t<3?'50 经已知节点 15 查询，44 返回其后继 58。':t<6?'50 向 58 通知自己的存在，58 更新前驱。':t<9.2?'44 从旧后继 58 得知 50 恰好落在它们之间。':t<12?'44 选取更近的后继 50，并通知 50 更新前驱。':!dead?'58 将键 48 交给 50，其他区间的归属保持不变。':!spare?'44 的唯一后继失效。仅靠此列表无法恢复，须另寻存活节点。':!repair?'50 失联。44 检查后继列表中下一个存活节点。':'44 绕过 50 连回 58。数据能否找回，另看有没有副本。'
   rect(24,382,752,44,'#10243a',9);label(info,400,404,col,17)
   if(cv.getAttribute('aria-label')!==info)cv.setAttribute('aria-label',info)
   return info
  }
  reset()
  return {draw,bind,reset,take:t=>{entry=t;mode=1;sync()},start:()=>entry,duration:()=>18,marks:()=>[0,2.55,5.45,7.5,9.2,11.55,14.5,15,16.55,17.55,18]}
 }
 chord.controls=()=>'<button type="button" data-chord="join">只看加入</button><button type="button" class="nFault" data-chord="off">50 离线 · 有备用后继</button><button type="button" class="nFault" data-chord="solo">50 离线 · 无备用后继</button>'
 NightLab.register('os_chord_join',chord)
})()

// OS 29 · Symbolic hash labels, a single authorized signer, two storage
// replicas and a reader with an independently trusted head checkpoint.
;(() => {
  const choices=['完整副本','改写中间记录','未授权者追加','只返回旧前缀','旧前缀且无可信末端']
  function capsule(root,k){
    const {g,bg,label,glass,rect,path,stroke,glow,ring,ripple,clamp,mix,ease,C,Y,R,B,M,W,L}=k
    const controls=choices.map((s,i)=>root.querySelector('[data-dc="'+i+'"]'))
    let entry,mode
    function sync(){controls.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===mode)))}
    function reset(t=0){mode=0;entry=t;sync()}
    function bind(cue){
      controls.forEach((btn,i)=>btn.onclick=()=>{mode=i;sync();cue(i===0?0:11.8)})
    }
    function draw(t,lab,less){
      const option=lab?mode:0, read=t>=14.7, tampered=read&&option===1
      const unknown=read&&option===2, stale=read&&option>=3
      const verified=t>=17.5,warning=option===4, bad=option&&verified&&!warning
      const color=bad?R:warning&&read?Y:C
      const sx=j=>142+j*258
      bg(100+600*ease(t/18),185,color)
      label('DataCapsule   /   sensor-07',22,26,W,20,'left')
      label(read?'读者核验副本 B':'单写者 W    ·    追加日志',776,26,color,17,'right')
      glass(20,54,760,68,M,.54)
      label('写入授权',39,76,M,15,'left')
      label('所有者 W',39,101,C,18,'left')
      label('核验来源',332,76,M,15,'left')
      label('W 的公钥',332,101,B,18,'left')
      label('独立可信末端',757,76,M,15,'right')
      label(t>=11.6&&!warning?'第 3 条 · H3':'暂无',757,101,Y,17,'right')
      path(144,89,304,89,B,t/2.6,-9)
      // Hash pointers point from a later record to its predecessor.
      for(let i=0;i<3;i++){
        const dt=t-(3+3*i),x=sx(i),ready=dt>=1.8
        const absent=stale&&i===2, corrupt=tampered&&i===1, mismatch=tampered&&i===2
        const alarm=corrupt||mismatch||absent&&option===3
        const c=alarm?R:absent?Y:ready?C:M
        const hash=corrupt?'H2′':'H'+(i+1)
        if(i&&dt>=0&&!absent){
          const p=read?(t-15-.56*i)/.6:dt/1.55
          const link=mismatch?R:B
          path(x-105,211,x-153,211,link,p)
          label(mismatch?'≠':'←',x-129,190,link,18)
        }
        glass(x-104,151,208,137,c,ready?.74:.32,13)
        label('记录 '+(i+1),x-86,174,c,17,'left')
        label(absent?'缺失':ready?hash:'…',x+83,174,c,17,'right')
        if(dt<0||absent){
          label(absent?'未返回':'等待追加',x,230,M,17)
          continue
        }
        const payload=corrupt?99:21+i
        label('读数 '+payload,x,205,W,18)
        label(i?'前序  H'+i:'前序  空',x,232,mismatch?R:B,16)
        label(!ready?'签名中':corrupt?'W 签名失效':'签名  σW',x,263,c,16)
        if(dt<1.8)path(105,123,x,150,Y,dt/1.6,0)
        ripple(x,206,C,(dt-1.8)/1.08)
        if(read){
          const p=clamp((t-14.7-i*.64)/.65)
          if(!less&&p<1)glow(x,154+128*p,48,c,.4)
          rect(x-92,281,184*p,2,c,1)
        }
      }
      for(let site=0;site<2;site++){
        const x=site?411:22,delay=t-12-.6*site
        const local=site===1&&read
        const c=local?color:M
        glass(x,307,367,58,c,.54)
        label('副本 '+'AB'[site],x+16,336,c,16,'left')
        for(let i=0;i<4;i++){
          const xx=x+94+i*64
          if(i===3&&!(local&&unknown))continue
          const present=delay>=.45+.38*i&&!(local&&stale&&i===2)
          const altered=local&&tampered&&i===1
          const tone=i===3||altered?R:present?B:M
          rect(xx,321,55,30,present?tone+'32':L,5)
          label(!present?'—':i===3?'签名 X':altered?'H2′':'H'+(i+1),xx+27,336,tone,15)
          if(i<3&&delay>=0&&delay<1.8)path(sx(i),289,xx+27,320,B,(delay-.38*i)/.45)
        }
      }
      const caption=read?[
        '签名、前序引用与已知末端均吻合，可以接受这份历史。',
        '第 2 条内容改变，签名校验失败，重算的 H2′ 也与第 3 条的引用不符。',
        '额外记录由 X 签署。X 没有追加授权，读者拒绝这一条。',
        '前两条内容都是真的，但可信末端是 H3，读者发现返回的历史不完整。',
        '前缀本身可通过验证。没有可信末端，单凭这两条无法确认是否最新。'
      ][option]:['稳定名称标识胶囊，存储节点的位置可以变化。','W 签署第一条读数记录，副本无须掌握写入私钥。','新记录保存上一条的摘要 H1。箭头指向历史。','第三条追加后形成 H3，读者从独立可信渠道保留末端。','两个站点保存相同历史，复制与写入授权分开。'][Math.floor(t/3)]
      const msg=read&&!verified?'检查签名与前序引用，再核对独立保存的末端。':caption
      label(msg,400,402,color,16)
      return msg+' 摘要与签名均为符号示意。日志核验不能代替副本可用性保障。'
    }
    reset()
    return {draw,reset,bind,take:reset,start:()=>entry,duration:()=>18,
      marks:()=>[0,3,5,6,8,9,11,12,14.7,15.5,16.6,17.6,18]}
  }
  capsule.controls=()=>choices.map((s,i)=>'<button type="button" data-dc="'+i+'"'+(i?' class="nFault"':'')+'>'+s+'</button>').join('')
  NightLab.register('os_datacapsule',capsule)
})()


// OS 29 · Eight-point toy Fourier experiment. Each pair x and x+4 shares the same output.
;(()=>{
 function shor(root,k){
  const {g,bg,rect,glass,glow,ring,label,stroke,clamp,ease,mix,path,ripple,alarm,Y,C,B,W,L,M,R}=k
  const buttons=[...root.querySelectorAll('[data-shor]')],cv=root.querySelector('canvas')
  const bins=[0,1,2,3,4,5,6,7],values=[1,2,4,8],tones=[C,B,Y,'#d1a9ff']
  let decohere,observations,entry
  function reset(){
   entry=0;decohere=false;observations=[2]
   sync()
  }
  function sync(){
   buttons[2].setAttribute('aria-pressed',String(decohere))
   buttons[2].textContent=decohere?'恢复相干性':'让输入寄存器完全退相干'
  }
  function bind(cue){
   buttons.forEach((b,i)=>b.onclick=()=>{
    if(i===3){reset();cue(0);return}
    if(i===2){decohere=!decohere;observations=[];sync();cue(8.9);return}
    if(!i||observations.length===1)observations=[]
    for(let j=0;j<(i===0?1:64);j++)observations.push(decohere?Math.floor(Math.random()*8):2*Math.floor(Math.random()*4))
    cue(14.95,false)
   })
  }
  const x=j=>81+91*j
  function draw(t,lab,less){
   const bad=lab&&decohere,samples=lab?observations:[2],shot=samples.at(-1)
   const basic=t<3,show=t>=12&&shot!==undefined,selected=Math.min(7,Math.floor(2.5*t))
   const view=t>=15,stage=t<6?'表示':t<9?'可逆求值':t<12?'干涉':t<15?'采样':'周期与分解'
   const fg=bad?R:t<9?C:Y
   bg(100+600*ease(t/17),185,fg)
   label('Shor  /  '+stage,24,29,W,20,'left')
   label(basic?'经典寄存器 · 3 bit':bad?'故障  /  丢失相位关系':'输入寄存器 · 3 qubit',774,29,fg,18,'right')
   rect(24,52,752,1,L,0)
   label(basic?'当前只有一个确定的三位串':'等幅输入  /  基态分量（示意）',400,77,W,17)
   for(const j of bins){
    const col=tones[j%4],hot=!basic||j===selected,px=x(j)
    if(hot)glow(px,117,42,col,.26)
    glass(px-34,98,68,39,hot?col:M,hot?.9:.3,9)
    label(j.toString(2).padStart(3,'0'),px,117,hot?col:M,18)
    if(t>=6){
     const z=(t-6-j*.095)/1.15
     path(px,137,px,176,col,z)
     rect(px-23,174,46,30,z>=1?col:L,7)
     label(z>=1?values[j%4]:'·',px,189,z>=1?'#0b1930':M,17)
    }else if(!basic){
     const theta=less?0:(t-3)*2
     ring(px,186,22,L,2)
     g.beginPath();g.moveTo(px,186);g.lineTo(px+19*Math.cos(theta),186+19*Math.sin(theta));stroke(col,3)
    }
   }
   if(t<9){
    glass(57,241,686,108,fg,.64)
    label(basic?'三位串可以依次改变':'计算基测量的初始概率均为 1 / 8',400,269,W,19)
    label(basic?'本次值   '+selected.toString(2).padStart(3,'0'):t<6?'振幅大小 1 / √8，初始相位相同':'f(x) = 2ˣ mod 15    ·    周期 r = 4',400,314,fg,22)
   }else{
    const dist=samples.length>1&&t>=12
    const scale=dist?Math.max(.25,...bins.map(i=>samples.filter(z=>z===i).length/samples.length)):0.25
    const caption=dist?'重复制备并测量   × '+samples.length:'输入寄存器经傅里叶变换后的概率'
    label(caption,400,232,W,16)
    if(bad)alarm(t-9)
    for(const j of bins){
     // Q = 8, r = 4. Marginal P(k) = (1 + cos(2π·4k/8))/8 before dephasing.
     const prob=bad?1/8:(1+Math.cos(Math.PI*j))/8
     const freq=samples.filter(z=>z===j).length
     const val=dist?freq/samples.length:prob,px=x(j),h=72*val/scale*ease((t-9)/1.28)
     const col=bad?R:show&&j===shot?Y:C
     rect(px-25,337-Math.min(77,h),50,Math.max(2,Math.min(77,h)),col,5)
     label(dist?freq+' 次':100*prob+'%',px,Math.max(251,322-h),col,15)
     label(j,px,357,show&&j===shot?Y:M,16)
     if(show&&j===shot){ripple(px,355,Y,t-12);ring(px,355,16,Y,1.5)}
    }
   }
   const msg=basic?'三个经典比特有八个可能取值，一次只存其中一个。':t<6?'叠加态携带多项振幅，不能一次读出八份结果。':t<9?'输出寄存器依次标出函数值，同色输入的间隔为 4。':bad?'相干性完全丢失，概率变平，单次样本不能证明周期。':t<12?'同一输出对应的振幅干涉，偶数位置相长，奇数位置相消。':view?'Shor 用周期寻找因子。威胁 RSA 还需要足够大的容错量子机。':!show?'下一次测量只会给出一个数。':samples.length>1?'柱高改为独立试验的频率。每次都要重新制备。':shot===2||shot===6?'样本 '+shot+' / 8 约分后分母为 4，再用经典运算验证候选周期。':'样本 '+shot+' 未直接给出完整周期，需要补充试验并检验。'
   rect(21,382,758,42,'#102039',9)
   label(msg,400,403,fg,17)
   if(cv.getAttribute('aria-label')!==msg)cv.setAttribute('aria-label',msg)
   return msg+' 这是周期整除寄存器维数的理想小例子，省略辅助寄存器和纠错。'
  }
  reset()
  return {draw,bind,take:t=>{reset();entry=t},reset,start:()=>entry,duration:()=>18,marks:()=>[0,3,6,9,11,12,15,18]}
 }
 shor.controls=()=>'<button type="button" data-shor="one">重新测一次</button><button type="button" data-shor="many">批量测 64 次</button><button type="button" data-shor="noise" class="nFault" aria-pressed="false">让输入寄存器完全退相干</button><button type="button" data-shor="reset">重演示例</button>'
 NightLab.register('os_quantum_shor',shor)
})()
