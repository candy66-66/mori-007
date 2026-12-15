const osUnits=[
 [1,'进程与线程','从一行程序到多个执行者'],
 [5,'输入输出与同步','传数据、等消息、保护共享状态'],
 [10,'调度与死锁','谁先运行，谁在等谁'],
 [14,'虚拟内存','沿着地址追到内存条'],
 [18,'设备与存储','从一次读取到排队时间'],
 [21,'一致性与文件系统','让数据经得起故障'],
 [25,'网络与分布式系统','多台机器如何协作']]
const osTitles=['操作系统导论','四个基本概念','线程与进程','进程管理与文件 I/O','文件 I/O 与进程间通信','套接字、并发与互斥','互斥锁实现','原子指令、信号量与管程','信号量、管程与读写者','调度基本概念与策略','调度策略与案例','饥饿、优先级反转与实时调度','实时调度与死锁','虚拟内存、段与页表','多级页表、缓存与 TLB','TLB 与请求分页','请求分页策略','通用 I/O','设备驱动、存储与性能','排队论与文件系统设计','Raft 专题','文件系统设计与案例','缓冲缓存、可靠性与事务','端到端原则与分布式决策','两阶段提交与 RPC','分布式存储、网络与 TCP/IP','TCP/IP 续讲','密码学、可信执行与分布式文件系统','P2P、分布式存储与量子计算']
const readerPaths={
 chevron:'M9 5l7 7-7 7',
 terms:'M3 4h5q4 0 4 3v14q0-3-4-3H3zM21 4h-5q-4 0-4 3v14q0-3 4-3h5z',
 mark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z',
 notes:'M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6M9 15l1-4L19 2l3 3-9 9-4 1ZM17 4l3 3',
 lab:'M9 3h6M10 3v6L4 18a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-9V3M7.5 13h9'
}
function readerIcon(name){
 return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${readerPaths[name]}"/></svg>`
}
function createBook({slug,title,code,lexicon=[],units,names=[],base='courses/',total,loadScenes}){
 const os=slug==='os'
 const source=base+slug
 let shelf
 function catalog(){
  return shelf??=Promise.all([...'ABCD'].map(async k=>{
   const res=await fetch(source+k+'.json')
   if(!res.ok)throw Error(title+'目录读取失败')
   return res.json()
  })).then(parts=>parts.flat()).catch(err=>{shelf=null;throw err})
 }
 let firstVisit=true
 let data,stop=()=>{},font,stem='sakura.'+slug+'.',cache={}
 const val=k=>cache[k]??localStorage.getItem(stem+k)??''
 function save(k,v){cache[k]=String(v);try{localStorage.setItem(stem+k,String(v))}catch{toast('本地空间不足，暂时无法保存阅读记录')}}
 const fmt=n=>String(n).padStart(2,'0')
 function leave(){stop();stop=()=>{}}
 const path=i=>'#'+slug+'/'+fmt(i)
 function deep(title,content){return `<details class="nDeep"><summary>${esc(title)}</summary>${content}</details>`}
 function section(p,key){
  const [type,v,z]=p.blocks[key]
  if(type==='pair')return '<div class="nCold">'+v.map(([a,b])=>`<div><b>${esc(a)}</b><code>${esc(b)}</code></div>`).join('')+'</div>'
  if(type==='guide')return `<p class="nGuide">${esc(v)}</p>`
  if(type==='take')return `<aside class="nTake"><b>${esc(v)}</b>${esc(z)}</aside>`
  if(type==='deep')return deep(v,md(z))
  if(type==='roles')return '<div class="nRoles">'+v.map(([a,b,c,d],i)=>
   `<article><div class="nRoleHead"><span class="nRoleIndex">${fmt(i+1)}</span><b>${esc(a)}</b></div><small>${esc(b)}</small><strong>${esc(c)}</strong>${esc(d)}</article>`).join('')+'</div>'
  if(type==='scale')return '<div class="nScale">'+v.map(([a,b,c,d])=>`<div><b>${esc(a)}</b><span>${esc(b)}</span><strong>${esc(c)}</strong><i style="--extent:${Math.log10(d)*100/7}%"></i></div>`).join('')+'</div>'
  if(type==='route')return '<div class="nRoute">'+units.map(([start,title],i)=>`<a href="${path(start)}"><span>${fmt(start)}–${fmt((units[i+1]?.[0]||total+1)-1)}</span><b>${esc(title)}</b><small>${esc(v[i])}</small></a>`).join('')+'</div>'
  return ''
 }
 function glossary(p){
  // Preserve insertion order and keep the current lesson's explanation on a collision.
  const entries=new Map()
  for(const lesson of [p,...data]){
   for(const [term,def] of Object.entries(lesson.terms||{})){
    const key=term.trim().toLowerCase()
    if(!entries.has(key))entries.set(key,{term,def,local:lesson===p,alias:''})
   }
  }
  for(const [name,translation,def] of lexicon){
   const first=entries.get(name.toLowerCase()),second=entries.get(translation.toLowerCase())
   if(first)first.alias=translation
   if(second)second.alias=name
   if(!first&&!second)entries.set(name.toLowerCase(),{term:name,alias:translation,def,local:false})
  }
  const words=[...entries.values()]
  pop('<h2>术语速查</h2><input id="osQuery" aria-label="搜索本书术语" placeholder="查中文名、英文缩写或解释"><small id="termCount" aria-live="polite"></small><div id="osHits"></div>')
  const field=$('#osQuery'),list=$('#osHits')
  function lookup(){
   const query=field.value.trim().toLowerCase()
   const found=words.filter(({term,alias,def})=>[term,alias,def].some(s=>s.toLowerCase().includes(query)))
   $('#termCount').textContent=query?found.length+' / '+words.length+' 条':'全书 '+words.length+' 条'
   list.innerHTML=found.map(({term,alias,def,local})=>
    '<div class="wordEntry"><b>'+esc(term)+'</b>'+(local?'<span class="termHere">本讲</span>':'')+
    (alias?'　'+esc(alias):'')+'<p>'+esc(def)+'</p></div>').join('')||'<p>没找到这个词。可以按 Ctrl + K 搜索全部讲义。</p>'
   list.scrollTop=0
  }
  field.oninput=lookup;lookup();field.focus()
 }
 function vocabulary(main,p){
  const entries=new Map(Object.entries(p.terms||{}))
  for(const [en,zh,def] of lexicon)for(const word of [en,zh])if(word?.length>1&&!entries.has(word))entries.set(word,def)
  const seen=new Set()
  for(const el of main.querySelectorAll('.osProse > p:not(.nGuide),.osProse > ol li,.osProse > ul li')){
   const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[]
   while(walk.nextNode())if(!walk.currentNode.parentElement.closest('pre,code,button,a,.katex,math'))nodes.push(walk.currentNode)
   for(const node of nodes){
    const s=node.data,hits=[]
    for(const [word,def] of entries){
     if(seen.has(word))continue
     let pos=s.indexOf(word)
     while(pos>=0&&((/^\w/.test(word)&&/\w/.test(s[pos-1]||''))||(/\w$/.test(word)&&/\w/.test(s[pos+word.length]||''))))pos=s.indexOf(word,pos+1)
     if(pos<0)continue
     hits.push({pos,word,def})
    }
    if(!hits.length)continue
    let last=0,frag=document.createDocumentFragment()
    for(const {pos,word,def} of hits.sort((a,b)=>a.pos-b.pos||b.word.length-a.word.length)){
     if(pos<last)continue
     const btn=document.createElement('button')
     btn.textContent=word;btn.className='nTerm';btn.dataset.tip=def;btn.setAttribute('aria-label',word+'，'+def)
     frag.append(s.slice(last,pos),btn);last=pos+word.length;seen.add(word)
    }
    frag.append(s.slice(last));node.replaceWith(frag)
   }
  }
 }
 function plate(p){
  return `<figure class="nPlate"><div class="nStripe"><span>图解　/　${p.id}</span><button class="nSwap">对照 ${code} 原图</button></div><button class="nZoom" aria-label="放大图解"><img src="${base}fig/${p.art||p.id}.svg" alt="${esc(p.caption)}"></button><figcaption>${esc(p.caption)}</figcaption></figure>`
 }
 function bindPlate(main,p){
  for(const box of main.querySelectorAll('.nPlate')){
   const btn=box.querySelector('.nZoom'),img=btn.querySelector('img'),caption=box.querySelector('figcaption')
   btn.onclick=()=>pop(`<img class="bigFig" src="${esc(img.src)}" alt="${esc(img.alt)}">`)
   reference(box,p,btn,orig=>caption.textContent=orig?code+' · 第 '+p.id+' 讲 · 第 '+p.page+' 页':p.caption)
  }
 }
 function player(p,kind){
  const spec=p.films[kind]
  return `<section class="simBench" data-kind="${kind}">
   <div class="nStripe"><span>◉　${esc(spec.name)}</span>${spec.source?'<button class="nSwap">对照 '+code+' 原图</button>':''}</div>
   <div class="reelTabs"><button data-mode="film">▶ 原理短片</button><button data-mode="lab">自由实验</button></div>
   <div class="nView"><canvas role="img" aria-label="${esc(spec.name)}"></canvas></div>
   <div class="nPanel">
    <div class="nReport"></div>
    <div class="reelTrack"><input type="range" aria-label="分镜进度" min="0" max="18000" step="10" value="0"><output></output></div>
    <div class="nBtns"><button class="nGo">播放</button><button class="nBack">上一镜</button><button class="nStep">下一镜</button><button class="nRate">1×</button><button class="nReset">重置</button></div>
    <div class="labDeck" hidden>${NightLab.controls(kind)}</div>
   </div></section>`
 }
 function play(root,p){
  const q=s=>root.querySelector(s),canvas=q('canvas'),kind=root.dataset.kind,spec=p.films[kind],scene=NightLab.scene(root,kind)
  const slider=q('.reelTrack input'),report=q('.nReport'),deck=q('.labDeck'),go=q('.nGo'),tabs=[...root.querySelectorAll('[data-mode]')],less=matchMedia('(prefers-reduced-motion:reduce)').matches
  let time=0,last=0,rate=1,playing=!less,lab=false,raf=0,on=false,showing=false,disposed=false,caption='',limit=18
  function resize(){
   const w=Math.round(canvas.getBoundingClientRect().width*devicePixelRatio),h=Math.round(w*440/800)
   if(w&&canvas.width!==w){canvas.width=w;canvas.height=h}
  }
  function show(){
   resize()
   limit=lab?scene.duration():18
   time=Math.min(limit,Math.max(time,0))
   const index=Math.min(5,Math.floor(time/3))
   const message=scene.draw(time,lab,less)
   const next=lab?message:spec.shots[index]
   if(next!==caption){
    caption=next;report.textContent=next
    if(!less)report.animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],260)
   }
   if(+slider.max!==limit*1000)slider.max=limit*1000
   slider.value=time*1000
   const clock=time.toFixed(1)+' / '+limit.toFixed(1)+' s'
   if(q('output').textContent!==clock)q('output').textContent=clock
   const action=playing?'Ⅱ 暂停':time>=limit?'↻ 重播':'▶ 播放'
   if(go.textContent!==action)go.textContent=action
   q('.nBack').disabled=time<=0;q('.nStep').disabled=time>=limit
   if(tabs[Number(lab)].getAttribute('aria-pressed')!=='true'){tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(lab))));deck.hidden=!lab}
  }
  function frame(now){
   raf=0
   if(disposed||!on||showing||document.hidden)return
   if(playing&&last)time+=Math.max(0,Math.min(100,now-last))*rate/1000
   last=now
   if(time>=limit){time=limit;playing=false}
   show()
   if(playing)raf=requestAnimationFrame(frame)
  }
  function update(){
   cancelAnimationFrame(raf);last=0
   if(!disposed&&on&&!showing&&!document.hidden){show();if(playing)raf=requestAnimationFrame(frame)}
  }
  function cue(t,auto=true){time=t;playing=auto;update()}
  function select(value){
   if(lab===value)return
   if(value)scene.take(time)
   lab=value;cue(value?scene.start():0,!value)
  }
  tabs[0].onclick=()=>select(false);tabs[1].onclick=()=>select(true)
  scene.bind(cue,()=>time)
  go.onclick=()=>cue(time>=limit?0:time,!playing)
  q('.nRate').onclick=e=>{rate=rate===1?.5:1;e.currentTarget.textContent=rate+'×'}
  q('.nReset').onclick=()=>{scene.reset();cue(0,false)}
  function step(dir){
   const marks=lab?scene.marks():[0,3,6,9,12,15,18]
   cue(dir>0?marks.find(v=>v>time+.005)??limit:marks.findLast(v=>v<time-.005)??0,false)
  }
  q('.nBack').onclick=()=>step(-1);q('.nStep').onclick=()=>step(1)
  slider.oninput=()=>cue(+slider.value/1000,false)
  if(spec.source){
   const caption=document.createElement('small')
   caption.className='nSourceCaption';caption.hidden=true
   caption.textContent=code+' · 第 '+(p.sourceLecture||p.id)+' 讲 · 第 '+p.page+' 页'+(p.figureTitle?'　'+p.figureTitle:'')
   if(!os&&p.caption)caption.append(document.createElement('br'),p.caption)
   root.append(caption)
   reference(root,p,q('.nView'),value=>{showing=value;caption.hidden=!value;q('.nPanel').hidden=value;q('.reelTabs').hidden=value;update()})
  }
  const io=new IntersectionObserver(([e])=>{on=e.isIntersecting;update()},{threshold:0})
  const ro=new ResizeObserver(update)
  io.observe(root);ro.observe(canvas);document.addEventListener('visibilitychange',update)
  return ()=>{disposed=true;cancelAnimationFrame(raf);io.disconnect();ro.disconnect();document.removeEventListener('visibilitychange',update)}
 }
 function reference(root,p,target,notify=()=>{}){
  const btn=root.querySelector('.nSwap'),image=document.createElement('img')
  image.alt=code+' 第 '+(p.sourceLecture||p.id)+' 讲第 '+p.page+' 页'+(p.figureTitle?' '+p.figureTitle:'');image.className='referenceImage';image.hidden=true
  image.tabIndex=0;image.setAttribute('role','button');image.setAttribute('aria-label','放大'+image.alt)
  image.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();image.click()}}
  image.onclick=()=>pop(`<img class="bigFig" src="${esc(image.src)}" alt="${esc(image.alt)}">`)
  target.after(image)
  btn.setAttribute('aria-expanded','false')
  btn.onclick=()=>{
   if(!image.hasAttribute('src'))image.src=base+'fig/'+p.id+'.webp'
   image.hidden=!image.hidden;target.hidden=!image.hidden
   btn.setAttribute('aria-expanded',String(!image.hidden))
   btn.textContent=image.hidden?'对照 '+code+' 原图':root.matches('.simBench')?'返回互动沙盒':'返回中文图解'
   notify(!image.hidden)
  }
 }

