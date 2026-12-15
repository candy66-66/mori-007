// CN 23 · Each counter belongs to one directed edge, for one video packet.
;(() => {
  function factory(root,k) {
    const {g,bg,label,rect,glass,stroke,ring,glow,mix,ease,ripple,C,Y,M,W,L,R}=k
    const q=s=>root.querySelector(s), count=q('[data-fans]'), rate=q('[data-rate]')
    const fault=q('[data-cut]')
    let entry,cut
    function sync(){
      q('[data-viewers]').value=count.value+' 人'
      q('[data-bitrate]').value=rate.value+' Mb/s'
      fault.textContent=cut?'恢复 A–D 组播分支':'误剪 A–D 组播分支'
      fault.setAttribute('aria-pressed',String(cut))
    }
    function reset(t=0){count.value=8;rate.value=6;entry=t;cut=false;sync()}
    function bind(cue) {
      for(const input of [count,rate]) input.oninput=()=>{sync();cue(0)}
      q('[data-last]').onclick=()=>cue(18,false)
      fault.onclick=()=>{cut=!cut;sync();cue(3.8)}
    }
    function draw(t,lab,less) {
      const n=lab?+count.value:8, b=lab?+rate.value:6, bad=lab&&cut
      bg(60+680*ease(t/17),130,C)
      label('直播   /   一帧的分发路径',22,26,W,20,'left')
      label(n+' 人  ×  '+b+' Mb/s    ·    源口 32 Mb/s',776,26,M,17,'right')
      function panel(left,multi) {
        const color=multi?C:Y, load=multi?b:n*b, hot=load>32
        const status=hot?R:color
        const center=left+188
        glass(left,52,376,334,color,.44)
        label(multi?bad?'误剪 A–D':'IP 组播':'逐人单播',left+15,77,multi&&bad?R:color,19,'left')
        label('源口需求 '+load+' Mb/s',left+360,77,status,17,'right')
        rect(left+15,96,346,5,L,2)
        rect(left+15,96,346*Math.min(1,load/32),5,status,2)
        const point=(level,j)=>[left+12+(j+.5)*352/Math.pow(2,Math.max(0,level-1)),125+58*level]
        let traversals=0, delivered=0
        function node(x,y,text,c,r) {
          rect(x-r,y-r,2*r,2*r,'#0a1828',r);stroke(c,1.6)
          label(text,x,y,c,r>12?16:14)
        }
        for(let level=1;level<=4;level++){
          const span=2**(4-level)
          for(let j=0;j<2**(level-1);j++){
            const [x,y]=point(level-1,Math.floor(j/2)), [X,Z]=point(level,j)
            const nDest=Math.max(0,Math.min(span,n-j*span))
            const blocked=multi&&bad&&level>=2&&j*span<4
            const copies=blocked?0:multi?+!!nDest:nDest
            const c=copies?(!multi&&copies*b>32&&level===1?R:color):L
            const clock=t-(level-1)*3.8
            g.beginPath();g.moveTo(x,y);g.lineTo(X,Z);stroke(c+'70',copies?2:1)
            if(blocked&&level===2){
              const mx=(x+X)/2,my=(y+Z)/2
              g.beginPath();g.moveTo(x,y);g.lineTo(mx,my);stroke(R,3)
              label('×',mx,my,R,26)
            }
            let passed=0
            for(let a=0;a<copies;a++){
              const f=(clock-(multi?0:(j*span+a)*.25))/1.85
              if(f>=1){
                passed++
                if(level===4)delivered++
                if(!a)ripple(X,Z,c,(f-1)*2.6)
              }else if(f>=0){
                const p=ease(f), px=mix(x,X,p), py=mix(y,Z,p)
                if(!less)glow(px,py,17,c,.74)
                rect(px-4,py-4,8,8,W,3)
              }
            }
            traversals+=passed
            if(copies){
              const midX=(x+X)/2+(level===1?26:level===4?(j%2?9:-9):0)
              const midY=(y+Z)/2
              rect(midX-11,midY-10,22,20,'#101e32',6)
              label(String(passed),midX,midY,passed?c:M,15)
            }
          }
        }
        for(let level=0;level<=4;level++){
          for(let j=0;j<2**Math.max(0,level-1);j++){
            const [x,y]=point(level,j)
            const active=j*(2**(4-level))<n
            if(multi&&bad&&level>=2&&j*2**(4-level)<4&&active){
              node(x,y,level===4?'ABCD'[j]:'◆',R,level===4?13:11)
              continue
            }
            const bright=active&&(level===0||t>=(level-1)*3.8+1.85+(multi?0:j*2**(4-level)*.25))
            if(bright&&level===4)glow(x,y,25,color,.46)
            node(x,y,!level?'S':level===4?'ABCDEFGH'[j]:'◆',bright?color:active?M:L,level===4?13:11)
          }
        }
        label('累计 '+traversals+' 包跳   ·   已走到 '+delivered+' 个接收端',center,411,color,17)
      }
      panel(16,false);panel(408,true)
      if(bad){
        if(t>=3.8)k.alarm(t-3.8)
        const lost=Math.min(n,4)
        return '误剪了仍有成员的出接口！源口照发一份，A–D 分支上的 '+lost+' 人断流，最终只有 '+(n-lost)+' 人收到。恢复分支后比较接收数。'
      }
      const edges=1+Math.ceil(n/4)+Math.ceil(n/2)+n
      return '数字统计每条边通过的包数，按需求演示，不模拟排队。单播共 '+(4*n)+' 包跳，组播 '+edges+' 包跳。源口需求降至 1/'+n+'。'+(n*b>32?'单播超过源口容量。':'两者都在源口容量内。')
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>18,marks:()=>[0,3.8,7.6,11.4,15.2,18]}
  }
  factory.controls=()=>'<label>观众 <input type="range" min="1" max="8" data-fans><output data-viewers></output></label>'+
    '<label>每路 <input type="range" min="1" max="12" data-rate><output data-bitrate></output></label>'+
    '<button type="button" data-last>结算全部链路</button>'+
    '<button type="button" class="nFault" data-cut aria-pressed="false">误剪 A–D 组播分支</button>'
  NightLab.register('cn_unicast_vs_mcast',factory)
})()

