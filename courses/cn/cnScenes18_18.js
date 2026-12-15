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

 const ip='192.168.1.',gateway='198.51.100.9',dns='192.0.2.53',server='203.0.113.80'
 const badges=(k,labels,idx,warn=false)=>{
  const width=752/labels.length
  for(let i=0;i<labels.length;i++){
   const x=24+i*width,ink=i===idx&&warn?k.R:i===idx?k.Y:i<idx?k.C:k.M
   k.rect(x,65,width-5,35,i===idx?ink+'27':'#112134',6)
   k.label(labels[i],x+(width-5)/2,82,ink,14)
   k.rect(x+5,98,(width-15),2,i<=idx?ink:k.L,1)
  }
 }
 register('cn_dhcp_arp',menu('host','本机',['.5','.6'])+menu('to','目标',['外部 DNS','同网段主机'])+button('run','开机入网')+button('silent','网关不回答 ARP',true),()=>({host:0,to:0}),k=>{
  const {C,Y,R,L,W,M,head,label,seat,bg,line,pulse,rect,glass,charge}=k
  const actions=['Discover','Offer','Request','ACK','ARP 请求','ARP 应答']
  const a=[125,222],b=[675,161],d=[675,287],h=[399,222]
  return {act(s,id){s.silent=id==='silent';if(s.silent)s.to=0},paint(s,z,j,u){
   const me='.'+(5+s.host),peer='.'+(6-s.host),who=s.to?peer:'.1',target=s.to?d:b
   const bad=s.silent&&j===5,dhcp=j<4,col=bad?R:dhcp?Y:C
   const arrival=u>.87,leased=j>3||j===3&&arrival,known=j===5&&arrival&&!bad
   bg(j%2?535:245,185,col)
   head('DORA   /   下一跳解析',dhcp?'UDP  68 ⇄ 67':'EtherType  0x0806',col)
   badges(k,actions,j,bad)
   label('新电脑',125,159,M,15)
   seat(a,leased?ip+(5+s.host):'0.0.0.0',leased?C:M,true,191)
   label('网关兼 DHCP',675,120,M,14)
   label('另一台主机',675,250,M,14)
   seat(b,'192.168.1.1',bad?R:Y,false,180);seat(d,ip+(6-s.host),M,false,180)
   seat(h,'LAN',C,false,96)
   const fromHost=j%2===0
   const source=fromHost?a:dhcp?b:target,outputs=fromHost?[b,d]:[a]
   const frame=j===4?'谁是 '+ip+who.slice(1)+' ?':j===5?bad?'请求超时':who+' 的 MAC':j===0?'找服务器':j===1?'提议 '+me:j===2?'选择 '+me:'确认 '+me
   label(frame,398,144,col,17)
   line([221,222],[350,222],L,2)
   for(const y of [161,287])line([446,222],[585,y],L,2)
   if(bad){
    k.ripple(...b,R,u*1.4);label('未收到应答',398,279,R,17)
   }else{
    const end=p=>p===a?[224,222]:[583,p[1]],junction=p=>p===a?[350,222]:[446,222]
    pulse(end(source),junction(source),u*2.3,col)
    outputs.forEach(out=>pulse(junction(out),end(out),(u-.44)*2.1,out===d&&j<4?M:col))
    label(fromHost?'FF:FF:FF:FF:FF:FF':'本例以单播送回',399,279,M,14)
   }
   label(leased?'/24   ·   租约生效':'等待租约',125,266,leased?C:M,14)
   glass(22,321,754,51,col,.5)
   label(leased?'网关 .1    ·    DNS '+dns:'网关  —     DNS  —',210,347,leased?W:M,15)
   label('ARP    '+who+' → '+(known?s.to?'MAC-H':'MAC-G':'?'),593,347,col,16)
   if(known||j===3&&arrival)charge(known?593:210,346,320,46,(u-.87)*7,C)
   return [bad?'已有地址却没有网关 MAC · 无法把 DNS 查询送上第一跳':j===5?who+' 的 MAC '+(known?'已缓存':'正返回主机')+' · 只在这段局域网内使用':j===4?'查找的是下一跳 '+who+' · '+(s.to?'同网段，直接交给邻居':'跨网段，查网关而非远端'):'本例 DHCP 服务器和网关在同一设备 · '+(leased?'配置已确认':'ACK 前不把提议当作已确认租约'),col,bad?u:-1]
  }}
 })

 register('cn_nat_rewrite',menu('first','先回给',['.6','.5'])+button('run','建立映射')+button('expire','映射过期',true)+button('outside','外网主机主动直连私网地址',true),()=>({first:0}),k=>{
  const {C,Y,R,L,M,W,bg,head,line,pulse,seat,charge,glass,label,rect,shakeAt}=k
  const inner=i=>ip+(5+i)+':5001',outside=i=>gateway+':'+(40001+i)
  const lan=[[120,135],[120,229]],edge=[399,182],wan=[674,182]
  return {act(s,id){s.bad=id==='outside'||id==='expire'?id:null},paint(s,z,j,u){
   const direct=s.bad==='outside',expire=s.bad==='expire'&&j>=3,bad=direct||expire
   const coming=j>=3||direct,selected=j===0?0:j<3?j-1:j<5?1-s.first:s.first
   const port=40001+selected,c=bad?R:coming?C:Y
   bg(399,181,c);head('NAPT    /    TCP',direct?'公网主动发起':coming?'入站 · 恢复目的':'出站 · 重写源',c)
   for(const [i,p] of lan.entries()){
    seat(p,inner(i),i===selected&&!direct?C:M,false,211)
    line([227,p[1]],[307,182],L,2)
   }
   line([491,182],[567,182],L,2)
   label('LAN · 192.168.1.0/24',122,90,M,15)
   label(direct?'外部主机':'目标服务器',674,134,M,15)
   seat(wan,direct?'203.0.113.21':server+':443',C,false,210)
   seat([399+(bad?shakeAt(u):0),182],bad?'无映射':gateway,c,true,181)
   label('公网出口',399,134,M,15)
   label(direct?'私有地址不可公网直达':expire?'表项消失，回包无处投递':j===0?'同一私网端口，两个源 IP':coming?'目的端口   '+port+' → 5001':'源端口   5001 → '+port,435,85,c,17)
   const h=lan[selected],route=[227,h[1]]
   if(!direct&&!j){
    for(const p of lan)pulse([227,p[1]],[307,182],u,C)
   }else if(coming){
    const v=j===3&&!direct?u*.99:j===4&&!direct?1+u:2*u
    pulse([567,182],[491,182],v,c)
    if(!bad)pulse([307,182],route,v-1,c)
    else if(v>.8){k.ripple(491,182,R,(v-.8)*1.6);label('×',508,180,R,24)}
   }else{
    pulse(route,[307,182],u*2.2,c);pulse([491,182],[567,182],(u-.47)*2.1,c)
   }
   if(direct)label('再试公网 40003 · 未配置端口转发',520,244,R,15)
   glass(22,264,756,111,c,.62)
   ;['私网端点','公网映射','远端端点'].forEach((name,i)=>label(name,149+249*i,282,M,14))
   for(let i=0;i<2;i++){
    const exists=!bad&&(j>i+1||j===i+1&&u>.43),y=312+i*35,on=selected===i&&j>0&&!bad
    rect(33,y-14,734,29,on?c+'20':'#112134',5)
    ;[inner(i),outside(i),server+':443'].forEach((v,n)=>label(exists?v:'—',149+249*n,y,exists?on?c:W:M,15))
    if(on&&exists)charge(398,y,239,32,(u-.4)*2,c)
   }
   return [direct?'私网地址在公网不可路由 · 改投未映射的公网端口也找不到内网接收方':expire?'映射已到期 · 旧公网端口不再指向内网主机':j===0?'外部目标相同，必须给两条同时存在的连接可区分的公网端点':inner(selected)+'   ⇄   '+outside(selected),c,bad?u:-1]
  }}
 })

 register('cn_tls_handshake',menu('mode','协议',['HTTPS · TLS 1.3','HTTP 明文'])+button('verify','重试 HTTPS')+button('badcert','替换为伪造证书',true)+button('host','证书域名不匹配',true),()=>({mode:0}),k=>{
  const {C,Y,M,R,W,L,bg,rect,label,line,glass,pulse,head,seat,glow,shakeAt}=k
  const checks=['信任链与有效期','域名匹配','持钥证明','Finished']
  const phases=['HTTP 对照','Hello','派生握手密钥','身份核验','确认握手','加密数据']
  return {act(s,id){if(id!=='mode')s.mode=0;s.reject=id==='badcert'?0:id==='host'?1:-1},paint(s,z,j,u,lab){
   const open=lab?!!s.mode:j===0,idx=s.reject??-1
   const failure=3.22+idx*.28,bad=idx>=0&&z>=failure
   const ready=!open&&!bad&&z>=5,c=bad?R:open?Y:C
   const stage=bad?3:open?0:j,progress=bad?failure:z
   bg(400,181,c);head('TLS 1.3   /   example.com',open?'明文 HTTP':bad?'中止连接':ready?'已认证 · AEAD':'建立安全通道',c)
   badges(k,lab&&!open?['连接就绪',...phases.slice(1)]:phases,stage,bad)
   seat([95,167],'浏览器',c,true,130);seat([705,167],'服务器',c,true,130)
   line([160,167],[640,167],L,2)
   const step=open?'GET /index':bad?'拒绝继续':j===0?'TCP 已建立':j===1?'Hello + key_share':j===2?'握手密钥':j===3?'CertificateVerify':j===4?'Finished':'8D F7 5B 23…'
   const forward=open||j===5||j<2&&u<.5||j===4&&u>=.5
   const v=open?u:j===1||j===4?u*2%1:u
   if(!bad){
    if(j!==0||open)pulse(forward?[160,167]:[640,167],forward?[640,167]:[160,167],v*1.27,c)
   }else{k.ripple(400,167,R,z-failure);rect(397,149,5,36,R)}
   label(step,400+(bad?shakeAt(z-failure):0),132,c,16)
   label(open?'沿途可读  GET /index':bad?'未发出应用请求':j<=1?'公开份额 · 私钥留在各端':j<5?'握手内容已受保护':'线路观察   8D F7 5B 23 …   +   认证标签',400,209,open?Y:bad?R:W,16)
   glass(22,238,756,132,c,.53)
   if(open){
    label('线路视角    /    HTTP',400,267,Y,16)
    label('GET /index HTTP/1.1',400,307,W,21)
    label('Host   example.com',400,342,M,16)
   }else{
    checks.forEach((name,i)=>{
     const x=122+i*186,period=i===3?4.52:3.22+i*.28
     const pass=progress>=period&&(!bad||i<idx),stop=bad&&i===idx
     const tint=stop?R:pass?green:M
     label(name,x,268,tint,15)
     k.ring(x,303,10,tint,2)
     if(stop||pass){glow(x,303,32,tint,.46);label(stop?'×':'✓',x,303,tint,14)}
     label(stop?'失败':pass?'通过':bad?'终止':'待核验',x,343,tint,15)
     if(i<3)line([x+17,303],[x+169,303],pass?green+'88':L,1.4)
    })
   }
   return [bad?idx===0?'无法构造到本地可信根的证书链 · 停止握手':'证书虽可信，却不覆盖 example.com · 不能确认目标身份':open?'明文对照 · 观察者能读到路径和请求头':ready?'通信两端使用各方向流量密钥保护数据 · 密文仅示意':'公钥验证签名 · 临时密钥协商与身份验证分别解决不同问题',c,bad?z-failure:-1]
  }}
 })

 const tour=['租约','ARP','DNS 问','DNS 答','SYN','SYN-ACK','ACK','TLS','GET','响应']
 const events=[
  ['DHCP', '确认本机 192.168.1.5/24、网关 .1 和外部 DNS'],
  ['ARP','只找下一跳 .1 的 MAC，不在局域网寻找远端网站'],
  ['UDP / 53','经网关做 UDP 映射，再向外部解析器询问 example.com'],
  ['DNS A','解析器回复 203.0.113.80 · 网关还原 UDP 目的端点'],
  ['SYN','新建 TCP 映射 · 192.168.1.5:5001 → 198.51.100.9:40001'],
  ['SYN-ACK','回包发往公网 40001，经网关还原到私网 5001'],
  ['ACK','浏览器一侧确认服务端序号 · 连接建立'],
  ['TLS 1.3','核验 example.com 的身份，确认本次握手和流量密钥'],
  ['HTTPS','GET / 作为应用数据加密 · 网关沿用原 TCP 映射'],
  ['HTML','沿 TCP 连接解密接收响应，浏览器解析网页']
 ]
 register('cn_url_grand_tour',menu('mode','起点',['冷启动','租约、ARP 与 DNS 均有效'])+button('go','按下回车')+button('down','断开 DNS · 冷启动',true),()=>({mode:0}),k=>{
  const {C,Y,R,M,L,W,glass,label,bg,rect,head,seat,line,pulse,ease,charge}=k
  const pc=[99,218],gw=[367,218],ns=[669,153],web=[669,281]
  const order=[0,2,3,5,7.4,9,10]
  return {duration:10,marks:Array.from({length:11},(_,i)=>i),
   act(s,id){s.down=id==='down';if(s.down)s.mode=0;return s.mode?4:0},
   paint(s,z,j,u,lab){
    const progress=lab?z*10/6:k.mix(order[j],order[j+1],u)
    const step=Math.min(9,Math.floor(progress)),cached=s.mode&&step<4
    const bad=s.down&&progress>=3,n=bad?3:step,frac=progress-step,c=bad?R:cached?green:n<=1?Y:C
    const [op,title]=events[n],remote=n<4?ns:web
    bg(n>3?529:294,209,c)
    head('https://example.com','站 '+String(n+1).padStart(2,'0')+' / 10    '+(bad?'DNS 超时':cached?'命中缓存':op),c)
    badges(k,tour,n,bad)
    for(const [a,b] of [[pc,gw],[gw,ns],[gw,web]])line(a,b,L,2)
    const host=[177,218],edge=[287,218],exit=[447,218],srv=[565,remote[1]]
    if(!cached&&!bad){
     if(n<=1){
      pulse(host,edge,frac*2.3,Y,'问',-28)
      pulse(edge,host,(frac-.5)*2.4,C,'答',28)
     }else{
      const back=n===3||n===5||n===9||n===7&&frac>=.5,phase=n===7?frac*2%1:frac
      pulse(back?srv:host,back?exit:edge,phase*2.3,c)
      pulse(back?edge:exit,back?host:srv,(phase-.44)*2.1,c)
      charge(...gw,169,48,(phase-.32)*3,Y)
     }
    }
    if(bad){k.ripple(...ns,R,(progress-3)%1);label('×',518,188,R,27)}
    seat(pc,'笔记本  .5',C,true,150);seat(gw,'网关 .1 / NAT',Y,true,160)
    seat(ns,dns,bad?R:n===2||n===3?C:M,n===2||n===3,201)
    seat(web,server+':443',n>3?C:M,n>3,204)
    label('DNS',669,197,M,14)
    label('HTTPS',669,239,M,14)
    label(!bad&&n===9&&frac>.88?'渲染完成':'客户端',99,263,c,15)
    label(n<2?'LAN':gateway,367,266,Y,15)
    glass(24,315,752,55,c,.68)
    label(bad?'DNS 未返回    ·    无目标地址，暂停后续连接':cached?'复用已知配置和地址 · 不在网络重复请求':title,400,343,c,15)
    return [bad?'缓存为空且解析超时 · 此次不能建立到网站的新连接':cached?'租约和两份缓存都仍有效，直接继续建连':n<2?'建立本地连通性    /    先有下一跳，才能询问外部 DNS':n<4?'UDP 映射用于域名解析，不与网站的 TCP 映射混用':'TCP → TLS → HTTP    /    后续数据复用同一条 TCP 连接',c,bad?progress-3:-1]
   }
  }
 })
})()