function mount(main,p){
 vocabulary(main,p);bindPlate(main,p)
 document.body.classList.add('nightReader')
 const bubble=document.createElement('div');bubble.id='nBubble';bubble.hidden=true;document.body.append(bubble)
 const hide=()=>{bubble.hidden=true}
 function outside(e){if(!e.target.closest('.nTerm'))hide()}
 function key(e){if(e.key==='Escape')hide()}
 for(const t of main.querySelectorAll('.nTerm')){
  t.onclick=t.onmouseenter=t.onfocus=()=>{bubble.hidden=false;bubble.textContent=t.dataset.tip;const r=t.getBoundingClientRect();bubble.style.left=Math.max(8,Math.min(innerWidth-bubble.offsetWidth-8,r.left))+'px';bubble.style.top=(r.bottom+bubble.offsetHeight+12<innerHeight?r.bottom+8:r.top-bubble.offsetHeight-8)+'px'}
  t.onmouseleave=t.onblur=hide
 }
 document.addEventListener('pointerdown',outside);window.addEventListener('scroll',hide);document.addEventListener('keydown',key)
 const bars=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)e.target.classList.add('grown')});main.querySelectorAll('.nScale').forEach(b=>bars.observe(b))
 const stops=[...main.querySelectorAll('.simBench')].map(el=>play(el,p))
 return ()=>{bars.disconnect();stops.forEach(f=>f());bubble.remove();document.body.classList.remove('nightReader');document.removeEventListener('pointerdown',outside);window.removeEventListener('scroll',hide);document.removeEventListener('keydown',key)}
}

 async function open(num,rev){
  let n=Number(num||val('last')||1)
  const resume=!num || (firstVisit && performance.getEntriesByType('navigation')[0]?.type==='reload');firstVisit=false
  if(!Number.isInteger(n)||n<1||n>total)n=1
  const id=fmt(n)
  if(os)await loadScenes(n)
  if(rev!==revision)return
  if(!data){
   app.innerHTML='<div class="bookWait">正在翻开讲义…</div>'
   data=await catalog()
   if(!names.length)names.push(...data.map(t=>t.title))
  }
  if(rev!==revision)return
  const p=data.find(v=>v.id===id)
  if(!p){app.innerHTML=`<p>本讲正在排版。<a href="${path(1)}">回到第一讲</a></p>`;return}
  if(!os&&p.sceneBatch)await loadScenes(n,p.sceneBatch)
  if(rev!==revision)return
  save('last',id);font=+val('font')||16
  document.title=p.title
  const stage=units.findLastIndex(u=>n>=u[0])
  const outline=units.map(([start,unit],j)=>{
   const end=(units[j+1]?.[0]||total+1)-1
   const links=data.filter(t=>+t.id>=start&&+t.id<=end).map(t=>
    `<a ${p===t?'class="here" aria-current="page" ':''}href="${path(t.id)}" title="${esc(t.title)}"><i>${t.id}</i><span>${esc(names[+t.id-1])}</span><b data-seen="${t.id}"></b></a>`).join('')
   return `<details ${j===stage?'class="currentUnit" open':''}>
    <summary><span class="unitNo">${fmt(j+1)}</span><span class="unitName">${esc(unit)}</span>
     <small>${fmt(start)}–${fmt(end)}</small>${readerIcon('chevron')}</summary>
    <div class="unitLessons">${links}</div></details>`
  }).join('')
  let fig=0
  function figure(kind){
   const label=`图 ${n}.${++fig}`
   if(kind==='slide')return plate(p)
   if(p.films?.[kind])return player(p,kind)
   if(p.blocks?.[kind])return section(p,kind)
   return '<p class="nGuide">此处的交互内容暂不可用。</p>'
  }
  const prose=p.body.split(/@@(\w+)/g).map((v,i)=>i%2?figure(v):md(v)).join('')
  const challenge=(p.problems||[]).map(x=>`<h3>${esc(x.title)}</h3>${md(x.question)}${deep('看提示',md(x.hint))}${deep('逐步讲解',md(x.solution))}`).join('')
  const jump=(i,prev)=>i<1||i>total?'':`<a href="${path(i)}"><small>${prev?'← 上一讲':'下一讲 →'}</small>${fmt(i)}　${esc(names[i-1])}</a>`
  app.innerHTML=`<div class="readProgress"></div><div class="osLayout">
  <div class="osSide"><div class="osBrand">${icon({os:'book',co:'chip',cn:'globe'}[slug])} ${title} <small>${code}</small></div>
  <button class="osFind">${icon('search')} 搜索全书<kbd title="全站搜索快捷键">Ctrl K</kbd></button>
  <div class="osStat"></div><div class="osMeter"><i></i></div>
  <div class="osOutline">${outline}</div></div>
  <div class="osMain" data-lecture="${id}">
   <div class="osMobile"><button id="osMenu">☰　目录</button><button id="osSearch">搜索全书</button><button class="gloss">查术语</button><button id="osNote">笔记</button></div>
   <div class="osKicker">${title}　 /　 ${units[stage][1]}　 /　 第 ${p.id} 讲</div>
   <h1>${esc(p.title)}</h1>
   <div class="osReadingMeta">${p.placeholder?'课前预览 · 完整讲义待上线':`约 ${Math.max(1,Math.ceil(p.body.length/450))} 分钟阅读 · 含 ${Object.keys(p.films||{}).length} 个互动沙盒`}</div>
   <p class="osLead">${esc(p.lead)}</p>
   <div class="osProse">${prose}
   ${p.quiz.length?'<h2>合上讲义，试着解释</h2>':''}
   ${p.quiz.map(([q,a],i)=>`<details class="osQ"><summary><b>${i+1}</b>${esc(q)}</summary>${md(a)}</details>`).join('')}
   ${challenge?deep(os?'真题挑战 · 中文整理与拓展':'真题挑战 · '+code+' 风格练习',challenge):''}</div>
   <div id="osNotes"><label for="osMemo">我的笔记</label><small id="osSaved">保存在当前浏览器</small><textarea id="osMemo" rows="4" placeholder="试着不用术语，给明天的自己讲明白这一讲。"></textarea></div>
   <div class="osEnd"><button id="osDone"></button><a href="${path(id)}" id="osStart">回到本讲开头 ↑</a></div>
   <div class="osTurn">${jump(n-1,true)}${jump(n+1,false)}</div>
  </div>
  <div class="osRail">
   <div class="fontSet" role="group" aria-label="正文字号"><button data-size="-1" aria-label="缩小字号">A−</button><span aria-live="polite"></span><button data-size="1" aria-label="放大字号">A+</button></div>
   <b>本讲目录</b><div class="osToc"></div>
   <div class="railActions">
    <button class="gloss">${readerIcon('terms')}术语速查</button>
    <button id="osMark">${readerIcon('mark')}<span>稍后复习</span></button>
    <button id="osToNote">${readerIcon('notes')}我的笔记</button>
    <button id="osToLab">${readerIcon('lab')}动手实验</button>
   </div>
  </div></div>`
  const main=$('.osMain'),side=$('.osSide'),memo=$('#osMemo'),heads=[...main.querySelectorAll('.osProse h2')]
  const lab=main.querySelector('.simBench')
  const go=e=>{side.classList.remove('show');e?.scrollIntoView({block:'start'})}
  function size(d=0){font=Math.max(13,Math.min(24,font+d));main.style.setProperty('--sz',font+'px');$('.fontSet span').textContent=font+' px';save('font',font);for(const b of main.parentElement.querySelectorAll('[data-size]')){b.disabled=+b.dataset.size<0?font===13:font===24;b.title=b.disabled?'已达字号边界 '+font+' px':b.getAttribute('aria-label')}}
  if(!lab)$('#osToLab').hidden=true
  size()
  document.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>size(+b.dataset.size))
  const sectionName=h=>h.textContent.trim().replace(/^(?:开场|[0-9０-９]{1,2}|[一二三四五六七八九十]{1,3})(?:[.．、][\s　]*|[\s　]+)/u,'')
  $('.osToc').innerHTML=heads.map(h=>`<button>${esc(sectionName(h))}</button>`).join('')
  const toc=[...document.querySelectorAll('.osToc button')]
  toc.forEach((b,i)=>b.onclick=()=>go(heads[i]))
  $('#osStart').onclick=e=>{e.preventDefault();window.scrollTo(0,0)}
  function revealIn(list,item){
   if(!item||!list.clientHeight)return
   const box=list.getBoundingClientRect(),row=item.getBoundingClientRect()
   if(row.top<box.top||row.bottom>box.bottom)list.scrollTop+=row.top-box.top-(box.height-row.height)/2
  }
  const revealLesson=()=>revealIn(side.querySelector('.osOutline'),side.querySelector('.here'))
  $('#osMenu').onclick=()=>{if(side.classList.toggle('show'))revealLesson()}
  $('#osToNote').onclick=$('#osNote').onclick=()=>{go($('#osNotes'));memo.focus({preventScroll:true})}
  $('#osToLab').onclick=()=>go(lab)
  $('#osSearch').onclick=$('.osFind').onclick=()=>find()
  document.querySelectorAll('.gloss').forEach(b=>b.onclick=()=>glossary(p))
  memo.value=val('memo'+id);memo.oninput=()=>{save('memo'+id,memo.value);$('#osSaved').textContent=localStorage.getItem(stem+'memo'+id)===memo.value?'已保存到此浏览器':'未能持久保存'}
  function refresh(){
   let total=data.filter(t=>val('done'+t.id)).length
   $('.osMeter i').style.width=total/data.length*100+'%'
   $('.osStat').textContent=`已读 ${total} / ${data.length} 讲　·　${data.filter(t=>val('mark'+t.id)).length} 讲待复习`
   side.querySelectorAll('[data-seen]').forEach(b=>{
    const i=b.dataset.seen,marked=!!val('mark'+i)
    b.textContent=marked?'★':val('done'+i)?'✓':''
    b.classList.toggle('marked',marked)
   })
   $('#osDone').textContent=val('done'+id)?'✓ 已读完　·　撤销':'读完这一讲 ✓'
   const marked=!!val('mark'+id)
   $('#osMark').setAttribute('aria-pressed',String(marked))
   $('#osMark span').textContent=marked?'已加入复习':'稍后复习'
  }
  refresh()
  $('#osDone').onclick=()=>{save('done'+id,val('done'+id)?'':'1');refresh();if(val('done'+id))toast('已记下第 '+n+' 讲的进度')}
  $('#osMark').onclick=()=>{save('mark'+id,val('mark'+id)?'':'1');refresh()}
  const dispose=mount(main,p);highlight(main)
  function key(e){if(!modal.open&&e.key==='Escape')side.classList.remove('show')}
  let last=-1,readY=0,bar=$('.readProgress')
  function scroll(){
    if(location.hash.split('/')[0]==='#'+slug)readY=window.scrollY; const measure=window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)
    bar.style.transform='scaleX('+Math.min(1,measure)+')'
    let j=Math.max(0,heads.findLastIndex(h=>h.getBoundingClientRect().top<145))
    if(j!==last){
     toc[last]?.classList.remove('is');toc[last]?.removeAttribute('aria-current')
     toc[j]?.classList.add('is');toc[j]?.setAttribute('aria-current','location')
     revealIn($('.osToc'),toc[j])
     last=j
    }
  }
  function outside(e){if(!side.contains(e.target)&&!e.target.closest('#osMenu')||e.target.closest('.osOutline a'))side.classList.remove('show')}
  document.addEventListener('click',outside);window.addEventListener('keydown',key);window.addEventListener('scroll',scroll,{passive:true})
  const remember=()=>save('ny'+id,Math.round(Math.max(0,readY)))
  window.addEventListener('pagehide',remember)
  stop=()=>{dispose();window.removeEventListener('pagehide',remember);window.removeEventListener('keydown',key);window.removeEventListener('scroll',scroll);document.removeEventListener('click',outside);remember()}
  revealLesson()
  const image=main.querySelector('img[src]:not([hidden])')
  await image?.decode().catch(()=>{})
  if(rev!==revision)return
  if(resume)window.scrollTo(0,+val('ny'+id)||0)
  scroll()
 }
 function find(query=''){
  pop(`<h2>搜索${title}讲义</h2><input id="osQuery" placeholder="输入讲次、关键词或英文术语"><button id="osStars">只看待复习</button><div id="osHits"></div>`)
  const q=$('#osQuery');q.value=query
  let stars=false
  function update(){
   let str=q.value.trim().toLowerCase()
   $('#osHits').innerHTML=data.filter(x=>!stars||val('mark'+x.id)).map(x=>{
    let t=[x.id,names[x.id-1],names[x.id-1]===x.title?'':x.title,x.lead,x.body,JSON.stringify(x.blocks||{}),...Object.entries(x.terms||{}).flat(),x.caption,...x.quiz.flat(),...(x.problems||[]).map(t=>t.title+t.question),val('memo'+x.id)].join(' ').replace(/@@\w+|[`#*]/g,'').replace(/\s+/g,' '),i=t.toLowerCase().indexOf(str)
    if(i<0)return ''
    return `<a href="${path(x.id)}"><strong>${x.id}　${esc(x.title)}</strong><small>${esc(t.slice(Math.max(0,i-24),i))}<mark>${esc(t.slice(i,i+str.length))}</mark>${esc(t.slice(i+str.length,i+str.length+54))}…</small></a>`
   }).join('')||'<p>没有找到匹配的讲次。</p>'
   $('#osHits').onclick=e=>{const a=e.target.closest('a');if(!a)return;modal.close();if(a.hash===location.hash)window.scrollTo(0,0)}
  }
  q.oninput=update;$('#osStars').onclick=e=>{stars=!stars;e.target.textContent=stars?'查看全部':'只看待复习';update()};update();q.focus()
 }
 const token=(kind,s)=>kind?'<span class="cm-'+esc(kind)+'">'+esc(s)+'</span>':esc(s)
 function cHighlighter(lang){
  const mode=CodeMirror.getMode({indentUnit:4},lang==='cpp'?'text/x-c++src':'text/x-csrc')
  const state=CodeMirror.startState(mode)
  return line=>{
   const stream=new CodeMirror.StringStream(line)
   let html=''
   while(!stream.eol()){
    stream.start=stream.pos
    const key=mode.token(stream,state)
    if(stream.pos<=stream.start)stream.next()
    html+=token(key,stream.current())
   }
   return html
  }
 }
 function asmHighlighter(lang){
  const registers=lang==='x86'?/^(?:[er](?:[abcd]x|[ds]i|[bs]p)|r(?:[89]|1[0-5]))$/i:
   /^(?:x(?:[12]?\d|3[01])|zero|ra|[sgt]p|fp|a[0-7]|t[0-6]|s(?:\d|1[01]))$/i
  return line=>{
   // Only the first word after an optional label is an opcode. Keep dotted atomic suffixes intact.
   let opcode=true,html='',end=0
   for(const m of line.matchAll(/#.*|[.a-z_]\w*(?:\.\w+)*:?|[+-]?(?:0x[\da-f]+|0b[01]+|\d+):?/gi)){
    const s=m[0],label=s.endsWith(':')
    const kind=s.startsWith('#')?'comment':label?'def':/^[+\-\d]/.test(s)?'number':
     opcode?(s.startsWith('.')?'meta':'keyword'):registers.test(s)?'register':''
    html+=esc(line.slice(end,m.index))+token(kind,s)
    if(!label)opcode=false
    end=m.index+s.length
   }
   return html+esc(line.slice(end))
  }
 }
 function pythonLine(line){
  const parts=/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#.*|\b(?:0[xX][\da-fA-F]+|0[bB][01]+|\d+(?:\.\d+)?)\b|[a-zA-Z_]\w*/g
  let html='',end=0
  for(const m of line.matchAll(parts)){
   const s=m[0]
   const kind=s[0]==='#'?'comment':/^["']/.test(s)?'string':/^\d/.test(s)?'number':
    /^(?:and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|True|False|None)$/.test(s)?'keyword':
    /^\s*\(/.test(line.slice(m.index+s.length))?'def':''
   html+=esc(line.slice(end,m.index))+token(kind,s)
   end=m.index+s.length
  }
  return html+esc(line.slice(end))
 }
 function highlight(root){
  for(const code of root.querySelectorAll('pre > code')){
   const src=code.textContent.trimEnd(),pre=code.parentElement
   const lang=code.className.match(/\blanguage-([\w+-]+)/)?.[1]?.toLowerCase()
   let title,render
   if(lang==='text'||(!lang&&/[\u2500-\u257f→]/u.test(src))){
    title='结构示意图'
   }else if(lang==='asm'||lang==='x86'){
    title=lang==='asm'?'RISC-V 汇编':'x86 汇编'
    render=asmHighlighter(lang)
   }else if(['sh','bash','shell'].includes(lang)){
    title=slug==='cn'?'终端命令 / 抓包记录':'终端命令'
   }else if(lang==='python'||lang==='py'){
    title='Python · 教学片段'
    render=pythonLine
   }else if(lang==='pseudo'||lang==='pseudocode'){
    title='伪代码'
   }else if(lang==='c'||lang==='cpp'||lang==='c++'){
    const cpp=lang!=='c'
    const pseudo=!cpp&&(/伪代码/.test(src)||(slug==='os'&&['08','11','12','16'].includes(root.dataset.lecture)))
    title=pseudo?'C 风格伪代码':(cpp?'C++':'C')+
     (/pthread_|\b(?:fork|waitpid|fsync|read|write)\s*\(|unistd\.h/.test(src)?' · POSIX 接口':/\bint main\s*\(/.test(src)?' · 完整示例':' · 教学片段')
    render=cHighlighter(cpp?'cpp':'c')
   }else title='推演 / 伪代码'
   pre.classList.add('osCode')
   if(render)code.innerHTML=src.split('\n').map(line=>'<span class="codeLine">'+(render(line)||' ')+'</span>').join('')
   else{pre.classList.add('plainCode');code.textContent=src}
   const cap=document.createElement('div'),copy=document.createElement('button')
   cap.className='codeHead';cap.textContent=title
   copy.textContent=title==='结构示意图'?'复制图示':'复制代码'
   copy.onclick=async()=>{await navigator.clipboard.writeText(src);toast('已复制')}
   cap.append(copy);pre.before(cap)
  }
 }
 return {slug,title,code,open,leave,catalog,read:val,find}
}
const OSBook=createBook({slug:'os',title:'操作系统',code:'CS 162',total:29,units:osUnits,names:osTitles,lexicon:osLexicon,async loadScenes(n){
  if(n>=2&&n<=4)await import("./scenes02_04.js?v=2")
  else if(n>=5&&n<=7)await import("./scenes05_07.js")
  else if(n>=8&&n<=10)await import("./scenes08_10.js")
  else if(n>=11&&n<=13)await import("./scenes11_13.js")
  else if(n>=14&&n<=16)await import("./scenes14_16.js")
  else if(n>=17&&n<=19)await import("./scenes17_19.js")
  else if(n>=20&&n<=22)await import("./scenes20_22.js")
  else if(n>=23&&n<=25)await import("./scenes23_25.js")
  else if(n>=26&&n<=29)await import("./scenes26_29.js")
  if(n<=7)await import("./scenesPlusA.js")
  else if(n<=14)await import("./scenesPlusB.js")
  else if(n<=21)await import("./scenesPlusC.js")
  else await import("./scenesPlusD.js")
}})
const COBook=createBook({slug:'co',title:'组成原理',code:'CS 61C',base:'courses/co/',total:37,
 names:[
  '计算机体系结构六大思想','数字表示、进制与补码','C 语言底层模型与编译','C 指针、数组与字符串',
  'C 堆栈与动态内存管理','泛型指针与函数指针','字节序、位运算与抽象数据类型','IEEE 754 浮点与精度',
  'RISC-V 指令与寄存器','数据传送与字节寻址','分支、比较与位操作','函数调用、栈帧与调用约定',
  'R/I/S/B 型指令编码','U/J 型、大常数与伪指令','编译、汇编、链接与装载','同步数字系统与逻辑门',
  '组合逻辑与布尔代数化简','时序约束与有限状态机','加法器与 ALU 设计','单周期取指与 R/I 型通路',
  'S/B/U/J 型数据通路','单周期时序与控制逻辑','五级流水线处理器','结构冒险与数据冒险',
  '前递、停顿与控制冒险','存储层次与直接映射缓存','缓存地址拆分与命中推演','缓存写策略与三类缺失',
  '组相联与多级缓存性能','功耗墙、阿姆达尔与弗林分类','数据级并行与 SIMD','多核并行与 OpenMP',
  'RISC-V 原子同步','MESI 一致性与伪共享','虚拟地址翻译与页表','TLB 与一级缓存协作',
  '超级计算与 AI 硬件'
 ],
 units:[[1,'导论、数制与 C 语言底层'],[8,'浮点数与 RISC-V 汇编'],[16,'数字逻辑与硬件电路'],[20,'RISC-V 单周期处理器'],[23,'五级流水线与冒险'],[26,'缓存体系'],[30,'并行计算与多核架构'],[35,'虚拟内存与体系结构终章']],
 lexicon:[['ISA','指令集架构','软件能使用的机器指令和寄存器等约定。'],['ALU','算术逻辑单元','执行加法、比较和位运算等操作的电路。'],['Pipeline','流水线','把处理指令的过程分段，让不同指令同时占用不同段。'],['Cache','缓存','在靠近处理器的位置保留可能很快再用的数据。'],['SIMD','单指令多数据','用一条指令同时处理多份数据。'],['TLB','翻译后备缓冲器','暂存近期的虚拟地址到物理地址翻译。'],['AMAT','平均访存时间','命中耗时加上未命中率乘额外代价。']],
 async loadScenes(n,batch){
  // Set sceneBatch to e.g. "01_03" on lectures with a published module.
  const [lo,hi]=batch.split('_').map(Number)
  if(!/^\d{2}_\d{2}$/.test(batch)||n<lo||n>hi)throw Error('计组动效批次无效')
  await import('./co/coScenes'+batch+'.js')

 }
})
const CNBook=createBook({slug:'cn',title:'计算机网络',code:'CS 168',base:'courses/cn/',total:26,
 names:[
  '互联网结构与分组传输','分组交换与协议封装','IP 寻址与网络分层','沙漏模型与端到端原则',
  '路由原理与最小成本路径','距离向量与计数到无穷','链路状态、洪泛与 OSPF','路由器与最长前缀匹配',
  '自治系统与 BGP 商业策略','BGP 实现与 IP 报头','传输层与可靠交付','TCP 握手、重传与流控',
  '拥塞、公平性与 AIMD','拥塞控制算法与主动队列管理','DNS 分层命名与解析','HTTP 演进与 CDN',
  '以太网自学习与生成树','从获取地址到安全访问网页','数据中心与胖树拓扑','ECMP 与网络虚拟化',
  'SDN 与 OpenFlow','内核旁路、零拷贝与 RDMA','IP 组播与一对多分发','分布式训练与集合通信',
  'Wi-Fi 竞争与隐藏终端','蜂窝网络、基站切换与漫游'
 ],
 units:[
  [1,'互联网架构与设计哲学'],
  [5,'路由算法、路由器与 BGP'],
  [11,'可靠传输、TCP 与拥塞控制'],
  [15,'应用层与链路层'],
  [19,'数据中心与主机加速'],
  [23,'组播与分布式 AI 通信'],
  [25,'无线与移动蜂窝网络']
 ],
 async loadScenes(n,batch){
  if(!/^\d{2}_\d{2}$/.test(batch))throw Error('计网动效批次无效')
  const [lo,hi]=batch.split('_').map(Number)
  if(n<lo||n>hi)throw Error('计网动效批次与讲次不符')
  await import('./cn/cnScenes'+batch+'.js')
 }
})
const courseBooks=[COBook,OSBook,CNBook]

