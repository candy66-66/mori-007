// CS 168. Rendering is a pure function of the reader playhead and experiment settings.
;(()=>{
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const button=(key,name,hot=false)=>`<button type="button" class="${hot?'nFault':''}" data-act="${key}" aria-pressed="false">${name}</button>`
const choice=(key,title,items)=>`<label>${title}<select data-var="${key}">${items.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`
const knob=(key,title,lo,hi,step=1,unit='')=>`<label style="flex:1 1 218px">${title}<input type="range" min="${lo}" max="${hi}" step="${step}" data-var="${key}"><span data-unit="${unit}"></span></label>`
function install(name,html,defaults,change,render,duration=12){
 function factory(root,k){
  const {g,C,Y,R,W,B,M,L,bg,glass,label,rect,path,ripple,glow,clamp,ease,mix,spring,focus}=k
  const green='#75ebae',violet='#c0a6ff',ink='#061527'
  const cv=root.querySelector('canvas'),fields=[...root.querySelectorAll('[data-var]')],buttons=[...root.querySelectorAll('[data-act]')]
  let o,cue,clock,time,reduced
  function sync(){
   for(const e of fields){
    e.value=o[e.dataset.var]
    if(e.type==='range')e.nextElementSibling.textContent=e.value+e.nextElementSibling.dataset.unit
   }
   for(const b of buttons)b.setAttribute('aria-pressed',String(!!o[b.dataset.act]))
  }
  function reset(){o={...defaults};sync()}
  function apply(key){const start=change(o,key,clock())??0;sync();cue(start)}
  function bind(fn,get){
   cue=fn;clock=get
   for(const b of buttons)b.onclick=()=>apply(b.dataset.act)
   for(const e of fields)e.oninput=()=>{const key=e.dataset.var;o[key]=+e.value;apply(key)}
  }
  function line(x,y,X,Z,c=L,width=1){
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Z);k.stroke(c,width)
  }
  function top(a,b,c=C){
   bg(385,195,c)
   rect(21,18,4,22,c,2);label(a,37,29,W,19,'left')
   glow(767,29,16,c,.55);rect(764,26,6,6,c,3);label(b,751,29,c,17,'right')
   line(21,54,778,54,L)
  }
  function end(s,bad=false){
   const c=bad?R:C
   if(bad&&!reduced){
    const x=800*ease(time%1.65/1.65)
    glow(x,200,190,R,.25);rect(x,0,2,440,R+'77',0)
   }
   glass(17,382,766,45,c,.62,11);label(s,400,405,bad?R:W,16)
   return s
  }
  function beam(x,y,X,Z,c,p,bend=0){
   path(x,y,X,Z,c,p,bend)
   ripple(X,Z,c,(p-.98)*2.8)
  }
  function pop(v){return reduced?1:spring(clamp(v))}
  function box(x,y,w,h,key,value,c=C){
   glass(x-w/2,y-h/2,w,h,c,.62,11)
   label(key,x,y-h*.21,M,15);label(value,x,y+h*.18,c,17)
  }
  function fly(x,y,X,Z,c,p,s,w=67,bend=0){
   beam(x,y,X,Z,c,p,bend)
   if(p<0||p>1)return
   const f=ease(p),cx=mix(x,X,f),cy=mix(y,Z,f)+bend*Math.sin(f*Math.PI)
   rect(cx-w/2,cy-13,w,26,c,7);label(s,cx,cy,ink,14)
  }
  const palette={...k,green,violet,ink,top,end,line,beam,pop,box,fly}
  function draw(t,lab,less){
   time=t;reduced=less
   const z=lab?t/duration*6:t/3,n=Math.min(5,Math.floor(z)),u=z-n
   const msg=render({...palette,t,lab,less,z,n,u},o)
   if(lab&&cv.getAttribute('aria-label')!==msg)cv.setAttribute('aria-label',msg)
   return msg
  }
  reset()
  return {draw,reset,bind,take:reset,start:()=>0,duration:()=>duration,marks:()=>seq(7,i=>i*duration/6)}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

// Only illustrative data is drawn. No network or resolver access.
function pick(state,key,group){
 for(const name of group)state[name]=name===key
}

const addr='192.0.2.168'
install('cn_dns_resolve',button('cold','冷缓存查询')+button('warm','再次查询')+button('down','权威不可达',true),
 {cold:true},(o,key)=>{
  pick(o,key,['cold','warm','down'])
  return o.warm?10:o.down?6:0
 },({lab,n,u,z,top,end,label,glass,line,rect,beam,fly,box,glow,ripple,focus,pop,C,Y,W,M,L,R,B,green},o)=>{
  const down=lab&&o.down,failed=down&&z>=3.55,repeat=n===5&&!down
  const ready=!down&&z>=3.94,c=failed?R:ready?green:C
  top('A   /   cs168.berkeley.edu.',failed?'权威均不可达':repeat?'第二次   ·   本地命中':ready?'写缓存并应答':'第一次   ·   冷缓存',c)
  const rows=[
   ['01   根区    .','转介   edu.'],
   ['02   顶级域    edu.','转介   berkeley.edu.'],
   ['03   权威    berkeley.edu.',down?'无响应':'A   '+addr]
  ]
  const client=ready&&(repeat?u>=.8:z>=4.74)?addr:failed&&z>=4.6?'SERVFAIL':'等待应答'
  const ax=95,rx=315
  box(ax,194,151,89,'主机 · 递归请求',client,client===addr?green:failed?R:B)
  glass(227,111,176,166,c,.85)
  label('本地递归解析器',rx,137,W,18)
  label(ready?'HIT  /  可复用':failed?'查询失败':'MISS',rx,166,c,18)
  line(243,188,387,188,L)
  label('A 记录缓存',rx,211,M,15)
  label(ready?addr:'—',rx,241,c,18)
  label('一次委托',ax,272,M,15)
  label('三轮独立迭代',rx,303,M,15)
  if(n===0||repeat)fly(171,172,227,172,repeat?green:C,u/(repeat?.34:.6),'A ?',45,-27)
  if(n>=4||repeat)beam(227,226,171,226,c,repeat?(u-.39)/.39:(z-4.1)/.63,19)
  else line(171,225,227,225,L)
  for(let i=0;i<3;i++){
   const y=109+i*96,p=z-1-i,on=n===i+1,done=p>.91
   const color=i===2&&failed?R:repeat?M:on?Y:done?green:B
   box(665,y,230,76,rows[i][0],rows[i][1],color)
   if(on)focus(665,y,242,85,.64,color)
   const y0=149+43*i
   beam(403,y0-5,550,y-7,on?C:L,on?p/.4:-1,-8)
   if(i!==2||!down)beam(550,y+7,403,y0+7,on?Y:L,on?(p-.5)/.43:-1,10)
   if(on&&p<.47)label('A ?',476,(y0+y)/2-32,C,15)
   if(on&&p>=.47)label(down&&i===2?'× 超时':i===2?'A':'NS',476,(y0+y)/2+32,color,15)
  }
  if(ready){
   glow(rx,237,40*pop((z-3.94)*4)+1,green,.21)
   ripple(rx,237,green,(z-3.94)*1.9)
  }
  if(repeat)focus(209,193,395,184,.85,green)
  const count=repeat?0:Math.min(3,Math.max(0,Math.floor(z)))
  label('本轮访问的外部层级',33,353,M,15,'left')
  for(let i=0;i<3;i++)rect(192+i*36,348,29,10,i<count?c:L,4)
  label(count+' / 3',335,353,c,16)
  label('教学地址   ·   忽略其他缓存',776,353,M,14,'right')
  return end(failed?'所有权威均无响应，返回 SERVFAIL；不能把超时当成域名不存在。':
   ['主机只提一次问题。解析器没有缓存答案，开始替主机找地址。','根给出 edu. 的服务器线索，解析器自己再问下一站。','edu. 把这个名字交给 berkeley.edu. 的权威服务器。','权威服务器才给出所求 A 记录，答案沿原路回到解析器。','解析器按 TTL 暂存地址，把结果交给主机。','有效期内再问同一名字和类型，解析器无须向外发包。'][n],failed)
 })

const kinds=['A','AAAA','CNAME','MX','NS']
const rr=[
 ['www.example.test.','A','192.0.2.10','IPv4','32 位地址'],
 ['www.example.test.','AAAA','2001:db8::10','IPv6','128 位地址'],
 ['web.example.test.','CNAME','www.example.test.','再查 A','192.0.2.10'],
 ['example.test.','MX','10 mail.example.test.','再查 A','192.0.2.25'],
 ['example.test.','NS','ns.example.test.','父区 Glue','192.0.2.53']
]
install('cn_dns_records',choice('type','查询类型',kinds)+button('missing','移除父区 Glue',true)+button('fix','补回 Glue'),
 {type:0,fix:true},(o,key)=>{
  if(key!=='type'){
   o.type=4
   pick(o,key,['missing','fix'])
  }
 },({lab,t,n,u,z,top,end,glass,box,beam,rect,line,glow,ripple,focus,label,C,Y,M,W,B,L,R,green,violet,ink},o)=>{
  const i=lab?o.type:Math.min(4,n),p=lab?Math.min(1,z/2.25):u
  const loop=i===4&&(lab?o.missing:n===4),bad=loop&&p>.41
  const c=bad?R:i===4?green:i===3?Y:i===2?violet:C
  const [name,type,data,next,result]=rr[i]
  top('资源记录   /   '+type,loop?'缺少区内服务器地址':i===4?'委派自 test.':'example.test.   /   IN',c)
  for(let j=0;j<5;j++){
   const x=20+j*154
   rect(x,72,143,32,i===j?c:L,8)
   label(kinds[j],x+71,88,i===j?ink:M,16)
  }
  box(128,165,215,79,'NAME   /   属主',name,C)
  box(385,165,161,79,'TYPE',type,Y)
  box(655,165,249,79,'RDATA   /   记录值',data,c)
  beam(236,165,304,165,C,p/.18)
  beam(466,165,530,165,Y,(p-.19)/.2)
  const last=i===4
  if(!last){
   glass(20,235,425,117,c,.52)
   label(['主机名映射到 IPv4','同一个名字也能发布 IPv6','别名只给出规范名','优先值 10，数值较小的优先'][i],232,269,W,18)
   label(['已得到地址，无须再解另一个名字。','这是一条独立的 AAAA 记录。','跟随 www.example.test. 查询地址。','投递前解析邮件交换机的地址。'][i],232,316,M,16)
   box(655,294,248,101,next,p<.68?'…':result,c)
   beam(655,205,655,243,c,(p-.42)/.26)
   if(p>=.68)focus(655,294,260,114,.8,c)
  }else{
   const phase=(t*.88)%1
   box(146,293,251,91,'解析 ns.example.test.',loop?'必须先找到权威':'test. 附带服务器 A',c)
   box(649,293,260,91,'访问 example.test. 权威',loop?'必须先有 ns 地址':result,c)
   if(loop){
    beam(271,284,519,284,R,phase*2,-35)
    beam(519,300,271,300,R,(phase-.5)*2,35)
    label('循环依赖',395,292,R,17)
    if(bad)glow(395,292,70,R,.25)
   }else{
    beam(271,292,519,292,green,(p-.31)/.51)
    label('Glue 提供起点',395,265,green,17)
    if(p>=.82)focus(649,293,272,104,.84,green)
   }
   label(loop?'冷启动 · 唯一 NS 在子区内，解析器最终报错':'先用胶水到达权威，再向权威查询正式答案',400,361,M,15)
  }
  return end(loop?'若唯一的 NS 地址也得向它自己查询，冷缓存解析会卡在循环依赖里。':
   ['A 的记录值是地址。记录的属主和地址是两个字段。','AAAA 表示 IPv6 地址，名称依然使用同一棵 DNS 树。','CNAME 把别名指到规范名，继续查询才能拿到地址。','MX 返回优先值和邮件服务器名称，服务器地址还要另查。','NS 给服务器的名字，父区额外附上地址，打破启动时的依赖环。'][i],bad)
 },6)

// Fresh lookups at t=-10 use the TTL advertised then. Subsequent DNS
// requests happen on demand. Old copies are never shortened retroactively.
install('cn_dns_ttl_cache',knob('ttl','目标 TTL',20,600,10,' s')+button('late','切换当天才降 TTL',true)+button('early','提前一小时降 TTL'),
 {ttl:60,early:true},(o,key)=>{
  if(key!=='ttl')pick(o,key,['early','late'])
  return key==='ttl'?5.9:key==='late'?7.6:0
 },({lab,t,n,u,z,top,end,rect,label,glass,box,focus,glow,beam,ring,ripple,line,mix,ease,clamp,C,B,Y,R,L,W,M,green},o)=>{
  const ttl=lab?o.ttl:60,late=lab&&o.late
  const times=[-3600,-10,0,50,60,3590]
  const now=n?Math.round(mix(times[n-1],times[n],ease(u*2.65))):times[0]
  const filled=now>=-10,switched=now>=0,offline=now>=60
  const rows=[3600,late?3600:ttl],bad=offline&&now<3590
  const old='192.0.2.10',fresh='192.0.2.20'
  top('DNS 迁移   /   权威 A   '+(switched?fresh:old),'t = '+(now>0?'+':'')+now+' s',bad?R:C)
  const events=['提前准备','缓存旧值','切换 IP','+50 s','旧机下线','+3590 s']
  line(73,94,723,94,L,2)
  for(let j=0;j<6;j++){
   const x=73+j*130,color=now>=times[j]?C:M
   if(j<5&&now>=times[j])rect(x,92,130*clamp((now-times[j])/(times[j+1]-times[j])),4,C,2)
   if(now===times[j])glow(x,94,28,C,.49)
   rect(x-5,89,10,10,color,5)
   label(events[j],x,73,color,14)
  }
  for(let j=0;j<2;j++){
   const y=168+j*113,expires=rows[j]-10,rem=Math.max(0,expires-now)
   const stale=filled&&rem>0,fail=offline&&stale
   const c=!filled?B:fail?R:stale?Y:green
   glass(17,y-48,766,99,c,.49)
   label(j?(late?'试验组 · 当天降':'试验组 · 提前降'):'基准组 · 当天降',35,y-22,c,16,'left')
   label('初始副本 '+rows[j]+' s',35,y+6,W,15,'left')
   label('到期 t = +'+expires,35,y+29,M,14,'left')
   const value=!filled?'待查询':stale?old:fresh
   box(318,y,175,76,!filled?'空缓存':stale?'剩余 '+rem+' s':'重查后使用新址',value,c)
   ring(193,y,25,L,5)
   ring(193,y,25,c,5,!filled?0:rem/rows[j])
   label(!filled?'—':stale?Math.ceil(100*rem/rows[j])+'%':'新',193,y,W,13)
   const dst=!filled?'等待':fail?'旧机离线':stale?'旧机服务中':'新机服务中'
   box(685,y,158,76,'客户端访问',dst,c)
   line(406,y,606,y,L,2)
   if(filled){
    beam(406,y,606,y,c,t%1.3/1.05)
    label(fail?'连接失败':stale?'命中旧地址':'访问新地址',506,y-20,c,15)
    if(!stale)ripple(318,y,green,(now-expires)/6+u*.5)
   }
   if(fail)focus(686,y,170,88,.68,R)
  }
  label('旧机保留 60 秒   ·   t = −10 s 查得旧地址   ·   目标 TTL '+ttl+' s   ·   时间轴分段缩放',400,354,M,15)
  const missed=offline&&rows[1]-10>now
  return end(missed?'旧地址仍有效，旧机却已下线。提前量和新 TTL 都要覆盖迁移窗口。':
   bad?'长副本仍指向离线旧机，已过期重查的一组可以访问新机。':
   !filled?'先缩短权威 TTL，等原来 3600 秒的副本自然失效。':
   !switched?'两组都缓存同一旧地址，收到的 TTL 决定下次何时重查。':
   now===3590?'基准组此时才到期，下次查询取得新地址，迁移结束。':
   now>=rows[1]-10?'试验组旧副本到期，后续请求可以查到新地址。':
   '权威已经切换。先前发出的 TTL 仍按原值倒计时。',bad)
 })

// Offline illustration of validation on a fictional signed zone. The
// resolver's acceptance of an invalid record is an explicit fault model.
install('cn_dns_poison',button('fault','无效应答先到',true)+button('verify','开启 DNSSEC')+button('normal','仅正常应答'),
 {normal:true},(o,key)=>{
  if(key==='verify'){o.verify=true;o.fault=true;o.normal=false;return 6}
  pick(o,key,['normal','verify','fault'])
 },({lab,n,u,z,t,top,end,box,glass,label,beam,fly,rect,glow,focus,ripple,line,ring,pop,C,R,B,Y,W,L,M,green},o)=>{
  const check=lab?!!o.verify:n>=3,invalid=lab?!!o.fault:true
  const q=lab&&!check?z*.5:check?z-3:z
  const wrong=invalid&&!check,poisoned=wrong&&q>=1
  const authentic=check?q>=2.53:!wrong&&q>=1
  const blocked=check&&invalid&&q>=1.32
  const c=poisoned?R:authentic?green:check?C:Y
  const good='192.0.2.10',bad='192.0.2.99'
  top('bank.example.   /   A   ·   离线示意',check?'DNSSEC   /   验证开启':'DNSSEC   /   未验证',c)
  const chain=[['根信任锚','预置信任起点'],['父区 DS','绑定子区公钥'],['DNSKEY','子区密钥集'],['RRSIG','检验 A 记录集']]
  for(let i=0;i<4;i++){
   const x=103+i*198,on=check&&q>=i*.23
   box(x,109,157,67,chain[i][0],chain[i][1],on?C:M)
   if(i<3)beam(x+79,109,x+119,109,on?C:L,on?(q-i*.23)/.23:-1)
   if(on&&q<(i+1)*.23)focus(x,109,168,79,.78,C)
  }
  line(20,163,780,163,L)
  box(114,220,183,72,invalid?'异常记录集':'异常记录集 · 无',invalid?bad:'—',invalid?R:M)
  box(114,318,183,72,'正确记录集',good,green)
  const active=authentic?'验证通过':blocked?'拒绝写入':check?'验签中':wrong?'未验签':'正常应答'
  const state=authentic&&!check?'按应答写入':active
  glass(333,188,152,163,c,.75)
  label('本地解析器',409,213,W,17)
  ring(409,264,28,L,4)
  ring(409,264,28,c,4,check?q/2.53:q)
  label(poisoned?'!':authentic?'✓':blocked?'×':check?'验':'?',409,264,blocked&&!authentic?R:c,22)
  label(state,409,323,blocked&&!authentic?R:c,17)
  const saved=poisoned?bad:authentic?good:'—'
  box(692,221,178,80,'A 记录缓存',saved,c)
  box(692,320,178,75,'解析结果',poisoned&&q>=2?'错误去向':authentic&&q>=2.72?'正确去向':'待确认',c)
  if(invalid){
   const p=check?(q-.94)/.38:q/.55
   beam(206,220,333,236,R,p)
   if(blocked){
    label('签名无效',267,195,R,15)
    rect(318,218,4,38,R,2)
    ripple(321,236,R,(q-1.32)*2)
   }
  }
  const p=check?(q-1.79)/.39:wrong?(q-1.33)/.54:q/.55
  beam(206,318,333,302,green,p)
  if(wrong&&q>=1.87)label('未被采用',267,339,M,15)
  beam(485,236,603,221,c,check?(q-2.18)/.35:(q-.55)/.45)
  beam(692,261,692,282,c,poisoned?q-1:authentic?(q-(check?2.53:2.3))/(check?.19:.42):-1)
  if(poisoned||authentic)focus(692,221,189,92,.78,c)
  return end(poisoned?'故障模型误收无效数据。缓存中的错误地址会继续影响后续查询。':
   authentic?check?'可信签名覆盖正确记录集，验证成功后方可缓存。':'收到正常地址。本轮未验证签名，不能据此证明来源。':
   blocked?'已签名区的记录未通过校验，拒绝缓存，另取可信答案。':
   check?'从根信任锚出发，沿 DS 与 DNSKEY 建立信任，再验证记录签名。':
   wrong?'故障示意中异常记录先到，先后顺序无法证明数据真实。':
   '离线示例只展示解析结果，未向任何外部服务发起请求。',poisoned)
 })

})()
