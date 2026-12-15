// CN 24 · A column is one logical vector position. The middle lane shows
// the value to deliver, independent of which network algorithm implements it.
;(() => {
  const ops=['Broadcast','Scatter','Gather','Reduce','AllGather','ReduceScatter','AllReduce']
  const scenes=[0,1,2,3,4,6]
  const notes=['根把完整向量交给每张卡。','根把第 i 块交给第 i 张卡。','每卡提供一块，根按卡号拼接。','相同位置求和，完整结果交给根。','每卡提供一块，所有卡都得到拼接结果。','相同位置求和，每卡只取分配给它的那一块。','相同位置求和，每卡都得到完整结果。']
  function factory(root,k) {
    const {g,bg,glass,rect,stroke,label,glow,mix,ease,clamp,C,Y,M,W,L,B}=k
    const buttons=ops.map((s,i)=>root.querySelector('[data-op="'+i+'"]'))
    const which=root.querySelector('[data-root]'),fault=root.querySelector('.nFault')
    let selected,entry,corrupt
    function sync(){
      buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===selected)))
      which.disabled=selected>=4
      fault.setAttribute('aria-pressed',String(corrupt))
      fault.textContent=corrupt?'恢复 a 列原值':'把 a 列一个输入改大 9'
    }
    function reset(t=0) {
      const f=Math.min(5,Math.floor(t/3))
      selected=scenes[f];entry=t-f*3;which.value=0;corrupt=false;sync()
    }
    function bind(cue){
      buttons.forEach((el,i)=>el.onclick=()=>{selected=i;sync();cue(0)})
      which.oninput=()=>cue(0)
      fault.onclick=()=>{corrupt=!corrupt;sync();cue(0)}
    }
    function draw(t,lab,less) {
      const shot=Math.min(5,Math.floor(t/3)), op=lab?selected:scenes[shot]
      const lead=lab?+which.value:0, u=lab?t:t-shot*3
      const sum=op===3||op>=5
      const bad=lab&&corrupt,source=op<2?lead:0,delta=bad?9:0
      const palette=[bad?k.R:C,Y,B,'#86e2aa']
      const src=(i,j)=>op<2?i===lead:sum||i===j
      const dst=(i,j)=>op===1||op===5?i===j:op===2||op===3?i===lead:true
      const raw=(i,j)=>1+4*i+j+(i===source&&j===0?delta:0)
      const value=j=>sum?28+4*j+(j===0?delta:0):raw(op<2?lead:j,j)
      const col=(i,j)=>101+i*198+(j-1.5)*40, mid=j=>232+112*j
      const first=ease((u-.16)/.85), second=ease((u-1.35)/.9)
      bg(177+440*ease(u/3),215,C)
      label(ops[op],20,29,C,23,'left')
      label(notes[op],779,29,W,17,'right')
      function block(x,y,j,v,c,size=1) {
        const w=36*size,h=34*size
        rect(x-w/2,y-h/2,w,h,c,7)
        if(v!==null)label(String(v),x,y,'#09172b',17*size)
        else label('·',x,y,M,17)
      }
      // Animate one wave of inputs and one wave of outputs. Paths converge
      // by column, never combining entries at different vector positions.
      function ray(x,y,X,Z,j,p){
        const c=bad&&j===0&&y===135&&x!==col(source,0)?C:palette[j]
        g.beginPath();g.moveTo(x,y);g.lineTo(X,Z);stroke(c+'45',1.4)
        if(p<=0||p>=1)return
        const px=mix(x,X,p),py=mix(y,Z,p)
        if(!less){
          const tail=clamp(p-.19)
          g.beginPath();g.moveTo(mix(x,X,tail),mix(y,Z,tail));g.lineTo(px,py)
          stroke(c+'b3',3.5);glow(px,py,18,c,.55)
        }
        rect(px-6,py-5,12,10,c,3)
        rect(px-3,py-2,6,4,W,2)
      }
      for(let i=0;i<4;i++){
        for(let j=0;j<4;j++){
          if(src(i,j))ray(col(i,j),135,mid(j),210,j,first)
          if(dst(i,j))ray(mid(j),238,col(i,j),310,j,second)
        }
      }
      for(let i=0;i<4;i++){
        const x=101+198*i, isRoot=op<4&&i===lead
        for(const side of [0,1]){
          const y=side?337:97, color=isRoot?Y:C
          glass(x-92,y-41,184,82,color,isRoot?.92:.46,12)
          label('GPU '+i+(isRoot?' · 根':''),x-78,y-20,color,15,'left')
          label(side?'输出':'输入',x+78,y-20,M,15,'right')
          for(let j=0;j<4;j++){
            const lit=side?second===1&&dst(i,j):src(i,j)
            const v=side?value(j):raw(i,j)
            const pulse=side&&lit&&!less?.12*Math.sin(Math.PI*clamp((u-2.25)/.33)):0
            const tint=bad&&!side&&j===0&&i!==source?C:palette[j]
            block(col(i,j),y+13,j,lit?v:null,lit?tint:L,1+pulse)
          }
        }
      }
      glass(167,195,466,56,M,.65,14)
      label(sum?'逐位求和':'保留原值',85,223,sum?Y:M,18)
      label(op<4?'根为 GPU '+lead:'无指定根',713,223,M,17)
      for(let j=0;j<4;j++){
        const x=mid(j)
        label('abcd'[j],x-30,224,palette[j],18)
        if(first===1&&!less)glow(x+5,224,30,palette[j],.30)
        block(x+5,224,j,first===1?value(j):null,first===1?palette[j]:L)
      }
      if(bad){
        const msg='GPU '+source+' 的 a 输入从 '+(raw(source,0)-9)+' 变为 '+raw(source,0)+'，'+(sum?'列和':'交付值')+'从 '+(value(0)-9)+' 变为 '+value(0)+'。'
        k.alarm(u);label(msg,400,409,k.R,17)
        return msg+'红格标出了错误沿该列传播的范围。切换操作，比较哪些卡会收到错误结果。'
      }
      label(sum?'a 列   1 + 5 + 9 + 13 = 28     ·     求平均还需除以 4':
        '颜色对应位置 a、b、c、d     ·     暗格表示该操作无需读写这里',400,409,M,17)
      return ops[op]+'  '+notes[op]+(sum?' 这里用 SUM 归约。':' 数据只改变位置或副本数。')+' 中间一行表示逻辑结果，不指定物理路径。'
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>3,marks:()=>[0,.6,1.1,1.8,2.45,3]}
  }
  factory.controls=()=>ops.map((s,i)=>'<button type="button" data-op="'+i+'">'+s+'</button>').join('')+
    '<label>根 GPU <select data-root><option>0</option><option>1</option><option>2</option><option>3</option></select></label>'+
    '<button type="button" class="nFault" aria-pressed="false">把 a 列一个输入改大 9</button>'
  NightLab.register('cn_collective_ops',factory)
})()

