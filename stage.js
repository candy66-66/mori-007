const Stage=(()=>{
 const toggle=document.getElementById('nTheme'),motion=matchMedia('(prefers-reduced-motion: reduce)')
 let stop=()=>{},refresh=()=>{}
 function set(day){
  document.body.classList.toggle('nLight',day)
  toggle.textContent=day?'☾ 深色':'☼ 浅色'
  toggle.setAttribute('aria-label',day?'切换至深色模式':'切换至浅色模式')
  localStorage.setItem('lab.appearance',day?'day':'night')
  refresh()
 }
 toggle.onclick=()=>set(!document.body.classList.contains('nLight'))
 set(localStorage.getItem('lab.appearance')==='day')
 const tau=Math.PI*2
 // Each blocked vertex removes its incident edges. BFS gives both the wave and the route.
 const nodes=Array.from({length:49},(_,i)=>[(i%7-3)*37,(Math.floor(i/7)-3)*37])
 function lattice([start,end,...walls]){
  const blocked=new Set(walls),edges=[],distance=[],parent=[],queue=[start]
  distance[start]=0
  for(const i of queue){
   const steps=distance[i]%2?[7,-7,1,-1]:[1,-1,7,-7]
   for(const step of steps){
    const j=i+step
    if(!nodes[j]||blocked.has(j)||Math.abs(i%7-j%7)>1)continue
    if(j>i)edges.push([i,j])
    if(distance[j]!==undefined)continue
    distance[j]=distance[i]+1
    parent[j]=i
    queue.push(j)
   }
  }
  const path=[]
  for(let i=end;i!==undefined;i=parent[i])path.unshift(i)
  // Time of first contact, in BFS steps. A wall can face several wave fronts.
  const hits=walls.map(i=>{
   const [x,y]=nodes[i]
   let d=Infinity
   for(const j of queue){
    const [X,Y]=nodes[j]
    if(Math.abs(x-X)+Math.abs(y-Y)===37)d=Math.min(d,distance[j]+.6)
   }
   return [x,y,d]
  })
  const turns=[]
  for(let k=1;k<path.length-1;k++){
   const i=path[k],a=path[k-1],b=path[k+1]
   if(i-a===b-i)continue
   const [x,y]=nodes[i]
   turns.push([k,x,y,Math.sign(nodes[a][0]+nodes[b][0]-2*x),Math.sign(nodes[a][1]+nodes[b][1]-2*y)])
  }
  return {start,end,blocked,edges,distance,parent,path,hits,turns}
 }
 const scenes=[[35,13,16,23,31,26],[1,47,10,19,24,30],[27,42,12,17,25,37],[43,5,15,22,32,33]].map(lattice)
 const clamp=x=>Math.max(0,Math.min(1,x))
 function globe(){
  const rad=tau/360,R=117,grid=[]
  function sphere(lon,lat){
   const c=R*Math.cos(lat*rad)
   return [c*Math.sin(lon*rad),-R*Math.sin(lat*rad),c*Math.cos(lon*rad)]
  }
  // Sample in globe coordinates once. Only the camera transform changes each frame.
  for(let lon=0;lon<180;lon+=20)grid.push(Array.from({length:121},(_,i)=>sphere(lon,i*3)))
  for(let lat=-60;lat<=60;lat+=20)grid.push(Array.from({length:121},(_,i)=>sphere(i*3,lat)))
  const hubs=[[-122,38],[-74,41],[-46,-24],[0,51],[18,-34],[73,19],[140,36],[151,-34]].map(p=>sphere(...p))
  function route(from,to,offset,extra=false){
   const a=hubs[from],b=hubs[to]
   const angle=Math.acos((a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(R*R))
   // Spherical interpolation follows the shorter great circle, with a gentle lift mid-flight.
   const points=Array.from({length:65},(_,i)=>{
    const u=i/64,k=(1+.125*Math.sin(Math.PI*u))/Math.sin(angle)
    const s=k*Math.sin(angle*(1-u)),t=k*Math.sin(angle*u)
    return a.map((x,j)=>s*x+t*b[j])
   })
   return {points,offset,extra}
  }
  const routes=[
   route(1,3,.58),route(3,5,1.15),route(5,7,.38),route(7,2,.89),
   route(2,3,.45),route(6,0,.12),route(0,2,1.02),route(2,4,.72),route(4,5,.04),
   route(1,4,.33,true),route(5,6,.85,true),route(6,7,.57,true),
   route(0,1,.41,true),route(4,7,1.08,true),route(1,6,.74,true)
  ]
  return {R,grid,hubs,routes}
 }
 function artwork(canvas,kernel){
  const g=canvas.getContext('2d')
  const world=kernel===3?globe():null
  // Batch stationary detail separately from the moving optical layers.
  const reference=!world&&new Path2D()
  if(reference){
   for(let i=-10;i<=10;i++)for(let j=-5;j<=5;j++)reference.rect(i*22,j*22,1,1)
  }
  const pins=kernel===1&&[new Path2D(),new Path2D()]
  if(pins){
   for(let j=-11;j<=11;j++){
    const main=j%5===0,path=pins[+main]
    path.moveTo(j*8,-109);path.lineTo(j*8,main?-131:-123)
   }
  }
  // Group engraved ticks by brightness. Only their transforms change on each frame.
  const dials=kernel===2&&[[119,180],[84,120],[65,72],[38,48]].map(([r,count])=>{
   const paths=Array.from({length:4},()=>new Path2D())
   for(let i=0;i<count;i++){
    const a=i*tau/count,x=Math.sin(a),y=-Math.cos(a),major=i%10===0
    const path=paths[major?3:Math.round(1+Math.sin(i*.11))]
    const inner=r-(major?10:i%5?4:6)
    path.moveTo(r*x,r*y);path.lineTo(inner*x,inner*y)
   }
   return paths
  })
  let w,h,ratio
  function resize(){
   ratio=devicePixelRatio
   w=canvas.clientWidth;h=canvas.clientHeight
   canvas.width=w*ratio;canvas.height=h*ratio
  }
  resize()
  function render(t,focus,px=0,py=0){
   const day=document.body.classList.contains('nLight')
   const ink=day?'25,37,48':'226,239,255',ice=day?'19,96,118':'164,233,255'
   const color=(a,c=ink)=>'rgba('+c+','+a+')'
   g.setTransform(ratio,0,0,ratio,0,0)
   g.clearRect(0,0,w,h)
   g.translate(w/2,h*.53)
   const scale=Math.min(w/510,h/300)
   g.scale(scale,scale)
   function line(x,y,X,Y,c,width=1){
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=width;g.stroke()
   }
   function bloom(x,y,r,a){
    const grad=g.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,color(a,ice));grad.addColorStop(1,color(0,ice))
    g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
   }
   if(!scale)return
   // Leave the globe's origin, backdrop and camera untouched.
   const hair=1/scale,white='255,255,255',silver=day?ink:white
   const dx=px*hair,dy=py*hair,seconds=t/.54
   if(!world)g.translate(0,-5)
   g.save()
   if(kernel===0)g.translate(2*dx,2*dy)
   g.fillStyle=color(.14)
   if(reference)g.fill(reference)
   else for(let i=-10;i<=10;i++)for(let j=-5;j<=5;j++)g.fillRect(i*22,j*22,1,1)
   if(kernel===0){
    for(const x of [-1,1])for(const y of [-1,1]){
     line(134*x,134*y,119*x,134*y,color(.41),hair)
     line(134*x,134*y,134*x,119*y,color(.41),hair)
    }
   }
   g.restore()

   function ring(x,y,r,a,c=ice,width=1){
    g.beginPath();g.arc(x,y,r,0,tau);g.lineWidth=width*hair;g.strokeStyle=color(a,c);g.stroke()
   }
   function dot(x,y,r,a,c=ice){
    g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=color(a,c);g.fill()
   }
   function spark(x,y,r,a){
    bloom(x,y,r,a*(day?.34:.54));bloom(x,y,r*.45,a*.66)
    if(day)dot(x,y,3.2,a)
    dot(x,y,2.1,a,white)
   }
   // Alpha at both ends keeps a streak continuous across adjacent route segments.
   function streak(x,y,X,Y,a,b,width=1.4){
    const grad=g.createLinearGradient(x,y,X,Y)
    grad.addColorStop(0,color(a,ice));grad.addColorStop(1,color(b,ice))
    line(x,y,X,Y,grad,width*hair)
   }
   if(kernel===0){
    const clock=motion.matches?3.77:seconds+.91,period=5.1,time=clock%period
    const {start,end,blocked,edges,distance,parent,path,hits,turns}=scenes[Math.floor(clock/period)%scenes.length]
    const length=path.length-1,front=(time-.2)/1.72*length
    const fade=clamp(time/.26)*clamp((period-time)/.45)
    const wave=d=>d<=length?clamp(1-Math.abs(front-d)/1.28):0
    const back=length*(1-clamp((time-1.92)/.47))
    const travel=(time-2.43)/1.17*length,impact=time-3.6
    const [ex,ey]=nodes[end]
    g.save()
    g.translate(5*dx,5*dy)
    let probe=-1
    if(focus>.01){
     const mx=px*w*.5*hair-5*dx,my=(py*.5-.03)*h*hair+5-5*dy
     let best=Infinity
     nodes.forEach(([x,y],i)=>{
      const d=(x-mx)**2+(y-my)**2
      if(!blocked.has(i)&&d<best){best=d;probe=i}
     })
     g.textAlign='center';g.textBaseline='middle'
     g.font=Math.max(11,8.5*hair)+'px Consolas,monospace'
     g.fillStyle=color(.53*focus)
     for(let i=0;i<7;i++){
      g.fillText(i,(i-3)*37,-127);g.fillText(i,-127,(i-3)*37)
     }
     bloom(...nodes[probe],18,.32*focus)
     ring(...nodes[probe],6,.68*focus)
    }
    g.globalAlpha=fade
    for(const [i,j] of edges){
     const pulse=wave((distance[i]+distance[j])/2)
     const near=i===probe||j===probe?focus:0
     line(...nodes[i],...nodes[j],color(.19+.27*near+pulse*.33,near||pulse?ice:ink),hair*.85)
    }
    // Reveal only the chosen parent edge, then let it decay behind the wave.
    nodes.forEach(([x,y],i)=>{
     if(blocked.has(i))return
     const d=distance[i],age=front-d,pulse=wave(d)
     if(parent[i]!==undefined&&d<=length&&age> -1&&age<3.6){
      const [X,Y]=nodes[parent[i]],u=clamp(age+1)
      line(X,Y,X+(x-X)*u,Y+(y-Y)*u,color(.71*clamp(1-age/3.6),ice),hair)
     }
     if(i%3===0)dot(x,y,2,.69,ink)
     else ring(x,y,2,.62,ink,.84)
     if(pulse){
      bloom(x,y,15,pulse*.45)
      dot(x,y,2.9,pulse);ring(x,y,4+5*(1-pulse),.54*pulse)
     }
    })
    for(const [x,y,d] of hits){
     const age=front-d,flash=age<0?0:Math.exp(-age*2.8)
     if(flash)bloom(x,y,16,.41*flash)
     g.lineWidth=hair;g.strokeStyle=color(.39+flash*.6,silver);g.strokeRect(x-6,y-6,12,12)
     line(x-6,y+6,x+6,y-6,color(.52+.48*flash),hair)
    }
    // Backtrace from the goal. The two legs of each latch face the inside corner.
    for(let i=length;i>back;i--){
     const [x,y]=nodes[path[i]],[X,Y]=nodes[path[i-1]],u=Math.min(1,i-back)
     const flash=clamp(1-(i-back)/3)*clamp((2.58-time)/.19)
     const tx=x+(X-x)*u,ty=y+(Y-y)*u
     line(x,y,tx,ty,color(.08,ice),hair*4)
     line(x,y,tx,ty,color(.89+flash*.11,flash?silver:ice),hair*1.22)
     dot(x,y,2.45,.93)
    }
    for(const [k,x,y,sx,sy] of turns){
     const lockAge=time-(1.92+.47*(1-k/length))
     if(lockAge>=0&&lockAge<.44){
      const c=color(.95*(1-lockAge/.44),silver)
      line(x+5*sx,y+5*sy,x+11*sx,y+5*sy,c,hair)
      line(x+5*sx,y+5*sy,x+5*sx,y+11*sy,c,hair)
     }
     const age=time-(2.43+1.17*k/length)
     if(age>=0&&age<.30)ring(x,y,3+10*Math.sqrt(age/.30),.8*(1-age/.30))
    }
    function point(u){
     const i=Math.min(length-1,Math.floor(u)),[x,y]=nodes[path[i]],[X,Y]=nodes[path[i+1]]
     return [x+(X-x)*(u-i),y+(Y-y)*(u-i)]
    }
    // Clip each piece to one edge, including the fading tail after arrival.
    if(travel>0&&travel<length+2.55){
     const tail=Math.max(0,travel-2.55),head=Math.min(length,travel)
     const power=u=>clamp(1-(travel-u)/2.55)**1.6
     for(let i=Math.floor(tail);i<head;i++){
      const u=Math.max(tail,i),v=Math.min(i+1,head),a=point(u),b=point(v)
      streak(...a,...b,power(u)*.12,power(v)*.12,6)
      streak(...a,...b,power(u),power(v),2.1)
     }
     spark(...point(head),19,clamp(1-impact/.26))
    }
    for(const i of [start,end]){
     bloom(...nodes[i],20,.37+.1*focus)
     ring(...nodes[i],7.8,.94);dot(...nodes[i],3.4,1)
    }
    if(impact>=0){
     for(const lag of [0,.105]){
      const u=(impact-lag)/.72
      if(u>=0&&u<1)ring(ex,ey,8+14*Math.sqrt(u),.88*(1-u))
     }
     const r=10+9*(1-clamp(impact/.21))**3
     const c=color(.94*clamp((1.37-impact)/.54),silver)
     for(const s of [-1,1]){
      line(ex+r*s,ey,ex+(r+6)*s,ey,c,hair)
      line(ex,ey+r*s,ex,ey+(r+6)*s,c,hair)
     }
     spark(ex,ey,22,clamp(1-impact/.5))
    }
    g.restore()
    return
   }
   if(kernel===1){
    const clock=motion.matches?9.47:seconds*1.15+.36,tick=Math.floor(clock),phase=clock-tick
    const edge=Math.exp(-phase*6),cx=4*dx,cy=4*dy
    const labels=['IF','ID','EX','MEM','WB']
    // A diagonal reflection touches only the two metal rims, never the logic.
    const sweep=(clock%6)/6*680-340
    const metal=g.createLinearGradient(sweep/2-37,sweep/2-37,sweep/2+37,sweep/2+37)
    for(const [u,a] of [[0,0],[.4,.19],[.5,.69],[.6,.23],[1,0]])metal.addColorStop(u,color(a,silver))
    g.lineWidth=hair
    for(const [r,a] of [[108,.61],[101,.24]]){
     g.strokeStyle=color(a);g.strokeRect(-r,-r,2*r,2*r)
     g.strokeStyle=metal;g.strokeRect(-r,-r,2*r,2*r)
    }
    for(let side=0;side<4;side++){
     g.save();g.rotate(side*tau/4)
     g.lineWidth=hair
     g.strokeStyle=color(.31);g.stroke(pins[0])
     g.strokeStyle=color(.65);g.stroke(pins[1])
     if(!side){
      g.lineWidth=hair*1.35
      g.strokeStyle=color(.28*edge,ice);g.stroke(pins[0])
      g.strokeStyle=color(.62*edge,ice);g.stroke(pins[1])
      line(0,-109,0,-131,color(edge,ice),1.5*hair)
      for(let x=-80;x<=80;x+=40)bloom(x,-128,10,(x?.28:.45)*edge)
     }else{
      // Every fourth pin shares a phase and one gradient per pin length.
      const input=side===3,delay=input?0:side===1?.32:.56
      for(let lane=0;lane<4;lane++){
       const u=(phase-delay-lane*.055)/.28
       if(u<=0||u>=1)continue
       const a=Math.sin(u*Math.PI)**.5
       for(const main of [false,true]){
        const tip=main?-131:-123,from=input?tip:-109,to=input?-109:tip
        const head=from+(to-from)*u,tail=from+(to-from)*Math.max(0,u-.66)
        const grad=g.createLinearGradient(0,tail,0,head)
        grad.addColorStop(0,color(0,ice));grad.addColorStop(1,color(a,ice))
        g.beginPath();g.fillStyle=color(a,silver)
        for(let j=lane-12;j<=11;j+=4){
         if(j< -11||(j%5===0)!==main)continue
         g.moveTo(j*8,tail);g.lineTo(j*8,head)
         g.fillRect(j*8-1,head-1,2,2)
        }
        g.strokeStyle=grad;g.lineWidth=hair*1.5;g.stroke()
       }
      }
     }
     line(-121,-115,-109,-115,color(.7),hair)
     line(-115,-121,-115,-109,color(.7),hair)
     g.strokeStyle=color(.37);g.lineWidth=hair;g.strokeRect(-118,-118,6,6)
     g.restore()
    }
    g.save();g.translate(cx,cy)
    g.strokeStyle=color(.43);g.lineWidth=hair;g.strokeRect(-89,-89,178,178)
    // Etched traces under the core, five vertical clock lanes and an edge sweep.
    g.beginPath()
    for(let i=-80;i<=80;i+=10){
     g.moveTo(i,-88);g.lineTo(i,88);g.moveTo(-88,i);g.lineTo(88,i)
    }
    g.strokeStyle=color(.05);g.lineWidth=.7*hair;g.stroke()
    const column=n=>-32+n*25
    for(let i=0;i<5;i++){
     const x=column(i)
     line(x,-78,x,78,color(.17+.13*edge),hair*.8)
     line(x,-81,x,-77,color(.66,ice),hair)
    }
    const scan=-89+178*phase
    const curtain=g.createLinearGradient(scan-38,0,scan,0)
    curtain.addColorStop(0,color(0,ice));curtain.addColorStop(1,color(.078,ice))
    g.fillStyle=curtain;g.fillRect(Math.max(-89,scan-38),-88,Math.min(38,scan+89),176)
    line(scan,-88,scan,88,color(.21,ice),hair*.8)
    g.font=Math.max(13,9.4*hair)+'px Consolas,monospace'
    g.textBaseline='middle'
    // At beat N the instruction issued at N-j occupies stage j. Its column
    // follows it down the chip until WB frees the slot for the next IF.
    for(let j=0;j<5;j++){
     const y=(j-2)*32,slot=(tick+5-j)%5,x=column(slot)
     const u=clamp((phase-j*.025)/.80),run=u*u*(3-2*u)
     const head=x-7+15*run
     const power=.59+.41*Math.sin(Math.PI*u)
     g.fillStyle=color(.79+.21*edge,j===tick%5?ice:ink)
     g.fillText(labels[j],-80,y)
     line(-39,y,78,y,color(.31),hair)
     for(let n=0;n<5;n++){
      const X=column(n)
      g.fillStyle=color(n===slot?.94:.39,n===slot?ice:ink)
      g.fillRect(X-1.9,y-1.9,3.8,3.8)
     }
     if(j&&phase<.34){
      const v=phase/.34
      streak(x,y-32,x,y-32+32*v,0,.78*(1-v),1.2)
      dot(x,y-32+32*v,1.6,.86*(1-v))
     }
     const arrival=(u-.46)/.54
     if(arrival>0&&arrival<1)ring(x,y,3+5*arrival,.71*(1-arrival))
     const tail=Math.max(-39,head-23)
     streak(tail,y,head,y,0,power,1.6)
     bloom(x,y,13,.24)
     spark(head,y,12+focus*2,power)
    }
    if(focus>.01){
     // EX to ID, against the downward flow of the clock lanes.
     const u=clock*1.7%1,v=1-u
     const x=18*v**3+3*80*v*v*u+3*80*v*u*u-7*u**3
     const y=-3*5*v*v*u-3*28*v*u*u-32*u**3
     g.beginPath();g.moveTo(18,0);g.bezierCurveTo(80,-5,80,-28,-7,-32)
     g.strokeStyle=color(.78*focus,ice);g.lineWidth=hair;g.stroke()
     spark(x,y,13,focus)
     for(const [X,Y,p] of [[18,0,u],[-7,-32,1-u]]){
      ring(X,Y,3.6+6*p,focus*clamp(1-p*2.4))
      dot(X,Y,2.5,.88*focus)
     }
    }
    g.restore()
    return
   }
   function arc(r,start,len,a,width=1,c=ink){
    g.beginPath();g.arc(0,0,r,start,start+len);g.strokeStyle=color(a,c);g.lineWidth=width;g.stroke()
   }
   if(world){
    if(!scale)return
    const {R,grid,hubs,routes}=world
    const turn=.24+t*.12,c=Math.cos(turn),s=Math.sin(turn),cp=Math.cos(.33),sp=Math.sin(.33)
    g.rotate(-.29)
    function project([x,y,z]){
     const depth=z*c-x*s
     return [x*c+z*s,y*cp+depth*sp,depth*cp-y*sp]
    }
    function stroke(points,near,far,c=ink){
     const front=new Path2D(),back=new Path2D()
     let prev,px,py
     for(const point of points){
      const [x,y,z]=project(point),path=z>=0?front:back
      if(path!==prev)path.moveTo(px??x,py??y)
      path.lineTo(x,y)
      prev=path;px=x;py=y
     }
     g.lineWidth=1/scale
     g.strokeStyle=color(far,c);g.stroke(back)
     g.strokeStyle=color(near,c);g.stroke(front)
    }
    for(const curve of grid)stroke(curve,.29,.075)
    arc(R,0,tau,.63,1/scale)
    function dot(x,y,r,a,fill=false){
     g.beginPath();g.arc(x,y,r,0,tau)
     if(fill){g.fillStyle=color(a,ice);g.fill()}
     else{g.strokeStyle=color(a,ice);g.lineWidth=1/scale;g.stroke()}
    }
    const visible=z=>.14+.86*clamp(.5+z/60)
    for(const {points,offset,extra} of routes){
     const light=extra?focus:.8+.2*focus
     if(light<.01)continue
     stroke(points,.44*light,.06*light,ice)
     const u=(t*.91+offset)%1.44
     if(u<1){
      const at=f=>{
       const v=f*64,i=Math.floor(v),a=points[i],b=points[i+1]
       return project(a.map((x,j)=>x+(b[j]-x)*(v-i)))
      }
      const [x,y,z]=at(u),strength=visible(z)*light
      const start=Math.max(0,u-.32),[X,Y]=at(start)
      const tail=g.createLinearGradient(X,Y,x,y)
      tail.addColorStop(0,color(0,ice));tail.addColorStop(1,color(strength,ice))
      g.beginPath();g.moveTo(X,Y)
      for(let i=Math.ceil(start*64);i<u*64;i++)g.lineTo(...project(points[i]).slice(0,2))
      g.lineTo(x,y);g.lineWidth=1.5/scale;g.strokeStyle=tail;g.stroke()
      bloom(x,y,16,.68*strength);dot(x,y,2.7,strength,true)
     }else{
      const [x,y,z]=project(points[64]),v=(u-1)/.44,a=light*visible(z)*(1-v)
      bloom(x,y,23,a*.65);dot(x,y,5+18*Math.sqrt(v),a)
     }
    }
    for(const hub of hubs){
     const [x,y,z]=project(hub),a=visible(z)
     bloom(x,y,15,a*.4);dot(x,y,5,a*.8);dot(x,y,2.5,a,true)
    }
    return
   }
   // Signed distance, recoil and scheduler handoff share a single IRQ clock.
   const period=3.25,clock=motion.matches?period+.105:seconds+period-.53
   const count=Math.floor(clock/period),age=clock-count*period
   const kick=Math.exp(-age*5.4)*Math.sin(age*14),flash=Math.exp(-age*6.4)
   const comet=(age>period/2?age-period:age)*296
   const angle=clock*.115,quarter=tau/4
   function ticks(index,rotation){
    g.save();g.rotate(rotation)
    dials[index].forEach((path,i)=>{
     g.strokeStyle=color([.17,.30,.47,.91][i]);g.lineWidth=(i===3?1.4:.83)*hair;g.stroke(path)
    })
    g.restore()
   }
   g.save()
   g.translate(2*dx,2*dy)
   ring(0,0,123,.33,ink,.8);ring(0,0,108,.27,ink,.8)
   ticks(0,clock*.035+.15*kick)
   for(let i=0;i<4;i++){
    const a=i*quarter
    arc(123,a-.019,.038,.92,1.9*hair)
    if(focus>.01){
     g.save();g.rotate(a)
     line(116,0,136,0,color(.57*focus),hair)
     line(131,-4,131,4,color(.55*focus),hair)
     dot(131,0,1.6,.9*focus);g.restore()
    }
   }
   if(focus>.01){
    g.font=Math.max(11,8.7*hair)+'px Consolas,monospace';g.textBaseline='middle'
    g.fillStyle=color(.61*focus)
    g.fillText('R3',106,-88)
    line(99,-79,104,-84,color(.51*focus),hair)
   }
   g.restore()

   g.save()
   g.translate(4.5*dx,4.5*dy)
   for(const r of [88,72,52])ring(0,0,r,r===88?.61:.27,ink,.83)
   ticks(1,-clock*.072-.24*kick);ticks(2,clock*.095+.21*kick)
   for(let i=0;i<4;i++){
    const a=angle+i*quarter-.18*kick
    const active=i===count%4,previous=i===(count+3)%4
    const strength=active?1:previous?clamp(1-age/.53)**2:0
    arc(98,a,1.33,.36,.85*hair)
    arc(98,a,.25,.90,1.45*hair)
    if(strength){
     arc(98,a,1.33,(.13+.15*flash)*strength,8,ice)
     arc(98,a,1.33,.94*strength,1.65*hair,ice)
     const end=a+1.33,x=98*Math.cos(end),y=98*Math.sin(end)
     bloom(x,y,14,.5*strength);dot(x,y,2.1,strength,silver)
    }
    arc(53,-a,.82,.79,1.24*hair)
   }
   g.restore()

   g.save()
   g.translate(7*dx,7*dy)
   for(const r of [48,32,21])ring(0,0,r,.31,ink,.82)
   ticks(3,-clock*.17-.36*kick)
   if(focus>.01){
    g.save()
    g.rotate(clock*1.45);g.setLineDash([2.8,3.4])
    ring(0,0,26,.83*focus,ice,1.18);g.restore()
    g.textAlign='right'
    g.fillStyle=color(.67*focus);g.fillText('R0',-111,88)
    line(-105,84,-27,21,color(.31*focus),hair*.8)
    dot(-27,21,1.7,.88*focus)
   }
   // A symmetric anamorphic flare remains centred on the moving kernel.
   function flare(radius,width,a){
    const grad=g.createLinearGradient(-radius,0,radius,0)
    for(const [u,p] of [[0,0],[.4,.46],[.5,1],[.6,.46],[1,0]])grad.addColorStop(u,color(a*p,ice))
    line(-radius,0,radius,0,grad,width*hair)
   }
   flare(229,1,.87);flare(168,5,.04+.065*focus)
   bloom(0,0,42,.19+focus*.065);ring(0,0,13,.83,ink)
   if(comet> -229&&comet<320){
    const power=clamp((comet+229)/48)*clamp((320-comet)/100)
    const end=Math.min(comet,229),tail=Math.max(-229,comet-125)
    const a=power*(1-(comet-end)/125)
    streak(tail,0,end,0,0,a*.13,5)
    streak(tail,0,end,0,0,a,1.75)
    if(comet<=229)spark(comet,0,16,clamp((229-comet)/35)*power)
   }
   for(const lag of [0,.075]){
    const u=(age-lag)/.78
    if(u>=0&&u<1)ring(0,0,9+79*Math.sqrt(u),.86*(1-u)**2)
   }
   if(age<1){
    flare(181,1.9,flash);flare(109,6,flash*.26)
    g.save();g.rotate(quarter);flare(86,1.2,flash);g.restore()
    bloom(0,0,55,flash*.63)
   }
   dot(0,0,5.1,1);spark(0,0,13+flash*12,.78+.22*flash)
   g.restore()
  }
  return {render,resize}
 }
 function enter(app,search){
  stop()
  const controller=new AbortController(),opts={signal:controller.signal}
  const walls=Array.from(app.querySelectorAll('.wall'),(el,i)=>{
   const canvas=el.querySelector('canvas')
   const state={el,...artwork(canvas,i),boost:i===3 ? .36 : .25,t:0,f:0,x:0,y:0,px:0,py:0,tx:0,ty:0}
   function track(e){
    const r=el.getBoundingClientRect()
    state.x=e.clientX-r.left;state.y=e.clientY-r.top
    if(i===3||motion.matches)return
    const b=canvas.getBoundingClientRect()
    if(!b.width||!b.height)return
    state.tx=2*clamp((e.clientX-b.left)/b.width)-1
    state.ty=2*clamp((e.clientY-b.top)/b.height)-1
   }
   const release=()=>{state.tx=state.ty=0}
   el.addEventListener('pointerenter',track,opts)
   el.addEventListener('pointermove',track,opts)
   el.addEventListener('pointerleave',release,opts)
   el.addEventListener('pointercancel',release,opts)
   return state
  })
  let frame,last=0
  function draw(now){
   const dt=Math.min(.05,(now-last)/1000)
   last=now
   for(const s of walls){
    const active=s.el.matches(':hover,:focus-within')
    s.f+=(Number(active)-s.f)*(1-Math.exp(-dt*7))
    if(!motion.matches)s.t+=dt*(.54+s.f*s.boost)
    for(const axis of ['x','y']){
     const key='current'+axis
     if(s[key]===s[axis])continue
     const delta=s[axis]-(s[key]??0)
     s[key]=Math.abs(delta)<.05?s[axis]:(s[key]??0)+delta*.25
     s.el.style.setProperty('--'+axis,s[key]+'px')
    }
    const ease=1-Math.exp(-dt*11)
    if(motion.matches&&s!==walls[3]){
     s.px=s.py=s.tx=s.ty=s.f=0
    }else{
     s.px+=(s.tx-s.px)*ease
     s.py+=(s.ty-s.py)*ease
    }
    s.render(s.t,s.f,s.px,s.py)
   }
   if(!motion.matches&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  refresh=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
  const ro=new ResizeObserver(()=>{walls.forEach(s=>s.resize());refresh()})
  walls.forEach(s=>ro.observe(s.el.querySelector('canvas')))
  document.addEventListener('visibilitychange',refresh,opts)
  motion.addEventListener('change',refresh,opts)
  app.querySelector('.stats button').onclick=search
  stop=()=>{controller.abort();ro.disconnect();cancelAnimationFrame(frame);refresh=stop=()=>{}}
  refresh()
 }
 function celebrate(box){
  if(motion.matches)return
  const el=document.createElement('div'),r=box.getBoundingClientRect()
  el.className='acPulse';el.style.left=(r.left+r.width/2)+'px';el.style.top=Math.min(innerHeight-70,r.top+28)+'px'
  document.body.append(el)
  for(let n=0;n<26;n++){
   const particle=document.createElement('i'),a=n*2.4,d=42+Math.random()*92
   el.append(particle)
   particle.animate([{opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) scale(.18)`,opacity:0}],{duration:680+Math.random()*360,easing:'cubic-bezier(.16,.78,.32,1)',fill:'forwards'})
  }
  setTimeout(()=>el.remove(),1100)
 }

 function train(cv){
  stop()
  const g=cv.getContext('2d'),ctrl=new AbortController(),opts={signal:ctrl.signal}
  let visible=false,frame,prev=0,t=0,x=.5,y=.5,u=.5,v=.5
  function draw(ms){
   if(!visible||document.hidden)return
   const dt=Math.min((ms-prev)/1000,.05);prev=ms
   if(!motion.matches)t+=dt
   const w=cv.clientWidth,h=cv.clientHeight,d=devicePixelRatio
   if(!w||!h)return
   if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
   g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
   const day=document.body.classList.contains('nLight'),ink=day?'27,45,55':'218,230,242',ice=day?'0,103,123':'156,237,255'
   const col=(a,c=ink)=>'rgba('+c+','+a+')'
   u+=(x-u)*.09;v+=(y-v)*.09
   const X=w*u,Y=h*v,r=w*.35
   const glow=g.createRadialGradient(X,Y,0,X,Y,r);glow.addColorStop(0,col(.085,ice));glow.addColorStop(1,col(0,ice));g.fillStyle=glow;g.fillRect(0,0,w,h)
   g.translate((u-.5)*9,(v-.5)*8)
   const gap=(w-96)/4,H=h*.67
   const line=(x,y,a,b,c)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.stroke()}
   const pos=p=>{const i=Math.floor(p),f=p-i;return 48+gap*(i+1-(1+6*f)*Math.exp(-7*f)+7*Math.exp(-7)*f)}
   const time=motion.matches?2:t*.68
   const cursor=p=>pos(4-Math.abs(4-((p+8)%8)))
   const head=cursor(time)
   line(26,H,w-26,H,col(.36))
   for(let i=0;i<=100;i++){
    const a=48+gap*i/25,bright=Math.exp(-((a-head)**2)/2200)
    line(a,H+5,a,H+(i%5?9:14),col(.2+.5*bright))
    const height=(.16+.79*(i%25)/25)*h*.4*(.76+.21*Math.sin(i*13+t*2)+.12*bright)
    line(a,H-14,a,H-14-height,col(.15+.58*bright,bright>.4?ice:ink))
   }
   g.font='12px Consolas,monospace';g.textAlign='center'
   ;['O(1)','O(log n)','O(n)','O(n log n)','DP / Graph'].forEach((s,i)=>{
    const a=48+gap*i,b=Math.exp(-((a-head)**2)/1100)
    g.fillStyle=col(.65+.35*b,b>.4?ice:ink);g.fillText(s,a,H+34)
    g.beginPath();g.arc(a,H,3+b*3,0,2*Math.PI);g.strokeStyle=col(.6+b*.4,ice);g.stroke()
   })
   for(let i=40;i>=0;i--){let a=cursor(time-i*.008);line(a,H,cursor(time-(i+1)*.008),H,col(1-i/41,ice))}
   g.shadowBlur=14;g.shadowColor=col(1,ice);g.fillStyle=col(1,ice);g.fillRect(head-2,H-2,5,5);g.shadowBlur=0
   if(!motion.matches)frame=requestAnimationFrame(draw)
  }
  refresh=()=>{cancelAnimationFrame(frame);if(visible)frame=requestAnimationFrame(draw)}
  const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()})
  const ro=new ResizeObserver(refresh);io.observe(cv);ro.observe(cv)
  cv.onpointermove=e=>{x=e.offsetX/cv.clientWidth;y=e.offsetY/cv.clientHeight}
  cv.onpointerleave=()=>{x=y=.5}
  document.addEventListener('visibilitychange',refresh,opts);motion.addEventListener('change',refresh,opts)
  stop=()=>{ctrl.abort();io.disconnect();ro.disconnect();cancelAnimationFrame(frame);refresh=stop=()=>{}}
 }
 return {enter,train,stop:()=>stop(),celebrate}
})()
