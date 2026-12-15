// Local to this batch. The reader owns the animation clock and reduced motion.
const button=(key,text,alert=false)=>`<button data-do="${key}" class="${alert?'nFault':''}" aria-pressed="false">${text}</button>`
const select=(key,title,items)=>`<label>${title}<select data-field="${key}">${items.map((x,i)=>`<option value="${i}">${x}</option>`).join('')}</select></label>`
const range=(key,title,max,v)=>`<label>${title}<input type="range" min="0" max="${max}" value="${v}" data-field="${key}"><input aria-label="${title}数值" data-num="${key}" type="number" min="0" max="${max}" value="${v}"></label>`

function install(name,html,build){
 function factory(root,kit){
  const {C,label,rect,path,ripple}=kit
  const canvas=root.querySelector('canvas')
  function beam(x,y,X,Y,c,u,arc=0){
   path(x,y,X,Y,c,u,arc)
   ripple(X,Y,c,(u-.93)*2.3)
  }
  function foot(text,c=C){
   rect(20,380,760,44,'#0c1d31')
   label(text,400,402,c,17)
  }
  const spec=build({...kit,beam,foot},root)
  const fields=[...root.querySelectorAll('[data-field]')],buttons=[...root.querySelectorAll('[data-do]')]
  const span=spec.span
  let opts,frames,clock,seek
  function sync(){
   for(const el of fields){
    const key=el.dataset.field
    el.value=opts[key]
    const matching=root.querySelector('[data-num="'+key+'"]')
    if(matching)matching.value=opts[key]
   }
   for(const el of buttons)el.setAttribute('aria-pressed',String(!!opts[el.dataset.do]))
  }
  function reset(){opts={...spec.defaults};frames=[spec.initial()];sync()}
  function index(t){return Math.min(frames.length-1,Math.max(0,Math.ceil(t/span-1e-6)))}
  // If the playhead was rewound, fork from the selected access. A whole
  // trace replaces the timeline; one action only appends a new snapshot.
  function apply(key,value){
   const i=index(clock())
   if(value!==undefined)opts[key]=value
   const next=spec.event(frames[i],key,opts,value)
   if(!next)return
   const replay=Array.isArray(next)
   frames=replay?next.slice():[...frames.slice(0,i+1),next]
   sync()
   seek(replay?0:i*span,frames.length>1)
  }
  function bind(cue,get){
   seek=cue;clock=get
   for(const el of fields){
    const key=el.dataset.field
    el.oninput=()=>apply(key,+el.value)
    const num=root.querySelector('[data-num="'+key+'"]')
    if(num){
     num.oninput=()=>{if(num.value!==''&&num.validity.valid)apply(key,+num.value)}
     num.onchange=()=>apply(key,Math.max(+num.min,Math.min(+num.max,Math.trunc(+num.value))))
    }
   }
   for(const b of buttons)b.onclick=()=>apply(b.dataset.do)
   spec.bindAction?.(apply)
  }
  function draw(t,lab,less){
   const j=index(t),u=j?kit.clamp((t-(j-1)*span)/span):0
   const msg=spec.render(t,lab,opts,frames[j],u,frames[Math.max(0,j-1)],less)
   if(lab)canvas.setAttribute('aria-label',msg)
   return msg
  }
  reset()
  return {draw,reset,bind,take:reset,start:()=>0,
   duration:()=>span*Math.max(1,frames.length-1),
   marks:()=>frames.map((_,i)=>i*span)}
 }
 factory.controls=()=>html
 NightLab.register(name,factory)
}

