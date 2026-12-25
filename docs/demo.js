const el=id=>document.getElementById(id)
const q=el('query'), tabs=[...document.querySelectorAll('.tabs button')]
const paths=['Projects/demo-kit/src','Projects/demo-kit/client/src','Projects/demo-kit/server/src','Projects/demo-kit/packages/web/src','Projects/demo-kit/src/main.swift','Projects/demo-kit/client/src/index.html','Projects/demo-kit/server/src/server.js','Projects/demo-kit/packages/web/src/index.ts','Documents/demo-kit src.md','Documents/项目资料','Documents/项目资料/预算.pdf','Documents/项目资料/合同.pdf','Documents/Travel/Photos','Documents/Travel/Photos/Beach.jpg','Documents/Annual Report.pdf']
const items=paths.map(path=>({path,name:path.split('/').pop(),dir:!path.includes('.')}))
items.push(
  {path:'Applications/Google Chrome.app',name:'Google Chrome',dir:false,app:true,aliases:['chrome']},
  {path:'Applications/DingTalk.app',name:'钉钉',dir:false,app:true,aliases:['dingtalk','dingding','dd']},
  {path:'Documents/Chrome.pdf',name:'Chrome.pdf',dir:false}
)
const historyStack=[]
let english=false,scope=0,selected=0,results=[]
const t=(zh,en)=>english?en:zh
function button(label,action){
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=action
  return b
}
function back(depth){
  while(historyStack.length>depth){
    const prev=historyStack.pop()
    q.value=prev.query
    selected=prev.index
    scope=prev.scope
  }
  render()
  q.focus()
}
function enter(i){
  const item=results[i]
  if(!item)return
  selected=i
  if(!item.dir){
    render()
    el('status').textContent=(item.app?'/':'~/')+item.path
    return
  }
  historyStack.push({item,query:q.value,index:i,scope})
  selected=scope=0
  q.value=''
  render()
  q.focus()
}
function render(){
  const parent=historyStack.at(-1)?.item.path
  const query=q.value.trim().toLowerCase()
  const appsOnly=query.startsWith('app:')
  const term=(appsOnly?query.slice(4):query).trim().replace(/^"(.+)"$/, '$1')
  const words=term.split(/\s+/)
  results=items.filter(item=>{
    if(scope && item.dir!==(scope===1))return false
    if(parent && !item.path.startsWith(parent+'/'))return false
    if(item.app)return [item.name.toLowerCase(),item.path.split('/').pop().toLowerCase(),...item.aliases].some(name=>name.includes(term))
    if(appsOnly)return false
    const path=item.path.slice(parent?parent.length+1:0).toLowerCase()
    if(parent && !q.value && path.includes('/'))return false
    let pos=0
    return words.every((w,i)=>{
      if(w.startsWith('ext:'))return !item.dir && path.endsWith('.'+w.slice(4))
      if(w.startsWith('folder:'))return item.dir && item.name.toLowerCase().includes(w.slice(7))
      if(w==='xmzl'||w==='xiangmuziliao')w='项目资料'
      const found=path.indexOf(w,pos)
      pos=found+w.length
      return found>=0 && (i<words.length-1||item.name.toLowerCase().includes(w))
    })
  }).sort((a,b)=>Number(!!b.app)-Number(!!a.app)||Number(b.dir)-Number(a.dir))
  if(selected>=results.length)selected=0
  const crumb=el('crumb')
  crumb.replaceChildren()
  if(parent){
    crumb.append(button(t('全部','All'),()=>back(0)))
    historyStack.forEach((h,i)=>crumb.append('  ›  ',button(h.item.name,()=>back(i+1))))
  }
  tabs.forEach((tab,i)=>{tab.classList.toggle('active',scope===i);tab.setAttribute('aria-pressed',scope===i)})
  const list=el('rows')
  list.replaceChildren()
  results.forEach((item,i)=>{
    const row=button('',()=>enter(i))
    row.className='row'+(selected===i?' selected':'')
    const icon=document.createElement('i')
    if(!item.dir)icon.className=item.app?'app':'file'
    const text=document.createElement('span'),name=document.createElement('strong'),sub=document.createElement('small')
    name.textContent=item.name
    if(item.app){
      const badge=document.createElement('b')
      badge.textContent='APP'
      name.append(badge)
    }
    sub.textContent=(item.app?'/':'~/')+item.path.slice(0,item.path.lastIndexOf('/'))
    text.append(name,sub)
    row.append(icon,text)
    list.append(row)
  })
  if(!results.length)list.append(t('未找到示例，试试下方的搜索词。','No matches. Try an example below.'))
  el('status').textContent=results.length+t(' 项',' results')
  const item=results[selected]
  const action=item?.dir?t('访达中打开','Open in Finder'):item?.app?t('启动','Launch'):t('打开','Open')
  el('status').nextElementSibling.textContent=item
    ? t('↑ ↓ 选择　 ↵ '+action+'　 ⌫ 返回','↑ ↓ Select　 ↵ '+action+'　 ⌫ Back')
    : ''
  const row=list.children[selected]
  if(row)list.scrollTop=Math.max(0,row.offsetTop-list.offsetTop-155)
}
function example(value){
  historyStack.length=scope=selected=0
  q.value=value
  render()
  q.focus({preventScroll:true})
  q.select()
}
tabs.forEach((tab,i)=>tab.onclick=()=>{scope=i;selected=0;render();q.focus()})
document.querySelectorAll('.examples button').forEach(b=>b.onclick=()=>example(b.textContent))
q.oninput=()=>{selected=0;render()}
q.onkeydown=e=>{
  if(e.isComposing)return
  if(['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    selected=Math.min(Math.max(0,results.length-1),Math.max(0,selected+(e.key==='ArrowDown'?1:-1)))
    render()
  }else if(e.key==='Enter'&&!e.metaKey)enter(selected)
  else if(e.key==='Backspace'&&!q.value&&historyStack.length){e.preventDefault();back(historyStack.length-1)}
}
el('try').onclick=()=>example('demo-kit src')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const scenes=[...document.querySelectorAll('[data-scene]')]
const movie=el('recording'), play=el('play')
const ring=play.querySelector('circle')
let current=0, visible=false, playing=!reduced.matches
let progressFrame
function progress(){
  ring.setAttribute('stroke-dashoffset',1-(movie.currentTime/movie.duration||0))
  if(!movie.paused)progressFrame=requestAnimationFrame(progress)
}
function playbackLabel(){
  const pause=playing && visible
  play.dataset.playing=String(pause)
  play.setAttribute('aria-label',pause?t('暂停演示','Pause demo'):t('播放演示','Play demo'))
}
function syncPlayback(){
  playbackLabel()
  if(!playing || !visible || document.hidden){movie.pause();return}
  const src=movie.src
  movie.play().catch(error=>{
    if(error.name==='AbortError'||src!==movie.src)return
    playing=false
    playbackLabel()
  })
}
movie.onplaying=()=>{cancelAnimationFrame(progressFrame);progress()}
movie.onpause=()=>cancelAnimationFrame(progressFrame)
play.onclick=()=>{playing=!playing;syncPlayback()}
document.addEventListener('visibilitychange',syncPlayback)
new IntersectionObserver(([entry])=>{
  visible=entry.intersectionRatio>=.3
  syncPlayback()
},{threshold:.3}).observe(movie)

function walkthrough(index=current){
  const changed=current!==index
  current=index
  scenes.forEach((button,i)=>{
    button.setAttribute('aria-pressed',String(i===current))
    el('caption').children[i].hidden=i!==current
  })
  el('scenes').style.setProperty('--slide',current*100+'%')
  const base='demos/'+scenes[current].dataset.scene+'-'+t('zh-Hans','en')
  movie.poster=base+'.jpg'
  movie.src=base+'.mp4'
  movie.muted=true
  movie.setAttribute('aria-label',scenes[current].textContent)
  ring.setAttribute('stroke-dashoffset','1')
  if(changed)movie.parentNode.classList.add('changed')
  syncPlayback()
}
movie.onanimationend=()=>movie.parentNode.classList.remove('changed')
scenes.forEach((button,i)=>button.onclick=()=>{if(current!==i)walkthrough(i)})

const layers=[['sun',22,-68],['ridgeLayer',0,10],['water',0,10],['cliffs',0,24],['shore',0,46]]
let pending=false
function updateMotion(){
  pending=false
  const coast=el('demo').getBoundingClientRect()
  const offscreen=coast.bottom<=0 || coast.top>=innerHeight
  el('demo').classList.toggle('offscreen',offscreen)
  if(!offscreen || reduced.matches){
    const amount=reduced.matches?0:Math.min(1,Math.max(0,(innerHeight*.5-coast.top)/innerHeight))
    for(const [id,x,y] of layers)el(id).style.transform='translate('+x*amount+'px,'+y*amount+'px)'
  }
}
function scheduleMotion(){
  if(!pending){pending=true;requestAnimationFrame(updateMotion)}
}
addEventListener('scroll',scheduleMotion,{passive:true})
addEventListener('resize',scheduleMotion)
reduced.addEventListener('change',()=>{
  playing=!reduced.matches
  walkthrough()
  scheduleMotion()
})
scheduleMotion()
function language(){
  document.documentElement.lang=english?'en':'zh-CN'
  document.title=t('SwiftFinder — macOS 本地文件搜索','SwiftFinder — Local file search for macOS')
  el('lang').textContent=t('English','简体中文')
  document.querySelectorAll('[data-en]').forEach(n=>{n.dataset.zh??=n.textContent;n.textContent=t(n.dataset.zh,n.dataset.en)})
  walkthrough()
  q.placeholder=t('搜索演示文件','Search sample files')
  render()
}
el('lang').onclick=()=>{english=!english;language()}
english=!navigator.language.startsWith('zh')
language()
