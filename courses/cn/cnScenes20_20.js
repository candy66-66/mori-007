// CS 168 · Protocol lab. A frame depends only on the selected experiment and the playhead.
;(()=>{
 const button=(key,name,bad=false)=>'<button type="button" data-action="'+key+'" class="'+(bad?'nFault':'')+'">'+name+'</button>'
 const menu=(key,name,options)=>'<label>'+name+'<select data-field="'+key+'">'+options.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
 const slider=(key,name,min,max,step)=>'<label>'+name+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-field="'+key+'"><output></output></label>'
 const green='#6aebba'
 function register(name,controls,init,setup){
  function make(root,k){
   const {g,C,Y,R,M,W,L,chip,label,rect,glow,path,ring,ripple,ease,clamp,spring,mix}=k
   const q=s=>root.querySelector(s)
   let s,quiet=false,clock,seek
   const fields=[...root.querySelectorAll('[data-field]')]
   const actions=[...root.querySelectorAll('[data-action]')]
   function line(a,b,c=L,w=1,dash=[]){
    g.save();g.setLineDash(dash);g.beginPath();g.moveTo(...a);g.lineTo(...b);k.stroke(c,w);g.restore()
   }
   function head(title,stat,c=C){
    rect(22,16,3,23,c,1);label(title,38,28,W,18,'left')
    label(stat,776,28,c,16,'right');line([22,52],[778,52])
   }
   function seat(pos,text,c=C,active=false,w=66){
    const [x,y]=pos
    if(active)glow(x,y,47,c,.38)
    chip(x,y,text,c,w)
    if(active)rect(x-w*.21,y+18,w*.42,2,c,1)
   }
   function pulse(a,b,u,c=C,text='',arc=0){
    if(u<0||u>1.36)return
    const [x,y]=a,[X,Z]=b
    path(x,y,X,Z,c,u,arc)
    if(text){
     const v=ease(u)
     g.save();g.translate(mix(x,X,v),mix(y,Z,v)+arc*Math.sin(v*Math.PI))
     const m=.75+.25*spring(3*u)
     g.scale(m,m);g.globalAlpha=1-ease((u-1)*3)
     rect(-22,-12,44,24,'#0a1c2a',7);label(text,0,0,c,14);g.restore()
    }
   }
   function charge(x,y,w,h,t,c=C){
    if(t<0||t>1)return
    k.focus(x,y,w,h,Math.sin(t*Math.PI),c);ripple(x,y,c,t)
   }
   const spec=setup({...k,q,head,line,seat,pulse,charge,quiet:()=>quiet})
   function sync(){
    for(const f of fields){
     f.value=s[f.dataset.field]
     if(f.type==='range')f.nextElementSibling.value=f.value
    }
    spec.sync?.(s)
   }
   function reset(){s=init();sync()}
   function change(key,value){
    const previous={...s}
    if(value!==undefined)s[key]=value
    const play=spec.act(s,key,previous,clock())
    sync();seek(typeof play==="number"?play:0,play!==false)
   }
   function bind(cue,time){
    seek=cue;clock=time
    for(const f of fields)f.oninput=()=>change(f.dataset.field,+f.value)
    for(const b of actions)b.onclick=()=>change(b.dataset.action)
   }
   function draw(t,lab,less){
    quiet=less
    const span=spec.duration||6,z=lab?6*t/span:t/3,j=Math.min(5,Math.floor(z)),u=z-j
    const [summary,c=C,flash=-1]=spec.paint(lab?s:init(),z,j,u,lab)
    if(flash>=0&&flash<1.1&&!less){
     if(lab)k.alarm(flash)
     else{const x=800*ease(flash);glow(x,218,145,R,.25*(1-flash));rect(x,52,2,318,R+'80',1)}
    }
    rect(20,385,760,42,'#0e1f32',12);rect(40,385,720,1,c+'66',0)
    label(summary,400,406,c,16)
    return summary
   }
   reset()
   const duration=()=>spec.duration||6
   return {reset,take:reset,start:()=>0,draw,bind,duration,marks:()=>spec.marks||Array.from({length:7},(_,i)=>i*duration()/6)}
  }
  make.controls=()=>controls
  NightLab.register(name,make)
 }


 const nodes=['C0','C1','C2','C3'],letters='ABCD'
 const hash=port=>(0x0a000001+0x0a000002+port+443+6)%4
 register('cn_ecmp_hash',slider('port','流 A 源端口',5000,5011,1)+slider('delay','C0 时延 ms',1,16,1)+button('hash','按流哈希')+button('rr','逐包轮询喷射',true),()=>({port:5000,delay:10}),k=>{
  const {head,rect,label,ease,mix,g,bg,line,pulse,glow,seat,ring,C,L,Y,R,M,W}=k
  return {act(s,id){if(id==='hash'||id==='rr')s.rr=id==='rr'},
   paint(s,z,j,u,lab){
    const rr=lab?s.rr:j>=3,delays=[s.delay,2,3,4],ports=[s.port,5001,5002,5003]
    const high=Math.max(...delays)+4
    const clock=(lab?z/6:rr?(z-3)/3:z/3)*high
    const packets=delays.map((d,i)=>({seq:i+1,arr:d+i,dep:i,via:i}))
    const arrived=packets.filter(e=>e.arr<=clock).sort((a,b)=>a.arr-b.arr||a.dep-b.dep)
    let expected=1,gap=0,maxDup=0,unordered=false
    const buf=new Set()
    for(const p of arrived){
     buf.add(p.seq)
     if(p.seq!==expected){gap++;unordered=true;maxDup=Math.max(maxDup,gap)}
     else{while(buf.has(expected))expected++;gap=0}
    }
    const bad=rr&&unordered,c=bad?R:C
     bg(rr?550:206,190,c)
     head(rr?'逐包轮询  /  同一条流':'ECMP  /  四条 TCP 流',rr?'模拟时间  '+clock.toFixed(1)+' ms':'按五元组选择下一跳',c)
    label('10.0.0.1   →   10.0.0.2 : 443    ·    TCP 6',397,78,W,16)
    for(let i=0;i<4;i++){
     const y=127+54*i,lane=rr?i:hash(ports[i]),target=127+lane*54
     const source=[156,y],router=[326,target],out=[687,target]
     const start=rr?i:0,time=clock-start,delay=delays[lane]
     line(source,router,L,2);line([372,y],[692,y],L,2)
     label(rr?'包 '+(i+1)+'   t='+i:letters[i]+'    :'+ports[i],89,y,rr?Y:C,16)
     seat([350,y],nodes[i],Y,false,58)
     label(delays[i]+' ms',651,y-16,M,13)
     if(rr||z>.4)pulse(source,[318,target],rr?time*2:((z-.4)*1.75+i*.19)%1,Y)
     const moving=(progress,tag,col)=>{
      if(progress<0||progress>1)return
      // Position is proportional to elapsed time so arrival order remains measurable.
      const x=mix(389,689,ease(progress))
      glow(x,target,30,col,.66)
      for(let a=1;a<10;a++)rect(mix(389,689,ease(progress-a*.009)),target-2,3,4,col+Math.round(220-a*20).toString(16).padStart(2,'0'),2)
      rect(x-12,target-11,24,22,col,5);label(tag,x,target,'#071426',14)
     }
     if(rr){
      moving(time/delay,i+1,i===0?R:C)
      label(time>=delay?'到 '+(start+delay):time<0?'待发':'途中',742,y,time>=delay?C:M,15)
      if(time>=delay)k.ripple(706,y,C,(time-delay)*1.4)
     }else{
      const sel=ports.filter(x=>hash(x)===i)
      label(sel.length+' 流',742,y,sel.length>1?R:M,15)
      if(z>.7)for(let a=0;a<3;a++)moving(((z-.7)*.65+a/3+i*.13)%1,letters[i],i%2?C:Y)
     }
    }
    rect(24,329,752,44,'#102039',9)
    if(rr){
     label('到达   '+(arrived.map(p=>p.seq).join(' → ')||'—'),208,351,c,17)
     label('下一期望 '+expected+'     连续重复 ACK '+gap,589,351,c,16)
    }else label('教学哈希   (源 IP + 目的 IP + 源端口 + 443 + 6) mod 4',400,351,Y,16)
    return [rr?bad?maxDup>=3?'简化模型出现 3 次重复 ACK · 可能误重传，迟到不能证明丢包':'出现乱序 · 接收端先缓存越过缺口的段':'同一流每隔 1 ms 发一包，按路径时延核算到达顺序':'流 A 走 C'+hash(s.port)+' · 等价只表示路由代价相同，不保证经历相同时延',c,bad?(clock-arrived[0].arr)*.7:-1]
   }}
 })

 register('cn_elephant_collide',slider('a','A / Gb/s',1,10,1)+slider('b','B / Gb/s',1,10,1)+button('collide','大象流碰撞',true)+button('adapt','自适应调度')+button('fail','断开 C0，重调度',true),()=>({a:8,b:8,scheme:'collide'}),k=>{
  const {C,R,Y,M,L,W,bg,head,rect,line,seat,glow,ease,mix,pulse,label}=k
  return {act(s,id){if(!['a','b'].includes(id))s.scheme=id},paint(s,z,j,u,lab){
   const mode=lab?s.scheme:j<3?'collide':j===5?'fail':'adapt'
   const lanes=mode==='collide'?[0,0]:mode==='fail'?[2,1]:[0,1]
   const flows=[s.a,s.b],rates=[0,0,0,0],going=lab||j>0
   if(going)lanes.forEach((n,i)=>rates[n]+=flows[i])
   const overloaded=rates.some(r=>r>10),sum=rates.reduce((a,b)=>a+Math.min(10,b),0)
   const c=overloaded?R:C,failed=mode==='fail'
   bg(420,125,c);head('两条大象流    /    '+(failed?'改路':mode==='adapt'?'自适应':'静态哈希'),'交付 '+sum+' / '+(s.a+s.b)+' Gb/s',c)
   const y=n=>111+68*n
   for(let i=0;i<4;i++){
    const r=rates[i],cut=failed&&i===0,tint=cut||r>10?R:r?C:M
    seat([306,y(i)],nodes[i],tint,!!r,65)
    rect(363,y(i)-12,222,24,L,5)
    if(r){
     const w=Math.min(10,r)*22.2*ease(lab?z*3:j===1?u*3:1)
     if(w>0)rect(363,y(i)-12,w,24,tint+'80',5)
     pulse([363,y(i)],[585,y(i)],(z*1.65+i*.2)%1,tint)
    }
    if(cut)line([360,y(i)-10],[584,y(i)+10],R,2)
    label(cut?'断开':r+' / 10',671,y(i),tint,17)
    if(r>10){glow(574,y(i),47,R,.43);label('积压 +'+(r-10)+' Gb/s',478,y(i)+26,R,14)}
   }
   for(let i=0;i<2;i++){
    const src=[97,141+121*i],anchor=[157,src[1]],dst=[270,y(lanes[i])]
    seat(src,letters[i]+'   '+flows[i]+'G',i?Y:C,true,110)
    if(going){
     line(anchor,dst,i?Y:C,1.5)
     for(let n=0;n<3;n++)pulse(anchor,dst,(z*1.28+n/3)%1,i?Y:C)
    }
   }
   label('输入需求 / 线路上限',669,76,M,14)
   label('出口总容量   '+(failed?30:40)+' Gb/s      ·      空闲路径 '+rates.filter((v,i)=>v===0&&!(failed&&!i)).length+' 条',400,360,W,16)
   return [overloaded?'同一个瓶颈同时接收两条流 · 空闲容量无法自动借给 C0':failed?'故障后重新选择可用下一跳 · 示意稳定后的结果，切换期可能乱序':mode==='adapt'?'为大流选择不同上行 · 不改变每条物理链路的速度':'共享同一条上行时，合计不超过 10G 才能全速交付',c,overloaded?(lab?z:z-1):failed?u:-1]
  }}
 })

 register('cn_vxlan_tunnel',menu('tenant','跟踪',['A 与 B','仅 A','仅 B'])+button('normal','完整封装')+button('strip','移除租户标识',true),()=>({tenant:0}),k=>{
  const {C,R,Y,M,L,W,bg,head,glass,rect,line,glow,pulse,label,ease,mix}=k
  return {act(s,id){s.bad=id==='strip'},paint(s,z,j,u){
   const bad=!!s.bad&&j>=2,alarm=bad&&j>=4,c=bad?R:C
   bg(mix(100,702,ease(z/6)),201,c)
   head('VXLAN    /    同一对内网地址',bad?'接收端无法区分租户':'VTEP   ·   UDP 4789',c)
   label('宿主 192.0.2.1',144,85,M,15)
   label('Underlay',400,85,Y,15)
   label('宿主 192.0.2.4',655,85,M,15)
   for(let i=0;i<2;i++){
    const y=144+103*i,active=!s.tenant||s.tenant===i+1
    const tint=active?i?Y:C:M,net=100*(i+1)
    glass(27,y-29,148,58,tint,.68);glass(625,y-29,148,58,alarm?R:tint,.68)
    label(letters[i]+'  10.0.0.1',101,y,tint,16)
    label(alarm?'未交付':letters[i]+'  10.0.0.2',699,y,alarm?R:tint,16)
    line([176,y],[625,y],L,2)
    if(!active)continue
    const x=mix(241,559,ease(z-3))
    if(j===0||j===1)pulse([175,y],[245,y],z*.7,tint)
    if(j===5&&!alarm)pulse([559,y],[625,y],u*1.3,tint)
    const packed=j>=2&&j<=4&&z<4.75
    if(packed){
     glow(x,y,64,tint,.34)
     rect(x-64,y-37,128,74,'#163750',9)
     rect(x-62,y-35,124,70,'#071524',8)
     label('外层 .1 → .4',x,y-23,W,13)
     label(bad?'无 VNI':'VNI '+net,x,y,bad?R:tint,15)
     label('内层 Ethernet',x,y+22,M,13)
    }else label(alarm?'拒绝解封':j<2?'内层帧':'已解封',x,y,alarm?R:tint,15)
    if(j===1)label('接入口 → '+net,438,y,tint,15)
    if(j===3)pulse([236,y-41],[556,y-41],u,tint)
    if(j===4)k.ripple(558,y,bad?R:tint,u)
   }
   glass(25,301,750,66,c,.71)
   const stages=['内层 Ethernet','VXLAN','UDP','外层 IP']
   ;[...stages].reverse().forEach((v,i)=>{
    const x=42+178*i,shown=i===3||i===2&&z>=2&&z<4.75||i<2&&z>=2.5&&z<4.5
    rect(x,316,167,35,shown?(bad&&i===2?R:C)+'2e':L,4);label(v,x+83,334,shown?(bad&&i===2?R:W):M,15)
   })
   return [bad?'缺少合法的 VNI · 本模型拒绝交付，不能凭重叠内网地址猜测租户':'租户由接入口确定 · 物理网看外层地址，隧道端点按 VNI 分流',c,alarm?z-4:-1]
  }}
 })

 register('cn_vm_migrate',slider('pause','停顿示意 ms',1,20,1)+button('migrate','迁至机架 4')+button('freeze','冻结入口缓存',true)+button('refresh','刷新旧映射'),()=>({pause:5}),k=>{
  const {C,R,Y,M,W,L,bg,head,rect,glass,mix,ease,label,line,seat,pulse,glow}=k
  return {act(s,id){
   if(id!=='pause')s.freeze=id==='freeze'
   if(id==='refresh')return 4
  },paint(s,z,j,u){
   const fresh=z>=4&&!s.freeze,published=z>=3,stale=published&&!fresh
   const failure=s.freeze&&j>=4,started=z>=3,c=failure?R:stale||j===2?Y:C
   bg(fresh?620:180,201,c)
   head('热迁移   /   10.0.0.1',j===2?'暂停 '+s.pause+' ms · 画面放慢':failure?'映射过期未刷新':started?'运行于机架 4':'运行于机架 1',c)
   const left=[155,202],right=[645,202]
   for(const [i,[x,y]] of [left,right].entries()){
    const lit=(i===1)===started
    glass(x-126,89,252,177,lit?C:M,lit ? .94 : .36)
    label('机架 '+(i?4:1)+'  /  192.0.2.'+(i?4:1),x,116,lit?W:M,15)
    if(lit){
     seat([x,163],'10.0.0.1',j===2?Y:C,true,158)
     label(j===2?'停机同步':'VM 运行中',x,218,j===2?Y:C,16)
    }else if(i===1&&j>=1){
     label('预复制 · '+Math.floor(100*(j===1?ease(u)*.9:.9+.1*ease(u)))+'%',x,165,Y,16)
     rect(x-95,205,190,10,L,2)
     rect(x-95,205,190*(j===1?ease(u)*.9:.9+.1*ease(u)),10,Y,2)
    }else label(i===1?'等待迁入':'旧位置已停机',x,188,M,16)
   }
   line([282,145],[518,145],L,2)
   if(j===1||j===2){
    for(let n=0;n<3;n++)pulse([282,145],[518,145],(u*1.65+n/3)%1,Y)
    label(j===1?'内存页 →':'剩余页与 TCP 状态',400,114,Y,14)
   }
   seat([400,246],'入口 VTEP',c,true,154)
   const end=fresh?[519,208]:[281,208]
   if(j!==2)pulse([400,226],end,(u*1.5)%1,c,'',-29)
   else {rect(327,185,146,8,L,3);rect(327,185,146*s.pause/20,8,Y,3);label('停顿 '+s.pause+' ms',400,171,Y,13)}
   if(failure)k.ripple(281,205,R,u)
   glass(29,291,741,77,c,.75)
   label('VNI 100    ·    10.0.0.1    ·    TCP 连接状态随 VM 迁移',400,312,W,15)
   label('目录 → 192.0.2.'+(published?4:1),215,345,Y,16)
   label('入口缓存 → 192.0.2.'+(fresh?4:1),583,345,c,16)
   return [failure?'目录已更新，入口仍发往旧位置 · 本例未启用临时转发，可能丢包':j===2?'暂停与最后同步 · 调整停顿值以比较服务空档，横轴经过压缩':stale?'目录先变，缓存尚未跟上 · 切换过渡期需要缓冲或转发保护':'内层地址不变 · 本例假设连接状态完整迁移，停顿未超过超时预算',c,failure?z-4:-1]
  }}
 })
})()