// A byte address always enters as an unsigned Number. Division also handles
// the zero-width Index/Offset cases without JavaScript's shift-by-32 wrap.
{
 const capacity = [8,16,32,64,256,4096,16384,32768,65536]
 const sizes = [1,2,4,8,16,32,64]
 const requests = [0x14,0x1c,0x34,0x8014,0x30,0x1c]
 const bin = (n,w)=>n.toString(2).padStart(w,'0')
 const fmt = n=>'0x'+n.toString(16).toUpperCase().padStart(8,'0')
 const size = n=>n<1024?n+' B':n/1024+' KiB'
 const ok = '#76edb0'
 const input = '<label>字节地址 <input type="text" aria-label="十六进制字节地址" data-addr maxlength="10" size="11" autocomplete="off" spellcheck="false" value="0x00000014" style="width:9em;color:inherit;background:#102238;border:1px solid #456584;border-radius:8px;padding:.38em"></label>'
 const ui = input+button('read','读取 ↵')+
  [20,28,52,32788,48].map(a=>button('go'+a,'0x'+a.toString(16).toUpperCase())).join('')+
  select('cap','容量',capacity.map(size))+select('block','块长',sizes.map(size))+
  button('demo','重放六次访问')+button('empty','清空缓存')+button('skip','故障 · 跳过 Tag 比较',true)

 function fresh(c=16384,b=16,a=20){
  return {c,b,a,rows:new Map(),count:0,hits:0,op:'ready'}
 }
 function split({a,c,b}){
  const n=c/b,O=Math.log2(b),I=Math.log2(n),T=32-I-O
  return {n,O,I,T,tag:Math.floor(a/c),slot:Math.floor(a/b)%n,off:a%b}
 }
 function read(s,a,bypass=false){
  const {tag,slot}=split({...s,a}),old=s.rows.get(slot)
  const hit=old===tag,wrong=bypass&&old!==undefined&&!hit
  const rows=new Map(s.rows)
  if(!wrong)rows.set(slot,tag)
  return {...s,a,old,rows,hit,wrong,count:s.count+1,hits:s.hits+Number(hit),op:'read'}
 }
 function sequence(seed,list){
  const frames=[seed]
  for(const a of list)frames.push(read(frames.at(-1),a))
  return frames
 }
 const film=sequence(fresh(),requests)
 // Byte contents are illustrative. Addresses, comparisons and fills are exact.
 const byte=a=>((a^(a>>>8)^(a>>>16)^(a>>>24))&255).toString(16).toUpperCase().padStart(2,'0')
 const word=a=>{
  const group=[16,48,32784].indexOf(a-a%16)
  return group<0?'':' · 字 '+String.fromCharCode(97+group*4+Math.floor(a%16/4))
 }
 install('co_tio_splitter',ui,({C,Y,B,M,R,W,rect,glass,label,focus,bg,beam,glow,foot,alarm,spring,shakeAt},root)=>{
  const field=root.querySelector('[data-addr]')
  function show(a){field.value=fmt(a);field.setCustomValidity('')}
  return {
   defaults:{cap:6,block:4},initial(){show(20);return fresh()},span:2.15,
   bindAction(apply){
    field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();apply('read')}}
    field.oninput=()=>field.setCustomValidity('')
   },
   event(s,k,o){
    if(k==='cap'||k==='block'||k==='empty'){
     if(sizes[o.block]>capacity[o.cap]){
      if(k==='cap')o.block=sizes.indexOf(capacity[o.cap])
      else o.cap=capacity.indexOf(sizes[o.block])
     }
     const a=/^(0x)?[0-9a-f]{1,8}$/i.test(field.value.trim())?parseInt(field.value,16):s.a
     show(a)
     return [fresh(capacity[o.cap],sizes[o.block],a)]
    }
    if(k==='demo'){show(20);return sequence(fresh(s.c,s.b),requests)}
    if(k==='skip'){
     // The second address is one whole data capacity away.
     const a=s.a,alias=a>=s.c?a-s.c:a+s.c
     const seed=fresh(s.c,s.b,a),first=read(seed,a)
     show(alias)
     return [seed,first,read(first,alias,true)]
    }
    const str=field.value.trim()
    if(k==='read'&&!/^(0x)?[0-9a-f]{1,8}$/i.test(str)){
     field.setCustomValidity('请输入 1 至 8 位十六进制地址，可带 0x。')
     field.reportValidity()
     return null
    }
    const a=k==='read'?parseInt(str,16):Number(k.slice(2))
    show(a)
    return read(s,a)
   },
   render(t,lab,o,s,u){
    if(!lab){const j=Math.min(5,Math.floor(t/3));u=(t-3*j)/3;s=film[j+1]}
    const {a,c,b,op,old,hit,wrong}=s,{n,O,I,T,tag,slot,off}=split(s)
    const active=op==='read',valid=active&&old!==undefined,base=a-off
    const color=wrong?R:hit?ok:Y
    const value=active&&wrong?old*c+slot*b+off:a
    const before=valid?String(old):'—'
    const revealed=u>=.47,returned=u>=.84
    const status=!active?'就绪':!revealed?'核对中':wrong?'假命中':hit?'HIT':valid?'MISS · 替换':'MISS · 空行'
    bg(105+590*u,193,revealed?color:C)
    label(fmt(a),22,23,W,21,'left')
    label(size(c)+'  /  '+b+' B 每行  /  '+n+' 行',403,23,M,16)
    label(active?'读取 #'+s.count:'空缓存',776,23,C,17,'right')
    const bits=bin(a,32),X=j=>20+j*23.75
    for(let j=0;j<32;j++){
     const hue=j<T?Y:j<T+I?C:B
     rect(X(j)+1,48,21.7,38,hue+'26',4)
     label(bits[j],X(j+.5),67,hue,19)
    }
    const fields=[[0,T,Y],[T,I,C],[T+I,O,B]]
    fields.forEach(([pos,w,h])=>{if(w)rect(X(pos)+1,91,w*23.75-2,3,h,1)})
    const heads=['Tag · '+T+' 位','Index · '+I+' 位','Offset · '+O+' 位']
    const vals=[tag,slot,off],xs=[138,400,662]
    fields.forEach(([pos,w,h],j)=>{
     const x=xs[j],z=active?(u-[.24,0,.59][j])*5:-1
     if(w)beam(X(pos+w/2),95,x,133,h,z,0)
     const y=161+(z>=0?7*(1-spring(z)):0)
     glass(x-115,y-28,230,56,h,.68,11)
     label(heads[j],x,y-10,h,15)
     label(String(vals[j]),x,y+11,W,19)
    })
    if(active){
     beam(400,191,400,218,C,(u-.17)*5,0)
     beam(138,191,248,241,Y,(u-.31)*6,0)
     beam(662,191,563,241,B,(u-.51)*5,0)
    }
    glass(20,213,214,68,C);glass(253,213,292,68,active&&revealed?color:Y)
    glass(564,213,216,68,B)
    label('槽 '+slot+' · 访问前',127,232,C,15)
    label('V='+Number(valid)+'   Tag='+before,127,259,W,16)
    label(active?'V = 1  且  '+before+' = '+tag:'Valid  ∧  Tag 相等',399,231,M,15)
    label(status,399+(wrong?shakeAt(u-.47):0),259,revealed?color:W,18)
    label(!active?'目标块首':wrong&&revealed?'误取旧块':hit&&revealed?'命中块首':'请求块首',672,232,B,15)
    label(fmt(wrong&&revealed?value-off:base),672,257,W,17)
    if(active&&u<.62)focus(u<.29?127:399,247,u<.29?219:297,74,.72,u<.29?C:color)
    const count=Math.min(16,b),start=Math.floor(off/16)*16
    const dx=Math.min(45,712/count),left=400-count*dx/2
    label('块内 +'+start+' … +'+(start+count-1)+'    /    示例字节（十六进制）',400,305,M,14)
    for(let j=0;j<count;j++){
     const k=j+start,x=left+dx*(j+.5),selected=k===off
     const visible=active&&(hit||wrong?u>=.48:u>=.51+.16*j/count)
     const h=selected&&returned?color:B
     rect(x-dx/2+2,326,dx-4,38,h+(selected?'55':'19'),6)
     label(visible?byte(value-off+k):'··',x,345,selected&&returned?W:M,17)
     if(active&&selected){
      beam(671,281,x,325,h,(u-.65)*5.3,-5)
      if(returned)glow(x,346,35,h,.34)
     }
    }
    if(wrong&&revealed)alarm((u-.47)*2)
    const msg=!active?'先选地址或按读取 · 改变容量或块长会清空缓存':
     !revealed?'先用 Index 找到候选行，读取有效位与原标记':
     wrong?'假命中 · 请求 '+fmt(a)+'，却从 '+fmt(value)+' 取值':
     !returned?hit?'标记匹配 · 无须访问下一层':'从 '+fmt(base)+' 开始装入 '+b+' B，更新标记与有效位':
     status+'  /  偏移 '+off+' → 0x'+byte(a)+word(a)+'   ·   累计命中 '+s.hits+'/'+s.count
    foot(msg,active&&revealed?color:C)
    return msg
   }
  }
 })
}

// Two passes over eight aligned words. Indexing scheme changes only the
// placement, never the identity comparison or reference stream.
{
 const mint='#76edb0'
 const bits=(a,n)=>a.toString(2).padStart(n,'0')
 const addr=j=>'0x'+(4096+4*j).toString(16).toUpperCase()
 function pass(high){
  const rows=Array(8).fill(null),history=[{rows:rows.slice(),hits:0}]
  for(let n=0;n<16;n++){
   const j=n%8,a=4096+4*j
   const slot=high?a>>>29:(a>>>2)&7
   const tag=high?(a>>>2)&0x7ffffff:a>>>5
   const old=rows[slot],hit=old?.tag===tag
   rows[slot]={tag,j}
   history.push({j,slot,tag,hit,old,rows:rows.slice(),hits:history[n].hits+Number(hit)})
  }
  return history
 }
 const tracks=[pass(false),pass(true)]
 const run=Array.from({length:17},(_,n)=>({n}))
 const scenes=[0,2,5,8,10,14,16]
 const pct=(h,n)=>n?(h/n*100).toFixed(0)+'%':'—'
 install('co_index_placement',
  button('mid','标准 · 中间位 Index')+button('next','读下一字')+
  button('both','双轨跑两轮')+button('high','故障 · 把最高位当 Index',true),
  ({C,Y,R,M,W,B,bg,beam,glass,rect,foot,label,focus,glow,spring,alarm,shakeAt,ring})=>{
   const defaults={mid:true,high:false,both:false}
   return {defaults,span:1.04,initial:()=>run[0],
    event(s,k,o){
     if(k==='next')return s.n===16?[run[0],run[1]]:run[s.n+1]
     for(const mode of ['mid','high','both'])o[mode]=k===mode
     return run
    },
    render(t,lab,o,s,u){
     let n=s.n
     if(!lab){
      const i=Math.min(5,Math.floor(t/3))
      const pos=scenes[i]+(scenes[i+1]-scenes[i])*(t/3-i)
      n=Math.min(16,1+Math.floor(pos));u=pos-n+1
     }
     const j=n?(n-1)%8:0,x0=79+j*75,turn=n<=8?1:2
     const done=u>=.63,shown=n?done?n:n-1:0
     const hi=lab&&o.high,warning=hi&&n>1&&done
     bg(x0,warning?300:145,warning?R:C)
     label('32 B  /  8 行 × 4 B',22,22,M,16,'left')
     label(n?'第 '+turn+' 轮    '+addr(j)+'    读 a['+j+']':'两种布局 · 同一组数组地址',405,22,W,18)
     label('读取 '+n+'/16',776,22,Y,16,'right')
     for(let h=0;h<8;h++){
      const x=79+h*75,sel=n&&h===j
      rect(x-34,44,68,49,sel?C+'46':'#152b40',7)
      label('a['+h+']',x,58,sel?W:M,15)
      label(addr(h).slice(2),x,79,sel?C:M,13)
     }
     label('字地址',700,58,M,14);label('十六进制',700,79,M,14)
     for(let z=0;z<2;z++){
      const y=165+135*z,track=tracks[z],cur=track[n],current=track[shown]
      const selected=!lab||o.both||(z?hi:o.mid)
      const conflict=z&&n>1
      const hue=!z?C:conflict?R:Y,ink=selected?hue:M
      const chosen=cur.slot??0,x=79+75*chosen
      glass(17,y-60,766,125,ink,selected ? .77 : .3)
      label(z?'高位 [31:29]':'标准 [4:2]',36,y-39,ink,16,'left')
      label(n?'Index '+bits(chosen,3)+'   →   槽 '+chosen:'等待访问',305,y-39,W,16)
      label(n?'Tag '+cur.tag:'每行 1 字',537,y-39,M,15)
      if(n&&selected){
       // Keep the high-index packet outside the upper row of slots.
       if(z){
        beam(x0,93,26,105,hue,u*5,0)
        beam(26,105,26,y,hue,(u-.19)*4.6,0)
        beam(26,y,x-31,y,hue,(u-.4)*4.5,0)
       }else beam(x0,93,x,y-21,hue,u*1.65,0)
      }
      for(let h=0;h<8;h++){
       const X=79+75*h,a=current.rows[h],sel=n&&chosen===h
       const c=sel?ink:a?B:M,dy=sel&&done?9*(1-spring((u-.63)*4)):0
       rect(X-32,y-20,64,40,c+(sel?'49':'1b'),6)
       label(a?'a['+a.j+']':'·',X+(conflict&&sel?shakeAt(u-.63):0),y+dy,a?W:M,16)
       if(sel&&selected)focus(X,y,69,46,.62*Math.sin(u*Math.PI),ink)
      }
      const result=!n?'就绪':!done?'比较中':cur.hit?'命中':cur.old?'替换 a['+cur.old.j+']':'空行缺失'
      label(result,40,y+42,cur.hit?mint:ink,16,'left')
      const steps=Math.max(0,shown-(turn-1)*8)
      label('本轮 '+pct(turn===1?0:current.hits,steps)+'    累计 '+current.hits+'/'+shown+'  '+pct(current.hits,shown),589,y+42,W,15,'right')
      const filled=current.rows.filter(Boolean).length
      ring(701,y-3,30,ink,3,filled/8)
      label(filled+'/8',701,y-3,ink,16)
      if(conflict&&done&&selected)glow(x,y,58,R,.25)
     }
     if(warning)alarm((u-.63)*2.7)
     const msg=!n?'选择布局自动跑两轮，也可以逐字读取':
      turn===1?'首轮每字独占一块 · 两边都是首次访问，高位布局只用槽 0':
      '第二轮 · 中间位保住 8 块，高位布局不断替换槽 0'
     foot(msg,warning?R:C)
     return msg+'。'+(n?'a['+j+'] 的标准索引为 '+j+'，高位索引为 0。':'')
    }}
  })
}

