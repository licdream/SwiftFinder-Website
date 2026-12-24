;(() => {
  const field=document.getElementById('orbits')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const turn=Math.PI*2
  const random=(min,max)=>min+Math.random()*(max-min)
  const mix=(a,b,t)=>a+(b-a)*t
  const rings=[8,14,18].map((count,i)=>({
    radius:58+i*40, speed:.52-i*.12,
    dots:Array.from({length:count},()=>{
      const node=document.createElement('i')
      field.append(node)
      return {
        node, size:random(1.2,3.1), opacity:random(.22,.77),
        u:Math.random(), v:Math.random(), angle:0,
        phase:random(0,turn), speed:random(.12,.32)
      }
    })
  }))
  const dots=rings.flatMap(ring=>ring.dots)
  let width, height, pointer, rect, frame, last, x=0, y=0, order=0, time=0

  // Free positions keep drifting while the dots are in orbit.
  function roam(dot){
    const phase=dot.phase+time*dot.speed
    dot.x=width*(.5+.49*Math.sin(dot.u*turn+time*.016))+24*Math.cos(phase)
    dot.y=height*(.5+.49*Math.sin(dot.v*turn+time*.023))+24*Math.sin(phase)
  }
  function align(){
    for(const {dots} of rings){
      for(const dot of dots)dot.angle=Math.atan2(dot.y-y,dot.x-x)
      dots.sort((a,b)=>a.angle-b.angle)
      const step=turn/dots.length
      const start=dots.reduce((sum,d,i)=>sum+d.angle-i*step,0)/dots.length
      dots.forEach((dot,i)=>dot.angle=start+i*step)
    }
  }
  function locate(){
    const hit=pointer && document.elementFromPoint(pointer.x,pointer.y)
    const target=hit?.closest('button:enabled,a[href],summary,[role="button"]:not([aria-disabled="true"])')
    rect=target?.getBoundingClientRect()
  }
  function resize(){
    width=field.clientWidth
    height=field.clientHeight
    locate()
  }
  function draw(now){
    const dt=Math.max(0,Math.min(.05,(now-last)/1000))
    last=now
    time+=dt
    for(const dot of dots)roam(dot)
    if(rect){
      const follow=order===0?1:1-Math.exp(-dt*23)
      x=mix(x,rect.left+rect.width/2,follow)
      y=mix(y,rect.top+rect.height/2,follow)
      if(order===0)align()
    }
    order=Math.max(0,Math.min(1,order+dt*(rect?2.5:-1.6)))
    const ease=order*order*(3-2*order)
    for(const ring of rings){
      const distance=ring.radius*1.4
      const opacity=1-Math.pow(ring.radius/160,1.5)
      for(const dot of ring.dots){
        dot.angle+=dt*ring.speed
        const px=mix(dot.x,x+distance*Math.cos(dot.angle),ease)
        const py=mix(dot.y,y+distance*Math.sin(dot.angle),ease)
        const size=mix(dot.size,3.2-ring.radius*.009,ease)
        dot.node.style.transform='translate3d('+px+'px,'+py+'px,0) scale('+size/3+')'
        if(order!==dot.lastOrder){
          dot.node.style.opacity=mix(dot.opacity,opacity,ease)
          dot.lastOrder=order
        }
      }
    }
    frame=requestAnimationFrame(draw)
  }
  function release(){
    pointer=rect=null
  }
  function sync(){
    cancelAnimationFrame(frame)
    release()
    order=0
    const active=!document.hidden && !motion.matches
    field.classList.toggle('visible',active)
    if(active){
      resize()
      last=performance.now()
      frame=requestAnimationFrame(draw)
    }
  }
  addEventListener('pointermove',event=>{
    if(motion.matches || event.pointerType==='touch')return
    pointer={x:event.clientX,y:event.clientY}
    locate()
  },{passive:true})
  addEventListener('scroll',locate,{capture:true,passive:true})
  addEventListener('resize',resize)
  document.documentElement.addEventListener('pointerleave',release)
  addEventListener('blur',release)
  addEventListener('pointercancel',release)
  document.addEventListener('visibilitychange',sync)
  motion.addEventListener('change',sync)
  sync()
})()