// Dedicated parameter server, serialized gather and broadcast. Ring steps
// overlap send/receive at full duplex. Both panels omit startup and compute.
;(() => {
  function factory(root,k) {
    const {bg,rect,label,stroke,g,ring,glass,glow,ripple,clamp,mix,C,Y,M,W,L,R}=k
    const q=s=>root.querySelector(s), mode=q('[data-topology]'), amount=q('[data-size]'), link=q('[data-capacity]')
    const fault=q('.nFault')
    let entry,asRing,slow
    function sync(){
      mode.textContent=asRing?'切回参数服务器':'切换到 Ring'
      mode.setAttribute('aria-pressed',String(asRing))
      q('[data-mb]').value=amount.value+' MB'
      q('[data-gbs]').value=link.value+' GB/s'
      fault.setAttribute('aria-pressed',String(slow))
      fault.textContent=slow?'恢复额定带宽':(asRing?'环上单边':'中心端口')+'降至 ¼ 带宽'
    }
    function reset(t=0){
      asRing=t>=9;entry=t-(asRing?9:0);amount.value=80;link.value=10;slow=false;sync()
    }
    function bind(cue){
      mode.onclick=()=>{asRing=!asRing;sync();cue(0)}
      fault.onclick=()=>{slow=!slow;sync();cue(0)}
      for(const item of [amount,link])item.oninput=()=>{sync();cue(0)}
    }
    function draw(t,lab,less){
      const loop=lab?asRing:t>=9, u=lab?t:t-(loop?9:0)
      const m=lab?+amount.value:80, b=lab?+link.value:10
      const p=clamp(u/8.4), out=p>=.5, done=p>=1, phase=p*2-(+out)
      const c=loop?'#72eac3':R
      const bad=lab&&slow,per=m/8, psTime=16*m/b*(bad&&!loop?4:1), ringTime=14*per/b*(bad&&loop?4:1)
      const scale=Math.max(psTime,ringTime)
      const ms=x=>Number(x.toFixed(2))+' ms'
      bg(240,218,c)
      label(loop?'Ring   /   邻居间并发传输':'PS   /   独立参数服务器',23,28,c,21,'left')
      label('8 卡   ·   每卡 '+m+' MB   ·   额定 '+b+' GB/s',775,28,M,17,'right')
      const cx=228,cy=215, pos=i=>[cx+169*Math.sin(i*Math.PI/4),cy-144*Math.cos(i*Math.PI/4)]
      const step=Math.min(13,Math.floor(p*14))
      for(let i=0;i<8;i++){
        const [x,y]=pos(i),[X,Z]=loop?pos(i+1):[cx,cy]
        const a=out&&!loop?X:x, d=out&&!loop?Z:y
        const e=out&&!loop?x:X, f=out&&!loop?y:Z
        const bottleneck=bad&&loop&&i===0
        g.beginPath();g.moveTo(a,d);g.lineTo(e,f);stroke(bottleneck?R:c+'62',bottleneck?5:3)
        // Four packets per spoke illustrate simultaneous demands for one port.
        if(!done)for(let j=0;j<(loop?1:4);j++){
          const fraction=loop?Math.min(1,(p*14-step)*(bad&&!bottleneck?4:1)):(phase*3+j/4)%1
          if(fraction===1)continue
          const tint=bottleneck?R:c
          const ax=mix(a,e,fraction),ay=mix(d,f,fraction)
          if(!less){
            const tail=Math.max(0,fraction-.12)
            g.beginPath();g.moveTo(mix(a,e,tail),mix(d,f,tail));g.lineTo(ax,ay);stroke(tint+'84',5)
            glow(ax,ay,19,tint,.57)
          }
          rect(ax-6,ay-5,12,10,tint,3)
          rect(ax-3,ay-2,6,4,W,1)
        }
      }
      for(let i=0;i<8;i++){
        const [x,y]=pos(i)
        glass(x-33,y-19,66,38,loop?c:Y,.82,8)
        label('GPU '+i,x,y,W,15)
        if(loop)ripple(x,y,c,(p*14-step)*3)
      }
      if(loop){
        ring(cx,cy,70,L,4);ring(cx,cy,70,c,4,p)
        label(done?'完成':out?'分发':'累加',cx,cy-15,c,21)
        label((step+1)+' / 14 步',cx,cy+16,W,17)
      }else{
        if(!less)glow(cx,cy,106,c,.45+.2*Math.sin(t*4))
        glass(cx-58,cy-44,116,88,R,.97)
        label(bad?b/4+' GB/s':done?'完成':out?'PS 下发':'PS 汇入',cx,cy-17,c,19)
        for(let j=0;j<8;j++)rect(cx-47+j*12,cy+3,9,20,j<phase*8?Y:R+'55',2)
      }
      glass(452,59,330,318,c,.54)
      label(loop?'单卡发送量':'中心端口收发量',475,89,M,18,'left')
      label(loop?'14 × '+per+' = '+14*per+' MB':'2 × 8 × '+m+' MB',475,127,c,22,'left')
      label(loop?'每步同时收发 '+per+' MB':'每个方向共 '+8*m+' MB',475,161,W,16,'left')
      rect(476,185,280,1,L,0)
      label('传输用时   ·   相同比例',475,208,M,16,'left')
      for(let row=0;row<2;row++){
        const time=row?ringTime:psTime,y=241+row*56, color=row?'#72eac3':R
        label(row?'Ring':'PS',476,y,color,17,'left');label(ms(time),756,y,W,18,'right')
        rect(475,y+14,280,9,L,4)
        rect(475,y+14,280*time/scale,9,color+'66',4)
        if(+loop===row)rect(475,y+14,280*p*time/scale,9,color,4)
      }
      label('当前进度   '+ms(p*(loop?ringTime:psTime)),617,350,c,17)
      if(bad){
        const msg=(loop?'GPU 0 → 1 限速，每步都要等最慢边':'中心端口限速，汇入与下发都受影响')+'。'
        const duration=loop?ringTime:psTime
        k.alarm(u)
        label(msg+'耗时 '+ms(duration/4)+' → '+ms(duration),400,407,R,17)
        return msg+'限速为 '+b/4+' GB/s，当前方案的时间变为原先四倍。另一方案按额定带宽计算。'
      }
      const message=loop?'全双工环每步只传一片。每卡收发可重叠，所有边同时工作。':
        '八路流量共享中心端口。此例先收齐，再把同样大小的结果逐卡送回。'
      label(message,400,407,loop?c:Y,17)
      return message+' 两段动画分别放慢到相同时长，条形图比较传输时间。忽略计算、启动和链路争用以外的额外开销。'
    }
    reset()
    return {draw,bind,reset,take:reset,start:()=>entry,duration:()=>9,marks:()=>Array.from({length:15},(_,i)=>i*.6).concat(9)}
  }
  factory.controls=()=>'<button type="button" data-topology>切换到 Ring</button>'+
    '<label>向量 <input type="range" min="8" max="256" step="8" data-size><output data-mb></output></label>'+
    '<label>端口 <input type="range" min="5" max="50" step="5" data-capacity><output data-gbs></output></label>'+
    '<button type="button" class="nFault" aria-pressed="false">中心端口降至 ¼ 带宽</button>'
  NightLab.register('cn_ps_bottleneck',factory)
})()