// Lecture 28. All state, including the counterfactual cache, is replayable.
{
 const mint='#65efb5'
 const addressTrace=[0,16,0,4,8,12,16,0,4,4,5,6,7,4,28,4,28,4,28,4]
 const policies=['非写分配','写分配']
 install('co_write_policy',
  button('read','Read A')+button('write','Write A · 新值 +1')+button('evict','强制换出')+
  select('wt','写穿透遇 Miss',policies)+select('wb','写回遇 Miss',policies)+
  button('drop','故障 · 踢掉脏块却漏写回',true),
  ({C,Y,M,W,R,bg,beam,glass,rect,label,focus,spring,foot,alarm,glow,shakeAt})=>{
   const lane=alloc=>({cache:null,mem:10,dirty:false,writes:0,loads:0,streak:0,alloc,op:'idle'})
   const initial=()=>({lanes:[lane(0),lane(1)],expected:10,op:'idle'})
   const names={idle:'就绪',read:'Read A',write:'Write A',evict:'强制换出',drop:'故障换出',policy:'写缺失策略已更新'}
   const meaning={idle:'块无效',hit:'读命中',fill:'读缺失 · 调入',alloc:'写缺失 · 调入再改',bypass:'写缺失 · 旁路直写',
    update:'写命中 · 下传',defer:'写命中 · 留在行内',flush:'换出 · 先写回',clean:'清洁 · 直接换出',
    empty:'无驻留块',lost:'丢弃脏块',policy:'仅影响后续写缺失'}
   const defaults={wt:0,wb:1}
   function step(prev,op,o){
    const expected=prev.expected+Number(op==='write')
    const lanes=prev.lanes.map((before,j)=>{
     const s={...before,alloc:j?o.wb:o.wt,op:'policy'}
     const hit=s.cache!==null
     function send(v){s.mem=v;s.writes++}
     if(op==='read'){
      s.op=hit?'hit':'fill'
      if(!hit){s.loads++;s.cache=s.mem}
     }else if(op==='write'){
      if(!hit&&!s.alloc){
       s.op='bypass';send(expected)
      }else{
       if(!hit)s.loads++
       s.op=!hit?'alloc':j?'defer':'update'
       s.cache=expected;s.dirty=!!j
       if(!j)send(expected)
      }
     }else if(op==='evict'||op==='drop'){
      s.op=!hit?'empty':!s.dirty?'clean':op==='drop'?'lost':'flush'
      if(s.op==='flush')send(s.cache)
      s.cache=null;s.dirty=false
     }
     s.streak=s.writes>before.writes?before.streak+1:0
     return s
    })
    return {lanes,op,expected}
   }
   const movie=[initial()]
   for(const k of ['read','write','write','write','evict','read'])movie.push(step(movie.at(-1),k,defaults))
   return {defaults,initial,span:1.65,event(s,k,o){
    if(k==='drop'&&!s.lanes[1].dirty){
     // Show the preparatory operations, including a read for no-write-allocate.
     const clip=[s]
     if(s.lanes[1].cache===null)clip.push(step(s,'read',o))
     clip.push(step(clip.at(-1),'write',o))
     clip.push(step(clip.at(-1),'drop',o))
     return clip
    }
    return step(s,k==='wt'||k==='wb'?'policy':k,o)
   },render(t,lab,o,s,u,prev){
    if(!lab){
     const i=Math.min(5,Math.floor(t/3))
     prev=movie[i];s=movie[i+1];u=t/3-i
    }
    const lost=(s.lanes[1].cache??s.lanes[1].mem)!==s.expected
    const warn=lost&&u>=.58
    bg(warn?606:205,194,warn?R:C)
    label('A  /  0x00',28,28,M,17,'left')
    label(names[s.op]+(s.op==='write'?'  ←  '+s.expected:''),400,28,W,21)
    label('期望值  '+s.expected,770,28,Y,17,'right')
    s.lanes.forEach((next,j)=>{
     const x=18+j*390,old=prev.lanes[j],c=j?Y:C,wrong=j&&warn
     const torn=next.op==='lost',write=next.writes>old.writes,fetch=next.loads>old.loads
     const busy=next.streak>=2,store=next.op==='flush',skip=next.op==='bypass'
     const latch=store ? .88 : torn ? .58 : fetch ? .41 : .32
     const line=u<latch?old:next,mem=u<.76?old:next
     const col=wrong?R:line.dirty?Y:c
     glass(x,53,374,309,wrong?R:c,.65)
     label(j?'写回  WB':'写穿透  WT',x+24,79,c,19,'left')
     label(policies[next.alloc],x+350,79,M,16,'right')
     rect(x+18,100,338,1,'#354759',0)
     label(meaning[next.op],x+187,124,wrong?R:W,17)
     const ax=x+82,bx=x+292,y=197,dy=10*(1-spring((u-latch)*4))
     glass(ax-62,y-41,124,82,col,.84)
     glass(bx-62,y-41,124,82,wrong?R:mint,.55)
     label('缓存 · A',ax,y-19,M,15);label('主存 · A',bx,y-19,M,15)
     label(String(line.cache??'—'),ax+(torn?shakeAt(u-.58):0),y+13+(u>=latch?dy:0),col,27)
     label(String(mem.mem),bx,y+13,wrong?R:mint,27)
     if(fetch)beam(bx-62,y-10,ax+62,y-10,C,u*2.5,-8)
     if(write){
      const ink=busy?R:store?Y:C
      beam(ax+62,y+9,bx-62,y+9,ink,(u-(skip||store ? .1 : .41))/(skip||store ? .66 : .35),6)
      if(busy){glow(x+187,y,56,R,.35);label('忙',x+187,y-14,R,15)}
     }else if(torn){
      beam(ax+62,y,x+177,y,R,(u-.2)*3,0);label('×',x+187,y,R,32)
     }else if(!fetch){
      label(line.dirty?'暂存':'—',x+187,y,line.dirty?Y:M,15)
     }
     if(s.op==='write'&&!skip)beam(ax,133,ax,157,c,(u-(fetch ? .41 : 0))*3.5,0)
     if(next.op==='hit')beam(ax,157,ax,133,c,u*2,0)
     label('V = '+Number(line.cache!==null),x+81,262,M,16)
     label('Dirty = '+Number(line.dirty),x+257,262,line.dirty?Y:M,17)
     label('读块 '+line.loads+' 次   /   主存写 '+mem.writes+' 次',x+187,303,W,17)
     const status=wrong?'最新值丢失':busy?'连续下传 × '+next.streak+' · 总线压力':line.dirty?'仅缓存拥有最新值':store&&u<.76?'等待写回':'主存值 '+mem.mem
     label(status,x+187,337,wrong||busy?R:line.dirty?Y:mint,15)
     if((j&&store)||(!j&&write))focus(bx,y,130,88,Math.sin(Math.PI*u)*.85,c)
    })
    if(warn&&s.op==='drop')alarm((u-.58)*2.5)
    const note=warn?'数据丢失 · WB 只能恢复 '+s.lanes[1].mem+'，应为 '+s.expected:
     s.op==='evict'?'只在换出脏行时补写 · 先保存，再清空有效位':
     s.op==='write'?'每次主存写算一笔事务 · WT 写字，WB 换出时写块':
     s.op==='read'?'两侧独立读 A · 比较两个缓存与各自主存的值':'写命中与写缺失可独立选择 · 同一地址，两套存储'
    foot(note,warn?R:C)
    return note
   }}
  })

 // Run every address through both caches BEFORE updating either one.
 function replay(k){
  const B=2**k,N=16/B,dm=Array(N).fill(null),seen=new Set(),counts=[0,0,0,0]
  let lru=[]
  const samples=[{k,B,N,n:0,dm:dm.slice(),lru,counts:counts.slice(),kind:-1}]
  for(const addr of addressTrace){
   const block=Math.floor(addr/B),slot=block%N
   const prevSlot=lru.indexOf(block),hit=dm[slot]===block
   const kind=hit?0:!seen.has(block)?1:prevSlot===-1?2:3
   counts[kind]++
   seen.add(block)
   dm[slot]=block
   lru=[block,...lru.filter(v=>v!==block)].slice(0,N)
   samples.push({k,B,N,n:samples.length,dm:dm.slice(),lru,counts:counts.slice(),kind,addr,block,slot,prevSlot})
  }
  return samples
 }
 const runs=[0,1,2,3,4].map(replay)
 const lengths=[0,2,3,6,8,10,20]
 install('co_3c_classifier',
  range('power','块长 2ᵏ B · k',4,2)+button('next','下一次')+button('all','跑完全程')+button('big','故障 · 16 B 巨块仅剩一行',true),
  ({C,Y,M,W,R,B,bg,label,rect,glass,focus,beam,spring,foot,alarm,glow,g,stroke})=>{
   const colors=[mint,B,Y,R],short=['中','冷','容','冲'],names=['Hit · 命中','Compulsory · 冷','Capacity · 容量','Conflict · 冲突']
   const initial=()=>runs[2][0]
   return {defaults:{power:2},initial,span:1.05,event(s,k,o){
    if(k==='big')o.power=4
    const seq=runs[o.power]
    if(k==='all'||k==='big')return seq
    if(k==='power')return [seq[s.n]]
    return s.n===20?[seq[0],seq[1]]:seq[s.n+1]
   },render(t,lab,o,s,u,prev){
    if(!lab){
     const i=Math.min(5,Math.floor(t/3)),j=lengths[i]+(t/3-i)*(lengths[i+1]-lengths[i])
     const n=Math.min(20,Math.floor(j)+1)
     prev=runs[2][n-1];s=runs[2][n];u=j-n+1
    }
    if(s===prev)u=1
    const {k,B:size,N,n,addr,block,slot,kind,prevSlot}=s
    const cur=u<.53?prev:s,ink=colors[kind]||C,fullHit=prevSlot>=0,huge=k===4&&n>=15
    bg(400,85,huge?R:ink)
    label('16 B  /  '+N+' 行 × '+size+' B',22,25,M,16,'left')
    label(n?'地址 '+addr+'  →  块 '+block+'  →  槽 '+slot:'准备逐次访问',400,25,W,18)
    label(n+' / 20 次',774,25,ink,17,'right')
    for(let j=0;j<2;j++){
     const x=16+390*j,c=j?C:ink,arr=j?cur.lru:cur.dm
     glass(x,52,378,158,c,.62)
     label(j?'全相联 LRU  /  最近 → 最久':'直接映射  /  按槽号排列',x+189,75,W,16)
     const cols=Math.min(8,N),w=336/cols
     for(let h=0;h<N;h++){
      const X=x+21+(h%cols+.5)*w,Z=N>8?106+34*Math.floor(h/8):124
      const sel=n&&h===(j?(u<.53?prevSlot:0):slot)
      const col=sel?c:M
      if(sel)beam(x+189,86,X,Z-14,col,u*1.96,0)
      rect(X-w/2+2,Z-14,w-4,28,col+(sel?'53':'1e'),5)
      const lift=sel&&u>.53?7*(1-spring((u-.53)*4)):0
      label(String(arr[h]??'·'),X,Z+lift,sel?W:M,17)
      if(sel&&!j)focus(X,Z,w,32,.75*Math.sin(Math.PI*u),c)
     }
     label(n?j?(fullHit?'Hit · 访问前在表中':'Miss · 访问前不在表中'):names[kind]:'空缓存',x+189,181,j?(fullHit?mint:Y):c,17)
    }
    const seq=runs[k]
    addressTrace.forEach((a,h)=>{
     const x=39+h*38,q=seq[h+1].kind,c=h<n?colors[q]:M
     rect(x-16,220,32,49,c+(h===n-1?'56':h<n?'22':'0c'),6)
     label(String(a),x,233,h<n?W:M,14);label(h<n?short[q]:'·',x,255,c,15)
    })
    const miss=n-s.counts[0],penalty=8+size
    label(s.counts.map((v,j)=>short[j]+' '+v).join('   '),25,294,W,17,'left')
    label('缺失 '+miss+'/'+n+'    额外 '+penalty+' ns / 次',25,326,M,16,'left')
    label('EAT   '+(n?(1+miss*penalty/n).toFixed(2):'—')+' ns',25,355,ink,20,'left')
    label('同一前缀',399,302,M,14)
    label('缺失率',399,325,M,14)
    const dots=runs.map((trace,h)=>[485+h*65,341-(n?1-trace[n].counts[0]/n:0)*44])
    g.beginPath();dots.forEach(([x,y],h)=>h?g.lineTo(x,y):g.moveTo(x,y));stroke(C,2)
    dots.forEach(([x,y],h)=>{
     const c=h===k?ink:M
     if(h===k)glow(x,y,22,c,.47)
     rect(x-4,y-4,8,8,c,4);label(2**h+'B',x,360,c,14)
     if(n)label(Math.round((1-runs[h][n].counts[0]/n)*100)+'%',x,y-13,c,13)
    })
    if(huge&&kind!==0)alarm(u)
    const note=!n?'按字节地址访问 · 先判命中，再查首次记录与全相联旧状态':
     huge?'只剩一行 · 28 和 4 分属两块，全相联也放不下两块':
     ['直接命中 · 即使全相联缺失，也不计入 3C','首次访问此块 · 即使发生替换，仍归为冷缺失',
      '此块曾经来过 · 同容量全相联也缺失，归为容量缺失','此块曾经来过 · 全相联命中，直接映射发生冲突'][kind]
    foot(note,huge?R:ink)
    return note+'。块长 '+size+' B，直接映射累计缺失 '+miss+' 次。'
   }}
  })
}

