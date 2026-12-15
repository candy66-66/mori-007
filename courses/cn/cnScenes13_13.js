// CS 168. Rendering is a pure function of the reader playhead and experiment settings.
;(()=>{
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const button=(key,name,hot=false)=>`<button type="button" class="${hot?'nFault':''}" data-act="${key}" aria-pressed="false">${name}</button>`
const choice=(key,title,items)=>`<label>${title}<select data-var="${key}">${items.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`
const knob=(key,title,lo,hi,step=1,unit='')=>`<label style="flex:1 1 218px">${title}<input type="range" min="${lo}" max="${hi}" step="${step}" data-var="${key}"><span data-unit="${unit}"></span></label>`
function install(name,html,defaults,change,render,duration=12,pick){
 function factory(root,k){
  const {g,C,Y,R,W,B,M,L,bg,glass,label,rect,path,ripple,glow,clamp,ease,mix,spring,focus}=k
  const green='#75ebae',violet='#c0a6ff',ink='#061527'
  const cv=root.querySelector('canvas'),fields=[...root.querySelectorAll('[data-var]')],buttons=[...root.querySelectorAll('[data-act]')]
  let o,cue,clock,time,reduced,active=false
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
   if(pick)cv.addEventListener('click',e=>{
    if(!active)return
    const b=cv.getBoundingClientRect()
    if(pick(o,(e.clientX-b.left)*800/b.width,(e.clientY-b.top)*440/b.height))apply('point')
   })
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
   active=lab;time=t;reduced=less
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

// The retry curve is an illustrative allocation of bottleneck airtime, not a TCP law.
function useful(r){return Math.min(r,100)*(1-Math.min(1,Math.max(0,(r-100)/50)))}
install('cn_congestion_collapse',knob('r','注入速率',0,170,5,' Mbps')+button('over','故障 · 重试雪崩',true)+button('cap','限速恢复'),
 {r:100},(o,key)=>{
  if(key==='over')o.r=150
  if(key==='cap')o.r=80
  o.over=o.r>=150
 },({lab,n,u,t,C,R,M,L,Y,B,W,glass,rect,label,line,glow,top,box,end,clamp,beam,pop,focus,less},o)=>{
  const r=lab?o.r:[50,100,110,125,150,80][n],good=useful(r),hot=r>100,bad=r>=150
  const color=hot?R:C,served=Math.min(100,r)
  top('拥塞崩溃   /   瓶颈 100 Mbps','注入 '+r+' Mbps',color)
  glass(18,68,453,301,B,.4)
  const X=a=>67+a*2.22,H=a=>323-2.14*a
  label('速率  Mbps',94,86,M,14)
  for(let i=0;i<=100;i+=25){
   line(X(0),H(i),X(170),H(i),L)
   label(i,56,H(i),M,13,'right')
  }
  for(const i of [0,50,100,150]){
   line(X(i),H(0),X(i),H(100),L)
   label(i,X(i),340,M,13)
  }
  line(X(0),H(0),X(100),H(100),C,3)
  line(X(100),H(100),X(170),H(100),Y,3)
  line(X(100),H(100),X(150),H(0),R,3)
  line(X(150),H(0),X(170),H(0),R,3)
  label('链路忙碌',386,89,Y,14);label('有效吞吐',163,143,C,15);label('注入',434,343,M,14)
  line(X(r),H(0),X(r),H(served),W+'77',1)
  glow(X(r),H(good),30,color,.55)
  rect(X(r)-5,H(good)-5,10,10,W,5)
  box(632,107,298,74,'Goodput',good+' Mbps',color)
  box(632,190,298,70,'重试等无效占用',Math.round(served-good)+' Mbps',hot?R:Y)
  glass(482,238,300,131,color,.65)
  label('路由器缓冲   ·   示意',632,261,M,15)
  const f=clamp((lab?t:u*3)*1.1),load=hot?clamp(.48+f):r/200
  for(let j=0;j<10;j++)rect(500+j*27,284,23,36,j<Math.round(load*10)?j>=good/10?R:Y:L,4)
  if(hot){
   beam(762,327,503,327,R,(t%1.4),20)
   label('×',762,275,R,21)
   if(bad)focus(632,302,307,140,.7,R)
  }else if(r>0)beam(503,337,762,337,C,t%1.4)
  return end(bad?'重试挤占全部瓶颈服务，链路忙碌但没有新增交付':
   hot?'每超出 5 Mbps，示意模型再损失 10% 的有效服务份额':'低于或达到容量时，新增交付与注入速率相同',bad)
 })

const demands=[10,20,80,100]
const keys=['A','B','C','D']
function allocate(d,broken){
 let remaining=100,left=d.length,level=0
 for(const cap of d.slice().sort((a,b)=>a-b)){
  level=remaining/left
  if(cap>=level)break
  remaining-=cap;left--
  if(!left)level=cap
 }
 return d.map(cap=>Math.min(cap,broken?25:level))
}
install('cn_max_min_fair',keys.map((k,i)=>knob(k,k,0,100,5,' Mbps')).join('')+
 button('waste','故障 · 均分后不回收',true)+button('fair','逐步注水')+button('base','默认需求'),
 {A:10,B:20,C:80,D:100,fair:true},(o,key)=>{
  if(key==='base')Object.assign(o,{A:10,B:20,C:80,D:100})
  if(['fair','base','waste'].includes(key)){o.waste=key==='waste';o.fair=!o.waste}
 },({top,end,lab,n,z,u,t,green,C,Y,M,R,W,L,B,violet,label,glass,rect,line,glow,clamp,ease,beam,focus,less},o)=>{
  const demand=lab?keys.map(k=>o[k]):demands
  const waste=lab&&o.waste,final=allocate(demand,waste)
  const cap=Math.max(...final)
  const level=lab?cap*ease(z/4.7):[0,10*ease(u),10,10+10*ease(u),20+15*ease(u),35][n]
  const values=final.map(target=>Math.min(level,target)),used=values.reduce((s,a)=>s+a,0)
  const loss=waste&&used+1e-5<Math.min(100,demand.reduce((s,a)=>s+a,0))&&z>=4.7
  const fmt=x=>+x.toFixed(2)
  top('Max-Min   /   容量 100 Mbps','剩余 '+fmt(100-used)+' Mbps',loss?R:C)
  const colors=[Y,B,C,violet],height=2.02
  rect(55,78,690,13,L,7)
  let offset=55
  values.forEach((v,i)=>{
   const c=colors[i],x=118+188*i,h=v*height,y=328-h,d=328-height*demand[i]
   if(v>0){rect(offset,78,v*6.9,13,c,3);offset+=v*6.9}
   glass(x-70,114,140,219,c,.5)
   if(h>0)rect(x-66,y,132,h,c+'77',7)
   line(x-69,d,x+69,d,c,2)
   if(!less&&h>0&&v<final[i])beam(x,94,x,y,c,t%1.3)
   label(keys[i]+'   需求 '+demand[i],x,353,c,16)
   const labelY=Math.max(144,Math.min(307,y-19))
   rect(x-52,labelY-13,104,26,'#0d1e31',6)
   label(fmt(v)+'',x,labelY,W,18)
   if(v===demand[i]){glow(x,d,34,c,.27);label('已满足',x,105,c,13)}
  })
  return end(loss?'平均分各 25 后未回收余量，仍有流未满足':
   waste?'固定分给每人 25，观察剩余容量':level>=cap?'最终分配    '+final.map(fmt).join('  /  ')+' Mbps':'未饱和的流同时上升，碰到需求线便停止',loss)
 })

const rules=['AIMD','AIAD','MIMD','MIAD']
function trajectory(rule,a,b){
 const result=[[a,b]]
 for(let j=0;j<40;j++){
  const down=a+b>=100
  const calc=x=>down?(rule.endsWith('MD')?x*.5:Math.max(0,x-5)):(rule.startsWith('AI')?x+5:x*1.2)
  a=calc(a);b=calc(b);result.push([a,b])
 }
 return result
}
install('cn_aimd_phase',knob('a','起点 x₁',0,100)+knob('b','起点 x₂',0,100)+
 rules.map((r,i)=>button(r,r,i>0)).join('')+button('base','回到 (10,30)'),
 {a:10,b:30,AIMD:true},(o,key)=>{
  if(key==='base'){o.a=10;o.b=30;key='AIMD'}
  if(rules.includes(key))for(const r of rules)o[r]=r===key
 },({top,end,box,lab,n,u,z,t,rect,glass,focus,glow,line,label,clamp,ease,spring,mix,C,W,Y,R,M,L,B,ring,ripple,green,less},o)=>{
  const rule=lab?rules.find(r=>o[r]):['AIMD','AIAD','MIMD','AIMD','AIMD','AIMD'][n]
  const [a,b]=lab?[o.a,o.b]:[10,30]
  const data=trajectory(rule,a,b),count=lab?Math.min(40,z*7.5):[0,12*u,13*u,6*u,6+u,7+33*u][n]
  const j=Math.min(40,Math.floor(count)),v=count-j,pt=data[j],next=data[j+1]||pt
  const x=mix(pt[0],next[0],ease(v)),y=mix(pt[1],next[1],ease(v))
  const fmt=a=>+a.toFixed(2),color=rule==='AIMD'?C:R
  const blocked=rule!=='AIMD'&&a!==b
  top('Chiu–Jain   /   '+rule,'第 '+j+' 轮   ·   C = 100',color)
  const X=i=>67+i*2.4,H=i=>355-i*2.4
  for(let i=0;i<=120;i+=20){
   line(X(0),H(i),X(120),H(i),L);line(X(i),H(0),X(i),H(120),L)
   label(i,X(i),368,M,12);label(i,56,H(i),M,12,'right')
  }
  label('x₁',375,354,W,16);label('x₂',23,72,W,16)
  line(X(0),H(100),X(100),H(0),Y,2);line(X(0),H(0),X(120),H(120),B,2)
  glow(X(50),H(50),24,Y,.6);ring(X(50),H(50),8,Y,2)
  for(let i=0;i<j;i++)line(X(data[i][0]),H(data[i][1]),X(data[i+1][0]),H(data[i+1][1]),color+(i<j-8?'73':'d8'),1.8)
  line(X(pt[0]),H(pt[1]),X(x),H(y),color,2.7)
  ring(X(a),H(b),5,W,1.5)
  if(!less)ripple(X(pt[0]),H(pt[1]),color,v*2)
  glow(X(x),H(y),23,color,.7);rect(X(x)-4,H(y)-4,8,8,W,4)
  glass(395,69,385,297,color,.43)
  label('效率线   x₁ + x₂ = 100',588,96,Y,17)
  label('公平线   x₁ = x₂',588,125,B,17)
  box(497,183,169,71,'当前速率',fmt(x)+' , '+fmt(y),C)
  box(677,183,169,71,'绝对差',fmt(Math.abs(x-y)),color)
  label('增 '+(rule.startsWith('AI')?'+5':'×1.2')+'     减 '+(rule.endsWith('MD')?'×0.5':'−5')+'    下限 0',588,249,W,16)
  label('上一步的总速率  '+fmt(pt[0]+pt[1]),588,282,M,16)
  label(lab?'点击坐标区 0..100 重新选起点':'金色圆环   (50,50)',588,330,Y,16)
  return end(blocked?rule==='AIAD'?'加减同量，未触及边界时差值不变':rule==='MIMD'?'同比例伸缩，正速率之比不变':'乘性增加放大差距，加性减少不修复偏差':
   rule!=='AIMD'?'两流对称起步，改为不同的起始速率观察差距':
   '总量达到 100 即减半，差距随回撤收缩，峰值附近仍有锯齿',blocked)
 },18,(o,x,y)=>{
  const a=Math.round((x-67)/2.4),b=Math.round((355-y)/2.4)
  if(a<0||a>100||b<0||b>100)return false
  o.a=a;o.b=b;return true
 })

install('cn_cwnd_rwnd',knob('cwnd','cwnd',0,120,5,' KB')+knob('rwnd','rwnd',0,120,5,' KB')+
 button('zero','故障 · 接收窗口归零',true)+button('reset','恢复双窗口'),
 {cwnd:40,rwnd:80},(o,key)=>{
  if(key==='zero')o.rwnd=0
  if(key==='reset')Object.assign(o,{cwnd:40,rwnd:80})
  o.zero=!o.rwnd
 },({top,end,box,C,Y,W,L,M,R,B,line,label,rect,glass,beam,focus,lab,n,u,t,pop,clamp,less},o)=>{
  const [a,b]=lab?[o.cwnd,o.rwnd]:[[40,80],[40,80],[40,20],[80,80],[80,0],[80,80]][n]
  const limit=Math.min(a,b),tone=!limit?R:a<b?C:Y
  top('有效窗口   /   RTT = 40 ms','min('+a+', '+b+') = '+limit+' KB',tone)
  const y=194
  rect(44,134,712,120,L+'77',5)
  const left=234,right=564
  if(limit){
   rect(45,y-limit/2,710,limit,tone+'22',5)
   const count=Math.ceil(limit/10)
   for(let j=0;j<count;j++){
    const Y0=y+(j-(count-1)/2)*9.4
    beam(49,Y0,751,Y0,tone,(t*.7+j*.254)%1.28)
   }
  }
  ;[[left,a,'cwnd',C],[right,b,'rwnd',Y]].forEach(([x,v,key,c])=>{
   label(key+'   '+v+' KB',x,84,c,18)
   const gate=65-v/2
   rect(x-11,y-65,22,gate,c,5);rect(x-11,y+v/2,22,gate,c,5)
   if(v===limit)focus(x,y,59,151,.74,tone)
  })
  label('发送',63,113,M,15);label('接收',738,113,M,15)
  box(144,322,236,77,'在途量上限',limit+' KB',tone)
  box(400,322,243,77,'窗口对应速率上限',limit/5+' Mbps',tone)
  box(655,322,240,77,'限制来源',a===b?'两者相等':a<b?'网络窗口':'接收窗口',tone)
  return end(!limit?'新数据暂停，接收窗口为零时仍可进行零窗口探测':
   '十进制 KB   ·   W × 8 ÷ 40 ms 为窗口上限，实际速率还受链路容量限制',!limit)
 })

})()
