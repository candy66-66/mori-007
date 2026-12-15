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

const flows=[
 ['浏览器','192.0.2.10',443,51001],
 ['微信','198.51.100.8',443,51002],
 ['SSH','203.0.113.7',22,51003]
]
install('cn_port_demux',choice('which','TCP 入站',['混合流','浏览器','微信','SSH'])+
 button('fault','故障 · 只按源端口分流',true)+button('fix','恢复四元组'),
 {which:0,fault:false},(o,key)=>{
  if(key==='fault'){o.fault=true;o.which=0}
  if(key==='fix')o.fault=false
 },({lab,z,n,u,C,Y,R,W,B,M,L,green,violet,label,glass,rect,glow,top,end,line,fly,focus,pop},o)=>{
  const f=lab&&o.fault,idx=lab?(o.which?o.which-1:n%3):[0,1,0,1,2,1][n]
  const c=[C,Y,violet],y=i=>180+i*76,[app,ip,sport,dport]=flows[idx]
  const bad=f&&sport===443,send=idx===1&&bad?0:idx
  top('TCP   /   入站分拣台',f?'错误索引  ·  只看源端口':'已建立连接   ×   3',f?R:C)
  const tuple=[ip,sport,'10.0.0.9',dport]
  tuple.forEach((value,i)=>{
   const x=116+i*189,light=f?i===1:true
   glass(x-89,65,178,65,light?bad?R:c[idx]:M,.6,9)
   label(['SrcIP','SrcPort','DstIP','DstPort'][i],x,83,M,14)
   label(light?value:'忽略',x,111,light?W:M,17)
  })
  for(let i=0;i<3;i++){
   const [name,src,port,dst]=flows[i],hot=send===i&&u>.68
   const tone=bad&&port===443?R:c[i]
   glass(24,y(i)-30,178,61,c[i],.5)
   label(src,113,y(i)-10,W,15);label('源端口 '+port,113,y(i)+12,c[i],14)
   glass(575,y(i)-30,199,61,tone,hot?.97:.39)
   label(name,674,y(i)-10,tone,17);label('本地 '+dst,674,y(i)+13,M,14)
   if(i!==idx)line(202,y(i),310,255,L,2)
   line(473,255,575,y(i),L,2)
  }
  glass(310,175,163,160,bad?R:c[idx],.85)
  label('同一张网卡',391,198,M,16)
  label('10.0.0.9',391,225,W,17)
  rect(325,244,134,34,bad?R+'33':c[idx]+'22',7)
  label(bad?'443 × 2':app,391,261,bad?R:c[idx],17)
  label(f?'只看 '+sport:'查四元组',391,309,bad?R:green,16)
  fly(202,y(idx),310,255,c[idx],u*2.8,''+sport,52)
  fly(473,255,575,y(send),bad?R:c[idx],(u-.43)*2.4,bad?'443?':''+dport,61)
  if(u>.68)focus(674,y(send),210,70,.84*pop((u-.68)*5),bad?R:c[idx])
  return end(bad?idx===1?'443 对应两个套接字，若取首项，微信数据会误投到浏览器':'只用 443 无法区分两条连接，当前命中首项也不能保证正确':f?'SSH 的 22 不冲突，但此索引无法处理两个 443':app+'   ·   '+ip+' : '+sport+'   →   10.0.0.9 : '+dport,bad)
 })