;(()=>{
 const btn=(k,label,bad=false)=>'<button type="button" data-knob="'+k+'" class="'+(bad?'nFault':'')+'">'+label+'</button>'
 const slider=(k,label,min,max,step=1)=>'<label>'+label+' <input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-tune="'+k+'"><output data-n="'+k+'"></output></label>'
 function install(key,html,defaults,change,paint){
  function factory(root,k){
   const {C,Y,R,M,W,bg,glass,rect,label,path,ripple,spring,focus,glow,alarm,g}=k
   const knobs=[...root.querySelectorAll('[data-tune]')],ops=[...root.querySelectorAll('[data-knob]')]
   const canvas=root.querySelector('canvas')
   let s
   function sync(){
    knobs.forEach(el=>{
     const n=el.dataset.tune
     el.value=s[n]
     root.querySelector('[data-n="'+n+'"]').textContent=s[n]
    })
    ops.forEach(el=>el.setAttribute('aria-pressed',String(!!s[el.dataset.knob])))
   }
   function reset(){s={...defaults};sync()}
   function bind(cue){
    function run(op){change(s,op);sync();cue(0)}
    knobs.forEach(el=>el.oninput=()=>{s[el.dataset.tune]=+el.value;run(el.dataset.tune)})
    ops.forEach(el=>el.onclick=()=>run(el.dataset.knob))
   }
   function draw(t,lab,less){
    const p=Math.min(5.99999,lab?t:t/3),i=Math.floor(p),u=p-i
    const o=lab?s:defaults
    bg(130+p*90,180,o.bad?R:C)
    function footer(txt,bad=false){
     rect(20,380,760,44,'#102238',11)
     label(txt,400,402,bad?R:W,16)
     if(bad&&lab)alarm(t)
     return txt
    }
    const msg=paint({...k,p,i,u,t,lab,less,s:o,footer})
    if(lab)canvas.setAttribute('aria-label',msg)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,duration:()=>6,marks:()=>[0,1,2,3,4,5,6],start:()=>0}
  }
  factory.controls=()=>html
  NightLab.register(key,factory)
 }

 const configs={tiny:[8,2,'8 B'],small:[16,4,'16 B'],mid:[16384,16,'16 KiB'],big:[65536,64,'64 KiB']}
 const picks=Object.entries(configs).map(([key,[,bytes,name]])=>btn(key,name+' / '+bytes+' B')).join('')
 install('co_cache_meta_bits',picks+btn('dirty','每行计 Dirty')+btn('bad','故障 · 只预算数据位',true),
  {mid:true,dirty:true,bad:false},(s,key)=>{
   if(key in configs)Object.keys(configs).forEach(k=>s[k]=k===key)
   else s[key]=!s[key]
  },({s,p,i,u,less,C,Y,B,M,W,L,R,clamp,ease,spring,rect,glass,label,path,ripple,focus,footer})=>{
   const [bytes,block,name]=configs[Object.keys(configs).find(k=>s[k])]
   const n=bytes/block, idx=Math.log2(n), off=Math.log2(block), tag=32-idx-off
   const data=block*8, d=+s.dirty, meta=tag+1+d, row=data+meta, total=row*n
   const tone=s.bad?R:Y, pct=(a,b)=>(100*a/b).toFixed(2)+'%'
   label('直接映射  /  '+name+' 数据  ·  每块 '+block+' B',22,26,W,18,'left')
   label(bytes+' ÷ '+block+' = '+n+' 行',778,26,C,17,'right')
   const x=24, width=752
   const names=['Tag','Index','Offset']
   let left=x
   ;[tag,idx,off].forEach((bits,j)=>{
    const w=width*bits/32, col=[Y,B,C][j]
    rect(left,57,w-2,34,col+'4a',6)
    for(let k=1;k<bits;k++)rect(left+k*width/32,57,1,8,col,1)
    label(w<80?names[j][0]+bits:names[j]+'  '+bits,left+w/2,76,col,w<40?13:16)
    left+=w
   })
   label('32 位地址  /  Index 选行，Offset 选字节，SRAM 每行只保留 Tag',400,110,M,16)
   const fields=[['数据',data,C],['Tag',tag,Y],['Valid',1,B],['Dirty',d,d?Y:M]]
   fields.forEach(([name,cost,tone],j)=>{
    const cx=91+j*150
    const dt=p-[0,2,3,3.3][j]
    const dy=dt>=0&&!less?9*(1-spring(dt*2.5)):0
    glass(cx-65,137+dy,130,69,tone,.76,9)
    label(name,cx,155+dy,tone,16)
    label(cost+' bit',cx,184+dy,W,18)
    label(j===3?'=':'+',cx+75,172,M,17)
   })
   label(row+' bit',698,164,W,22)
   label('每行',698,190,M,15)
   const split=width*data/row
   path(24,221,776,221,tone,(p-3.33)*1.23)
   rect(x,237,width,29,L,6)
   rect(x,237,split*ease(p+0.2),29,C+'a0',5)
   rect(x+split,237,(width-split)*ease(p-2.65),29,tone+'bb',5)
   label('数据 '+n*data+' bit',24,283,C,16,'left')
   label('元数据 '+n*meta+' bit',776,283,tone,16,'right')
   ripple(x+split,251,tone,p-3.5)
   rect(22,306,756,58,'#14243a',10)
   label('总计  '+n+' × '+row+' = '+total+' bit',35,324,W,16,'left')
   label('Tag + Valid 占全部 '+pct(tag+1,row),767,324,Y,15,'right')
   label('元数据 / 全部  '+meta+'/'+row+' = '+pct(meta,row),35,348,tone,15,'left')
   label('元数据 / 数据  '+meta+'/'+data+' = '+pct(meta,data),767,348,B,15,'right')
   focus(400,75,772,54,Math.sin(Math.PI*clamp(p-2)),Y)
   focus(400,335,772,71,Math.sin(Math.PI*clamp(p-4.3)),tone)
   if(s.bad)return footer('故障预算 '+(data*n)+' bit。每行少算 '+meta+' 位，整片还缺 '+(meta*n)+' bit。',true)
   return footer(['标称容量只算数据。先把 '+name+' 换成 '+bytes+' 字节。',
    '一行装 '+block+' B，也就是 '+data+' bit。缓存共有 '+n+' 行。',
    '标记宽度 32 − '+idx+' − '+off+' = '+tag+' 位。索引和偏移无需逐行保存。',
    '每行附带 '+tag+' 位标签、1 位有效位'+(d?'、1 位脏位。':'，本次不留脏位。'),
    '数据与元数据合计 '+total+' bit，折合 '+(total%8192===0||bytes>=1024?total/8192+' KiB。':total/8+' B。'),
    '同一笔元数据费用，用全部位数作分母得到占比，用数据位数作分母得到额外成本。'][i])
  })
})()

