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


 register('cn_sdn_decouple',slider('a','流 A · G',1,10,1)+slider('b','流 B · G',1,10,1)+button('classic','各自最短路')+button('plan','全网下发分流')+button('outage','断开控制器',true),()=>({a:10,b:10,policy:'plan'}),k=>{
  const {C,Y,M,R,W,L,bg,head,glass,label,rect,line,seat,pulse,charge,ease,glow}=k
  const nodes=[[119,246],[400,171],[400,328],[681,246]]
  const controller=[400,114]
  return {
   act(s,id){
    if(id==='a'||id==='b')return
    if(id==='outage'){s.off=true;return 3}
    s.policy=id;s.off=false
   },
   paint(s,z,j,u,lab){
    const classic=lab&&s.policy==='classic',failed=!!s.off
    const planning=j>=3&&!classic,switched=planning&&j>=5&&!failed
    const a=s.a,b=s.b,total=a+b
    const lower=switched?b:total,upper=switched?a:0
    const congested=lower>10,delivered=upper+Math.min(10,lower)
    const color=failed||congested&&j>=1?R:C
    bg(400,planning?99:284,planning?Y:color)
    head('控制平面    /    数据平面','每条链路 10 Gb/s    ·    '+(switched?'全局调度':'各自最短路'),color)
    if(planning){
     const c=failed?R:Y
     glass(159,65,482,53,c,.76)
     label(failed?'控制器离线 · 不再下发新策略':j===3?'网络操作系统   /   汇总拓扑与流量':j===4?'OpenFlow   /   下发规则':'转发策略已安装    A ↑    B ↓',400,91,c,17)
     for(let i=0;i<4;i++){
      const [x,y]=nodes[i],p=[x,y-20]
      const top=[180+147*i,119]
      const arc=i===2?55:0
      if(!failed&&j<5){
       if(j===3)pulse(p,top,u*1.35,Y,'',arc)
       else pulse(top,p,(u-i*.08)*1.6,Y,'',arc)
      }
     }
    }else{
     for(let i=0;i<4;i++){
      const x=130+180*i
      rect(x-74,70,148,40,'#102639',9)
      label('S'+(i+1)+' · 自行计算',x,90,M,15)
     }
    }
    for(const [index,load] of [[1,upper],[2,lower]]){
     const top=index===1,mid=nodes[index],c=load>10?R:load===0?M:top?Y:C
     for(let step=0;step<2;step++){
      const start=step?mid:nodes[0],end=step?nodes[3]:mid
      line(start,end,load>0?c+'ab':L,2)
      if(load>0&&(j>0||lab)){
       for(let i=0;i<(load>10?4:2);i++){
        const f=(z*1.55+i/(load>10?4:2))%1
        pulse(start,end,f,c)
       }
      }
     }
     const y=top?166:324
     label('代价 '+(top?4:2),188,y,M,15)
     label((top?(upper?'A':'空闲'):(switched?'B':'A + B'))+'    '+load+' / 10 G',617,y,c,16)
     if(load>10&&j>0){
      for(let i=0;i<9;i++)rect(474+i*8,291,6,9,i<(z-1)*8?R:L,2)
      if(j>=2)glow(532,295,40,R,.28)
     }
    }
    nodes.forEach((pos,i)=>{
     const c=failed?M:j===4&&u>.55?Y:i===2&&congested?R:C
     seat(pos,'S'+(i+1),c,j===4&&!failed)
     if(j===4&&!failed&&!classic)k.ripple(...pos,Y,(u-.54-i*.08)*3)
    })
    label('进入   '+total+'G',119,278,W,15)
    label('交付   '+delivered+'G',681,278,W,15)
    label(switched?'两路并行':congested?'局部拥塞':'容量充足',400,245,color,19)
    label('路径需求    /    10G',400,273,M,14)
    return [failed?'控制器离线 · 已有规则仍能转发，本例尚未安装分流策略':switched?'A 绕行上路，B 留在下路 · 合计 '+delivered+' Gb/s':congested?'最短路径相同 · 下路积压 '+(lower-10)+' Gb/s，上路仍然空闲':'两条流之和不超过 10G · 此时无须绕行也能满速',color,failed?z-3:congested?z-1:-1]
   }
  }
 })

 const modes=['路由器','防火墙','静态 NAT','镜像']
 register('cn_openflow_match',menu('mode','流表',modes)+menu('port','TCP 目的端口',['22','443'])+button('send','再送一包')+button('bad','错误优先级',true),()=>({mode:0,port:0}),k=>{
  const {C,Y,M,R,W,L,rect,glass,head,label,bg,line,seat,pulse,charge,ease,mix}=k
  return {act(s,id){s.bad=id==='bad';if(s.bad){s.mode=1;s.port=0}},
   paint(s,z,j,u,lab){
    const m=lab?s.mode:[0,0,1,2,3,0][j],block=m===1&&!s.port&&!s.bad
    const port=s.port?443:22,blocked=block||s.bad
    const c=blocked?R:C,t=lab?Math.min(1,z/4):u
    const arrived=t>.28&&(lab||j>0),sent=t>.65&&(lab||j>0)
    const rules=[
     ['203.0.113.0/24','经下一跳 → 口 2'],
     ['TCP   dst = 22','不输出 · 丢弃'],
     ['源  10.0.0.5','改为 198.51.100.9 → 口 2'],
     ['入口  1','复制 → 口 2、3']
    ]
    const defaultRule=['*','允许 → 口 2']
    const tables=[rules[m],defaultRule]
    if(s.bad)tables.reverse()
    const hit=m===1&&s.port?1:0
    bg(388,190,c);head('MATCH    →    ACTION',s.bad?'错误策略 · 通配规则先命中':modes[m]+'    /    入口 1',c)
    for(let i=0;i<4;i++){
     rect(24+190*i,66,181,35,m===i?c+'39':'#112134',7)
     label(modes[i],114+190*i,84,m===i?c:M,15)
    }
    glass(24,119,752,132,Y,.6)
    ;['优先级','匹配字段','动作'].forEach((name,i)=>label(name,[99,309,595][i],141,M,14))
    for(let i=0;i<2;i++){
     const y=181+i*43,on=hit===i&&arrived,color=on?c:M
     rect(39,y-17,722,34,on?color+'24':'#112337',5)
     label(i?10:100,99,y,color,15)
     label(tables[i][0],309,y,on?W:M,16)
     label(tables[i][1],595,y,color,15)
     if(on)charge(400,y,727,40,(t-.28)*3,c)
    }
    seat([99,309],'端口 1',C,true,119)
    seat([400,309],block&&sent?'DROP':'ASIC',c,true,120)
    seat([702,292],'口 2',sent&&!block?C:M,false,117)
    seat([702,346],'口 3',sent&&m===3?Y:M,false,117)
    line([159,309],[339,309],L,2)
    line([462,309],[642,292],L,2);line([462,309],[642,346],L,2)
    if(lab||j>0){
     pulse([159,309],[339,309],t*3.1,Y,'TCP')
     if(!block){
      pulse([462,309],[642,292],(t-.55)*2.65,c)
      if(m===3)pulse([462,309],[642,346],(t-.55)*2.65,Y)
     }else k.ripple(400,309,R,(t-.59)*2.5)
    }
    const src=sent&&m===2?'198.51.100.9':'10.0.0.5'
    label(src+'    →    203.0.113.80 : '+port,323,360,sent&&m===2?Y:W,15)
    return [s.bad?'通配放行优先级过高，具体丢弃规则被遮住':m===0?'路由器模型 · 省略下一跳链路头和 TTL 处理':m===1?block?'仅丢弃匹配 TCP 22 的流量 · 改为 443 比较':'TCP 443 不匹配第一条，命中默认放行':m===2?'静态改写只展示去程 · 回程还要配反向规则':'同一份流量送往两个端口 · 镜像副本也会占用链路容量',c,blocked?t*2-.58:-1]
   }
  }
 })

 register('cn_sdn_packet_in',slider('load','输入 / 千包每秒',1,20,1)+button('run','安装规则')+button('slow','每包都上报控制器',true),()=>({load:10}),k=>{
  const {C,Y,R,L,M,W,bg,head,rect,glass,label,seat,pulse,line,ease,glow,charge}=k
  const messages=['未命中','Packet-In','路径决策','Flow-Mod','Packet-Out','硬件转发']
  return {act(s,id){if(id!=='load')s.all=id==='slow'},paint(s,z,j,u){
   const every=!!s.all,arrival=s.load*1000,requests=every?arrival:1
   const overloaded=requests>1000,delay=every?z:j===5?u:0,c=overloaded?R:C
   const buffered=j<4||j===4&&u<.75
   const installed=!every&&(j>3||j===3&&u>=.75)
   const active=every?'重复 Packet-In':messages[j]
   bg(399,155,c);head('首包处理  /  命中快路',active,c)
   glass(209,69,382,76,every?c:Y,.67)
   label('控制器    /    每秒处理 1,000 次',400,90,W,16)
   rect(240,115,320,10,L,3)
   const fill=ease(z*2)*Math.min(1,requests/1000)
   if(fill)rect(240,115,320*fill,10,c,3)
   label('Packet-In',183,175,Y,14)
   label('Flow-Mod',613,166,every?M:C,14)
   label('Packet-Out',613,192,c,14)
   line([282,222],[282,144],L,2);line([513,144],[513,222],L,2)
   if(j===1||every){
    const count=every?Math.min(9,s.load):1
    for(let i=0;i<count;i++)pulse([282,221],[282,144],every?(u*1.6+i/count)%1:u*1.25,every?c:Y)
   }
   if(!every&&j===3||j===4||every&&z>.44)pulse([513,144],[513,221],every?(u*1.8)%1:u*1.25,c)
   if(!every&&j===2)charge(400,107,386,80,u,Y)
   glass(208,222,384,99,c,.8)
   label(installed?'规则命中    →    口 2':'缺省动作    →    控制器',400,249,c,17)
   label(every?'等待处理':buffered?'首包缓存    #71':'缓存 #71 已出队',every?351:400,292,Y,15)
   if(every){
    for(let n=0;n<9;n++)rect(450+12*n,284,9,17,n<(arrival-1000)*z/700?R:L,2)
   }
   seat([99,270],'同一条流',C,false,143)
   seat([702,270],'口 2',c,false,119)
   if(every||j===5){
    for(let i=0;i<3;i++)pulse([172,270],[208,270],(z*2+i/3)%1,C)
    for(let i=0;i<(overloaded?1:3);i++)pulse([592,270],[642,270],(z*(overloaded ? .58 : 2)+i/3)%1,c)
   }else if(j===0)pulse([172,270],[208,270],u*1.3,Y)
   else if(j===4)pulse([592,270],[642,270],(u-.68)*3.5,Y)
   const backlog=Math.max(0,requests-1000)
   label('输入 '+arrival+' 包   ·   上报 '+requests+' 次   ·   积压 +'+backlog+' 次',400,357,c,16)
   return [every?'每包都等待控制器 · 理想化一秒稳态负荷，未计协议开销':'单流首批一秒 · 假设后续包到达前已装表，控制器只处理一次',c,overloaded?z:-1]
  }}
 })

 register('cn_sdn_consistent',button('safe','按版本更新')+button('loop','B 先改 · 制造环路',true)+button('hole','漏装 A · 提前切换',true),()=>({mode:'safe'}),k=>{
  const {C,R,M,W,Y,L,glass,bg,head,rect,label,line,pulse,seat,ease,mix,ring}=k
  const I=[86,221],A=[253,106],B=[253,337],D=[420,221]
  return {act(s,id){s.mode=id},paint(s,z,j,u,lab){
   const loop=lab?s.mode==='loop'&&j>=1:j===1
   const hole=s.mode==='hole'&&j>=3
   const installing=j===2,switched=j>=3&&!loop,clean=j===5&&switched&&!hole
   const bad=loop||hole,c=bad?R:switched?C:Y
   bg(251,221,c);head('一致更新    /    跨设备',loop?'旧 A ↔ 新 B':hole?'A 缺少新版本规则':clean?'旧表回收':switched?'入口已切到 v2':installing?'预装 v2，入口仍写 v1':'入口标记 v1',c)
   for(const [a,b] of [[I,A],[I,B],[A,B],[A,D],[B,D]])line(a,b,'#314b66',2)
   function route(points,v,ink,offset=0){
    for(let n=1;n<points.length;n++){
     const a=points[n-1],b=points[n]
     const start=[a[0]+offset,a[1]],end=[b[0]+offset,b[1]]
     line(start,end,ink+'8f',2)
     pulse(start,end,v-n+1,ink,ink===C?'v2':ink===Y?'v1':'!')
    }
   }
   if(loop){
    route([I,A,B,A,B,A,B],Math.min(5.8,(z-1)*6%6||6),R)
    k.ripple(...A,R,(u*2)%1)
   }else if(hole){
    route([I,B,A],2.6*u,R);k.ripple(...A,R,(u-.62)*2.6)
    label('DROP',320,88,R,15)
   }else if(!switched){
    route([I,A,B,D],u*3.32,Y)
   }else{
    if(!clean)route([I,A,B,D],1.2+(z-3)*1.1,Y,-10)
    route([I,B,A,D],j===5?u*3.34:(z-3)*1.68,C,10)
   }
   for(const [p,id] of [[I,'I'],[A,'A'],[B,'B'],[D,'D']])seat(p,id,c,true,55)
   label(loop?'循环':hole?'缺条目':'',342,226,R,14)
   glass(483,77,295,288,c,.63)
   label('命中后去哪里？',631,103,W,17)
   const table=loop?[['I','A','—'],['A','B','—'],['B','—','A']]:[['I','A','B'],['A','B','D'],['B','D','A']]
   ;['设备',loop?'旧表':'v1',loop?'新表':'v2'].forEach((s,i)=>label(s,539+93*i,145,[M,Y,C][i],15))
   table.forEach(([name,left,right],i)=>{
    const y=187+41*i
    rect(495,y-15,270,31,bad&&i===1?R+'24':'#102435',5)
    label(name,539,y,W,16)
    label(clean?'—':left,632,y,Y,16)
    const missing=s.mode==='hole'&&i===1
    const show=loop||switched||installing&&u>i*.26
    label(show?missing?'缺失':right:'—',725,y,missing?R:C,16)
   })
   label(bad?loop?'新旧混用 · 反复转发':'提前切换 · 首个缺口在 A':clean?'v1 已排空':switched?'新包写 v2，旧包仍查 v1':installing?'检查节点安装确认':'旧路 I → A → B → D',631,321,c,15)
   return [loop?'A 仍指向 B，B 却已改向 A · 瞬态环路，IP 跳数最终耗尽':hole?'先切入口，A 没有 v2 条目 · 本例表未命中时丢弃':clean?'排空旧包再撤旧表 · 新路 I → B → A → D':switched?'每个包沿自己的版本前进，不拼接两套路由':'入口选择版本 · 下游设备在同一版本下查表',c,loop?z-1:hole?z-3:-1]
  }}
 })
})()
