const NightLab=(()=>{
const C='#5debf3',Y='#ffbf67',R='#ff706c',B='#8cabff',M='#98aec7',W='#ecf6ff',L='#253951'
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},spring=x=>{x=clamp(x);return x===1?1:1-Math.exp(-6*x)*Math.cos(7*x)},mix=(a,b,t)=>a+(b-a)*t
const hex=(v,n=4)=>'0x'+v.toString(16).toUpperCase().padStart(n,'0')
function firstControls(k){
 const buttons=k==='cpu'?'<label>时间片 <input class="nParam" type="range" min="1" max="8" value="3"><output>3 ms</output></label>':k==='ram'?'<label>页内偏移 <input class="nParam" type="range" min="0" max="4095" value="32"><output>32</output></label><label>写入值 <input type="number" min="0" max="255" value="42" required></label><button data-act="A">写入 A</button><button data-act="B">写入 B</button>':'<button data-act="route">切换输出目标 · 终端 ⇄ 文件</button><button data-act="write">重新输出</button>'
 return buttons+'<button class="nFault" aria-pressed="false">'+({cpu:'关闭定时器',ram:'让两页重叠',gate:'尝试越权'}[k])+'</button>'
}
function firstScene(root,kit,k){
 const q=s=>root.querySelector(s),cv=q('canvas'),g=cv.getContext('2d'),param=q('.nParam'),num=q('[type=number]'),fault=q('.nFault')
 let bad=false,who=0,value=42,file=false,offset=32,quantum=3,base=0,entry=0,route=false,lab=false,reduced=false,t=0,mem,old
 function reset(){
  bad=file=route=false;who=base=entry=0;offset=32;quantum=3;value=42;mem=[new Map(),new Map()];old=undefined
  if(param)param.value=k==='cpu'?3:32
  if(num)num.value=42
  buttons()
 }
 function buttons(){
  fault.setAttribute('aria-pressed',String(bad))
  fault.textContent=k==='cpu'?(bad?'恢复定时器':'关闭定时器'):k==='ram'?(bad?'恢复分离':'让两页重叠'):(bad?'返回正常调用':'尝试越权')
  if(param)q('.labDeck output').textContent=k==='cpu'?quantum+' ms':offset
 }
 function take(time){
  reset()
  if(k==='ram'){
   if(time>=7.9)mem[0].set(32,42)
   if(time>=16.9)mem[1].set(32,10)
   who=+(time>=9);value=who?10:42;num.value=value;entry=time-who*9;old=undefined
  }else if(k==='gate'){file=time>=14;entry=time<12?time:time-6}
  else entry=time
 }
 function bind(cue){
  function prepare(){
   who=bad?1:who
   old=mem[bad?0:who].get(offset)
  }
  if(param)param.oninput=()=>{
   if(k==='cpu')quantum=+param.value
   else{offset=+param.value;prepare()}
   buttons();cue(0,false)
  }
  function valid(){if(num&&!num.reportValidity())return false;if(num)value=+num.value;return true}
  fault.onclick=()=>{
   if(!valid())return
   bad=!bad;route=false
   if(k==='ram'){if(bad)who=1;prepare();if(!bad){cue(0,false);buttons();return}}
   if(k==='cpu')base=0
   buttons();cue(0)
  }
  root.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
   if(!valid())return
   const a=b.dataset.act
   if(k==='ram'){who=+(a==='B');old=mem[bad?0:who].get(offset)}
   else{bad=false;route=a==='route';if(route)file=!file}
   buttons();cue(0)
  })
 }
 const {rect,stroke,label,glow,ring,glass,bg,ripple,alarm,path,chip,shake,focus,shakeAt}=kit
 function cpu(){
  const n=lab?quantum:3,work=n*.8,cycle=work+6.6,seq=bad?0:Math.min(1,Math.floor(t/cycle)),a=(seq+base)%2
  const z=t-seq*cycle,u=bad?-1:z-work,done=u>=6.25,next=1-a
  const cnt=[0,0];cnt[base]=seq*n
  cnt[a]=bad?Math.floor(t*7):Math.min(n,Math.floor(z/.8))
  const state=(id,v)=>id?['play+'+(8+4*(v%4)),hex(74+v,2),'0x6ff0']:['line '+(9+v%4),String(16+v),'0x7ff0']
  let source=state(a,cnt[a]),dest=state(next,cnt[next]),tone=u>=0&&!done?Y:C
  let moving=u>=1.2&&u<3.55,loading=u>=3.55&&!done
  const slot=id=>id?670:130
  let x=moving?mix(400,slot(a),ease((u-1.2)/2.25)):loading?mix(slot(next),400,ease((u-3.55)/2.65)):400
  bg(x,210,bad?R:tone)
  label(bad?'定时器失效   /   A 持续占用核心':u<0||done?'用户态   /   '+((done?next:a)?'B 正在播放':'A 正在计算'):u<1.2?'时钟中断   /   保护现场':moving?'内核态   /   保存现场':'内核态   /   恢复现场',26,36,bad?R:tone,19,'left')
  let clock=711+(bad?shake():0)
  if(!bad){
   ring(clock,50,31,L,4);ring(clock,50,31,u>=0&&!done?R:Y,4,done?1:1-z/work);label(done?n:Math.max(0,n-cnt[a]),clock,51,W,21)
   if(u>=0&&u<1.2)path(clock-30,54,400,116,R,u/.86,-32)
  }else{
   for(let j=0;j<8;j++){let ang=j*Math.PI/4,dist=9*spring(t*2);g.beginPath();g.arc(clock+Math.cos(ang)*dist,50+Math.sin(ang)*dist,28,ang-.28,ang+.28);stroke(R+'88',3)}
   label('停',clock,50,R)
  }
  for(const id of [0,1]){
   const X=slot(id);glass(X-111,99,222,208,M,.35)
   label((id?'B':'A')+'  ·  PCB / TCB',X,125,M,18)
   path(X+(id?-111:111),217,400+(id?110:-110),217,Y)
  }
  for(let j=0;j<10;j++){rect(307+j*20,91,7,14,L,2);rect(307+j*20,304,7,14,L,2)}
  glass(289,99,222,208,tone,.96);label('CPU  /  CORE 0',400,125,tone,18)
  function card(cx,fields,c,alpha=1,scale=1){
   g.save();g.globalAlpha=alpha;g.translate(cx,219);g.scale(scale,scale)
   glass(-98,-69,196,138,c,.92)
   fields.forEach((v,j)=>{label(['PC','R1','SP'][j],-77,j*39-38,M,17,'left');label(v,77,j*39-38,c,21,'right')})
   g.restore()
  }
  if(u>=3.55)card(slot(a),source,Y,.92);else if(!moving)label('等待保存',slot(a),218,M)
  if(!loading&&!done)card(slot(next),dest,C,.78)
  else label(done?'正在执行':'装入中',slot(next),218,M)
  if(moving||loading){
   const r=moving?(u-1.2)/2.25:(u-3.55)/2.65
   path(moving?400:slot(next),219,moving?slot(a):400,219,Y,r,-22)
  }
  const lift=Math.sin(Math.PI*clamp((u+.1)/1.5))
  focus(x,219,220,165,u<0?0:done?.24:.75,tone)
  card(x,loading||done?dest:source,tone,1,1+.095*lift+.046*Math.sin(11*(u-3.35))*Math.exp(-6*Math.max(0,u-3.35))*(u>3.35?1:0))
  if(u>=3.55){const sx=slot(a);ring(sx-40,320,5,Y,2);rect(sx-47,320,14,10,Y,2)}
  ripple(slot(a),218,Y,(u-3.1)/.9);ripple(400,218,C,(u-5.96)/.64)
  if(u>=3.55)label('已锁存',slot(a),325,Y,15)
  label('A  /  循环 '+cnt[0],25,359,bad?R:C,17,'left');label('B  /  音乐 '+cnt[1],438,359,bad?M:B,17,'left')
  const live=done?next:a
  for(let j=0;j<36;j++){
   const m=bad?t*18:cnt[0]*2+(live===0&&u<0?ease(z/.8%1):0)
   rect(24+j*9,391,6,15,j===Math.floor(m)%36?W:bad?R+'87':C+'55',3)
   const h=bad?3:5+Math.abs(Math.sin(j*.83+(cnt[1]+(live===1&&u<0?ease(z/.8%1):0))*5)*Math.cos(j*.2))*33
   rect(438+j*9,399-h/2,5,h,bad?L:live===1&&(u<0||done)?C:B+'77',3)
  }
  alarm(t)
  return bad?'时钟不再发中断。A 仍在累加，B 的播放进度停住。':u<0||done?'CPU 正在执行 '+(live?'B':'A')+'。修改时间片会从头演算。':moving?'把现场送进 '+(a?'B':'A')+' 的控制块。':loading?'装入 '+(next?'B':'A')+' 上次保存的三项数据。':'定时器发出中断，硬件转入受控入口。'
 }

 function ram(){
  const id=lab?who:+(t>=9),z=lab?t:t-id*9,idx=bad?0:id,frame=idx?5:2,v=lab?value:id?10:42
  let off=hex(offset,3),physical=hex(frame*4096+offset),va=hex(4096+offset),destY=idx?326:194
  const match=ease((z-2)/1.7),join=ease((z-4.4)/1.8),land=ease((z-6.6)/1.3),tone=bad?R:Y
  bg(120+530*ease(z/8),156,tone)
  label('进程 '+(id?'B':'A')+'  /  写入 '+v,24,32,C,19,'left')
  label('4 KiB  ·  偏移保留 12 位',773,32,M,17,'right')
  glass(20,64,752,66,M,.26)
  label(va,108,97,W,23);label('=',199,97,M,20)
  chip(299,97,'页号  0x1',C,150);chip(482,97,'偏移 '+off,B,177)
  label('→',596,97,M,22);label(z>=5.8?physical:'0x····',687,97,z>=5.8?tone:M,23)
  const routes=[194,326]
  for(let j=0;j<2;j++){
   let y=routes[j]
   g.save()
   if(bad&&!j)g.translate(shakeAt(z-1.2)+shakeAt(z-7.9),0)
   glass(607,y-46,171,98,bad&&!j?R:j===idx?C:M,j===idx?.88:.35)
   label('框 '+(j?5:2)+'   +'+offset,693,y-22,M,16)
   let initial=lab?mem[j].get(offset):!j&&id?42:undefined
   if(j===idx&&lab)initial=old
   const shown=j===idx&&z>=7.9?v:initial
   for(let h=0;h<3;h++){
    let on=h===1,x=617+h*51
    rect(x,y-1,47,38,on?j===idx&&land===1?tone:'#27415a':L,6)
    label(on?shown??'—':'·',x+23,y+19,on&&j===idx&&land===1?'#071625':W,18)
   }
   g.restore()
  }
  if(lab){if(z>=7.9)mem[idx].set(offset,v);else if(old===undefined)mem[idx].delete(offset);else mem[idx].set(offset,old)}
  glass(199,163,190,143,tone,.75);label('MMU  /  页表',294,185,Y,16)
  const merge=bad?spring(z/1.2):0
  for(let j=0;j<2;j++){
   let y=222+j*48,col=j===id?bad?R:Y:M
   rect(211,y-17,166,35,j===id?'#394051':'#152335',6)
   label((j?'B':'A')+'   1  →  '+(j&&!bad?5:2),292,y,col,18)
   path(378,y,604,mix(routes[j],194,merge),bad?R:j===id?Y:M,bad?z/1.25:-1)
  }
  if(bad)ripple(605,194,R,z-1.1)
  const y=222+48*id
  path(89,215,208,y,C,(z-1)/1.55)
  path(89,295,486,295,B,(z-1.1)/4.4,64)
  if(z<.8)chip(95,255,va,C,141)
  if(z>=.8&&z<6.17){
   const s=ease((z-.8)/1.3),b=ease((z-.8)/4.8)
   const xx=mix(94,294,s)+191*join,yy=mix(230,y,s)-55*Math.sin(s*Math.PI)+(228-y)*join
   if(z>=.8)chip(xx,yy,match>.55?'框 0x'+frame:'页 0x1',match>.55?tone:C,112)
   chip(mix(94,486,b),mix(280,290,b)+72*Math.sin(b*Math.PI)-22*join,off,B,104)
   ripple(295,y,Y,(z-3)/.9)
  }
  if(z>=6.17){
   focus(490,252,155,58,1-ease((z-6.45)/1.3),tone);chip(490+(bad?shake():0),252,physical,tone,134)
   path(546,253,691,destY+18,tone,(z-6.6)/1.3)
   ripple(691,destY+18,tone,(z-7.9)/1.05)
  }
  label(bad?'映射冲突  /  A 与 B 都指向框 2':z<3?'页号查表，偏移沿蓝色轨道直达':physical+'   =   0x'+frame+'000 + '+off,400,408,bad?R:W,18)
  alarm(t);if(bad)alarm(t-7.9)
  return z>=7.9?(bad?'A 和 B 都读到 '+v:'写入 '+v)+'。框 '+frame+' 原值为 '+(old??'空')+'，地址 '+physical+'。':bad?'B 的第 1 页也映射到框 2，本次写入会影响 A。':'偏移 '+off+' 保持不变。选择写入 A 或 B，观察路径。'
 }
 function gate(){
  const jump=bad,turn=lab?file?1:0:ease((t-12)/1.5),z=lab?t:t<12?t:6+t-12
  const open=jump?0:ease((z-4.3)/1.4)*(1-ease((z-7.5)/1.3)),rush=jump?ease(t/1.6):0
  const metal=jump?R:Y
  bg(400,190,jump?R:z<5?C:Y)
  label('用户态',24,28,C,19,'left');label('C 标准库  /  printf("%d\\n", 42)',775,28,M,17,'right')
  glass(27,56,166,81,C,.81);label('42',110,97,C,32)
  glass(289,54,225,89,C,.6);label('字符缓冲区',401,74,M,15)
  if(!jump){
   for(let j=0;j<3;j++){
    const p=spring((z-.65-j*.24)/1.65),x=342+j*60
    path(141,97,x,111,C,(z-.65-j*.24)/1.45,-27)
    if(z>.65+j*.24)chip(mix(141,x,p),mix(97,111,p)-28*Math.sin(p*Math.PI),["'4'","'2'","\\n"][j],C,56)
   }
   if(z>2.8)chip(651,98,'write(1, …)',Y,194)
   path(631,125,400,188,Y,(z-3.3)/1.7,-21)
  }
  const dy=jump?shakeAt(t-1.6):0
  for(let j=0;j<2;j++){
   const x=j?400+open*70:20
   g.save();g.shadowBlur=18;g.shadowColor=metal
   rect(x,196+dy,380-70*open,4,metal,2);g.restore()
  }
  label('硬件特权屏障',684,172,metal,16)
  label('内核态',24,234,Y,18,'left')
  if(jump){
   const y=116+79*rush-110*ease((t-1.6)/1.3),x=114+80*rush+60*ease((t-1.6)/1.3)
   path(114,116,194,195,R,t/1.6)
   if(t>1.6)path(194,195,254,85,R,(t-1.6)/1.3)
   glow(x,y,40,R,.8);ring(x,y,6,R,5);ripple(194,196,R,(t-1.6)/1.3);alarm(t-1.6)
   chip(404,249,t>=1.6?'TRAP  /  访问被拒':'未使用受控入口',R,256)
  }else{
   if(open>.15){focus(400,198,165,59,open*.8,Y);label('系统调用',400,198,Y,16)}
   path(400,145,400,259,Y,(z-5.25)/1.9)
  }
  let f=lab&&route?mix(1-turn,turn,spring(t/1.6)):turn
  const angle=mix(2.67,.47,f)
  for(let j=0;j<2;j++){
   const x=j?641:159,col=!jump&&Math.round(f)===j?Y:M
   path(400,289,x,354,col,!jump&&Math.round(f)===j?(z-8.3)/2.25:-1,-15)
   glass(x-120,347,240,75,col,.82);label(j?'文件  /  result.txt':'终端  /  stdout',x,367,col,16)
   const sent=!jump&&z>10.5&&Math.round(f)===j
   label(sent?'42 ↵':'—',x,398,sent?C:M,21)
   if(sent)ripple(x,369,C,(z-10.5)/1.4)
  }
  ring(400,288,24,Y,3)
  g.beginPath();g.moveTo(400,288);g.lineTo(400+Math.cos(angle)*20,288+Math.sin(angle)*20);stroke(Y,6)
  label('描述符 1',400,340,Y,16)
  if(!jump&&z>=7&&z<9)ripple(400,288,Y,z-7)
  return jump?'直接访问受保护设备被拦下。处理器转到异常处理入口，设备没有收到数据。':'标准输出已连接到'+(file?'文件':'终端')+'。更换目的地只改变路由，字符仍然相同。'
 }
 function duration(){return k==='cpu'?bad?18:quantum*1.6+13.2:k==='ram'?9:bad?4:12}
 function marks(){
  if(k!=='cpu')return k==='ram'?[0,1,3,5,6.3,7.5,8.2,9]:bad?[0,1.6,2.6,4]:[0,2.7,4,6,7.5,9,11,12]
  if(bad)return [0,2,4,6,9,12,15,18]
  const w=quantum*.8,d=w+6.6
  return [0,...[0,d].flatMap(b=>[...Array.from({length:quantum},(_,i)=>b+.8*(i+1)),b+w+2.1,b+w+3.55,b+w+4.8,b+d])]
 }
 function draw(time,isLab,less){
  t=time;lab=isLab;reduced=less
  const was=bad,prior=base;if(!lab){bad=false;base=0}
  g.setTransform(cv.width/800,0,0,cv.height/440,0,0)
  kit.begin(t,lab,reduced,bad)
  const result=k==='cpu'?cpu():k==='ram'?ram():gate()
  bad=was;base=prior
  return result
 }
 reset()
 return {reset,take,bind,draw,duration,marks,start:()=>entry}
}
const registry=new Map()
function register(kind,factory){
 if(registry.has(kind))throw Error('重复场景 '+kind)
 registry.set(kind,factory)
}
function tools(cv){
 const g=cv.getContext('2d')
 let t=0,reduced=false,lab=false,bad=false
 function rect(x,y,w,h,c,r=10){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
 function stroke(c,width=1){g.strokeStyle=c;g.lineWidth=width;g.stroke()}
 function label(s,x,y,c=W,size=18,align='center'){
  g.fillStyle=c;g.font='600 '+size+'px Consolas,"Microsoft YaHei",sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y)
 }
 function glow(x,y,r,c,p){
  const b=g.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,c);b.addColorStop(1,c+'00');g.save();g.globalAlpha*=p;g.fillStyle=b;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
 }
 function ring(x,y,r,c,l=2,end=1){
  g.beginPath();g.arc(x,y,r,-Math.PI/2,Math.PI*(2*clamp(end)-.5));stroke(c,l)
 }
 function glass(x,y,w,h,c,level=.45,r=15){
  const bg=g.createLinearGradient(x,y,x,y+h)
  bg.addColorStop(0,'#192d42');bg.addColorStop(1,'#091222')
  g.save();g.shadowColor=c+'4a';g.shadowBlur=level*18;rect(x,y,w,h,bg,r);g.shadowBlur=0
  g.globalAlpha*=level;stroke(c,1.4);rect(x+14,y,w-28,1,'#ffffff88',1);g.restore()
 }
 function bg(x,y,c){
  rect(0,0,800,440,'#060c17',0)
  glow(x,y,330,c,reduced?.16:.16+.04*Math.sin(t*3));glow(725,410,290,B,.08)
  g.beginPath()
  for(let a=0;a<810;a+=32){g.moveTo(a,0);g.lineTo(a,440)}
  for(let b=0;b<450;b+=32){g.moveTo(0,b);g.lineTo(800,b)}
  stroke('#7799bb12',1)
 }
 function ripple(x,y,c,u){
  if(u<0||u>1||reduced)return
  g.save();g.globalAlpha=1-ease(u);glow(x,y,82,c,.46);ring(x,y,10+65*ease(u),c,2);g.restore()
 }
 function alarm(u){
  if(!bad||!lab||u>1.1||reduced)return
  const v=clamp(u/1.1),x=800*ease(v)
  glow(x,200,250,R,.42*(1-v))
  rect(x,0,2,440,R+'66',0)
 }
 function path(x,y,X,Y,c,u=-1,arc=0){
  function point(a){return [mix(x,X,a),mix(y,Y,a)+arc*Math.sin(Math.PI*a)]}
  g.beginPath();for(let i=0;i<=30;i++)g.lineTo(...point(i/30));stroke(c+'58',2)
  if(u<0||u>1.32)return
  const v=ease(u)
  if(!reduced)for(let j=15;j>=0;j--){
   const [a,b]=point(ease(u-j*.014));g.globalAlpha=(1-j/16)*.86;rect(a-3,b-3,6,6,c,3)
  }
  g.globalAlpha=1
  const [a,b]=point(v);glow(a,b,25,c,.6);rect(a-4,b-4,8,8,W,4)
  ripple(X,Y,c,(u-1)*3)
 }
 function chip(x,y,s,c,w=142){
  glass(x-w/2,y-20,w,40,c,.94,19);label(s,x,y,c,17)
 }
 function shake(){return reduced?0:Math.sin(t*85)*Math.exp(-t*5)*8}
 function focus(x,y,w,h,strength,c){
  if(reduced||strength<=0)return
  g.save();g.beginPath();g.rect(0,0,800,440);g.roundRect(x-w/2,y-h/2,w,h,18)
  g.fillStyle='rgba(1,6,16,'+strength*.25+')';g.fill('evenodd');g.restore()
  g.save();g.globalAlpha=strength*.65;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,18);stroke(c,1.5);g.restore()
 }
 function shakeAt(dt){return reduced||dt<0?0:Math.sin(dt*70)*Math.exp(-dt*5)*9}

 function begin(time,isLab,less,warning=true){
  t=time;lab=isLab;reduced=less;bad=warning
  g.setTransform(cv.width/800,0,0,cv.height/440,0,0)
 }
 return {begin,g,C,Y,R,B,M,W,L,clamp,ease,spring,mix,hex,rect,stroke,label,glow,ring,glass,bg,ripple,alarm,path,chip,shake,focus,shakeAt}
}
for(const kind of ['cpu','ram','gate'])register(kind,Object.assign(firstScene,{controls:firstControls}))
function scene(root,kind){
 const kit=tools(root.querySelector('canvas'))
 const instance=registry.get(kind)(root,kit,kind)
 const render=instance.draw
 instance.draw=(t,lab,less)=>{kit.begin(t,lab,less);return render(t,lab,less)}
 return instance
}
function controls(kind){return registry.get(kind).controls(kind)}
return {scene,controls,register}
})()