﻿
// Each frame is derived from the playhead, so seeking doesn't mutate the simulated hardware.
;(()=>{
  const menu=(key,title,items)=>'<label>'+title+' <select data-p="'+key+'">'+
    items.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
  function register(key,controls,fault,initial,paint,story=()=>({}),seconds=9){
    function make(root,k){
      const fields=[...root.querySelectorAll('[data-p]')],button=root.querySelector('.nFault')
      let s
      function sync(){
        fields.forEach(el=>el.value=s[el.dataset.p])
        button.textContent=s.bad?'恢复正常':fault
        button.setAttribute('aria-pressed',String(s.bad))
      }
      function take(t){s={...initial,...story(t/3),bad:false};sync()}
      function reset(){s={...initial,bad:false};sync()}
      function bind(cue){
        fields.forEach(el=>el.oninput=()=>{s[el.dataset.p]=Number(el.value);s.bad=false;sync();cue(0)})
        button.onclick=()=>{s.bad=!s.bad;sync();cue(0)}
      }
      function draw(t,lab,less){
        const p=6*k.clamp(t/(lab?seconds:18)),state=lab?s:{...initial,...story(p)}
        const [message,c=k.C]=paint(k,p,state,less,lab)
        if(state.bad)k.alarm(t)
        k.rect(16,389,768,40,c+'17',10)
        k.label(message,400,409,c,16)
        return message
      }
      reset()
      return {take,reset,bind,draw,duration:()=>seconds,start:()=>0,marks:()=>[0,1,2,3,4,5,6].map(i=>seconds*i/6)}
    }
    NightLab.register(key,Object.assign(make,{controls:()=>controls+'<button class="nFault" aria-pressed="false">'+fault+'</button>'}))
  }
  register('co_trace_walkthrough',
    menu('cap','直映容量',['8 KiB','16 KiB','32 KiB'])+
    menu('four','第 4 个地址',['0x8014','0x2014','0x0018']),
    '破坏 · 跳过 Tag 比较',{cap:1,four:0},
    (k,p,{cap,four,bad},less)=>{
      const {C,B,Y,M,R,W,rect,label,glass,path,bg,focus,ripple,alarm,spring,clamp}=k
      const ib=9+cap,slots=1<<ib
      const hex=n=>'0x'+n.toString(16).toUpperCase().padStart(4,'0')
      const byte=n=>((n^(n>>>8))&255).toString(16).toUpperCase().padStart(2,'0')
      const table=new Map(),addr=[20,28,52,[0x8014,0x2014,24][four],20]
      const log=addr.map(a=>{
        const base=a&~15,idx=a>>4&slots-1,tag=a>>>(ib+4),off=a&15
        const old=table.get(idx),hit=!!old&&(bad||old.tag===tag)
        const wrong=hit&&old.tag!==tag
        if(!hit)table.set(idx,{base,tag})
        return {a,base,tag,idx,off,old,hit,wrong,snap:new Map(table)}
      })
      const rows=[...table.keys()],j=Math.min(4,Math.max(0,Math.floor(p)-1))
      const t=clamp(p-1-j),r=log[j],last=j?log[j-1].snap:new Map()
      const visible=t>=.43,land=t>=.72
      const state=land?r.snap:last,using=state.get(r.idx)
      const y=161+44*rows.indexOf(r.idx)
      const tone=r.wrong?R:r.hit?C:Y
      bg(172+480*t,y,bad?R:tone)
      label('直映  '+slots/64+' KiB   /   16 B 每块',18,25,W,18,'left')
      label(bad?'故障    仅检查 Valid':'Hit = Valid ∧ Tag 相等',780,25,bad?R:C,17,'right')
      const fields=[['地址',hex(r.a),W],['Tag · '+(28-ib)+' 位',r.tag,B],
        ['Index · '+ib+' 位',r.idx,C],['Offset · 4 位',r.off,Y]]
      fields.forEach(([title,value,c],i)=>{
        const x=17+193*i
        glass(x,47,184,59,c,.66,10)
        label(title,x+92,63,c,14)
        label(value,x+92,87,W,18)
      })
      glass(17,117,275,173,M,.38)
      log.forEach((s,i)=>{
        const yy=137+33*i,known=p>=i+1.43,c=s.wrong?R:s.hit?C:Y
        if(i===j&&p>=1)rect(22,yy-14,264,28,c+'22',7)
        label(i+1,39,yy,M,14)
        label(hex(s.a),60,yy,known?W:M,16,'left')
        label(known?s.wrong?'伪命中':s.hit?'HIT':s.old?'替换':'装入':'·',178,yy,known?c:M,15)
        label(p>=i+1.72?byte(s.snap.get(s.idx).base+s.off):'··',254,yy,known?c:M,16)
      })
      glass(307,117,477,173,B,.43)
      ;['行号','V','Tag','当前数据范围'].forEach((s,i)=>label(s,[351,418,495,655][i],132,M,14))
      rows.forEach((id,i)=>{
        const v=state.get(id),on=id===r.idx&&p>=1,c=on?tone:M
        const cy=161+44*i+(less||!on||!land?0:5*(1-spring((t-.72)*5)))
        rect(320,cy-16,452,32,c+'21',7)
        ;[id,+!!v,v?v.tag:'—',v?hex(v.base)+' … '+hex(v.base+15):'空行'].forEach((value,z)=>
          label(value,[351,418,495,655][z],cy,on?W:M,16))
      })
      if(p>=1){
        path(493,106,351,y-15,C,t/.32,8)
        path(302,106,495,y-15,bad?R:B,(t-.19)/.29,-10)
        focus(546,y,464,42,Math.sin(Math.PI*t),tone)
        if(land)ripple(495,y,tone,(t-.72)*3)
      }
      const fault=log.some((s,i)=>s.wrong&&p>=i+1.43)
      if(r.wrong&&visible)alarm((t-.43)*2)
      const compare=r.old?'旧 Tag '+r.old.tag+'     请求 '+r.tag:'Valid = 0'
      label(fault?'错误读值   应为 '+byte(addr[3])+'，实际 '+byte(20):compare,19,311,fault?R:W,16,'left')
      label('行 '+r.idx+'   /   16 个示例字节 · 十六进制',780,311,M,15,'right')
      for(let a=0;a<16;a++){
        const x=41+a*47.8,on=land&&a===r.off
        rect(x-21,332,42,45,on?tone:using?B+'29':M+'13',6)
        label(a,x,343,on?'#112232':M,13)
        label(using?byte(using.base+a):'··',x,363,on?'#041729':W,16)
      }
      if(bad)return [fault?'同一行容纳过不同的块。绕过 Tag 检查，旧块的第 4 号字节被误当成新数据。':
        '只检查有效位。选择 0x8014 作为第 4 个地址，观察相同行号怎样掩盖错误。',R]
      if(p<1)return ['初始各行无效。地址先拆出标记、行号和块内偏移，右侧仅列出本次用到的行。',B]
      return [[
        '行 1 尚无数据。装入 0x0010 至 0x001F 全部 16 字节，取偏移 4。',
        '偏移 12 仍在同一个块。Tag 相同且 Valid 为 1，空间局部性带来命中。',
        '0x0034 选中行 3。它的装入不会挤掉行 1 的块。',
        r.hit?'第 4 个地址仍在行 1 的原块中。':r.old?'行号一样，Tag 不同。新块将替换原块。':'这个地址选中另一行。原块保留。',
        r.hit?'再次访问 0x0014 时原块还在，直接命中。':'再次访问 0x0014，原块已被替换。此次属于冲突缺失。'
      ][j],tone]
    })
})()