// One Ethernet LAN with two receivers; upstream control belongs to PIM.
;(() => {
  function factory(root,k) {
    const {bg,label,rect,glass,chip,glow,ring,path,ripple,stroke,g,C,Y,M,W,L,R,B}=k
    const keys=['A','B'].map(name=>root.querySelector('[data-user="'+name+'"]'))
    const fault=root.querySelector('[data-skip]')
    let prev,now,id,skip
    function update(){
      fault.textContent=skip?'恢复查询并重演':'B 离组时跳过查询'
      fault.setAttribute('aria-pressed',String(skip))
      keys.forEach((el,i)=>{
        const on=!!(now&(1<<i))
        el.textContent='AB'[i]+(on?' 退订直播':' 订阅直播')
        el.setAttribute('aria-pressed',String(on))
      })
    }
    function reset(){prev=now=0;id=0;skip=false;update()}
    function take(t){prev=now=t<4?1:t<6?3:t<12?1:0;id=0;skip=false;update()}
    function bind(cue){
      keys.forEach((el,i)=>el.onclick=()=>{
        skip=false;prev=now;now^=1<<i;id=i;update();cue(0)
      })
      // Replay B's departure from the same two-member LAN for both cases.
      fault.onclick=()=>{skip=!skip;prev=3;now=1;id=1;update();cue(0)}
    }
    function draw(t,lab,less){
      const events=[[0,0,1,0],[4,1,3,1],[6,3,1,1],[12,1,0,0]]
      const [start,a,b,h]=lab?[0,prev,now,id]:events.findLast(row=>t>=row[0])
      const u=t-start, idle=a===b, enter=b>a, exiting=b<a
      const bad=lab&&skip, pruneAt=bad?1:4
      const query=!bad&&exiting&&u>=1&&u<4, prune=exiting&&(bad||!b)&&u>=pruneAt, joined=enter&&!a
      const up=!!a?(!bad&&b!==0||u<pruneAt+1):b!==0&&u>=2
      const lan=up&&!prune, first='AB'[h], other='BA'[h]
      const tint=prune?R:query?Y:up?C:M
      bg(310,175,tint)
      label('G  =  239.1.2.3',23,30,W,21,'left')
      label('本地订阅  '+(+!!(b&1)+ +!!(b&2))+' / 2',775,30,C,18,'right')
      glass(20,57,252,264,B,.45)
      glass(288,57,492,264,C,.45)
      label('上游   /   PIM',36,85,B,17,'left')
      label('同一局域网   /   IGMPv2',308,85,C,17,'left')
      const hostY=i=>i?257:138
      const drawLine=(x,y,X,Z,c,w=2)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Z);stroke(c,w)}
      const cycle=less?.55:(t%1.65)/1.65
      const live=up?C:L
      drawLine(90,201,357,201,live,3)
      drawLine(357,201,572,201,lan?C:L,3)
      drawLine(572,138,572,257,lan?C:L,3)
      if(up)path(131,201,313,201,C,cycle*2)
      if(lan)path(402,201,572,201,C,cycle*2-1)
      for(let i=0;i<2;i++){
        const y=hostY(i), on=!!(b&(1<<i)), c=on?C:M
        drawLine(572,y,669,y,on&&lan?C:L)
        if(lan&&on)path(572,y,664,y,C,cycle)
        if(query&&u<2.5)path(402,193,666,y,Y,(u-1)/1.5,i?23:-23)
        if(i===h&&!idle&&u<1.25)path(665,y,403,195,enter?B:Y,u,i?22:-22)
        if(i!==h&&query&&on&&u>=2.5)path(666,y,403,194,B,(u-2.5)/1.1,i?23:-23)
        if(on&&lan)glow(712,y,61,C,.32)
        glass(658,y-31,105,62,c,on?.92:.32,11)
        label('主机 '+ 'AB'[i],711,y-10,c,17)
        label(on?lan?'收看中':bad?'误剪断流':'等待流量':'未订阅',711,y+13,on?bad&&prune?R:W:M,15)
      }
      if(joined&&u>=1&&u<2.3)path(313,192,132,192,B,u-1,-40)
      if(prune&&u<pruneAt+1.35)path(313,192,132,192,R,u-pruneAt,-40)
      chip(87,201,'上游 R',up?C:M,90)
      chip(354,201,'末跳 D',lan?C:M,98)
      if(!idle)ripple(354,201,enter?B:Y,(u-1)*1.6)
      if(prune&&!up){
        drawLine(211,192,229,210,R,3);drawLine(211,210,229,192,R,3)
        ripple(220,201,R,(u-pruneAt-1)*1.2)
      }
      label(prune?'Prune':joined&&u>=1&&u<2?'Join':up?'数据 →':'无流量',207,141,prune?R:up?C:M,17)
      label('上游分支  '+(up?'开启':'关闭'),146,286,up?C:M,18)
      const msg=bad?u<1?'A、B 都在收看，B 发出 Leave。':u<2?'D 跳过查询，误以为无人收看，立即剪枝。':'A 仍在订阅却已断流。恢复查询，让 A 回报成员身份。':
        idle?b?'局域网仍有成员，维持上游流量。':'点击订阅，让第一台主机发出报告。':
        u<1?first+(enter?' 发出成员报告 Report。':' 发出离组通知 Leave。'):
        enter?joined?u<2?'D 首次发现本地需求，向 R 发送 PIM Join。':'上游分支已接通，数据开始流入局域网。':'新增收看者，已有分支继续使用。':
        u<2.5?'D 发出特定组查询 Query，询问还有谁要收。':
        b?u<4?other+' 发送 Report，确认仍有本地成员。':'保留该组的出接口，上游继续送来一份流量。':
        u<4?'等待应答，暂时保留分支。':u<5?'确认无人收看且没有下游需求，D 向 R 发送 Prune。':'R 已移除通往 D 的分支。'
      label('局域网出接口  '+(lan?'转发':'关闭'),396,284,lan?C:M,16)
      if(query){ring(541,284,15,L,4);ring(541,284,15,Y,4,1-(u-1)/3)}
      label(msg,400,355,tint,18)
      const stages=bad?['B 离组','未查询就剪枝','A 断流']:idle?['等待操作']:enter?[first+' 报告',joined?'向上加入':'复用分支','开始接收']:
        [first+' 离组','查询全组',b?'收到报告':'等待超时',b?'维持转发':'发送剪枝',b?'继续收看':'停流']
      const index=idle?0:enter||bad?Math.min(2,Math.floor(u)):u<1?0:u<2.5?1:u<4?2:u<5?3:4
      stages.forEach((s,j)=>{
        const width=756/stages.length,x=22+width*j
        rect(x+2,382,width-5,4,j<=index?tint:L,2)
        label(s,x+width/2,408,j===index?W:M,16)
      })
      if(bad&&prune)k.alarm(u-pruneAt)
      return msg+' 示意中离组者发送 Leave，查询重试与定时器已压缩。'
    }
    reset()
    return {draw,bind,reset,take,start:()=>0,duration:()=>6,marks:()=>[0,1,2,2.5,3.6,4,5,6]}
  }
  factory.controls=()=>'<button type="button" data-user="A">A 订阅直播</button><button type="button" data-user="B">B 订阅直播</button>'+
    '<button type="button" class="nFault" data-skip aria-pressed="false">B 离组时跳过查询</button>'
  NightLab.register('cn_igmp_join',factory)
})()

