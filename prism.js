(()=>{
 const mark=document.querySelector('header .logo.prism')
 if(!mark||!mark.animate)return
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const pieces=[...mark.querySelectorAll('.prPiece')]
 const comet=mark.querySelector('.prComet'),tail=comet.querySelector('path')
 const bloom=mark.querySelector('.prBloom'),glint=mark.querySelector('.prSweep')
 const ease='cubic-bezier(.22,1,.36,1)'
 const effects=new Map()
 let hover=mark.matches(':hover')&&matchMedia('(hover:hover)').matches
 let open=false,timer

 // Only replace the transient effect on this node. The CSS clocks keep their phase.
 function play(node,frames,duration,hold=false,delay=0){
  effects.get(node)?.cancel()
  const anim=node.animate(frames,{duration,delay,fill:hold?'forwards':'none'})
  effects.set(node,anim)
  anim.onfinish=()=>{
   if(!hold&&effects.get(node)===anim)effects.delete(node)
  }
 }
 function sweep(landing=false){
  if(effects.get(glint)?.playState==='running')return
  // On release the blade crosses the center at 46 + 440 / 2 ms, at the overshoot.
  play(glint,[
   {opacity:0,transform:'translateX(-15px)'},
   {opacity:.72,transform:'translateX(-3px)',offset:.39},
   {opacity:.6,transform:'translateX(4px)',offset:.61},
   {opacity:0,transform:'translateX(15px)'}
  ],landing?440:630,false,landing?46:0)
 }
 function schedule(){
  clearTimeout(timer)
  if(!document.hidden&&!motion.matches&&!open){
   timer=setTimeout(()=>{sweep();schedule()},6500)
  }
 }
 function sprint(){
  // Individual rotate composes with the 7.5 s CSS transform, even mid-orbit.
  if(effects.get(comet)?.playState==='running')return
  play(comet,[
   {rotate:'0deg',opacity:.84,easing:'cubic-bezier(.28,0,.28,1)'},
   {opacity:1,offset:.26},
   {opacity:1,offset:.58},
   {rotate:'360deg',opacity:.84}
  ],560)
  play(tail,[
   {strokeDashoffset:'-32',strokeWidth:1.5,easing:ease},
   {strokeDashoffset:'0',strokeWidth:2,offset:.24},
   {strokeDashoffset:'0',strokeWidth:2,offset:.55},
   {strokeDashoffset:'-32',strokeWidth:1.5}
  ],560)
 }
 function light(peak,at,duration){
  const style=getComputedStyle(bloom)
  play(bloom,[
   {opacity:style.opacity,transform:style.transform,easing:ease},
   {opacity:peak,transform:'scale(1)',offset:at,easing:'ease-out'},
   {opacity:open ? .52 : 0,transform:open ? 'scale(.76)' : 'scale(1.14)'}
  ],duration,open)
 }
 function sync(){
  if(document.hidden||motion.matches)return
  const active=hover||mark.matches(':focus-visible')
  if(active===open)return
  open=active
  schedule()
  const start=getComputedStyle(pieces[0]).transform
  for(const part of pieces){
   if(open){
    play(part,[{transform:start,easing:ease},{transform:'translateY(-3.1px) rotate(-8deg)'}],410,true)
   }else{
    // The neutral last keyframe blends back into the live breathing transform.
    play(part,[
     {transform:start,easing:'cubic-bezier(.28,.07,.2,1)'},
     {transform:'translateY(-.16px) rotate(1.2deg)',offset:.56,easing:'ease-in-out'},
     {offset:1}
    ],470)
   }
  }
  if(open){
   const sweepAnim=effects.get(glint)
   if(sweepAnim&&sweepAnim.currentTime<sweepAnim.effect.getTiming().delay)sweepAnim.cancel()
   sprint()
   light(.8,.38,500)
  }else{
   light(.66,.41,610)
   sweep(true)
  }
 }
 mark.addEventListener('pointerenter',e=>{
  if(e.pointerType!=='touch'){hover=true;sync()}
 })
 const leave=()=>{hover=false;sync()}
 mark.addEventListener('pointerleave',leave)
 mark.addEventListener('pointercancel',leave)
 mark.addEventListener('focus',sync)
 mark.addEventListener('blur',sync)
 mark.addEventListener('click',()=>{
  if(!motion.matches&&!document.hidden)light(1,.24,345)
 })

 function visibility(){
  for(const a of mark.getAnimations({subtree:true})){
   if(document.hidden&&a.playState==='running')a.pause()
   else if(!document.hidden&&a.playState==='paused')a.play()
  }
  sync()
  schedule()
 }
 document.addEventListener('visibilitychange',visibility)
 motion.addEventListener('change',()=>{
  for(const a of effects.values())a.cancel()
  effects.clear()
  open=false
  visibility()
 })
 visibility()
})()