﻿
// Each frame is derived from the playhead, so seeking doesn't mutate the simulated hardware.
;(()=>{
  const menu=(key,title,items)=>'<label>'+title+' <select data-p="'+key+'">'+
    items.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></label>'
  function register(key,controls,fault,initial,paint,story=()=>({}),seconds=9){
    function make(root,k){
      const fields=[...root.querySelectorAll('[data-p]')],button=root.querySelector('.nFault')
      let s
      function sync(){
        fields.forEach(el=>el.value=s[el.dataset.p])
        button.textContent=s.bad?'恢复正常':fault
        button.setAttribute('aria-pressed',String(s.bad))
      }
      function take(t){s={...initial,...story(t/3),bad:false};sync()}
      function reset(){s={...initial,bad:false};sync()}
      function bind(cue){
        fields.forEach(el=>el.oninput=()=>{s[el.dataset.p]=Number(el.value);s.bad=false;sync();cue(0)})
        button.onclick=()=>{s.bad=!s.bad;sync();cue(0)}
      }
      function draw(t,lab,less){
        const p=6*k.clamp(t/(lab?seconds:18)),state=lab?s:{...initial,...story(p)}
        const [message,c=k.C]=paint(k,p,state,less,lab)
        if(state.bad)k.alarm(t)
        k.rect(16,389,768,40,c+'17',10)
        k.label(message,400,409,c,16)
        return message
      }
      reset()
      return {take,reset,bind,draw,duration:()=>seconds,start:()=>0,marks:()=>[0,1,2,3,4,5,6].map(i=>seconds*i/6)}
    }
    NightLab.register(key,Object.assign(make,{controls:()=>controls+'<button class="nFault" aria-pressed="false">'+fault+'</button>'}))
  }
  // A slot remains occupied until its write has completed in memory.
  function simulate(depth,cost,broken){
    const q=[],mem=new Set(),dropped=new Set(),frames=[]
    let next=0,finish=-1,cpu=0,stalls=0,memory=0
    for(let t=0;t<=5*cost;t++){
      let completed=-1,put=-1,loss=false,blocked=false
      if(q.length&&finish===t){
        completed=q.shift()
        mem.add(completed)
        memory=t
        if(q.length)finish=t+cost
      }
      if(next<5){
        if(q.length<depth||broken){
          put=next++
          cpu=t+1
          if(q.length===depth){dropped.add(put);loss=true}
          else{q.push(put);if(q.length===1)finish=t+cost}
        }else{blocked=true;stalls++}
      }
      frames.push({q:q.slice(),mem:new Set(mem),dropped:new Set(dropped),completed,put,loss,blocked,stalls,finish,next})
    }
    return {frames,cpu,memory,stalls}
  }
  register('co_write_buffer',
    menu('depth','缓冲深度（含写入中）',['1 项','2 项','4 项'])+
    menu('delay','主存每笔耗时',['2 拍','3 拍','5 拍']),
    '破坏 · 满时仍确认写入',{depth:1,delay:1},
    (k,p,{depth,delay,bad},less,lab)=>{
      const {bg,rect,glass,label,path,focus,ripple,alarm,C,Y,R,B,M,W,spring,clamp,mix}=k
      const d=[1,2,4][depth],cost=[2,3,5][delay]
      const {frames,cpu,memory,stalls}=simulate(d,cost,bad)
      const total=cost*5,last=Math.max(cpu,memory)
      const marks=[0,0,.97,1.99,2.99,5.9,15]
      const shot=Math.min(5,Math.floor(p)),intro=!lab&&p<1
      const now=intro?3*p:lab?last*clamp(p/5.8):mix(marks[shot],marks[shot+1],p-shot)
      const t=Math.min(total,Math.floor(now)),u=now-t
      const s=frames[t],err=s.dropped.size>0,wait=s.blocked&&!intro
      const tone=err?R:wait?Y:C
      const word=i=>'ABCDE'[i]+'←'+(11+i)
      bg(114+550*u,182,tone)
      label('写穿透 · 5 次独立写命中',19,25,W,18,'left')
      label('t = '+t+'    /    主存每笔 '+cost+' 拍',779,25,B,17,'right')
      for(let a=0;a<2;a++){
        const y=56+a*55,c=a===0?Y:tone
        label(a?'写缓冲':'无缓冲',23,y+14,c,15,'left')
        for(let i=0;i<total;i++){
          const f=frames[i],x=109+i*563/total
          const active=i<now&&(!a||!intro)
          const tint=!a?Y:f.loss?R:f.blocked?Y:f.put>=0?C:M
          const text=!a?i%cost?'等':'ABCDE'[Math.floor(i/cost)]:f.put>=0?'ABCDE'[f.put]:f.blocked?'停':'·'
          rect(x,y,563/total-2,30,tint+(active?'55':'13'),4)
          label(!a||!intro?text:'·',x+281.5/total-1,y+15,active?tint:M,14)
        }
        label(a&&intro?'—':(a?cpu:total)+' 拍',733,y+15,c,16)
      }
      label('上方为 CPU 时间线，浅色显示后续拍',22,162,M,14,'left')
      label(intro?'写完才放行':'深度 '+d+'    含在服务项    /    已停 '+s.stalls+' 拍',776,162,M,14,'right')
      glass(17,183,154,124,tone,.67)
      label('CPU / Cache',94,207,tone,16)
      label(intro?'A←11':wait?'等待空位':s.put>=0?word(s.put):'写序列结束',94,245,W,19)
      label(intro?'同步等待':s.loss?'错误确认':wait?'保持当前写':'已接收 '+s.next+' / 5',94,282,tone,15)
      glass(219,183,356,124,err?R:B,.6)
      label(intro?'同步写   /   旁路 FIFO':'FIFO   /   左端先写入主存',397,206,B,16)
      if(intro)path(174,245,626,245,Y,p)
      else{
        const w=320/d
        for(let a=0;a<d;a++){
          const x=237+w*(a+.5),v=s.q[a],on=v!=null
          const dy=!less&&v===s.put?5*(1-spring(2*u)):0
          rect(x-w/2+3,223+dy,w-6,41,on?(a===0?Y:C)+'30':M+'12',6)
          label(on?word(v):'空',x,244+dy,on?a===0?Y:C:M,15)
        }
        if(s.put>=0)path(171,245,224,245,s.loss?R:C,u*1.6)
        if(s.loss)alarm(u)
        if(wait)focus(397,244,339,53,.93,Y)
        if(s.q.length)path(576,245,625,245,Y,1-(s.finish-now)/cost)
      }
      const progress=intro?p:s.q.length?1-(s.finish-now)/cost:0
      rect(238,280,318,6,M+'33',3)
      rect(238,280,318*clamp(progress),6,Y,3)
      glass(626,183,155,124,Y,.65)
      label('主存',703,207,Y,16)
      label(intro?'A 写入中':s.q.length?word(s.q[0]):'空闲',703,245,W,19)
      label('已完成 '+s.mem.size+' / 5',703,283,Y,15)
      if(s.completed>=0)ripple(702,246,Y,u)
      for(let i=0;i<5;i++){
        const x=93+153*i,done=s.mem.has(i),lost=s.dropped.has(i),c=lost?R:done?C:M
        rect(x-73,324,144,50,c+'20',8)
        label('主存 '+('ABCDE'[i]),x,338,c,14)
        label(lost?'旧值 0':done?11+i:'0',x,360,c,17)
      }
      if(bad)return [err?'写满后仍确认，缓存新值没进队列。红色主存单元保持旧值。':
        '满时不再阻塞。要触发丢写，可选 2 项缓冲、主存每笔 3 拍。',R]
      if(lab)return ['CPU 用 '+cpu+' 拍，含 '+stalls+' 拍停顿。主存最后一笔在 t='+memory+' 完成，服务速率不变。',tone]
      return [[
        '不设缓冲时，CPU 发起 A 后还要等两拍，五次同步写共需 15 拍。',
        '加入两个缓冲项。A 进入队首，CPU 在本拍末就能继续。',
        'B 可在 A 完成前排入第二个位置。已接收不等于已写入主存。',
        'C 到达时没有空位。CPU 必须保留这次请求，不能覆盖尚未完成的写入。',
        't=3 时 A 写完，B 开始服务，C 补进空位。后续仍可能再次停顿。',
        'CPU 用 10 拍发完，主存仍要 15 拍。缓冲可吸收突发，不能提高主存的持续写速率。'
      ][shot],tone]
    })
})()