// One clock drives two comparison tracks. All metrics are computed for the displayed workload.
;(()=>{
 const action=(key,text,fail=false)=>'<button type="button" data-k="'+key+'"'+(fail?' class="nFault"':'')+' aria-pressed="false">'+text+'</button>'
 function compare(controls,modes,paint){
  function factory(root,k){
   const buttons=[...root.querySelectorAll('button[data-k]')], slider=root.querySelector('[data-load]'),cv=root.querySelector('canvas')
   let mode,fail,count
   function sync(){
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.k==='fail'?fail:+b.dataset.k===mode))
    if(slider){slider.value=count;root.querySelector('[data-loadout]').textContent=count+' 个'}
   }
   function reset(){mode=0;fail=false;count=7;sync()}
   function take(time){reset();mode=time<9?0:1;sync()}
   function bind(cue){
    buttons.forEach(b=>b.onclick=()=>{
     if(b.dataset.k==='fail')fail=!fail
     else mode=+b.dataset.k
     sync();cue(0)
    })
    if(slider)slider.oninput=()=>{count=+slider.value;sync();cue(0)}
   }
   function draw(t,lab,less){
    const m=lab?mode:+(t>=9), z=lab?t:t-9*m, bad=lab&&fail
    const {label,bg,W,L,C,Y,R,rect,alarm,glow,ease}=k
    bg(115+590*ease(z/8),bad?265:215,bad?R:C)
    rect(24,20,4,24,bad?R:C,2)
    label(modes[m],41,32,W,20,'left')
    rect(24,55,752,1,L,0)
    const info=paint(k,z,m,bad,lab?count:7,less)
    if(bad)alarm(z)
    if(cv.getAttribute('aria-label')!==info)cv.setAttribute('aria-label',info)
    return info
   }
   reset()
   return {draw,bind,reset,take,duration:()=>9,marks:()=>[0,1.5,3,4.5,6,7.5,9],start:()=>0}
  }
  factory.controls=()=>controls
  return factory
 }
 function vertex(k,p,name,c,on=true){
  const [x,y]=p
  if(on)k.glow(x,y,51,c,.27)
  k.ring(x,y,24,c+'66',1.5)
  k.rect(x-20,y-20,40,40,on?c:'#213247',19)
  k.label(name,x,y,on?'#061524':c,17)
 }
 NightLab.register('cn_rpf_check',compare(action(0,'经 A 回源')+action(1,'经 B 回源')+action('fail','停用 RPF',true),
  ['RPF  /  回源下一跳 A','RPF  /  回源下一跳 B'],
  (k,t,m,bad)=>{
   const {label,glass,path,ripple,rect,alarm,C,Y,R,M,B,W,L}=k
   const s=[70,210],r=[448,210],xs=[[249,110],[249,310]],ys=[[705,110],[705,310]],tags=['A','B']
   label(bad?'跳过入口检查':'检查点 R   ·   源 S  →  组 G',774,32,bad?R:B,17,'right')
   for(let j=0;j<2;j++){
    const a=xs[j],pass=j===m||bad, c=pass?(j===m?C:Y):R
    path(...s,...a,B,(t-.4)/1.8)
    path(...a,...r,pass?c:M,(t-2.2)/2.45)
    const y=j?346:74
    label('回源代价 '+(j===m?'2':'5'),a[0],y,j===m?C:M,16)
    vertex(k,a,tags[j],j===m?C:B,t>=2.2)
    const gate=[392,j?238:182]
    rect(gate[0]-5,gate[1]-6,10,12,t>=4.65?c:M,3)
    if(t>=4.65){
     ripple(...gate,c,(t-4.65)/1.25)
     if(!pass){alarm(t-4.65);label('×',gate[0],gate[1],W,20)}
    }
    const status=t<4.65?'待查':pass?'放行':'丢弃'
    label(tags[j]+'  '+status,431,j?301:119,t>=4.65?c:M,17)
    const b=ys[j],seen=+(t>=7.15)+(bad&&t>=8.2?1:0)
    path(...r,...b,C,(t-5)/2.15)
    if(bad)path(...r,...b,Y,(t-6.05)/2.15,j?32:-32)
    vertex(k,b,'H'+(j+1),seen>1?R:C,seen>0)
    label('收到 '+seen+' 份',b[0],j?349:73,seen>1?R:M,16)
   }
   vertex(k,s,'S',B);vertex(k,r,'R',bad?R:C,t>=4.65)
   label('回源查表',594,192,M,16)
   label('R → '+tags[m]+' → S',594,215,C,18)
   label('下游 H1、H2',594,240,M,15)
   const info=bad?'入口不再筛选，两份副本都被复制，两个接收者各得两份。':t<2.2?'同一个包沿两条候选路径传来，R 已选定回源方向。':t<4.65?'检查到达接口是否对应回源下一跳 '+tags[m]+'。':'只接受来自 '+tags[m]+' 的副本，丢弃来自 '+tags[1-m]+' 的副本。'
   glass(24,377,752,46,bad?R:C,.7)
   label(info,400,400,bad?R:C,18)
   return info+' 此处比较源树的入接口，出接口由下游成员状态决定。'
  }))
 NightLab.register('cn_spt_vs_shared',compare(action(0,'源树 · SPT')+action(1,'共享树 · RP')+
  '<label>每组活跃源<input data-load type="range" min="1" max="12" step="1" value="7"><output data-loadout></output></label>'+action('fail','汇聚点故障',true),
  ['SPT  /  各源独立选路','共享树  /  经 RP 汇聚'],
  (k,t,m,bad,n)=>{
   const {label,rect,path,glass,alarm,ripple,C,Y,R,M,B,W,L}=k
   const a=[[63,117],[63,300]], b=[[216,117],[216,300]], mid=[214,208], fork=[365,208],d=[[477,117],[477,300]]
   const blocked=bad&&m,count=(m?1:n)*5
   label('同一组  ·  展示 '+Math.min(n,2)+' 个源的路径',775,32,M,16,'right')
   for(let i=0;i<2;i++){
    path(...a[i],...b[i],M)
    path(...a[i],...mid,M)
    path(...b[i],...fork,M)
    path(...fork,...d[i],M)
   }
   path(...mid,...fork,M)
   for(let i=0;i<Math.min(n,2);i++){
    const c=i?Y:C,u=t-.4-i*.77
    path(...a[i],...(m?mid:b[i]),c,u/1.95)
    if(blocked){ripple(...mid,R,(u-1.95)/.9);alarm(u-1.95);continue}
    path(...(m?mid:b[i]),...fork,c,(u-1.95)/2.2,m?(i?8:-8):0)
    for(const p of d)path(...fork,...p,c,(u-4.15)/2.05,i?7:-7)
   }
   for(let i=0;i<2;i++){
    vertex(k,a[i],'S'+(i+1),i?Y:C,i<n)
    vertex(k,b[i],i?'B':'A',i?Y:C,i<n&&!m&&t>=2.35+i*.77)
    vertex(k,d[i],'H'+(i+1),C,!blocked&&t>=6.6)
   }
   vertex(k,mid,'RP',bad?R:B,m&&t>=2.35)
   vertex(k,fork,'F',C,!blocked&&t>=4.55)
   label('源',63,76,M,16);label('成员',477,76,M,16)
   label(m?'经 RP 的示例代价  6':'沿源树的示例代价  3',270,349,m?Y:C,17)
   label('源到 RP 代价 4，其余边为 1',271,76,M,15)
   glass(534,72,241,282,B,.6)
   label('5 个组 × '+n+' 个源',654,100,W,17)
   for(let j=0;j<5;j++){
    label('G'+(j+1),567,140+27*j,M,15)
    for(let i=0;i<(m?1:n);i++)
     rect(594+i*13,132+27*j,10,16,m?B:i===0?C:i===1?Y:M,3)
   }
   rect(551,275,207,1,L,1)
   label(count+' 棵逻辑树',654,300,m?B:C,23)
   label(m?'每组共用一棵':'每个 (S,G) 一棵',654,331,M,16)
   const info=blocked?'示例没有备用 RP，源流量在汇聚点中断。':bad?'RP 虽然故障，图中的独立源树仍可送达。':m?'共享分支减少树的数量，但此处的汇聚点增加了路径代价。':n===1?'一个源沿近路抵达 F，再分送给两名成员。':'两条近路各自抵达 F，再分送给两名成员。'
   glass(24,377,752,46,blocked?R:C,.7)
   label(info,400,400,blocked?R:C,18)
   return (n===1&&!m&&!bad?'单个源只需一棵树。':info)+' 全部源均向全部组发送，表格按逻辑树计数，不含额外设备状态。'
  }))
})()

