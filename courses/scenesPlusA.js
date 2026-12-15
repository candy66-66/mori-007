// CS 162 · Operating systems / 01–07
// Time is the only playback state. Scrubbing backward reconstructs the same machine.
;(() => {
  const menu = (k, name, entries) => '<label>'+name+' <select data-os-param="'+k+'">'+
    entries.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></label>'
  const fault = (name, id=1) => '<button type="button" class="nFault" data-os-fault="'+id+'">'+name+'</button>'
  const action = name => '<button type="button" data-os-clear>'+name+'</button>'

  function install(key, html, init, paint, beats=1.5, configure=()=>{}) {
    function make(root,kit) {
      const {g,C,Y,B,M,L,R,W,rect,stroke,label,glass,glow,ring,clamp,ease,spring,mix,path,ripple}=kit
      const params=[...root.querySelectorAll('[data-os-param]')]
      const faults=[...root.querySelectorAll('[data-os-fault]')]
      let state
      function sync(){
        for(const el of params)el.value=state[el.dataset.osParam]
        for(const el of faults)el.setAttribute('aria-pressed',String(+el.dataset.osFault===state.bad))
      }
      function reset(){ state={...init,bad:0}; sync() }
      function bind(cue) {
        function play(){sync();cue(0)}
        for(const el of params)el.oninput=()=>{
          const k=el.dataset.osParam
          state[k]=+el.value
          configure(state,k)
          play()
        }
        for(const el of faults)el.onclick=()=>{
          const id=+el.dataset.osFault
          state.bad=state.bad===id?0:id
          configure(state,'bad')
          play()
        }
        for(const el of root.querySelectorAll('[data-os-clear]'))el.onclick=()=>{
          configure(state,'clear')
          state.bad=0
          play()
        }
      }

      function line(x,y,X,Y,c=L,w=1){
        g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);stroke(c,w)
      }
      function tag(x,y,t,c,w=90,h=32,size=16){
        rect(x-w/2,y-h/2,w,h,'#091421',h*.24)
        rect(x-w/2,y-h/2,w,h,c+'1a',h*.24)
        stroke(c+'80',1)
        label(t,x,y,c,size)
      }
      function dot(x,y,c,r=4){
        glow(x,y,r*4,c,.55);rect(x-r,y-r,r*2,r*2,c,r)
      }
      function beacon(x,y,c,u){
        ring(x,y,10,c,1.6);dot(x,y,c);ripple(x,y,c,u)
      }
      function arrow(x,y,X,Y,c,u=-1){
        path(x,y,X,Y,c,u)
        const a=Math.atan2(Y-y,X-x)
        for(const d of [-.55,.55])line(X,Y,X-8*Math.cos(a+d),Y-8*Math.sin(a+d),c,1.8)
      }
      function header(title,note,c=C) {
        rect(22,18,4,20,c,2)
        label(title,38,29,W,19,'left')
        label(note,778,29,c,17,'right')
      }
      function footer(msg,c=C,detail=msg){
        rect(19,382,762,43,'#0c1c2f',10)
        rect(22,393,3,21,c,1)
        label(msg,400,405,c,16)
        return detail
      }
      function alarm(dt){
        if(dt<0||dt>1.1)return
        kit.alarm(dt)
      }
      function burst(x,y,dt){
        if(dt<0||dt>=1)return
        g.save()
        g.globalAlpha=1-ease(dt)
        glow(x,y,78,R,.65)
        ring(x,y,10+42*ease(dt),R,2)
        for(let i=0;i<12;i++){
          const a=i*2.4,r=10+(25+i*2)*spring(dt*.6)
          const dx=Math.cos(a),dy=Math.sin(a)
          line(x+dx*r,y+dy*r,x+dx*(r+9),y+dy*(r+9),i%3?R:Y,1.6)
        }
        g.restore()
      }
      function frame(x,y,w,h,title,c,active=true){
        glass(x,y,w,h,c,active?.76:.24,13)
        label(title,x+16,y+22,active?c:M,16,'left')
        line(x+12,y+42,x+w-12,y+42,c+'47')
      }

      const tools={...kit,line,tag,dot,beacon,arrow,header,footer,alarm,burst,frame}
      function draw(t,lab,less){
        const speed=lab?beats:3
        const z=clamp(t/(speed*6))*6, j=Math.min(5,Math.floor(z)), u=z-j
        const s=lab?state:{...init,bad:0}
        const k={...tools,z,j,u,t,lab,less,s,
          burst:less?()=>{}:burst,
          // Keep the actual value of a moving object even with reduced motion.
          pop:q=>less?clamp(q):spring(q)}
        kit.bg(120+560*ease(z/6),196,s.bad?R:C)
        for(let i=0;i<6;i++){
          const x=22+i*127,c=s.bad?R:C
          rect(x,53,121,2,L,1)
          if(i<=j)rect(x,53,121*(i<j?1:u),2,c,1)
        }
        const report=paint(k)
        if(s.bad)alarm(t)
        return report
      }
      reset()
      return {bind,reset,draw,take:reset,start:()=>0,duration:()=>6*beats,
        marks:()=>Array.from({length:7},(_,i)=>i*beats)}
    }
    NightLab.register(key,Object.assign(make,{controls:()=>html}))
  }

  // 01 · Only dynamic power is modeled. Hold voltage constant while throttling.
  install('os_multicore_power',
    menu('clock','单核目标频率',['1.00 ×','1.50 ×','2.00 ×','2.50 ×'])+
    menu('cores','并行核心',['2 核','3 核','4 核'])+fault('堵住散热口'),
    {clock:2,cores:2},
    ({C,Y,B,M,L,R,W,j,u,z,s,lab,rect,ring,label,glow,line,tag,frame,header,footer,dot,
      clamp,ease,mix,path,ripple,focus,burst,alarm,pop})=>{
      const limit=s.bad?1:2
      const n=2+s.cores
      const ramp=ease(z-1), f=1+(.5*s.clock)*ramp, v=1+.15*s.clock*ramp
      const derate=ease((z-3)*1.5)
      const single=mix(f,Math.min(f,limit/(v*v)),derate)
      const active=j>=4, parallel=active?.75*ease(2*u+2*(j-4)):0
      const each=mix(parallel,Math.min(parallel,limit/(n*.64)),ease((z-4.58)*2.5))
      const watts=single*v*v, total=each*n*.64
      const hot=watts>limit+.001, crowded=total>limit+.001
      const c=hot?R:Y,b=crowded?R:C
      const fmt=x=>x.toFixed(2)
      header('功耗墙   /   C · V² · f','归一化动态功耗上限   '+fmt(limit),s.bad?R:C)
      frame(22,71,362,291,'01   单核   /   '+(hot?'过热':derate>0&&single<f?'热保护降频':'升压提频'),c)
      frame(416,71,362,291,'02   多核   /   独立任务',b,active)
      function silicon(x,y,r,col,lit,phase){
        for(let k=-2;k<=2;k++){
          const d=k*r*.34
          for(const side of [-1,1]){
            line(x-r*side,y+d,x-(r+5)*side,y+d,col+'a0',2)
            line(x+d,y-r*side,x+d,y-(r+5)*side,col+'a0',2)
          }
        }
        rect(x-r,y-r,2*r,2*r,'#081521',5);line(x-r,y-r,x+r,y-r,col)
        if(lit)glow(x,y,r*1.87,col,.24)
        for(const i of [-1,1])for(const l of [-1,1]){
          const d=r*.75
          rect(x-d*(i<0),y-d*(l<0),d-2,d-2,col+(lit?'64':'1e'),2)
        }
        if(lit)path(x-r*.7,y,x+r*.7,y,col,phase%1.35)
      }
      silicon(95,174,36,c,true,z*single*2.2)
      ring(95,174,54,L,2);ring(95,174,54,c,3,watts/limit)
      if(hot){
        for(let i=0;i<5;i++)dot(64+i*16,151-(z*56+13*i)%31,R,2)
        burst(95,174,z-2);alarm((z-2)*2)
      }
      for(let i=0;i<n;i++){
        const x=467+56*(i%2),y=148+53*Math.floor(i/2)
        const lift=active?pop((z-4)*2.6-i*.15):0
        silicon(x,y,17+5*Math.sin(Math.PI*lift),active?b:M,active,z*1.85+i/3)
        if(active)ripple(x,y,b,(z-4)*2.2-i*.23)
      }
      function stats(x,count,V,F,p,d,c,on){
        label(count+' × '+fmt(V)+'² × '+fmt(F),x+326,145,on?W:M,17,'right')
        label(on?fmt(p)+' P₀':'待分配',x+326,188,on?c:M,28,'right')
        const w=312, start=x+25,scale=w/5.5
        rect(start,241,w,10,L,4)
        rect(start,241,Math.min(p*scale,w),10,c,4)
        const bar=start+limit*scale
        line(bar,231,bar,259,W,2);label('上限',bar,273,M,14)
        label('吞吐',start,323,M,16,'left')
        for(let k=0;k<12;k++)rect(start+54+13*k,315,10,15,d>k/4?c:L,2)
        label(on?fmt(d)+' ×':'—',start+w,323,c,20,'right')
      }
      stats(22,1,v,single,watts,single,c,true)
      stats(416,n,.8,each,total,each*n,b,active)
      if(j===2||j===4)focus(j===2?203:597,216,368,297,.75*Math.sin(u*Math.PI),j===2?c:b)
      const cost=fmt((1+.5*s.clock)*(1+.15*s.clock)**2)
      const out=[
        '基准核每拍完成一份工作，C 与活动率都归一化。',
        '升频同时升压，电压的影响要乘两次。',
        '目标功耗 '+cost+' P₀，'+(hot?'超出散热预算，不能持续维持。':'仍在预算内，无需降频。'),
        '固定电压，持续频率取目标值与预算 ÷ V² 中较小者。',
        '把独立工作分到 '+n+' 核，每核目标频率 0.75、相对电压 0.80。',
        '理想并行吞吐 '+fmt(n*each)+' 倍，串行依赖和调度开销尚未计入。'
      ]
      return footer(out[j],hot||crowded||s.bad?R:active?C:Y)
    })

  // 02 · The two stack pointers denote separate stacks, not access boundaries.
  install('os_proc_vs_thread',
    menu('mode','执行关系',['同进程线程','独立进程'])+menu('value','写入值',['7','42','99'])+fault('误把堆地址当私有'),
    {mode:0,value:1},
    ({C,Y,B,W,M,L,R,j,u,z,lab,s,header,footer,label,frame,rect,glass,tag,line,path,ripple,
      dot,focus,alarm,burst,pop})=>{
      const split=lab?s.mode===1:j>=3, bad=!!s.bad
      const val=[7,42,99][s.value]
      const a=lab?z/2:z<3?z:z-3, phase=lab?Math.floor(z/2):j%3
      const write=a>=1.42, observed=a>=2.46, conflict=bad&&observed
      const tone=conflict?R:C
      header('地址空间   /   两条执行流',split?'两个进程  ·  未建立共享映射':'同一进程  ·  两份执行现场',tone)
      if(!split)frame(32,72,736,292,'PID 41     /     同一张页表',C)
      for(let i=0;i<2;i++){
        const x=48+370*i,c=i?Y:C
        if(split)frame(x-16,72,366,292,'PID '+(41+i)+'     /     页表 '+(i?'B':'A'),c)
        const y=168
        tag(x+61,y,i?'乙  /  T2':'甲  /  T1',c,118,44)
        path(x+120,y,x+181,y,c,a*1.5)
        glass(x+181,126,148,80,c,.58,9)
        label((i?'乙':'甲')+' 栈   SP ↓',x+255,146,c,16)
        rect(x+193,164,124,30,c+'21',5)
        label('local = '+(i?8:3),x+255,179,W,16)
        if(!phase)ripple(x+181,y,c,a*1.5-.73)
      }
      const upper=split?2:1
      for(let i=0;i<upper;i++){
        const center=split?215+370*i:400, col=i?Y:C
        const size=split?156:224,delta=split?84:128
        const sharedValue=write&&!i?val:0
        for(const heap of [0,1]){
          const x=center+(heap?delta:-delta)
          const err=heap&&conflict
          const color=err?R:heap?B:col
          glass(x-size/2,244,size,102,color,.66,10)
          label(heap?'堆  0x6000':'全局  0x2000',x,265,color,15)
          const valueLift=i?0:err?pop((a-2.46)*2.4):pop((a-1.42)*2.4)
          label(heap&&err?'−1':sharedValue,x,305-5*Math.sin(valueLift*Math.PI),err?R:W,27)
          if(!i)ripple(x,301,color,(a-1.42)*2.5)
        }
      }
      const ends=[split?131:272,split?299:528]
      for(const X of ends)path(109,191,X,244,C,(a-1)/.42,9)
      const peer=split?669:528
      if(bad)path(479,191,peer,244,R,(a-2)/.46,6)
      else path(peer,244,479,191,Y,(a-2)/.46,6)
      if(observed&&!bad)tag(479,218,'读到 '+(split?0:val),Y,98,28,15)
      if(conflict){burst(peer,320,(a-2.46)*2);alarm((a-2.46)*2)}
      if(!lab&&j===3)focus(585,218,374,300,.8*(1-u),Y)
      const msg=conflict?'乙写回 −1。甲再读同一堆对象也得到 −1，独立栈挡不住这次覆盖。':
        phase===0?'每条执行流都有自己的 SP 与局部变量。独立栈并不等于硬件隔离。':
        phase===1?'甲把全局量和堆对象都改成 '+val+'。'+(split?'乙的副本没有变化。':'两条线程共用这份映射。'):
        bad?'乙误以为私有，准备改写堆对象。':split?'乙从相同的虚拟地址读到自己的初值 0。':'按先写后读的同步顺序，乙从共享堆读到 '+val+'。'
      return footer(msg,bad?R:split?Y:C)
    },1.5,(s,k)=>{if(k==='bad'&&s.bad)s.mode=0;if(s.mode)s.bad=0})

  install('os_paging_scatter',
    menu('pages','申请页数',['1','2','3','4'])+fault('占掉两框'),
    {pages:2},
    ({C,Y,B,M,L,W,R,j,z,u,s,header,footer,rect,label,glass,tag,dot,line,path,ripple,
      pop,focus,burst,alarm})=>{
      const n=1+s.pages, free=s.bad?[1,3]:[1,9,3,6]
      const fit=n<=free.length, fail=n>1, paged=j>=2, missing=paged&&!fit
      const col=missing||!paged&&fail&&j===1?R:C
      const page=n>1?1:0, va=128*page+12
      const x=i=>71+i*73
      header('物理内存   /   '+(paged?'分页映射':'单对 Base & Bound'),n+' 页申请     '+n*128+' B   ·   每框 128 B',col)
      label('空闲 '+free.length+' 框   /   最大连续 1 框',31,84,W,16,'left')
      tag(671,84,s.bad?'框 9、6 已占用':'浅色为空闲框',s.bad?R:M,196,28,15)
      for(let i=0;i<10;i++){
        const k=free.indexOf(i), open=k>=0
        const done=fit&&k<n&&open&&paged&&z>=3.30+k*.14
        const c=done?k===page?Y:C:open?B:L
        const xx=x(i)
        rect(xx-31,109,62,69,open?c+'26':'#152236',7)
        if(!open){
          for(let r=0;r<6;r++)line(xx-24+r*8,156,xx-16+r*8,132,L,3)
        }else{
          line(xx-25,110,xx+25,110,c,2)
          label(done?'P'+k:'空',xx,149,c,17)
        }
        label('F'+i,xx,124,open?W:M,14)
      }
      if(!paged){
        const start=j?1:0
        const X=x(start)-31
        const w=73*n-11
        glass(X,229,w,54,col,.8,8)
        for(let i=0;i<n;i++){
          const xx=x(i+start)
          label('P'+i,xx,257,col,17)
          if(j)path(xx,229,xx,180,i?R:C,u*2)
        }
        label('连续申请   /   '+n*128+' B',745,255,col,17,'right')
        if(j===1&&fail){burst(x(2),178,u*2-.86);alarm(u*2-.86)}
        tag(400,335,j===0?'单个物理区间必须覆盖整段':fail?'框 2 已占用，其他起点也没有足够长的空洞':'只要一框，直接装入 F1',col,572,42,17)
      }else{
        const dx=i=>400+(i-(n-1)/2)*158
        for(let i=0;i<n;i++){
          const a=free[i],selected=i===page
          const v=(z-3-.14*i)/.30
          const X=dx(i),c=!fit?R:selected?Y:C
          if(fit){
            path(X,251,x(a),180,c,j>=3?v:-1)
            if(j>=4&&selected)path(X,251,x(a),180,Y,(z-4)*1.35)
          }
          tag(X,273,'P'+i+(j<3?'':fit?'  →  F'+a:'  未分配'),c,132,43,17)
          ripple(X,273,c,(z-2)*2-i*.18)
        }
        if(missing){
          burst(400,228,(z-3)*2);alarm((z-3)*2)
          label('还缺 '+(n-free.length)+' 个页框，本次分配整体失败',400,337,R,19)
        }else{
          const t=j<4?'虚拟页号连续，物理页框号可以跳跃。':j===4?
            'VA '+va+'    =    P'+page+' × 128  +  12':'PA    =    '+free[page]+' × 128  +  12    =    '+(128*free[page]+12)
          label(t,400,337,j>=4?Y:W,19)
          if(j>=4)focus(x(free[page]),144,70,79,.7,Y)
        }
      }
      const desc=[
        '把空闲容量与最大连续空间分开计数。',
        fail?'物理地址等于基址加偏移，单个基址不能绕过中间的占用。':'请求只有一页，连续分配也能成功。',
        '每 128 字节一页。每页单独找一框，页内仍须连续。',
        '页表记录每一页的位置，装入顺序无需按物理地址排序。',
        '用虚拟地址除以 128，商查页表，余数 12 原样保留。',
        '换掉页号再加原偏移，选中的物理框给出了新的地址。'
      ]
      return footer(missing?'分页消除了对整段连续空间的要求，但不能凭空增加物理容量。':desc[j],col)
    })

  // 03 · Illustrative interrupt-gate ABI. The number in the system-call register
  // is deliberately distinct from the hardware vector.
  const events=['系统调用','同步异常','外部中断']
  install('os_trap_vector',menu('event','事件',events)+fault('破坏向量入口'),{event:0},
    ({C,Y,B,M,W,L,R,s,lab,j,z,u,header,footer,frame,rect,label,line,tag,arrow,path,beacon,
      glow,dot,focus,alarm,burst,ripple})=>{
      const i=lab?s.event:Math.floor(j/2)
      const q=lab?z/3:z-2*i
      const c=[C,Y,B][i],bad=s.bad
      const row=n=>153+62*n, y=row(i)
      const nums=['0x80','0x0E','0x20']
      const target=['系统调用门','缺页处理','时钟处理']
      const after=['按服务号选 read','补页后重试    /    PC = 0x1200','恢复被打断处    /    PC = 0x1204']
      const msg=['程序发出请求，向量先选内核入口，服务号再选 read。',
        '访存指令触发缺页，假定页可调入。修复映射后再执行这条指令。',
        '定时器独立于当前指令。这里假定调度器仍让原线程继续。']
      const invalid=bad&&q>=.55
      header('受控入口   /   '+events[i],'示例向量  '+nums[i]+'     ·     '+(invalid?'入口无效':q<.55?'保存现场':'内核态'),bad?R:c)
      frame(22,75,191,252,'来源   /   CAUSE',c)
      frame(280,75,237,252,'向量表   /   IDT',bad?R:c)
      frame(585,75,192,252,'内核处理入口',invalid?R:c,!invalid)
      for(let n=0;n<3;n++){
        const active=i===n, y=row(n), hue=active?c:M
        const t=active&&bad?R:hue
        const src=['int 0x80','load [p]','定时器到期'][n]
        if(active)rect(33,y-23,168,46,hue+'1c',8)
        label(src,116,y,hue,17)
        arrow(212,y,278,y,active?c:L,active?q/.55:-1)
        tag(329,y,nums[n],hue,75,36)
        label(active&&bad?'无效门':target[n],439,y,t,16)
        arrow(517,y,581,y,active&&!bad?c:L,active&&!bad?(q-.66)/.52:-1)
        if(bad&&active){
          line(542,y-9,558,y+9,R,3);line(542,y+9,558,y-9,R,3)
        }
        tag(681,y,['sys_entry','page_fault','timer_tick'][n],active&&!bad&&q>=1.1?hue:M,161,37)
      }
      if(q>.55&&q<1.16)focus(399,y,230,53,.79,bad?R:c)
      if(invalid){
        burst(452,y,(q-.55)*2)
        alarm(2*(q-.55))
      }
      const end=invalid?'受控入口检查失败    /    另行处理异常':q>=1.1?after[i]:
        ['寄存器中另放服务号','保存出错指令的位置','在指令边界接收事件'][i]
      if(q>=1.1&&!bad)path(684,328,603,353,c,(q-1.1)*2)
      tag(400,353,end,invalid?R:c,403,36)
      return footer(invalid?'入口无效，不会跳到应用指定的地址。具体的二次异常处理取决于体系结构。':
        q<1?['这里选用软中断式系统调用，另一些体系结构有专用快速入口。',
          '当前访存才触发这次缺页。停在访存之前，这个异常就不会发生。',
          '外部时钟到期，即使用户代码没有主动请求，也能把控制权交给内核。'][i]:msg[i],
        invalid?R:c)
    })

  install('os_partial_order',
    menu('work','工时',['2 拍','4 拍','6 拍'])+fault('用 sleep 替代 join')+fault('用 yield 替代 join',2),
    {work:1},
    ({C,Y,R,M,W,L,B,s,z,j,u,header,footer,frame,rect,label,line,tag,arrow,path,beacon,ring,
      clamp,ease,glow,ripple,dot,focus,alarm,burst})=>{
      const d=2+s.work*2, weak=s.bad, c=weak?R:C
      const method=['join','sleep','yield'][weak]
      const x=n=>145+600*n/(d+3)
      const w=x(d),e=x(d+1),a=x(weak===1?1:weak?0:d+1),r=x(weak===1?1.6:weak?.6:d+2)
      const time=z<1.4?d*z/1.4:Math.min(d+3,d+(z-1.4))
      const read=weak?time>=(weak===1?1.6:.6):z>=4
      const wrote=z>=1.4,done=z>=2.4,joined=!weak&&z>=3.4
      header('并发偏序   /   一条可行时间线',method+'    ·    工作者耗时 '+d+' 拍',c)
      label('主线程',76,226,Y,17);label('工作者',76,120,C,17)
      for(let i=0;i<=d+3;i++){
        line(x(i),88,x(i),262,L+'aa')
        label(i,x(i),76,M,14)
      }
      const xNow=x(Math.min(time,d+3))
      line(xNow,88,xNow,266,c+'b0',1.4)
      rect(x(0),107,w-x(0),26,C+'22',7)
      label('计算  2 + 3',x(d/2),120,C,16)
      path(x(0),120,w,120,C,z/1.4)
      arrow(w+19,120,e-18,120,C,z-1.4)
      if(!weak){
        rect(x(0),213,a-x(0),26,Y+'1e',7)
        label(joined?'等待结束':'join 等待工作者退出',x((d+1)/2),226,Y,16)
        arrow(e,140,a,205,Y,z-2.4)
        arrow(a+18,226,r-18,226,Y,(z-3.4)/.6)
      }else{
        path(x(0),226,a,226,Y,time)
        arrow(a+16,226,r-16,226,R,(time-(weak===1?1:0))/.6)
        label('缺少 E → J',e,179,R,16)
        for(let i=0;i<4;i++)line(e-16+10*i,196,e-11+10*i,196,R,2)
        alarm((time-(weak===1?1.6:.6))*2)
        burst(r,226,(time-(weak===1?1.6:.6))*2)
      }
      for(const [xx,yy,t,ok,h] of [[w,120,'W',wrote,C],[e,120,'E',done,C],[a,226,weak?'↩':'J',weak||joined,Y],[r,226,'R',read,c]]){
        if(ok)glow(xx,yy,38,h,.52)
        rect(xx-16,yy-16,32,32,'#0d1c2e',16);ring(xx,yy,16,ok?h:M,2)
        label(t,xx,yy,ok?h:M,17)
      }
      tag(134,315,'原子格   '+(wrote?5:0),C,205,55,19)
      tag(400,315,weak?'W → E   /   ↩ → R':'W → E → J → R',c,252,55,18)
      tag(666,315,'读数   '+(read?weak?0:5:'—'),read?c:M,205,55,19)
      ripple(134,315,C,(z-1.4)*1.8)
      if(!weak)ripple(666,315,Y,(z-4)*1.6)
      const why=['先在主线程调用 join，返回时刻还未确定。',
        'W 把结果 5 写到答案格，写入先于工作线程退出。',
        'E 标记线程结束。先调用 join 不代表先从 join 返回。',
        'J 是 join 成功返回，此时工作线程的写入已对主线程可见。',
        '主线程执行 R，观察到已经发布的答案 5。',
        '只需证明这些先后约束，其他无关指令仍可以穿插。']
      const fail=weak===1?'睡一拍就醒来，工作者还未完成。':'yield 允许主线程很快再次运行。'
      return footer(weak?(read?fail+'原子格避免数据竞争，但不能保证读到新值。':'撤掉等待关系后，主线程可以在写入前读取答案。'):why[j],c)
    })

  // 04 · Five child slots in a deliberately small process table.
  const signals=['SIGINT','SIGTERM','SIGKILL']
  install('os_signal_zombie',
    menu('sig','信号',signals)+action('回收子进程')+fault('忘记 wait'),{sig:1},
    ({C,Y,B,M,W,L,R,lab,j,z,u,s,header,footer,label,rect,glass,frame,line,tag,arrow,path,
      ripple,dot,beacon,focus,burst,alarm,ring})=>{
      if(lab&&s.drain){
        const taken=Math.min(5,Math.floor(z+.21)),current=Math.min(4,taken)
        header('waitpid   /   领取退出状态','待回收   '+(5-taken)+' / 5',C)
        frame(44,80,227,136,'父进程    /    PID 41',Y)
        label('waitpid(−1, …)',157,168,Y,19)
        frame(475,80,280,136,'已回收子进程',C)
        label(taken?'PID '+(100+taken)+'   /   SIGKILL':'等待返回',615,168,C,19)
        path(271,147,475,147,C,u*1.25)
        label('进程表   /   本次按 PID 递增返回，实际顺序未指定',36,251,M,16,'left')
        for(let i=0;i<5;i++){
          const x=99+150*i,free=i<taken
          glass(x-67,275,134,82,free?C:R,.72,11)
          label(free?'—':'PID '+(101+i),x,297,free?M:Y,17)
          label(free?'空闲':'Z  /  僵尸',x,333,free?C:R,16)
          ripple(x,316,C,(z-.79-i)*1.9)
        }
        if(taken<5)focus(99+150*current,316,142,90,.62,Y)
        return footer(taken<5?'每次成功的 waitpid 领取一个孩子的退出记录，相应槽位即可复用。':
          '五份记录均已领取。这个父进程没有其他孩子，再次 waitpid 返回 −1，errno 为 ECHILD。',C)
      }
      const idx=lab?s.sig:j===0?0:j<4?1:2
      const bad=s.bad, sig=signals[idx]
      const a=bad?z:lab?z/2:j===0?u:z-(j<4?1:4)
      const count=bad?Math.min(5,Math.floor(z+.10)):0, full=count===5
      const dead=idx===2||idx===1&&a>=1
      const landed=bad?u>.52:a>=(idx===2?.50:.35)
      const reaped=!bad&&dead&&(lab?a>=2.30:j===3||j===5)
      const zombie=bad?count>0:dead&&landed&&!reaped
      const pid=bad?101+Math.min(count,4):lab?101:j<4?101:102
      const c=bad?R:idx===2?B:idx?Y:C
      header('POSIX 信号   /   '+sig,'子进程槽  '+(bad?count: +zombie)+' / 5   等待回收',bad?R:C)
      frame(21,75,187,147,'信号来源',c)
      frame(304,75,196,147,'子进程 · '+(full?'—':pid),c,!full)
      frame(594,75,185,147,'父进程',bad?R:Y)
      tag(114,151,sig,c,136,42,19)
      label(idx===0?'前台组成员':'kill(pid, sig)',114,195,M,15)
      path(208,160,304,160,c,full?-1:bad?u/.52:a/(idx===2?.50:.35))
      const statuses=['捕获后继续','清理并退出','不可捕获']
      label(full?'没有空槽':statuses[idx],402,151,c,18)
      label(full?'fork 失败':bad?landed?'被终止':'运行中':reaped?'已回收':zombie?'Z  /  等待回收':idx===1&&landed?'处理退出请求':'正在运行',402,193,W,16)
      label(bad?'未调用 wait':'waitpid',686,151,bad?R:Y,18)
      label(bad?'不取退出状态':reaped?idx===2?'SIGKILL':'退出码 0':'等待退出报告',686,194,W,15)
      if(!bad)path(500,161,594,161,Y,reaped?(lab?a-2.3:u)*1.9:-1)
      else{line(535,150,555,170,R,2);line(555,150,535,170,R,2)}
      label('进程表   /   只看这 5 个子槽',29,252,M,16,'left')
      for(let i=0;i<5;i++){
        const x=99+150*i
        const used=bad?i<count:!i&&zombie
        const running=bad?i===count&&!full:!i&&!reaped&&!zombie
        const col=used?bad?R:Y:running?C:M
        glass(x-67,275,134,82,col,used||running?.83:.25,11)
        label(used||running?'PID '+(bad?101+i:pid):'—',x,297,col,17)
        label(used?'Z  /  僵尸':running?'运行中':'空闲',x,333,col,16)
        if(used)ripple(x,313,col,bad?(z-i-.9)*2:a-1)
      }
      if(full){burst(402,152,u*1.6);alarm(u*1.8);focus(400,316,752,92,.70,R)}
      if(bad)return footer(full?'模拟子槽已满。再 fork 无处登记，须先 wait 回收。':'子进程被终止后留下退出记录。父进程继续创建，却从未领取记录。',R)
      if(reaped)return footer(idx===2?'waitpid 取回终止原因。应先检查 WIFSIGNALED，再解释信号编号。':
        'waitpid 取走退出码并释放子槽。再次等待同一个已回收的孩子会失败。',C)
      if(zombie)return footer('此时只剩内核中的退出记录，进程不再执行，也不再持有原来的用户地址空间。',Y)
      return footer(['这里安装了 SIGINT 处理函数，处理后仍可继续。默认行为是终止。',
        'SIGTERM 可以捕获。本例处理函数置退出标记，主循环清理后正常退出。',
        'SIGKILL 不能捕获、阻塞或忽略。子进程没有机会自行清理。'][idx],c)
    },1.4,(s,k)=>{
      s.drain=k==='clear'
      if(k==='bad'&&s.bad)s.sig=2
      if(k==='sig')s.bad=0
    })

  // 05 · A simplified direct path. Completion at write() need not imply durability.
  install('os_driver_dispatch',
    menu('device','输出对象',['文件','终端','套接字'])+fault('关闭 fd 后再写'),{device:0},
    ({C,Y,B,M,W,R,L,s,lab,z,j,u,header,footer,label,rect,line,tag,ring,dot,glass,g,stroke,
      path,arrow,beacon,ripple,focus,burst,alarm})=>{
      const i=lab?s.device:j<3?0:j===3?1:2
      const h=[C,Y,B],bad=s.bad,c=bad?R:h[i],fd=[3,1,5][i]
      const dx=lab?(z-2)/3.4:j<3?z-2:j===5?1:u
      const all=!lab&&j===5
      const names=['普通文件','终端','套接字']
      header('统一接口   /   write('+fd+', buf, 4)',bad?'描述符无效':all?'同一调用约定   ·   三条路径':'目标   ·   '+names[i],c)
      label('用户态',99,89,M,16);label('内核查表',292,89,M,16)
      label('分层处理',505,89,M,16);label('设备驱动',703,89,M,16)
      line(189,72,189,359,L,1.4)
      glass(22,159,151,126,c,.6)
      label('4 B',97,187,W,20)
      for(let a=0;a<4;a++)tag(49+a*32,222,'DATA'[a],c,27,29,15)
      label('fd = '+fd,97,260,c,17)
      path(173,222,217,222,c,z*1.5)
      glass(218,109,156,233,c,.62)
      for(let n=0;n<3;n++){
        const y=147+n*75,lit=i===n||all
        const b=!lit?M:bad?R:h[n]
        if(lit)rect(226,y-24,140,48,b+'1d',8)
        label([3,1,5][n],243,y,b,17);label(bad&&i===n?'空槽':names[n],308,y,b,16)
        const linked=lit&&!bad&&j>=2
        const ink=linked?h[n]:M
        arrow(373,y,417,y,linked?ink:L,linked?dx*3:-1)
        tag(505,y,['文件系统 · 块层','TTY 行规程','协议栈'][n],ink,169,46,16)
        arrow(591,y,633,y,linked?ink:L,linked?(dx-.42)*2.35:-1)
        glass(635,y-30,141,60,ink,linked?.85:.27,9)
        label(['磁盘','终端','网卡'][n],737,y,ink,16)
        const X=673
        if(!n){
          ring(X,y,19,ink,1.6);ring(X,y,11,ink,1);dot(X,y,ink,2)
          const a=linked?z*6:0
          line(X+20,y+18,X+Math.sin(a)*8,y+Math.cos(a)*8,ink,2)
        }else if(n===1){
          g.beginPath();g.roundRect(X-22,y-15,44,30,4);stroke(ink,1.7)
          line(X-14,y-6,X-8,y,ink,2);line(X-8,y,X-14,y+6,ink,2)
          if(!linked||Math.sin(16*dx)>0)line(X-2,y+6,X+10,y+6,ink,2)
        }else{
          for(let q=-1;q<=1;q++){
            line(X-19,y,X+15,y+q*14,ink,1.4)
            dot(X+15,y+q*14,ink,3)
          }
          dot(X-19,y,ink,4)
        }
        if(lit)ripple(292,y,b,(z-1)*1.45)
        if(linked)ripple(X,y,b,(dx-.78)*3)
      }
      if(j===1)focus(296,147+i*75,151,55,.8,c)
      if(bad){burst(294,147+i*75,z-1);alarm((z-1)*2)}
      label(bad?'−1    /    EBADF':j<2?'查找打开的对象及其操作表':
        all?'文件、终端与网络，各自定义完成语义':['文件写入   /   示意直达设备的路径','终端输出   /   交给 TTY 处理','网络发送   /   已连接套接字'][i],506,357,c,16)
      const notes=['为便于观察，省略缓存和异步回写。write 成功并不承诺已持久化。',
        '终端可做行规程转换。请求的 4 字节未必是最终显示的字符数。',
        '套接字接受字节后由协议栈组织发送。返回成功不代表对方已经读到。']
      return footer(bad?'已关闭且尚未复用的 fd 找不到对象，调用返回 −1，没有驱动收到数据。':
        j===0?'应用提供描述符、缓冲区和字节数。三个输出对象都能使用这组参数。':
        j===1?'fd 只在本进程表内有意义，真正的操作函数由它引用的对象决定。':
        all?'调用接口相同，内核路径、缓冲策略和完成保证都可能不同。':notes[i],c)
    })

  install('os_open_file_desc',
    menu('alias','第二个描述符',['dup(3)','重新 open'])+
    menu('rw','打开方式',['只读','读写'])+fault('拿只读 fd 写入'),
    {alias:0,rw:0},
    ({C,Y,B,M,W,R,L,s,z,j,u,header,footer,label,rect,tag,glass,frame,line,path,arrow,
      glow,ripple,focus,burst,alarm,ease,mix})=>{
      const split=s.alias===1, bad=s.bad, mode=s.rw?'O_RDWR':'O_RDONLY'
      const lines=['open → fd 3',split?'open → fd 4':'dup(3) → fd 4','read(3, …, 3)',
        bad?'write(4, …, 2)':'read(4, …, 2)','close(3)','close(4)']
      const done=z>=j+.42
      const phase=j-Number(!done)
      const ext=phase>=1, fd3=phase>=0&&phase<4, fd4=ext&&phase<5
      const f0=+fd3+(!split&&+fd4),f1=split&&+fd4
      const denied=bad&&phase>=3
      const offset=[phase<2?0:split||bad||phase<3?3:5,phase>=3&&!bad?2:0]
      const tone=denied?R:j===1||j===3?Y:C
      header('打开文件描述   /   '+lines[j],(split?'两次 open':'dup 共享')+'   ·   '+mode,tone)
      frame(22,75,160,226,'进程 fd 表',C)
      frame(261,75,285,226,'内核打开文件描述',Y)
      frame(626,75,152,226,'同一个文件',B)
      const y=n=>163+n*81
      for(let n=0;n<2;n++){
        const used=n?fd4:fd3, col=n?Y:C
        const to=n&&split?1:0
        tag(102,y(n),'fd '+(n+3)+(used?'':'   空'),used?col:M,121,43)
        if(used||j===n&&!done)arrow(181,y(n),261,y(to),col,j===n?u*2.3:-1)
        if(used&&j===n+2)path(180,y(n),261,y(to),bad&&n?R:col,u*2.3)
        const count=n?f1:f0
        if(!n||split){
          const active=count>0,src=n?Y:C
          const x=402
          rect(272,y(n)-35,263,70,active?src+'14':'#091625',9)
          label('OFD '+(n?'B':'A'),288,y(n)-13,active?src:M,16,'left')
          label(active?mode:phase<n?'未打开':'已释放',514,y(n)-13,M,15,'right')
          label('偏移  '+(active?offset[n]:'—'),288,y(n)+15,active?W:M,17,'left')
          label('引用  '+Number(count),514,y(n)+15,active?Y:M,17,'right')
          if(active)path(546,y(n),626,201,B,j-2===n?(u-.42)*2:-1)
          if((j===2&&!n)||(j===3&&n===+split))ripple(x,y(n),tone,(u-.42)*1.9)
        }else label('没有第二个 OFD',402,y(n),M,16)
      }
      for(let i=0;i<3;i++){
        rect(648,132+i*15,106,10,B+'3c',3)
        rect(648,132+i*15,64+i*13,10,B+'a8',3)
      }
      label('inode  71',702,202,W,17)
      label('8 字节',702,231,B,16)
      label('仍然存在',702,266,M,15)
      if(bad&&j===3){burst(402,y(+split),(u-.42)*1.9);alarm((u-.42)*1.9)}
      label('文件内容',76,344,M,16)
      for(let i=0;i<8;i++){
        const xx=170+i*74
        const reading=j===2&&i<3||!bad&&j===3&&i>=(split?0:3)&&i<(split?2:5)
        tag(xx,344,'ABCDEFGH'[i],reading?tone:M,61,34,17)
        if(i===offset[0]&&f0)rect(xx-31,319,62,3,C,1)
        if(i===offset[1]&&f1)rect(xx-31,367,62,3,Y,1)
      }
      const msgs=[
        '创建 A。访问模式和下一次读取位置都存放在打开文件描述中。',
        split?'同一个文件重新打开，B 有独立偏移 0。':'fd 4 也指向 A。引用数变成 2，只有一个偏移量。',
        'fd 3 读出 ABC，A 的偏移从 0 推进到 3。',
        bad?'向只读描述符写入失败，errno 为 EBADF。两个字节都没写，偏移不动。':
          split?'fd 4 从 B 的偏移 0 读 AB，B 变成 2，A 仍是 3。':'fd 4 接着读 DE，共享偏移从 3 推进到 5。',
        split?'fd 3 关闭，A 的最后一个引用消失，B 保持原状。':'关闭 fd 3 后，fd 4 仍持有 A，偏移保持不变。',
        '这里没有其他引用。最后一次 close 释放打开文件描述，文件内容仍在。'
      ]
      return footer(msgs[j],tone)
    },1.55,(s,k)=>{if(k==='bad'&&s.bad)s.rw=0;if(s.rw)s.bad=0})

  // 06 · Capacity is tiny on purpose; start near the end to reveal wrap-around.
  install('os_pipe_eof',
    menu('len','写入字节',['1','2','3','4'])+fault('子进程保留写端')+fault('读者提前退出',2),
    {len:2},
    ({C,Y,B,L,W,M,R,s,j,u,z,header,footer,label,rect,frame,tag,ring,g,stroke,glow,dot,line,path,
      ripple,beacon,burst,alarm,focus,clamp,ease,mix})=>{
      const n=s.len+1, bytes='ABCD'.slice(0,n)
      const leak=s.bad===1, broken=s.bad===2, fail=broken&&j>=2
      const sent=fail?0:j<2?0:j===2?Math.min(n,Math.floor(u*1.45*n)):n
      const m=Math.min(2,n)
      const read=fail?0:j<3?0:j===3?Math.min(m,Math.floor(u*1.45*m)):
        j===4?m+Math.min(n-m,Math.floor(u*1.35*(n-m))):n
      const inParent=j===0,outParent=j<4&&!fail
      const inChild=!broken||!j,outChild=j===0||leak
      const readers=+inParent+inChild,writers=+outParent+outChild
      const c=fail||leak&&j>=4?R:C
      const H=(3+read)%4,T=(3+sent)%4
      const blocked=j===5&&leak
      header('匿名管道   /   pipe → fork','读端引用  '+readers+'     ·     写端引用  '+writers,c)
      function ends(x,who,input,output,ink,msg){
        frame(x,89,186,230,who,ink)
        tag(x+93,169,input?'r   读端':'r   已关闭',input?Y:M,144,41)
        tag(x+93,224,output?'w   写端':'w   已关闭',output?leak&&x>400?R:C:M,144,41)
        label(msg,x+93,284,ink,16)
      }
      ends(22,'父进程',inParent,outParent,fail?R:C,fail?'SIGPIPE':j>=4?'不再写入':j>=2?'写 '+bytes:'准备发送')
      ends(592,'子进程',inChild,outChild,leak?R:Y,broken&&j?'已退出':blocked?'阻塞中':j===5?'read → 0':read?'收到 '+bytes.slice(0,read):'等待读取')
      const center=207
      ring(400,center,123,L,1)
      ring(400,center,114,L,2)
      ring(400,center,114,c,2.5,(sent-read)/4)
      const pos=i=>[400+86*Math.sin(i*Math.PI/2),center-86*Math.cos(i*Math.PI/2)]
      const writing=j===2&&!fail, draining=(j===3||j===4)&&!fail
      if(writing&&sent<n){
        const [x,y]=pos(T)
        path(208,224,x,y,C,(u*1.45*n)%1,[-43,-96,42,-22][T])
      }else if(fail){
        path(208,224,260,224,R,(z-2)*2)
        line(252,214,268,234,R,2);line(268,214,252,234,R,2)
        burst(260,224,(z-2)*2-.84);alarm((z-2)*2-.84)
      }else if(outParent)path(208,224,281,224,C)
      if(draining&&read<sent){
        const [x,y]=pos(H)
        path(x,y,592,169,Y,j===3?(u*1.45*m)%1:(u*1.35*(n-m))%1,[-25,-23,24,-78][H])
      }else if(inChild)path(517,169,592,169,Y)
      for(let i=0;i<4;i++){
        const serial=(i+1)%4
        const [x,y]=pos(i),filled=serial<sent&&serial>=read
        const hue=filled?C:M
        tag(x,y,i+'   '+(filled?bytes[serial]:'·'),hue,58,37,17)
        if(writing)ripple(x,y,C,(u*1.45*n-serial-1))
        if(draining)ripple(x,y,Y,j===3?u*1.45*m-serial-1:serial>=m?u*1.35*(n-m)-serial+m-1:-1)
      }
      label((sent-read)+' / 4',400,190,c,22)
      label('缓冲字节',400,221,M,15)
      if(j===5&&!broken){
        if(leak){alarm(u*1.8);burst(685,224,u*1.4);focus(685,224,155,51,.75,R)}
        else ripple(685,285,Y,u*1.4)
      }
      const lineText=fail?'无读者    /    默认终止写进程':j===5?blocked?'缓冲已空    /    写端引用仍为 1':'缓冲已空    /    无写端    /    EOF':
        '下次读槽  '+H+'      ·      下次写槽  '+T+'      ·      顺时针'
      label(lineText,400,355,c,17)
      const notes=['fork 后双方都有两端的引用。这个示意缓冲从槽 3 开始使用。',
        broken?'父关读端，子进程退出。最后一个读端已关闭。':leak?'父关读端，子遗漏关闭自己的写端。':'父进程关闭读端，子进程关闭写端，只保留单向通路。',
        '父写 '+bytes+'。环形缓冲按先进先出排列，越过末槽就回到槽 0。',
        '子进程请求两个字节，实际拿到 '+bytes.slice(0,m)+'。',
        '父关闭写端。'+(n>m?'子先读走余下的 '+bytes.slice(m)+'。':'缓冲已空。'),
        blocked?'自己的写端也算。阻塞式 read 不能宣告 EOF，孩子被自己的引用卡住。':'再次请求非零字节。没有剩余数据，也没有任何写端，read 才返回 0。']
      return footer(fail?'无读者时再写会触发 SIGPIPE。若忽略此信号，write 返回 −1 并报告 EPIPE。':notes[j],c)
    })

  install('os_yield_switch',
    menu('dir','切换方向',['甲 → 乙','乙 → 甲'])+fault('压栈前就记 SP'),
    {dir:0},
    ({C,Y,B,M,W,L,R,j,u,z,s,header,footer,label,rect,hex,tag,frame,line,path,ring,arrow,dot,beacon,
      glow,ripple,burst,focus,alarm,pop})=>{
      const old=s.dir,next=1-old,who=['甲','乙']
      const name=who[old],other=who[next],bad=s.bad
      const base=[0x9000,0x7ff0],before=base[old],after=base[next]
      const pushed=z>=1.45,stored=z>=(bad?.6:2.42),switched=z>=3.48,popped=z>=4.45,ret=z>=5.48
      const saved=before-(bad?0:16)
      const sp=switched?after-(popped?0:16)+(ret?4:0):before-(pushed?16:0)
      const c=bad?R:switched?Y:C
      header('协作式 yield   /   '+name+' → '+other,'32 位示例   ·   SP = '+hex(sp),c)
      const X=i=>i?658:142
      const toStack=(i)=>i===old?stored:true
      for(let i=0;i<2;i++){
        const from=i===old,x=X(i),col=from?C:Y
        const issue=from&&bad&&stored
        const top=from?pushed:!popped
        frame(x-120,74,240,282,who[i]+' 的内核栈   ↓',col,from!==switched)
        const r=from||!ret
        for(let n=0;n<3;n++){
          const yy=147+46*n
          const live=n===0?top:n===1?r:true
          const val=[who[i]+' 寄存器',who[i]+' 返回址','yield 帧'][n]
          const pp=issue&&n===1
          const ink=pp?R:live?col:M
          label(hex(base[i]+[-16,0,4][n]),x-103,yy,ink,15,'left')
          tag(x+41,yy,live?val:'—',ink,121,38,16)
          if(visibleSP(i,n))dot(x-25,yy,col,4)
        }
        const st=from?saved:base[i]-16
        tag(x,304,'TCB  '+(toStack(i)?hex(st):'尚未保存'),issue?R:col,192,42,16)
        if(issue){burst(x,304,(z-.6)*1.7);alarm((z-2)*2)}
        if(!bad&&from)ripple(x,304,col,(z-2.42)*2)
      }
      function visibleSP(i,n){
        return (switched?next:old)===i&&sp===base[i]+[-16,0,4][n]
      }
      const target=switched?next:old
      const title=['yield','push','save SP','load SP','pop','ret'][j]
      const a=X(old),b=X(next)
      const q=i=>i?538:262
      tag(400,106,title,c,177,40,18)
      ring(400,207,61,L,2)
      ring(400,207,61,c,2.6,z/6)
      glow(400,207,61,c,.18)
      label('执行流',400,187,M,15)
      label(who[target],400,222,c,29)
      label(ret?'回到'+other+'的 yield':hex(sp),400,308,c,17)
      if(j===0||j===1)path(400,145,q(old),j?147:192,C,(z-j)*2)
      if(j===2&&!bad)path(400,268,q(old),304,C,u*2.3)
      if(j===3)path(q(next),304,400,268,Y,u*2.05)
      if(j===4||j===5)path(q(next),j===4?147:193,400,143,Y,u*2.05)
      if(j===3)focus(b,305,205,51,.6*(1-u),Y)
      if(j===5&&bad)focus(a,193,224,44,.83,R)
      const desc=[
        name+'主动让出，返回就绪队列。选中以前也在 yield 中暂停的'+other+'。',
        '寄存器共占 16 字节，向低地址压栈。SP 从 '+hex(before)+' 移到 '+hex(before-16)+'。',
        '等压栈完成，再把当前 SP 写到'+name+'的线程控制块。',
        '装入 '+hex(after-16)+'。指令流仍在切换函数里，后续栈操作已改用'+other+'栈。',
        '从'+other+'的栈恢复 16 字节寄存器，SP 指向 '+hex(after)+' 的返回地址。',
        'ret 取出 4 字节返回地址。'+other+'从上次 yield 返回，'+name+'的调用仍悬着。'
      ]
      return footer(bad&&j>=2?'错误快照 '+hex(saved)+' 指向返回地址。'+other+'能正常返回，'+name+'下次恢复却会把返回地址当寄存器。':desc[j],c)
    })

  // 07 · Reconstruct the register values from a legal instruction prefix.
  install('os_lost_update',
    menu('last','最后写回',['乙','甲'])+fault('交错读写'),{last:0},
    ({C,Y,R,M,W,L,B,j,u,z,s,lab,header,footer,frame,label,rect,line,path,tag,ring,
      beacon,arrow,glow,focus,ripple,burst,alarm,pop})=>{
      const race=!lab||!!s.bad
      const who=['甲','乙'],colors=[C,Y],amt=[30,50]
      const first=s.last,second=1-first
      const order=race?[first,second,first,second,first,second]:[first,first,first,second,second,second]
      const owner=order[j], X=i=>i?665:135
      const pc=[0,0],reg=[null,null],snapshot=[null,null]
      let bal=100
      function apply(i){
        if(pc[i]===0)reg[i]=snapshot[i]=bal
        else if(pc[i]===1)reg[i]-=amt[i]
        else bal=reg[i]
        pc[i]++
      }
      for(let k=0;k<j;k++)apply(order[k])
      const op=pc[owner], prior=bal
      const result=op===0?bal:op===1?reg[owner]-amt[owner]:reg[owner]
      const finished=u>=.47
      if(finished)apply(owner)
      const lost=j===5&&race, tone=lost?R:colors[owner]
      const names=['Load','Add','Store']
      const act=names[op]+(op===1?'  −'+amt[owner]:'')
      header('ATM   /   '+(race?'无锁交错':'互斥取款'),(j+1)+' / 6     '+who[owner]+'   '+act,tone)
      for(let i=0;i<2;i++){
        const x=X(i),active=i===owner,c=colors[i]
        frame(x-112,73,224,236,who[i]+'   /   取 '+amt[i]+' 元',c,active)
        for(let n=0;n<3;n++){
          const y=142+n*40, now=active&&op===n
          if(now)rect(x-98,y-16,196,32,c+'29',7)
          label(n+1,x-78,y,now?c:M,14)
          label(names[n]+(n===1?' −'+amt[i]:''),x-51,y,now?c:n<pc[i]?W:M,16,'left')
          if(n<pc[i])beacon(x+73,y,c,now?(u-.47)*2.3:-1)
        }
        tag(x,273,'寄存器   '+(reg[i]??'—'),active?c:M,188,42,18)
      }
      const a=owner?552:248,b=owner?484:316
      if(op===0)path(b,189,a,143,tone,u/.47)
      else if(op===2)path(a,222,b,189,tone,u/.47)
      else ripple(X(owner),273,tone,u*1.8)
      ring(400,183,83,tone,2.2)
      ring(400,183,77,L,5)
      ring(400,183,77,tone,5,bal/100)
      glow(400,183,90,tone,.24)
      label('共享余额',400,146,M,16)
      label(bal,400,190,tone,40)
      label('应余 20',400,229,W,15)
      if(lost){burst(400,183,(u-.47)*2);alarm((u-.47)*2)}
      tag(400,293,race?'未上锁':op===2&&finished?'释放锁':'锁由'+who[owner]+'持有',race?Y:C,143,34)
      const idx=[0,0]
      for(let i=0;i<6;i++){
        const p=order[i],k=idx[p]++,x=82+i*127
        const h=i<=j?i===5&&lost?R:colors[p]:M
        if(i===j)glow(x,345,53,h,.23)
        tag(x,345,who[p]+' '+names[k],h,112,34)
        if(i===j)rect(x-47,364,94*u,2,h,1)
      }
      if(lost)return footer(who[owner]+'用旧值 100 算出的 '+result+' 覆盖 '+prior+'，账面多出 '+(result-20)+' 元。',R)
      const desc=op===0?'读出 '+result+' 到自己的寄存器，余额尚未改变。':
        op===1?'在寄存器里算 '+snapshot[owner]+' − '+amt[owner]+' = '+result+'，内存仍为 '+prior+'。':
          '将 '+result+' 写回内存。'
      return footer(who[owner]+desc+(j===5?'互斥覆盖读、改、写，最终余额正确。':race&&j===1?'两份快照现在都等于 100。':''),tone)
    },1.55)

  // Each step records A's action, B's action, both notes (or the lock holder),
  // and actual inventory. Model sequentially consistent individual reads/writes.
  const plans=['1','1.5','2','3','4']
  const traces=[
    [
      ['查空 · 无条','—','空',0],
      ['决定购买','查空 · 无条','空',0],
      ['贴条','决定购买','有条',0],
      ['去商店','贴条','有条',0],
      ['放入一瓶','去商店','有条',1],
      ['撤条','放奶 · 撤条','空',2]
    ],[
      ['贴条','—','有条',0],
      ['被自己的条挡住','—','有条',0],
      ['撤条','—','空',0],
      ['—','贴条','有条',0],
      ['—','被自己的条挡住','有条',0],
      ['退出','撤条 · 退出','空',0]
    ],[
      ['贴甲条','—','甲',0],
      ['持条','贴乙条','甲  乙',0],
      ['见乙条 · 放弃','持条','甲  乙',0],
      ['尚未撤条','见甲条 · 放弃','甲  乙',0],
      ['撤甲条','尚未撤条','乙',0],
      ['退出','撤乙条 · 退出','空',0]
    ],[
      ['贴甲条','—','甲',0],
      ['持条','贴乙条','甲  乙',0],
      ['见乙条 · 等待','持条','甲  乙',0],
      ['继续等待','见甲条 · 撤条','甲',0],
      ['看见缺奶 · 买','退出','甲',0],
      ['放奶 · 撤条','—','空',1]
    ],[
      ['acquire','—','甲持锁',0],
      ['锁内查空','等待锁','甲持锁',0],
      ['放入一瓶','等待锁','甲持锁',1],
      ['release','等待锁','空',1],
      ['退出','获锁 · 见奶','乙持锁',1],
      ['—','释放锁 · 退出','空',1]
    ]
  ]
  const evidence=[
    '两人都在贴条之前获准，先查后贴的窗口足以造成重复购买。',
    '连独自到达的人也会被自己的条挡住。只要存在这种执行，就无法保证有奶。',
    '两人都先看见对方的条，然后才各自撤条。退出并不等于问题已解决。',
    '甲保留声明，乙见甲就撤。假设每人参与一次，双方持续取得执行机会。',
    '锁内重查库存，放好奶再释放。假设锁能取得进展，且持有者最终释放。'
  ]
  install('os_milk_compare',
    menu('plan','方案',plans)+fault('撤掉保护'),{plan:4},
    ({C,Y,B,W,L,M,R,j,u,z,s,lab,g,header,footer,label,rect,glass,frame,tag,line,ring,
      glow,dot,path,ripple,focus,alarm,burst,stroke,pop})=>{
      const summary=!lab&&j===5
      const plan=lab?s.bad?0:s.plan:Math.min(j,4)
      const q=lab?z:u*7.4
      const beat=Math.min(5,Math.floor(q))
      const state=traces[plan][beat]
      const count=state[3],last=beat===5
      const c=last&&plan<3?R:C
      const titles=['先查再贴','无名条自挡','双方都退','只有甲等','锁内复查']
      header('买牛奶   /   '+(summary?'五种方案':s.bad?'撤掉保护':'方案 '+plans[plan]+'   ·   '+titles[plan]),
        summary?'安全性   ×   活性':(lab?'动作 '+(beat+1)+' / 6':'顺序一致模型')+'   ·   初始 0 瓶',summary?C:c)
      if(summary){
        const xx=[73,230,427,602,726]
        ;['方案','关键决策','至多一瓶','缺奶会补','本例'].forEach((v,i)=>label(v,xx[i],86,M,16))
        for(let i=0;i<5;i++){
          const y=128+51*i,good=i>=3
          rect(25,y-21,750,42,good?C+'0d':R+'0b',7)
          label(plans[i],xx[0],y,W,19)
          label(titles[i],xx[1],y,M,16)
          label(i?'满足':'不满足',xx[2],y,i?C:R,16)
          label(!i||good?'满足':'不满足',xx[3],y,!i||good?C:R,16)
          label([2,0,0,1,1][i]+' 瓶',xx[4],y,good?C:R,17)
          ripple(xx[4],y,good?C:R,u*4-i*.44)
        }
        return footer('限定一次缺奶、每人尝试一次、参与者最终推进。反例能否定保证，成功轨迹不能代替证明。',C)
      }
      for(let i=0;i<2;i++){
        const x=140+520*i,hue=i?Y:C
        frame(x-114,75,228,219,i?'乙   /   B':'甲   /   A',hue,state[i]!=='—')
        for(let m=0;m<3;m++){
          const a=beat-2+m,y=150+49*m
          if(a<0)continue
          const text=traces[plan][a][i]
          if(m===2)rect(x-103,y-19,206,38,hue+'25',7)
          label(a+1,x-86,y,M,14)
          label(text,x+9,y,m===2?hue:M,m===2?17:15)
        }
      }
      tag(400,98,(plan===4?'锁':'条')+'   /   '+state[2],plan===4?B:Y,224,42,17)
      glass(304,142,192,152,c,.84,13)
      label('冰箱    '+count+' 瓶',400,167,c,17)
      line(320,269,480,269,M,2)
      for(let i=0;i<2;i++){
        const x=359+82*i,visible=i<count,ink=visible?i?R:C:L
        const appeared=visible&&beat>0&&i>=traces[plan][beat-1][3]
        g.save()
        if(appeared)g.translate(0,13*(pop((q-beat)*1.7)-1))
        if(visible)glow(x,229,53,ink,.21)
        rect(x-19,207,38,58,ink+'42',9);stroke(ink,1.5)
        rect(x-10,194,20,14,ink,3)
        rect(x-13,190,26,5,ink,2)
        if(visible){rect(x-15,223,30,34,ink+'a0',4);label(i+1,x,240,W,17)}
        g.restore()
      }
      const phase=q-beat
      for(const i of [0,1])if(state[i]!=='—'){
        const from=i?546:254,to=i?496:304
        path(from,248,to,226,i?Y:C,phase*1.65,-5)
      }
      if(last&&plan<3){burst(400,210,phase*.92);alarm(phase)}
      if(last&&plan>=3)ripple(360,228,C,phase)
      tag(194,339,'至多一瓶   '+(last?plan===0?'违反':'守住':'观察中'),last?plan===0?R:C:M,303,42)
      tag(606,339,'最终有奶   '+(last?count?'达成':'未达成':'观察中'),last?count?C:R:M,303,42)
      return footer(s.bad?'去掉资格保护，甲乙都能在第一瓶到达前通过检查，最后买到两瓶。':evidence[plan],c)
    },1.35,(s,k)=>{if(k==='plan')s.bad=0})
})()
