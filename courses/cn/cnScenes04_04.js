// CS 168 · Internet architecture. All frames are functions of the reader's clock.
// The lab and the film share geometry and event schedules, including on seek.
;(() => {
  const menu = (k, name, items) =>
    '<label>'+name+' <select data-param="'+k+'">'+items.map((s,i)=>
      '<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
  const fault = (text, value=1) =>
    '<button class="nFault" data-fault="'+value+'">'+text+'</button>'

  function install(key, html, initial, build) {
    function factory(root, kit) {
      const {g,R,Y,label,glow,rect,clamp,spring,stroke,ring,alarm,C,W} = kit
      const selects=[...root.querySelectorAll('[data-param]')]
      const faults=[...root.querySelectorAll('[data-fault]')]
      let state
      function sync() {
        for(const el of selects) el.value=state[el.dataset.param]
        for(const el of faults) el.setAttribute('aria-pressed',String(+el.dataset.fault===state.fault))
      }
      function reset() {
        state={fault:0,...initial}
        sync()
      }
      function bind(cue) {
        for(const el of selects) el.oninput=()=>{
          state[el.dataset.param]=+el.value
          sync()
          cue(0)
        }
        for(const el of faults) el.onclick=()=>{
          const n=+el.dataset.fault
          state.fault=state.fault===n?0:n
          sync()
          cue(0)
        }
      }
      function line(x,y,X,Y,c,w=1) {
        g.beginPath(); g.moveTo(x,y); g.lineTo(X,Y); stroke(c,w)
      }
      function badge(x,y,text,c,w=50,h=30,size=16) {
        rect(x-w/2,y-h/2,w,h,'#081322',h/3)
        rect(x-w/2,y-h/2,w,h,c+'24',h/3)
        stroke(c+'aa',1.2)
        label(text,x,y,c,size)
      }
      function header(title,info,c=C) {
        rect(24,19,4,20,c,2)
        label(title,40,30,W,19,'left')
        label(info,776,30,c,17,'right')
      }
      // Bright fragments fall away from a lost packet or failed router.
      function burst(x,y,dt,less) {
        if(dt<0 || dt>1.1 || less) return
        const f=clamp(dt/1.1), r=10+58*spring(f*.46)
        g.save()
        g.globalAlpha=1-f
        glow(x,y,110,R,.65)
        ring(x,y,r,R,1.4)
        for(let i=0;i<13;i++) {
          const a=i*2.4,z=r*(.8+(i%4)*.17), dx=Math.cos(a), dy=Math.sin(a)
          line(x+dx*z,y+dy*z,x+dx*(z+8),y+dy*(z+8),i%2?R:Y,2)
        }
        g.restore()
      }
      function sweep(dt,lab,less) {
        if(less || dt<0 || dt>1.1) return
        if(lab) alarm(dt)
        else {
          const f=kit.ease(dt/1.1)
          glow(800*f,182,190,R,.30*(1-f))
          rect(800*f,0,2,440,R+'5c',0)
        }
      }
      const scene=build({...kit,header,badge,line,burst,sweep})
      function draw(t,lab,less) {
        const [msg,c=C,detail]=scene.frame(t,lab,less,state)
        rect(18,382,764,44,'#0b1b2e',11)
        rect(20,394,3,20,c,2)
        label(msg,400,405,c,16)
        return detail||msg
      }
      function marks() {return scene.marks(state)}
      reset()
      return {bind,reset,take:reset,start:()=>0,draw,marks,duration:()=>marks().at(-1)}
    }
    NightLab.register(key,Object.assign(factory,{controls:()=>html}))
  }

  const apps=['Web','视频','邮件','游戏'], links=['光纤','Wi-Fi','5G','卫星']
  install('cn_hourglass_swap',
    menu('app','应用',apps)+menu('link','链路',links)+fault('取消统一 IP 细腰让上层直连底层'),
    {app:0,link:0},
    ({g,C,Y,R,B,W,M,bg,path,glass,label,rect,stroke,ring,spring,glow,clamp,focus,header,line,sweep})=>{
      const steps=[[0,0],[0,1],[1,1],[3,2],[3,2],[2,3]]
      const x=i=>109+i*194
      function icon(i,X,y,c) {
        g.save();g.translate(X,y)
        g.lineCap='round';g.lineJoin='round'
        function outline(w,h,r=3){g.beginPath();g.roundRect(-w/2,-h/2,w,h,r);stroke(c,1.7)}
        function arc(r,a,b){g.beginPath();g.arc(0,8,r,a,b);stroke(c,1.7)}
        if(i===0) {
          outline(26,21);line(-12,-4,12,-4,c,1.5)
          for(let j=0;j<3;j++)rect(-10+4*j,-8,2,2,c,1)
        } else if(i===1) {
          outline(26,21,5);g.beginPath();g.moveTo(-3,-5);g.lineTo(5,0);g.lineTo(-3,5);g.closePath();g.fillStyle=c;g.fill()
        } else if(i===2) {
          outline(26,19);line(-12,-7,0,2,c,1.7);line(0,2,12,-7,c,1.7)
        } else if(i===3) {
          outline(29,16,7);line(-10,0,-4,0,c,2);line(-7,-3,-7,3,c,2)
          for(let j=0;j<2;j++)rect(3+j*5,0-j*4,3,3,c,1.5)
        } else if(i===4) {
          for(let j=-1;j<=1;j++){line(-13,0,7,j*8,c,1.5);ring(10,j*8,2.2,c,1.4)}
        } else if(i===5) {
          for(let j=0;j<3;j++)arc(6+6*j,Math.PI*1.23,Math.PI*1.77)
          rect(-2,6,4,4,c,2)
        } else if(i===6) {
          for(let j=0;j<4;j++)rect(-11+6*j,4-5*j,4,6+5*j,c,1)
        } else {
          g.rotate(-.65);outline(10,13,1)
          for(let j of [-1,1]) {line(j*5,0,j*9,0,c,1.4);rect(j*12-3,-8,6,16,c,1)}
        }
        g.restore()
      }
      return {
        marks:()=>[0,1,2,3,4.5,6],
        frame(t,lab,less,o) {
          const k=Math.min(5,Math.floor(t/3)), [app,link]=lab?[o.app,o.link]:steps[k]
          const broken=lab?!!o.fault:k===4
          const u=lab?t:t-k*3, v=lab&&u>3?u-3:u
          const c=broken?R:C
          bg(400,204,c)
          header(broken?'两两直连  /  专用适配':'统一接口  /  互联网细腰',
            broken?'4 × 4  =  16 项适配':'4 + 4  =  8 项适配',c)
          if(broken) {
            for(let a=0;a<4;a++)for(let b=0;b<4;b++) {
              const f=clamp((u-(a*4+b)*.018)*3)
              if(f>0)line(x(a),120,x(a)+(x(b)-x(a))*f,120+180*f,R+'86',1.4)
            }
            path(x(app),120,x(link),300,R,(v-.5)/1.75)
            sweep(u,lab,less)
          } else {
            for(let i=0;i<4;i++) {
              path(x(i),120,400,189,i===app?C:M,i===app?(v-.17)/.85:-1)
              path(400,231,x(i),300,i===link?Y:M,i===link?(v-1.31)/.97:-1)
            }
            const p=less?1:spring(v*1.5)
            glow(400,210,105,C,.45+.22*clamp(p))
            glass(331,182,138,56,C,1,22)
            label('IP',400,211,C,26+4*p)
            label('网络层',296,210,M,16,'right')
            label('统一寻址与转发',502,210,M,16,'left')
            if(v>.76&&v<1.58)focus(400,210,150,65,Math.sin((v-.76)*Math.PI/.82),C)
          }
          for(let i=0;i<8;i++){
            const top=i<4, j=i%4, active=(top?app:link)===j
            const tone=broken?R:top?C:Y
            const pulse=active&&!less?3*(spring(v*1.9)-1):0
            const X=x(j), y=top?89:331
            glass(X-84-pulse,y-29-pulse,168+2*pulse,58+2*pulse,active?tone:B,active?.98:.25,13)
            icon(i,X-45,y,active?tone:M)
            label((top?apps:links)[j],X+18,y,active?W:M,19)
            if(active)rect(X-28,y+(top?26:-29),56,3,tone,2)
          }
          return [broken?'新加一种链路，四个应用都要逐一适配。红线表示接口依赖。':
            apps[app]+'  →  IP  →  '+links[link]+'     更换一侧，另一侧仍沿用原来的接口。',c,
            '模型只统计上下两侧的适配关系，省略传输层与链路封装。'+(broken?'恢复 IP 后再换一次链路。':'选一个新应用，看看哪些路径会变亮。')]
        }
      }
    })

  // The identifying numbers live in the upper-layer payload, never in an IP
  // delivery guarantee. One event trace drives both the moving packets and queues.
  install('cn_best_effort',
    menu('fix','端点修复',['关闭','开启'])+
    ['半路丢包','绕路乱序','幽灵重复包','比特损坏'].map((s,i)=>fault(s,i+1)).join(''),
    {fix:0},
    ({C,Y,R,B,M,W,L,bg,rect,glass,path,label,clamp,ease,mix,focus,burst,sweep,header,badge,line,ripple})=>{
      const names=['正常传输','半路丢包','绕路乱序','幽灵重复包','比特损坏']
      const findings=['四包按序到达。这一次顺利，下一次未必。','包 2 缺席，包 3 和 4 仍然能到达。','包 2 绕行，包 3 先到。','包 2 的另一个副本也抵达了终点。','包 2 载荷变了，编号依旧是 2。']
      const fixes=['按序交付','超时补发包 2','缓冲重排','按编号去重','检错后补发包 2']
      const traces=names.map((_,kind)=>{
        const events=[1,2,3,4].map((id,i)=>{
          const start=.09+i*.37, second=id===2, late=second&&kind===2
          return {id,start,end:start+1.21+(late?.56:0),arc:late?-76:0,
            lost:second&&kind===1,bad:second&&kind===4}
        })
        if(kind===3)events.push({id:2,start:.46,end:1.87,arc:-62,duplicate:true})
        return events.sort((a,b)=>a.end-b.end)
      })
      return {
        marks:o=>o.fix?[0,1,2,3,4,5,6,7.6,9]:[0,1,2,3,4,5,6],
        frame(t,lab,less,o) {
          const scene=Math.min(5,Math.floor(t/3))
          const kind=lab?o.fault:Math.min(4,scene)
          const fix=lab?!!o.fix:scene===5
          const u=lab?t/2:scene===5?3+(t-15):t-scene*3
          const correcting=fix&&u>=3
          const need=kind===1||kind===4
          const restored=correcting&&u>=(need?4.18:3.66)
          const retry=need&&restored
          const c=restored?C:kind?R:C
          const arrivals=traces[kind].filter(e=>!e.lost&&u>=e.end)
          const seen=retry?[...arrivals,{id:2,retry:true,end:4.18}]:arrivals
          const mark=kind===2?Y:R
          bg(397,156,c)
          header('IP 数据报  /  '+names[kind],fix?'端点修复已开启':'只看网络交付',fix?C:M)
          glass(22,113,98,90,B,.7)
          glass(680,113,98,90,C,.7)
          label('发送端',71,140,B,17)
          label('接收端',729,140,C,17)
          label('S',71,173,W,24);label('D',729,173,W,24)
          label('依次发送   1   2   3   4',25,74,W,16,'left')
          label('收到 '+seen.length+' 份',775,74,W,16,'right')
          const A=124,Z=676,y=158
          line(A,y,Z,y,L,3)
          if(kind===2||kind===3)path(A,y,Z,y,mark,-1,kind===2?-76:-62)
          if(kind===4)label('包 2   /   01000001 → 01000000',400,89,u>=1.065?R:M,17)
          else if(kind===1)label('队列已满',400,92,R,16)
          else if(kind===2||kind===3)label(kind===2?'包 2 绕路':'包 2 的副本',400,58,mark,16)
          for(const e of traces[kind]) {
            const f=(u-e.start)/(e.end-e.start)
            if(f<0||f>1.26||(e.lost&&f>=.5))continue
            const broken=e.bad&&f>=.5
            const tone=broken||e.duplicate?R:e.arc?Y:C
            path(A,y,Z,y,tone,f,e.arc)
            if(f<1) {
              const h=ease(f)
              badge(mix(A,Z,h),y+Math.sin(h*Math.PI)*e.arc,e.id+(broken?'*':e.duplicate?'′':''),tone,35,29)
            }
          }
          if(kind===1||kind===4)burst(400,y,u-1.065,less)
          if(kind)sweep(u-(kind===3?1.87:kind===2?2.04:1.065),lab,less)
          if(kind===1&&u>1.07)label('×  包 2',400,207,R,16)
          if(correcting&&need) {
            const f=(u-3.15)/1.03
            path(A,y,Z,y,C,f)
            if(f>=0&&f<1)badge(mix(A,Z,ease(f)),y,'2',C,36)
          }
          // Keep the raw trace after correction. Only the second rail is reordered.
          for(let j=0;j<2;j++) {
            const h=273+67*j
            glass(22,h-28,756,56,j?fix?C:M:B,.4,11)
            label(j?'端点交付':'到达记录',44,h,j?C:B,17,'left')
            for(let i=0;i<(j?4:6);i++) {
              const x=179+64*i
              rect(x-25,h-18,50,36,L,8)
              const event=seen[i]
              if(!j&&event){
                const color=event.bad||event.duplicate?R:event.arc?Y:event.retry?C:W
                badge(x,h,event.id+(event.bad?'*':event.duplicate?'′':event.retry?'补':''),color,50,36)
                ripple(x,h,color,(u-event.end)*3.7)
              }
              if(j&&restored&&u>=(need?4.18:3.66)+i*.10)badge(x,h,String(i+1),C,50,36)
            }
          }
          const raw=seen.map(e=>e.id+(e.bad?'*':e.duplicate?'′':'')).join('  ')
          label(raw||'等待到达',751,273,kind?Y:W,16,'right')
          label(correcting?fixes[kind]:fix?'等待整批到达':'未开启端点修复',752,340,fix?C:M,16,'right')
          if(correcting)focus(400,340,758,58,1-clamp((u-4.1)*1.35),C)
          const msg=restored?'端点完成'+fixes[kind]+'，向应用交付 1、2、3、4。':
            correcting?'检查编号与载荷，保留有效副本。'+(need?'等待新的包 2。':'按编号整理数据。'):
            u<[2.41,1.07,2.05,1.88,1.07][kind]?'上层为四个包加上编号，观察它们实际到达的顺序。':findings[kind]
          return [msg,c,'数字代表上层编号，* 表示载荷损坏，′ 表示重复副本。'+(fix?'上方保留真实到达记录，下方显示修复后的顺序。':'切换端点修复，再看同一个故障。')]
        }
      }
    })

  // A one-byte file exposes the complete bit pattern. The source reference
  // remains trustworthy while R1 corrupts only its in-memory payload.
  install('cn_e2e_bitflip',
    menu('verify','端到端校验',['关闭','开启'])+fault('在中间路由器内存悄悄翻转 1 比特！'),
    {verify:0},
    ({C,Y,R,B,M,W,L,bg,path,rect,label,glass,clamp,focus,ripple,burst,sweep,header,badge,shakeAt})=>{
      const X=[81,293,507,719], roles=['源文件','接收再封装','转发','目的文件']
      // First pass includes a quiet gap between ingress verification and the
      // next egress checksum. A retry gets a fresh header on each hop.
      const slow=[[.2,2.02],[3.74,5.15],[5.37,6.84]]
      const fast=[[.1,1],[1.72,2.56],[2.73,3.65]]
      const again=[[6.02,6.68],[6.84,7.5],[7.66,8.32]]
      function bits(x,y,wrong,present,title,accent) {
        glass(x-179,y-52,358,104,accent,.63,13)
        label(title,x-158,y-25,accent,16,'left')
        label(present?wrong?'@':'A':'—',x+156,y-25,W,19,'right')
        for(let i=0;i<8;i++) {
          const a=x-140+40*i
          const c=i===7&&present?wrong?R:C:M
          rect(a-16,y-3,32,36,present?c+'24':L,6)
          label(present?String(((wrong?64:65)>>(7-i))&1):'·',a,y+16,c,19)
        }
      }
      return {
        marks:o=>o.verify&&o.fault?[0,1,1.5,2.56,3.68,5.22,6,7.5,8.6,9]:[0,2.02,3.44,5.15,6.84,7.5,9],
        frame(t,lab,less,o) {
          const verify=lab?!!o.verify:t>=9, inject=lab?!!o.fault:true
          const repair=verify&&inject
          const u=lab?t:t-(verify?9:0), flipAt=repair?1.3:3.07
          const retry=repair&&u>=6, slots=retry?again:repair?fast:slow
          const flipped=inject&&u>=flipAt&&!retry
          const delivered=u>=slots[2][1]
          const failed=flipped&&delivered
          const onset=repair?3.65:6.84
          const tint=failed?R:flipped?Y:C
          bg(failed?707:flipped?293:400,161,tint)
          header(retry?'端点补发  /  第二次传输':'逐跳检验  /  三条链路',verify?'端到端校验已开启':'端到端校验已关闭',verify?C:M)
          for(let i=0;i<3;i++){
            const [a,b]=slots[i], at=(u-a)/(b-a), ok=u>=b
            const x=(X[i]+X[i+1])/2
            const color=ok?C:u>=a?Y:M
            path(X[i]+45,135,X[i+1]-45,135,i>0&&flipped?Y:C,at)
            badge(x,83,'第 '+(i+1)+' 跳 '+(ok?'OK':u>=a?'…':'·'),color,110,30,15)
            label(ok?'校验通过':u>=a?'传输中':'等待封装',x,175,color,15)
          }
          for(let i=0;i<4;i++){
            const dt=i===0?u:u-slots[i-1][1], active=dt>=0
            const altered=i>0&&active&&flipped
            const tone=altered?i===1||i===3?R:Y:active?C:M
            const x=X[i]+(i===1&&inject&&!less?shakeAt(u-flipAt):0)
            glass(x-43,92,86,86,tone,active?.88:.32,14)
            label(['S','R1','R2','D'][i],x,114,tone,19)
            badge(x,149,active?altered?'@':'A':'—',tone,51,30,18)
            label(roles[i],X[i],202,M,15)
            if(i)ripple(x,136,tone,dt*2.25)
          }
          if(inject) {
            burst(X[1],152,u-flipAt,less)
            if(flipped&&!delivered)focus(X[1],135,91,91,1-clamp(u-flipAt-.9),R)
            if(u>=onset)sweep(u-onset,lab,less)
          }
          if(repair&&u>=4&&u<6){
            path(667,235,131,235,R,(u-4.15)/1.27,3)
            label('校验失败，申请重新发送',400,220,R,15)
          }
          const node=delivered?3:u>=slots[1][1]?2:u>=slots[0][1]?1:0
          const place=['等待到达 R1','R1 内存','R2 内存',verify?failed?'D 拒绝提交':'D 校验并提交':'D 直接写入'][node]
          bits(204,306,false,true,'发送端原件',C)
          bits(596,306,flipped,node>0,place,node===0?M:flipped?R:C)
          label(node===0?'·':flipped?'≠':'=',400,319,node===0?M:flipped?R:C,24)
          const msg=failed?verify?'D 用原件基准核对，发现末位不同。拒绝提交，要求重传。':'三跳校验全部通过，D 却把 @ 当成 A 写入，文件静默损坏。':
            delivered?retry?'第二次传输通过端到端核对，D 提交正确的 A。':'接收内容与原件相同，本次传输成功。':
            retry?'S 重新发送 A，D 等待新副本通过最终核对。':
            flipped?'R1 内存末位翻转。下一跳按已改变的 @ 重新计算链路校验值。':
            u>=slots[0][1]?'R1 先验收第一帧，再为下一跳封装。两次操作之间有一段空隙。':
            '文件只有一个字节 A。每一跳都独立计算、核验本跳的帧。'
          return [msg,tint,'左侧原件仅供观察。'+(verify?'D 使用可信的原始校验依据，本例只在第一次传输时注入故障。':'D 只看最后一跳的帧校验，无法核对发送端原件。')]
        }
      }
    })

  // Assumption for this counterfactual: only A knows the original session,
  // with no replica or recovery mechanism. B can route but cannot inherit it.
  install('cn_fate_sharing',
    menu('edge','会话状态',['核心 A 独占','两端主机保存'])+fault('⚡ 瞬间炸毁主路径核心路由器！'),
    {edge:0},
    ({C,Y,R,B,M,W,L,bg,path,label,glass,rect,glow,ring,header,badge,burst,sweep,focus,clamp,spring,shakeAt})=>{
      const primary=[.15,1.25,2.45,3.85,5.25], backup=[5.95,6.98,8.01]
      const crash=3.04
      return {
        marks:()=>[0,1.1,2.22,2.88,3.42,4.5,5.95,6.9,7.94,9],
        frame(t,lab,less,o) {
          const edge=lab?!!o.edge:t>=9, fail=lab?!!o.fault:true
          const u=lab?t:t-(edge?9:0), down=fail&&u>=crash, ready=down&&u>=5.65
          const broken=down&&!edge, switched=edge&&ready, dt=u-crash
          const tone=broken?R:down&&!ready?Y:C
          bg(400,down?235:111,tone)
          header(edge?'IP 核心  /  会话保存在端点':'有状态核心  /  仅 A 保存会话',
            broken?'原会话中断':switched?'备用路径已接管':down?'路由收敛中':'正在走主路径',tone)
          const yA=106,yB=251,yH=179
          const route=(y,c,start=-1)=>{
            const v=start<0?-1:(u-start)/.46
            path(149,yH,346,y,c,v)
            path(454,y,651,yH,c,v-1)
          }
          route(yA,down?R:B)
          route(yB,ready?C:M)
          let count=0
          for(let i=0;i<5;i++) {
            const detour=down&&i>=2
            if(detour&&!switched)continue
            const time=detour?backup[i-2]:primary[i], y=detour?yB:yA
            if(u>=time+.92) count++
            if(u>=time&&u<time+1.08)route(y,detour?C:Y,time)
          }
          for(const [x,title] of [[87,'发送端'],[713,'接收端']]){
            glass(x-62,yH-53,124,106,edge?C:B,.84)
            label(title,x,yH-24,W,18)
            badge(x,yH+14,edge?'会话 #7':'依赖 A',edge?C:B,100,32,16)
          }
          const chip=(y,id,note,c,active)=>{
            const d=down&&y===yA&&!less?shakeAt(dt):0
            glass(346+d,y-33,108,66,c,active?.95:.32,12)
            label(id,400+d,y-11,c,18)
            label(note,400+d,y+13,active?W:M,14)
          }
          chip(yA,down?'A   ×':'A  主路',down?'离线':edge?'只转发':'会话 #7',down?R:B,true)
          chip(yB,'B  备用',ready?edge?'转发中':'无会话 #7':edge?'只转发':'无会话 #7',ready?edge?C:R:M,ready)
          if(down) {
            burst(400,yA,dt,less)
            sweep(dt,lab,less)
            label('包 3 丢失',400,58,R,16)
            if(!ready) {
              const f=clamp((dt-.28)/2.33)
              rect(314,186,172,4,L,2)
              if(f>0)rect(314,186,172*f,4,Y,2)
              label('重新选择路径',400,166,Y,15)
            } else if(edge) {
              label('经 B 继续会话 #7',400,175,C,16)
              focus(400,yB,116,73,1-clamp(u-5.85),C)
            } else {
              label('路可达，原会话无法恢复',400,175,R,16)
              focus(400,yB,116,73,1-clamp(u-6.2),R)
            }
          } else {
            label('主路径可用',400,174,M,16)
            if(!edge)focus(400,yA,116,73,1-clamp(u-1),B)
          }
          glass(22,302,756,62,tone,.52,12)
          label('连续收到',46,333,W,16,'left')
          for(let i=0;i<5;i++) {
            const x=183+61*i, n=i+1
            const viaB=switched&&i>=2
            const start=viaB?backup[i-2]:primary[i]
            const lost=i===2&&down&&!switched
            const sent=u>=start&&(!down||i<2||viaB)
            const done=n<=count
            const col=done?C:lost?R:sent?Y:M
            const pulse=done&&!less?1-spring((u-start-.92)*4):0
            badge(x,333,lost?'×':String(n),col,47+4*pulse,36+4*pulse,17)
            if(done)glow(x,333,33,C,.2)
          }
          label(broken?'只到包 2   /   连接中断':down&&!ready?'等待补发包 3':count+' / 5   '+(count===5?'传输完成':switched?'备用路径':'主路径'),751,333,tone,17,'right')
          const msg=broken?ready?'B 知道往哪转发，却没有会话 #7 必需的记录，旧连接中断。':'包 3 随 A 一同丢失。会话 #7 唯一的状态副本也消失了。':
            switched?count===5?'包 3 至 5 全部送达。端点保住原会话，网络负责恢复可达性。':
              count===2?'路由收敛后，由发送端补发包 3，经 B 抵达接收端。':'两端继续原会话，后续的包也沿备用路径传送。':
            down?'A 离线，包 3 丢失。两端记得已收到包 2，等待路径恢复。':
            edge?'两端维护会话 #7 和进度，核心只需按目的地址转发。':'仅 A 保管会话 #7 的关键状态，B 没有副本。'
          return [msg,tone,edge?'假定备用路径可达，收敛耗时短于端点超时。端点可以重传，IP 本身不保证零丢包。':
            '对照模型假设会话状态只存在于 A，无法复制或重建。B 能转发新请求，却无法恢复旧会话。']
        }
      }
    })
})()