;(()=>{
 const btn=(k,label,bad=false)=>'<button type="button" data-knob="'+k+'" class="'+(bad?'nFault':'')+'">'+label+'</button>'
 const slider=(k,label,min,max,step=1)=>'<label>'+label+' <input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-tune="'+k+'"><output data-n="'+k+'"></output></label>'
 function install(key,html,defaults,change,paint){
  function factory(root,k){
   const {C,Y,R,M,W,bg,glass,rect,label,path,ripple,spring,focus,glow,alarm,g}=k
   const knobs=[...root.querySelectorAll('[data-tune]')],ops=[...root.querySelectorAll('[data-knob]')]
   const canvas=root.querySelector('canvas')
   let s
   function sync(){
    knobs.forEach(el=>{
     const n=el.dataset.tune
     el.value=s[n]
     root.querySelector('[data-n="'+n+'"]').textContent=s[n]
    })
    ops.forEach(el=>el.setAttribute('aria-pressed',String(!!s[el.dataset.knob])))
   }
   function reset(){s={...defaults};sync()}
   function bind(cue){
    function run(op){change(s,op);sync();cue(0)}
    knobs.forEach(el=>el.oninput=()=>{s[el.dataset.tune]=+el.value;run(el.dataset.tune)})
    ops.forEach(el=>el.onclick=()=>run(el.dataset.knob))
   }
   function draw(t,lab,less){
    const p=Math.min(5.99999,lab?t:t/3),i=Math.floor(p),u=p-i
    const o=lab?s:defaults
    bg(130+p*90,180,o.bad?R:C)
    function footer(txt,bad=false){
     rect(20,380,760,44,'#102238',11)
     label(txt,400,402,bad?R:W,16)
     if(bad&&lab)alarm(t)
     return txt
    }
    const msg=paint({...k,p,i,u,t,lab,less,s:o,footer})
    if(lab)canvas.setAttribute('aria-label',msg)
    return msg
   }
   reset()
   return {draw,bind,reset,take:reset,duration:()=>6,marks:()=>[0,1,2,3,4,5,6],start:()=>0}
  }
  factory.controls=()=>html
  NightLab.register(key,factory)
 }

 const blocks=[1,2,4,8,16]
 const traces=[
  [0,16,0,4,8,12,16,0,4,4,5,6,7,4,28,4,28,4,28,4],
  [0,1,2,3,4,5,6,7,20,21,22,23,0,20,0,20,0,20,0,20]
 ]
 function replay(trace,b){
  const n=16/b, slots=Array(n), lru=[], seen=new Set()
  const count=[0,0,0,0], events=[]
  let ref=0
  for(const addr of trace){
   const block=Math.floor(addr/b), slot=block%n, j=lru.indexOf(block)
   const kind=slots[slot]===block?0:!seen.has(block)?1:j<0?2:3
   count[kind]++
   events.push([kind,j>=0])
   if(j>=0)lru.splice(j,1)
   else ref++
   lru.unshift(block)
   if(lru.length>n)lru.pop()
   seen.add(block)
   slots[slot]=block
  }
  return {count,events,ref,miss:trace.length-count[0]}
 }
 const results=traces.map(seq=>blocks.map(b=>replay(seq,b)))
 install('co_block_size_u',blocks.map(b=>btn('b'+b,b+' B')).join('')+btn('bad','故障 · 交替读 0 和 20',true),
  {b8:true,bad:false},(s,key)=>{
   if(key==='bad'){s.bad=!s.bad; key='b8'}
   blocks.forEach(b=>s['b'+b]=key==='b'+b)
  },({s,lab,i,u,p,t,less,C,Y,B,M,R,W,L,clamp,rect,path,label,ring,ripple,glass,spring,focus,footer})=>{
   const trial=+(lab?s.bad:i===5), rows=results[trial]
   const ix=lab?blocks.findIndex(b=>s['b'+b]):[0,0,2,3,4,3][i]
   const b=blocks[ix], {count,events,ref,miss}=rows[ix]
   const col=[C,B,Y,R], marks=['中','冷','容','冲']
   const x=j=>79+92*j, y=m=>237-12*m
   label('数据容量固定 16 B    /    '+b+' B × '+16/b+' 行',20,24,W,18,'left')
   label(trial?'对照轨迹  ·  尾段 0 ↔ 20':'课内轨迹  ·  尾段 28 ↔ 4',778,24,trial?R:M,16,'right')
   label('缺失率',20,57,M,14,'left')
   label('● 直接映射',212,57,C,15)
   label('○ 全相联 LRU',368,57,Y,15)
   for(let d=0;d<=12;d+=4){
    rect(57,y(d),412,1,L,1)
    label(d*5+'%',46,y(d),M,13,'right')
   }
   const play=lab?clamp(p/5):u
   for(const [field,tone] of [['ref',Y],['miss',C]]){
    rows.forEach((r,j)=>{
     const xx=x(j), yy=y(r[field])
     if(j)path(x(j-1),y(rows[j-1][field]),xx,yy,tone,4*play-j+1)
     if(field==='ref')ring(xx,yy,8,Y,2)
     else{
      rect(xx-5,yy-5,10,10,tone,5)
      const delta=less||ix!==j?0:4*(1-spring(play*4))
      label(r.miss*5+'%',xx,yy-18+delta,j===ix?W:C,15)
      label(blocks[j]+' B',xx,255,j===ix?W:M,15)
     }
    })
   }
   ripple(x(ix),y(miss),trial?R:C,play*1.9)
   focus(x(ix),y(miss),66,60,.7,C)
   glass(485,57,294,202,trial?R:C,.7)
   label('直接映射  '+miss+' / 20',632,81,W,18)
   count.forEach((v,j)=>{
    label(['命中','冷缺失','容量','冲突'][j],504,111+26*j,col[j],15,'left')
    rect(565,105+26*j,152,12,L,4)
    rect(565,105+26*j,152*v/20,12,col[j],4)
    label(v,756,111+26*j,W,15,'right')
   })
   label('全相联缺失 '+ref+' 次   /   同容量',632,229,Y,15)
   const cursor=Math.min(19,Math.floor(play*20))
   label('地址',20,295,W,14,'left')
   label('直接',20,323,W,14,'left')
   label('全联',20,351,W,14,'left')
   events.forEach(([kind,hit],j)=>{
    const xx=80+36*j, c=col[kind]
    if(j===cursor)glass(xx-16,277,32,89,c,.88,6)
    label(traces[trial][j],xx,295,W,15)
    rect(xx-14,311,28,24,c+'30',4)
    label(marks[kind],xx,323,c,14)
    label(hit?'H':'M',xx,351,hit?C:M,15)
   })
   if(trial&&ix===3)return footer('块 0、2 都映射到槽 0。全相联容得下两块，最后八次直接映射缺失均为冲突。',true)
   return footer(lab?'块长 '+b+' B，冷缺失 '+count[1]+' 次，容量 '+count[2]+' 次，冲突 '+count[3]+' 次。每个点均从空缓存重放。':
     ['固定原始字节地址。每次改变块长，都重算块号和槽号。','一字节一块，9 个不同地址带来 9 次冷缺失。',
      '块长变成 4 B，读地址 4 时，邻居 5、6、7 都一起装入。','块长 8 B，20 次读取只有 7 次缺失，缺失率降至 35%。',
      '块长 16 B，两台都只剩一行。9 次重复缺失均为容量缺失。'][i])
  })
})()