install('cn_stop_wait_dup',button('normal','正常送达')+button('drop','半路丢掉数据',true)+button('ack','半路丢掉 ACK',true)+
 button('bare','关闭序列号去重',true)+button('safe','开启序列号去重'),
 {ack:true,drop:false,bare:false,safe:true},(o,key)=>{
  if(['normal','drop','ack'].includes(key))Object.assign(o,{ack:key==='ack',drop:key==='drop',normal:key==='normal'})
  else{if(key==='bare'&&!o.ack)Object.assign(o,{ack:true,drop:false,normal:false});o.safe=key==='safe';o.bare=!o.safe}
 },({top,end,box,fly,beam,line,label,ring,rect,glow,glass,C,Y,R,W,M,green,lab,n,u,z,clamp,focus,pop},o)=>{
  const drop=lab&&o.drop,lost=!lab||o.ack,bare=lab&&o.bare,retry=drop||lost
  const first=!drop&&z>=1,second=retry&&z>=4.7,bad=first&&second&&bare
  const count=Number(first)+Number(second&&(!first||bare))
  const ok=!retry?z>=2.85:z>=5.82
  const id=bare?'数据':'SEQ 0',ack=bare?'ACK':'ACK 0'
  const tone=bad?R:ok?green:C
  top('停等协议   /   单次扣款 100',bare?'无序列号':'下一期望序号   '+(count?1:0),tone)
  glass(19,72,168,278,Y,.5);glass(613,72,168,278,tone,.5)
  label('发送端',103,98,Y);label('接收端',697,98,tone)
  const timer=ok?0:retry&&z>=4?(z-4)/3.8:z/3.8
  ring(103,193,51,M+'66',4);if(!ok)ring(103,193,51,timer>=.8?R:Y,4,clamp(timer))
  label(ok?'确认':retry&&z>=4?'重发':timer>=.93?'超时':'计时',103,193,ok?green:timer>=.93?R:W,18)
  label(ok?'停止计时':retry&&n===3?'即将重传':'等待 '+ack,103,290,ok?green:Y,15)
  label('已交付',697,150,M,15);label(count+' 次',697,191,tone,27)
  label('累计扣款',697,250,M,15);label(100*count,697,287,bad?R:W,25)
  function leg(row,from,to,progress,text,fail,color){
   const y=115+row*66,x=fail?400:to
   line(187,y,613,y,M+'25',1)
   fly(from,y,x,y,fail?R:color,progress,text,78)
   if(progress>=1){
    label((fail?'×  ':'✓  ')+text+(fail?' 丢失':' 到达'),400,y-19,fail?R:color,15)
    if(fail){glow(400,y,36,R,.42);label('×',400,y,R,22)}
   }
  }
  leg(0,187,613,z*(drop?1.65:1),id,drop,C)
  if(first)leg(1,613,187,(z-2)*(lost?1.9:1.18),ack,lost,Y)
  if(retry&&z>=4)leg(2,187,613,(z-4)/.7,id,false,C)
  if(second)leg(3,613,187,(z-5)/.82,ack,false,Y)
  if(second)focus(697,223,161,193,pop((z-4.7)*3),tone)
  return end(bad?'同一次请求被交付两遍，累计扣款 200':second&&first?'旧 0 只补发确认，不再次交付，累计扣款仍为 100':second?'重传首次到达，交付 1 次并回复确认':ok?'确认返回，发送端可以继续':retry&&n===3?'定时器耗尽，发送端无法区分数据丢失和确认丢失':drop?'首次数据途中丢失，接收端没有生成确认':lost&&n>=2?'确认在返回途中丢失，已经发生的交付不会撤销':first?'第一次交付，生成确认':'发送数据并启动定时器',bad||drop&&n===1||lost&&n===2)
 })

install('cn_gbn_vs_sr',choice('missing','首轮丢失',['无','包 1','包 2','包 3','包 4','包 5'])+
 button('fault','故障 · 丢弃 2 号包',true)+button('clean','全部送达'),
 {missing:2,fault:true},(o,key)=>{
  if(key==='fault')o.missing=2
  if(key==='clean')o.missing=0
  o.fault=o.missing===2
 },({lab,n,z,u,C,Y,R,green,ink,L,W,M,top,end,line,glass,rect,label,ripple,glow,beam,pop,clamp,focus},o)=>{
  const loss=lab?o.missing:2
  const sent=Math.min(5,Math.floor(z*5)+1),received=Math.min(5,Math.floor(Math.max(0,z-1)*2.6))
  const hole=loss>0&&received>=loss
  top('同一批 5 个包   /   窗口 5',loss?'首次丢失 #'+loss:'无丢失',hole&&z<4?R:C)
  const X=i=>130+i*88
  ;[0,1].forEach(sr=>{
   const y=131+sr*151,c=sr?C:Y
   const total=loss?(sr?1:6-loss):0,retries=Math.floor(clamp((z-4)*1.05)*total)
   const filled=loss&&retries>0,base=hole?filled?sr?5:loss-1+retries:loss-1:received
   const stash=sr&&hole&&!filled?received-loss:0
   glass(17,y-63,766,142,c,.47,14)
   label(sr?'SR':'GBN',77,y-22,c,22)
   label(sr?'逐包确认':'累计确认',77,y+7,M,14)
   label('已交付 '+base,694,y-22,W,16)
   label('重发 '+retries+' 包',694,y+9,retries?c:M,17)
   line(142,y,613,y,L,2)
   for(let i=1;i<=5;i++){
    const x=X(i),gone=hole&&i===loss&&!filled
    const ahead=i>base&&i<=received&&i!==loss
    const tint=gone?R:i<=base?green:ahead?sr?C:R:i<=sent?Y:M
    const state=gone?'缺失':i<=base?'交付':ahead?sr?'缓存':'丢弃':i<=sent?'在途':'待发'
    const slide=i<=sent?pop((z-(i-1)/5)*4):0
    const dy=18*(1-slide)
    rect(x-32,y-38+dy,64,48,tint+'30',8)
    label(i,x,y-14+dy,tint,20)
    label(state,x,y+27,tint,14)
    if(i===loss&&gone)glow(x,y-16,42,R,.28)
    if(loss&&i>=loss&&(!sr||i===loss)&&z>=4){
     const v=(z-4)*1.05*total-(i-loss)
     if(v>=0&&v<=1.35)beam(x-33,y-53,x,y-16,c,v,-6)
    }
   }
   const note=sr?stash?'乱序缓存 '+stash+' 包，等待 #'+loss:filled?'缺口补齐，按序交付':received?'ACK '+(hole&&received===loss?'丢包处无确认':received):'等待首包':
    'ACK '+base+'   ·   下一期待 '+(base+1)
   label(note,400,y+58,c,15)
   if(filled&&sr)focus(393,y-9,440,99,.53,C)
  })
  return end(!loss?'无丢包时，两种协议均不必重传':z>=5?'共发送   GBN '+(11-loss)+' 包    /    SR 6 包    ·    SR 少重传 '+(5-loss)+' 包':
    z>=4?'GBN 从缺口起重发，SR 只补发缺失包':hole?'后到的包由 GBN 丢弃，SR 先确认并缓存':'两条轨道发送同一批数据，比较接收端如何处理空洞')
 })