// Compute each round from an immutable snapshot. Recipients cannot forward until the next step.
;(()=>{
 const abc='abcd', ids=[0,1,2,3], values=[ids.map(i=>ids.map(j=>i+j+1))]
 const moves=Array.from({length:6},(_,s)=>{
  const prev=values[s],next=prev.map(row=>row.slice())
  const turn=ids.map(i=>{
   const j=(i+1)%4,b=(i+8-s)%4,x=prev[i][b],v=prev[j][b]
   if(s<3)next[i][b]=null
   next[j][b]=s<3?x+v:x
   return {i,j,b,x,v,result:next[j][b]}
  })
  values.push(next)
  return turn
 })
 const track=(key,txt)=>'<button type="button" data-k="'+key+'">'+txt+'</button>'
 const faultControl=txt=>'<button type="button" class="nFault" aria-pressed="false">'+txt+'</button>'
 function rig(html,build){
  function factory(root,k){
   let entry=0
   const cv=root.querySelector('canvas'),api=build(k,root)
   const reset=()=>{entry=0;api.reset()}
   function draw(t,lab,less){
    const msg=api.paint(t,lab,less)
    if(cv.getAttribute('aria-label')!==msg)cv.setAttribute('aria-label',msg)
    return msg
   }
   reset()
   return {draw,bind:api.bind,reset,start:()=>entry,take:t=>{reset();entry=t;if(api.take)api.take(t)},marks:()=>[0,3,6,9,12,15,18],duration:()=>18}
  }
  factory.controls=()=>html
  return factory
 }
 NightLab.register('cn_ring_allreduce',rig(ids.map(i=>track(i,'追踪 '+abc[i])).join('')+track(4,'下一步')+track(5,'查看最终均值')+faultControl('误用 3 作均值分母'),
 (k,root)=>{
  const {label,rect,glass,glow,mix,ease,clamp,path,bg,ripple,C,Y,W,M,L,B}=k
  const palette=[C,Y,B,'#daabff'],spots=[[162,117],[638,117],[638,311],[162,311]]
  const lines=[[298,117,502,117],[638,175,638,253],[502,311,298,311],[162,253,162,175]]
  const buttons=[...root.querySelectorAll('[data-k]')]
  const fault=root.querySelector('.nFault')
  let focus,wrong
  function divisor(bad){
   wrong=bad
   fault.setAttribute('aria-pressed',String(bad))
   fault.textContent=bad?'恢复除以 4':'误用 3 作均值分母'
  }
  function choose(i){
   focus=i
   buttons.slice(0,4).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  }
  function bind(cue,now){
   fault.onclick=()=>{divisor(!wrong);cue(17.5)}
   buttons.forEach((btn,i)=>btn.onclick=()=>{
    if(i<4){choose(i);cue(now(),false)}
    else cue(i===5?18:now()>=18?0:3*(Math.floor(now()/3)+1),false)
   })
  }
  function paint(t,lab,less){
   const f=lab?focus:0,s=Math.min(5,Math.floor(t/3)),z=t-s*3,u=(z-.25)/1.85
   const reduced=s<3,done=u>=1,frame=s+Number(done),mean=t>=17.5
   const bad=lab&&wrong&&mean,average=x=>bad?Number((x/3).toFixed(2)):x/4
   const move=moves[s].find(p=>p.b===f),color=palette[f]
   bg(...spots[move.j],color)
   label(reduced?'01  /  Reduce-Scatter   分片累加':'02  /  All-Gather   复制结果',25,29,W,19,'left')
   label('已完成 '+frame+' / 6 步',775,29,color,18,'right')
   for(const {i,j,b,x} of moves[s]){
    const [X0,Y0,X1,Y1]=lines[i],c=palette[b],q=ease(u),x0=mix(X0,X1,q),y0=mix(Y0,Y1,q)
    path(X0,Y0,X1,Y1,c,u)
    if(u>=0&&!done){
     glow(x0,y0,b===f?41:22,c,.56);rect(x0-28,y0-14,56,28,c,8)
     label(abc[b]+' '+x,x0,y0,'#081831',17)
    }
    if(done)ripple(X1,Y1,c,(u-1)*2)
   }
   for(const i of ids){
    const [x,y]=spots[i],hot=i===(done?move.j:move.i)
    glass(x-132,y-54,264,108,hot?color:M,hot?.93:.42)
    label('GPU '+i,x-113,y-32,hot?color:W,16,'left')
    const ready=values[frame][i].filter((v,j)=>v===10+j*4).length
    label(bad?'误除以 3':mean?'平均值':'完成 '+ready+' / 4',x+111,y-32,bad?k.R:M,15,'right')
    for(const b of ids){
     const val=values[frame][i][b],X=x-90+60*b,co=palette[b],full=val===10+4*b
     rect(X-27,y-14,54,55,bad?k.R:full?co:val===null?'#091220':co+'27',7)
     label(abc[b],X,y-1,full?'#16273a':val===null?M:co,15)
     label(val===null?'·':mean?average(val):val,X,y+23,full?'#07172c':W,bad?17:20)
     if(b===f)rect(X-22,y+44,44,2,co,1)
    }
   }
   const {i,j,x,v,result}=move
   if(bad){
    const warning='四张卡都贡献了数据。三轮累加不代表只有三个样本。'
    label(abc[f]+'  列和  '+result,400,196,k.R,19)
    label('÷ 3  得 '+average(result)+'，应为 '+result/4,400,230,W,18)
    rect(24,386,752,40,'#351c29',8)
    label(warning,400,406,k.R,17)
    k.alarm(t-17.5)
    return warning+'每卡一份等权输入，要用列和除以卡数 4。除以 3 会把均值放大为正确值的 4/3。'
   }
   const equation=mean?result+' ÷ 4 = '+result/4:reduced?x+' + '+v+' = '+result:'复制 '+result+'，不再累加'
   label(abc[f]+'    GPU '+i+'  →  GPU '+j,400,196,color,19)
   label(equation,400,230,W,21)
   const msg=mean?'所有卡的均值均为  (2.5, 3.5, 4.5, 5.5)':reduced?'同列相加，已发送的旧值退出本轮工作区。':'已完成的块保留在发送方，同时把副本传给下一张卡。'
   rect(24,386,752,40,'#102238',8)
   label(msg,400,406,color,17)
   return mean?msg:'第 '+(s+1)+' 步，追踪 '+abc[f]+' 从卡 '+i+' 到卡 '+j+'。'+equation+'。'+msg
  }
  return {paint,reset:()=>{choose(0);divisor(false)},bind}
 }))
 const knob=(name,key,min,max)=>'<label>'+name+'<input data-slider="'+key+'" type="range" min="'+min+'" max="'+max+'" step="1"><output data-read="'+key+'"></output></label>'
 NightLab.register('cn_ring_vs_tree',rig(knob('梯度大小',0,10,30)+knob('GPU 数量',1,2,10)+knob('启动延迟',2,1,30)+track(0,'小张量')+track(1,'大张量')+faultControl('漏算每步启动延迟'),
 (k,root)=>{
  const {label,rect,glass,bg,clamp,ease,g,stroke,glow,C,Y,B,W,M,L}=k
  const pick=i=>root.querySelector('[data-slider="'+i+'"]'),show=i=>root.querySelector('[data-read="'+i+'"]')
  const size=p=>p<20?2**(p-10)+' KiB':p<30?2**(p-20)+' MiB':'1 GiB'
  const time=v=>v<1000?v.toFixed(2)+' μs':(v/1000).toFixed(3)+' ms'
  const fault=root.querySelector('.nFault')
  let params,omit
  function startup(bad){
   omit=bad
   fault.setAttribute('aria-pressed',String(bad))
   fault.textContent=bad?'恢复每步启动延迟':'漏算每步启动延迟'
  }
  function set(arr){
   params=arr
   const vals=[size(arr[0]),2**arr[1]+' 卡',arr[2]+' μs']
   arr.forEach((x,i)=>{pick(i).value=x;show(i).textContent=vals[i];pick(i).setAttribute('aria-valuetext',vals[i])})
  }
  const cinema=t=>[Math.round(14+10*ease((t-4)/7)),t<13?3:6,5]
  function bind(cue,now){
   fault.onclick=()=>{startup(!omit);cue(0)}
   params.forEach((_,i)=>pick(i).oninput=()=>{
    const next=params.slice();next[i]=+pick(i).value;set(next);cue(now(),false)
   })
   root.querySelectorAll('[data-k]').forEach((b,i)=>b.onclick=()=>{set([i?24:14,3,5]);cue(0)})
  }
  function paint(t,lab,less){
   const [power,h,alpha]=lab?params:cinema(t),n=2**h
   const bad=lab&&omit,a=bad?0:alpha
   const Bps=25000,steps=[2*(n-1),2*h],cost=(p,i)=>steps[i]*(a+2**p/Bps/(i?1:n))
   const totals=[cost(power,0),cost(power,1)],worst=Math.max(...totals),fast=+(totals[1]<totals[0])
   const cross=(steps[0]-steps[1])*a*Bps/(steps[1]-steps[0]/n)
   const colors=[C,Y],names=['Ring','Tree']
   bg(170+(power-10)*23,136,colors[fast])
   label(size(power)+'  ·  '+n+' 张 GPU',24,30,W,20,'left')
   label((bad?'误设 α = 0':'α = '+a+' μs')+'    B = 25 GB/s',775,30,bad?k.R:B,17,'right')
   glass(23,61,754,183,B,.38)
   const X=p=>61+(p-10)*34,lo=Math.log10(Math.min(cost(10,0),cost(10,1))),hi=Math.log10(Math.max(cost(30,0),cost(30,1)))
   const Ypos=(p,i)=>195-95*(Math.log10(cost(p,i))-lo)/(hi-lo)
   label('预测耗时 ↑   /   双对数坐标',45,82,M,15,'left')
   label(bad?'漏算后无正交点':'交点约 '+(cross/1024).toFixed(1)+' KiB',748,82,bad?k.R:W,15,'right')
   for(const p of [10,15,20,25,30]){
    rect(X(p),102,1,96,L,0)
    label(size(p),X(p),221,M,15)
   }
   const xx=X(power)
   rect(xx-1,97,2,106,W+'88',0)
   for(const i of [0,1]){
    g.beginPath()
    for(let j=0;j<=100;j++)g.lineTo(X(10+j/5),Ypos(10+j/5,i))
    stroke(colors[i],2.6)
    const yy=Ypos(power,i)
    glow(xx,yy,18,colors[i],.6);rect(xx-5,yy-5,10,10,colors[i],5)
    const y=275+i*49,c=colors[i],start=steps[i]*a
    label(names[i],24,y,c,19,'left');label(steps[i]+' 步',158,y,M,15,'right')
    rect(179,y-10,430,20,L,4)
    const w=430*totals[i]/worst,over=430*start/worst
    rect(179,y-10,w,20,c,4);rect(179,y-10,over,20,'#697fba',4)
    if(!less){const sweep=(t*.45)%1;if(sweep*430<w)rect(179+430*sweep,y-11,2,22,W,1)}
    label(time(totals[i]),775,y,i===fast?c:W,18,'right')
   }
   if(bad){
    const real=totals.map((v,i)=>v+steps[i]*alpha),best=+(real[1]<real[0])
    const msg='补回每步 '+alpha+' μs 后，Ring '+time(real[0])+'，Tree '+time(real[1])+'。'
    label(msg,400,363,W,16)
    rect(23,383,754,43,'#351c29',9)
    label(best!==fast?'误选 '+names[fast]+'，应选 '+names[best]:'仍会选 '+names[fast]+'，但低估了耗时',400,405,k.R,19)
    k.alarm(t)
    return msg+'漏算的启动时间等于步数乘以每步延迟。切到小张量，观察这种遗漏如何改变预测排序。'
   }
   label('蓝灰段为启动时间，彩色段为传输时间。两者相加得到总耗时。',400,363,M,16)
   const msg=names[fast]+' 较快，预计耗时为另一方案的 '+(100*totals[fast]/worst).toFixed(1)+'%'
   rect(23,383,754,43,'#14243a',9)
   label(msg,400,405,colors[fast],19)
   return msg+'。假设整向量逐层归约后广播，忽略流水化与计算开销。'
  }
  return {paint,reset:()=>{startup(false);set([14,3,5])},take:t=>set(cinema(t)),bind}
 }))
})()