install('cn_sr_wrap_trap',knob('w','对称窗口 W',1,3)+button('lost','故障 · 丢光 ACK',true)+
 button('safe','窗口缩到 2')+button('normal','恢复 ACK'),
 {w:3,lost:true},(o,key)=>{
  if(key==='safe')o.w=2
  if(key==='normal')o.lost=false
  if(key==='lost')o.lost=true
 },({lab,z,n,u,C,Y,R,W,L,M,green,g,top,end,glass,rect,label,line,beam,fly,focus,glow,ring,pop,clamp},o)=>{
  const width=lab?o.w:n===5?2:3,lost=!lab||o.lost
  const sent=z>=1,arrived=z>=2,acked=!lost&&z>=3,replay=lost&&z>=4
  const old=seq(width,i=>i),next=seq(width,i=>(width+i)%4),intersection=old.filter(i=>next.includes(i))
  const overlap=arrived&&!acked&&intersection.length>0
  const bad=replay&&overlap&&z>=4.65
  top('选择重传   /   序号空间 M = 4','W = '+width+'   ·   2W '+(2*width>4?'>':'≤')+' M',bad?R:C)
  function dial(x,name,list,c){
   glass(x-144,68,288,285,c,.58)
   label(name,x,95,c,17)
   ring(x,214,76,L,7)
   for(let i=0;i<4;i++){
    const angle=i*Math.PI/2-Math.PI/2
    const xx=x+76*Math.cos(angle),yy=214+76*Math.sin(angle)
    const active=list.includes(i),hot=overlap&&intersection.includes(i)
    const color=hot?R:active?c:M
    if(active){
     g.beginPath();g.arc(x,214,76,angle-.76,angle+.76);kStroke()
     function kStroke(){g.lineWidth=5;g.strokeStyle=color;g.stroke()}
    }
    rect(xx-20,yy-20,40,40,hot?'#5a2936':'#0a192b',20)
    ring(xx,yy,20,color,2)
    label(i,xx,yy,color,19)
   }
   label(list.join(' · '),x,214,c,16)
  }
  dial(168,'发送窗口',acked?next:old,Y)
  dial(632,'接收窗口',arrived?next:old,C)
  label(acked?'窗口已前移':sent?'首轮 '+old.join(' / '):'可用序号',168,334,M,14)
  label(bad?'旧 0 被误收，等待 3':arrived?'下一期望 '+width:'下一期望 0',632,334,bad?R:M,14)
  if(sent)beam(312,151,488,151,C,z-1)
  label('首轮数据',400,129,W,15)
  if(arrived)beam(488,218,lost?400:312,218,lost?R:Y,z-2)
  label(arrived&&lost?'ACK 全丢':'ACK',400,196,arrived&&lost?R:Y,15)
  if(lost&&z>=2.85)label('×',400,219,R,21)
  if(replay){
   fly(312,287,488,287,overlap?R:green,(z-4)/.65,'旧 0')
   label(overlap?'旧 0 在窗内':'旧 0 在窗外',400,264,overlap?R:green,15)
  }
  if(bad)focus(632,138,54,54,.97,R)
  return end(bad?'窗口重叠 {0,1}，重传的旧 0 会被当作新一轮的 0 缓存':
   replay&&!overlap?'窗口不重叠，旧 0 不作新数据接收，可补回旧确认':
   acked?'本轮确认全部返回，发送方不再重传旧包':overlap?'发送端仍可重传，接收端却已经把 0、1 放回窗口':
   '旧窗口 {'+old.join(',')+'}   →   后继窗口 {'+next.join(',')+'}',bad)
 })

})()
