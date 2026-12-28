(() => {
  'use strict';
  const find = s => document.querySelector(s);
  const main = find('main'), stage = find('.stage'), stack = find('.stack');
  const metal = find('.metal'), face = find('.face'), letter = find('.sheet');
  const action = find('.action'), pendant = find('.pendant');
  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
  const pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const mix = (a,b,t) => a + (b-a)*t;
  const limit = (v,a,b) => Math.max(a,Math.min(b,v));
  const ease = t => (1 - cos(t * pi))*.5;
  const style = (el,props) => Object.assign(el.style, props);
  const controls=find('.controls'), hint=find('.hint'), lid=find('.lid');
  const ribbon=find('.spiral'), copy=find('.reader');
  const lines=selector=>[...copy.querySelectorAll(selector)].map(el=>el.textContent);
  const layer=find('.prints'),viewer=find('#viewer'),note=find('#note'),read=find('.read');
  const photos=makePrints(layer,viewer,jump);
  const coil=makeSpiral(ribbon,find('.page'),lines('.dedication span'),find('.reader h1').textContent,photos);
  read.onclick=()=>{note.showModal();find('.reading').scrollTop=0;find('.reading').focus({preventScroll:true})};
  note.querySelector('.return').onclick=()=>note.close();
  note.addEventListener('click',e=>{if(e.target===find('.reading'))note.close()});
  let unit=1,opened=1,w=0,h=0,top=0,bottom=0,base=0,controlY=0;
  let open=false, progress=0, moving=false, frame=0, last=0;
  let tx=0,ty=0,x=0,y=0,light=0,shine=0;
  let drag=null,ox=-69,oy=166,vx=0,vy=0,angle=18,spin=0;
  let phase=0,goal=0,pull=0,swipe=null,velocity=0;
  const ramp=(a,b,p)=>ease(limit((p-a)/(b-a),0,1));
  function measure(){
    w=window.innerWidth;h=window.innerHeight;
    unit=Math.min(w/942,h/778,1.1);
    opened=Math.min(.81,w/950,h/1392);
    const gap=limit(h*.078,34,Math.min(78,w*.138));
    top=h*.5-limit(gap*.55,24,45);
    bottom=top+unit*242.5+gap;
    controlY=h-limit(h*.06,30,58);
    base=controlY-limit(h*.058,29,56)-392*opened;
    const bandWidth=Math.min(w*.985,opened*(w<590?916:780));
    const bandHeight=base+166*opened;
    for(const el of [ribbon,layer])style(el,{width:bandWidth/opened+'em',height:bandHeight/opened+'em',bottom:'226em'});
    coil.resize(bandWidth,bandHeight,w<590);
    const touch=matchMedia('(pointer:coarse)').matches;
    hint.querySelector('span').textContent=(touch?'swipe':'scroll')+(w<415?'':' to spin');
    compose();
  }
  function compose(){
    const p=progress, seat=ramp(.02,.53,p);
    const fold=ramp(.24,.58,p);
    pull=ramp(.43,1,p);
    const current=mix(unit,opened,seat);
    const posY=mix(top,base+opened*196,seat);
    stage.style.setProperty('--u',current+'px');
    style(stage,{top:posY+'px',left:'calc(50% + '+mix(43,0,seat)+'em)'});
    const t=1-seat;
    metal.style.transform='translate('+(-11*t)+'em,'+(-10*t)+'em) rotate('+(-4.6*t)+'deg)';
    const slip=ramp(0,.38,p);
    style(letter,{transform:'translate('+(19*(1-slip))+'em,'+(14*(1-slip))+'em) rotate('+(6.7*(1-slip))+'deg) scale('+(1-slip*.12)+')',opacity:1-ramp(.24,.38,p),visibility:p>.4?'hidden':'visible'});
    metal.style.setProperty('--cut',fold*148+'em');
    metal.style.setProperty('--fold',fold);
    metal.style.setProperty('--extra',fold*66+'em');
    metal.style.setProperty('--wordScale',1-fold*.23);
    metal.style.setProperty('--paperOpacity',ramp(.43,.5,p));
    lid.style.transform='rotateX('+((1-fold)*145)+'deg)';
    if(pull>0)coil.draw(phase,pull);else layer.hidden=true;
    const over=p>.5;
    hint.hidden=read.hidden=!over;
    const alpha=(1-ramp(.02,.2,p))+ramp(.84,1,p);
    style(controls,{top:mix(bottom,controlY,seat)+'px',opacity:alpha,pointerEvents:alpha<.2?'none':'auto'});
    if(over!==(action.getAttribute('aria-expanded')==='true')){
      action.setAttribute('aria-expanded',over);
      action.querySelector('span').textContent=over?'close letter':'open letter';
    }
  }
  // Let the reader stop on a complete pair of lines, even with short swipes.
  let settleTimer,origin=null;
  function settle(){
    clearTimeout(settleTimer);
    if(!open||swipe||origin===null)return;
    const distance=goal-origin;
    let landing=Math.round(goal);
    if(landing===origin&&Math.abs(distance)>.075)landing+=Math.sign(distance);
    origin=null;
    goal=limit(landing,0,coil.end);wake();
  }
  function jump(value){
    clearTimeout(settleTimer);
    origin=null;swipe=null;
    phase=goal=limit(value,0,coil.end);
    if(open)coil.draw(phase,pull);
  }
  function setOpen(next){
    if(next===open||drag)return;
    clearTimeout(settleTimer);origin=null;
    open=next;
    if(progress===0)phase=goal=0;
    swipe=null;velocity=0;tx=ty=shine=0;
    stage.classList.toggle('is-open',open);
    copy.setAttribute('aria-hidden',!open);
    face.setAttribute('aria-expanded',open);
    face.setAttribute('aria-label',open?'close letter':'to malcolm, open letter');
    if(prefersStill.matches){
      progress=open?1:0;
      compose();return;
    }
    stage.classList.add('moving');
    moving=true;
    vx+=(open?-2:1.4);
    spin+=(open?1.65:-1.95);
    wake();
  }

  function turn(delta){
    if(origin===null)origin=goal;
    goal=limit(goal+delta,0,coil.end);
    clearTimeout(settleTimer);
    if(!swipe)settleTimer=setTimeout(settle,230);
    wake();
  }
  window.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||drag||note.open||viewer.open)return;
    const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?h:1);
    e.preventDefault();
    if(!open){
      if(d>0 && !moving)setOpen(true);
      return;
    }
    if(progress>.9)turn(limit(d,-340,340)/limit(h*.42,300,460));
  },{passive:false});
  window.addEventListener('keydown',e=>{
    if(note.open||viewer.open||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='Escape'){setOpen(false);return}
    if((e.key==='Home'||e.key==='End')&&open){e.preventDefault();jump(e.key==='Home'?0:coil.end);return}
    const delta={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1,PageDown:3,PageUp:-3}[e.key];
    if(!delta)return;
    e.preventDefault();
    if(!open&&delta>0)setOpen(true);
    else if(open){clearTimeout(settleTimer);origin=null;goal=limit(Math.round(goal)+delta,0,coil.end);wake()}
  });
  main.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag||moving||e.target.closest('.pendant,.controls') || (!open && e.target.closest('.face')))return;

    const cover=!!e.target.closest('.face');
    if(cover)dragged=false;
    swipe={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now(),cover,distance:0};velocity=0;
    const target=cover?face:e.target.closest('.print')||main;
    target.setPointerCapture(e.pointerId);
  });
  main.addEventListener('pointermove',e=>{
    if(!swipe||swipe.id!==e.pointerId)return;
    const dx=swipe.x-e.clientX,dy=swipe.y-e.clientY,now=performance.now();
    if(Math.hypot(dx,dy)<1)return;
    swipe.distance+=Math.hypot(dx,dy);
    if(swipe.cover && swipe.distance>7)dragged=true;
    if(!open){
      if(dy>32)setOpen(true);
      return;
    }
    const delta=(Math.abs(dy)>Math.abs(dx)?dy:dx)/limit(h*.27,160,285);
    velocity=mix(velocity,delta*16.67/Math.max(9,now-swipe.t),.43);
    turn(delta);
    swipe.x=e.clientX;swipe.y=e.clientY;swipe.t=now;
  });
  main.addEventListener('lostpointercapture',e=>{
    if(!swipe||swipe.id!==e.pointerId)return;
    if(open&&!prefersStill.matches && performance.now()-swipe.t<90)turn(limit(velocity*3.3,-.66,.66));
    swipe=null;
    settle();
  });
  // Treat dragging across the cover as a light study. Only a tap opens it.
  let touchStart=null, dragged=false;
  face.addEventListener('pointerdown', e=>{
    if(open||moving||e.button!==0) return;
    dragged=false;
    touchStart=[e.clientX,e.clientY];
    face.setPointerCapture(e.pointerId);
  });
  face.addEventListener('pointermove', e=>{
    if(touchStart && Math.hypot(touchStart[0]-e.clientX,touchStart[1]-e.clientY)>8)dragged=true;
  });
  face.addEventListener('lostpointercapture',()=>{touchStart=null});
  face.addEventListener('click', e=>{
    if(dragged && e.detail>0){e.stopImmediatePropagation();if(!open && e.pointerType==='touch')setOpen(true)}
    dragged=false;
  });
  [action,letter,face].forEach(el=>el.addEventListener('click',()=>setOpen(!open)));


  // A continuous strand loops through the eyelet. Space the spheres by arc
  // length so a bent strand keeps the same bead count and the same rhythm.
  const chain=find('.string'), ctx=chain.getContext('2d');
  const ball=new Image(), beadTile=document.createElement('canvas');
  beadTile.width=beadTile.height=36;
  const painter=beadTile.getContext('2d');
  function beads(points,count,clasp){
    let dist=0, list=[];
    const [a,b,c,d]=points;
    for(let i=0;i<=110;i++){
      let t=i/110, k=1-t;
      const px=k*k*k*a[0]+3*k*k*t*b[0]+3*k*t*t*c[0]+t*t*t*d[0];
      const py=k*k*k*a[1]+3*k*k*t*b[1]+3*k*t*t*c[1]+t*t*t*d[1];
      if(i)dist+=Math.hypot(px-list[i-1][0],py-list[i-1][1]);
      list.push([px,py,dist]);
    }
    ctx.beginPath();ctx.moveTo(...a);ctx.bezierCurveTo(...b,...c,...d);
    ctx.lineWidth=2;ctx.strokeStyle='#625c56';ctx.stroke();
    ctx.lineWidth=.78;ctx.strokeStyle='#f5f3ef';ctx.stroke();
    const space=dist/count;
    let j=1;
    for(let i=0;i<=count;i++){
      while(j<110 && list[j][2]<i*space)j++;
      const l=list[j-1],r=list[j];
      const t=(i*space-l[2])/(r[2]-l[2]||1);
      const px=mix(l[0],r[0],t),py=mix(l[1],r[1],t);
      if(clasp && i===7){
        ctx.save();ctx.translate(px,py);ctx.rotate(Math.atan2(r[1]-l[1],r[0]-l[0]));
        const chrome=ctx.createLinearGradient(0,-4,0,4);
        [ [0,'#242322'],[.12,'#dedcdf'],[.24,'#fff'],[.37,'#88888a'],[.53,'#1c1c1d'],[.77,'#575555'],[.9,'#efeeed'],[1,'#31312f'] ].forEach(([stop,color])=>chrome.addColorStop(stop,color));
        ctx.fillStyle=chrome;ctx.beginPath();ctx.roundRect(-9,-4,18,8,2.6);ctx.fill();
        ctx.fillStyle='#2c2826';ctx.fillRect(-5,-.8,12,.8);
        ctx.restore();
      }else if(!clasp || Math.abs(i-7)>1){
        const size=7.2+sin(i*2)*.13;
        if(ball.naturalWidth)ctx.drawImage(beadTile,px-size,py-size,2*size,2*size);
      }
    }
  }
  function drawChain(){
    ctx.setTransform(2,0,0,2,560,120);
    ctx.clearRect(-280,-60,520,540);

    const f=limit((ox+69)/210,0,1);
    beads([[-2,53],[-37+68*f,51], [ox+23,oy-67],[ox+3,oy+3]],17,false);
    beads([[40,40],[15,-12], [ox-43-47*f,oy-113],[ox-3,oy+3]],24,true);
    pendant.style.transform='translate('+ox+'em,'+oy+'em) rotate('+angle+'deg)';
  }
  ball.onload=()=>{
    painter.shadowColor='rgba(25,20,16,.54)';
    painter.shadowBlur=3.3;painter.shadowOffsetX=1.5;painter.shadowOffsetY=3.75;
    painter.drawImage(ball,9,9,18,18);
    drawChain();
  };
  ball.src='ball.webp';
  function wake(){if(!frame){last=performance.now();frame=requestAnimationFrame(animate)}}
  function animate(now){
    frame=0;
    const elapsed=Math.max(0,now-last);
    const dt=limit(elapsed/16.667,.01,2.4);last=now;
    const turning=open && Math.abs(phase-(prefersStill.matches?Math.round(goal):goal))>.00007;
    if(turning){
      const difference=goal-phase;
      const frames=Math.max(.1,elapsed/16.667);
      const step=difference*(1-(swipe ? .61 : .864)**frames);
      const speed=frames*Math.max(.064,Math.abs(difference)*.046);
      phase=prefersStill.matches?Math.round(goal):phase+limit(step,-speed,speed);
      if(Math.abs(phase-goal)<.001)phase=goal;
      if(!moving)coil.draw(phase,pull);
    }
    if(moving){
      progress=limit(progress+(open?1:-1)*elapsed/(open?1620:1230),0,1);
      compose();
      if(progress===(open?1:0)){moving=false; stage.classList.remove("moving"); measure()}
    }
    const follow=1-.874**dt;
    x=mix(x,tx,follow);y=mix(y,ty,follow);light=mix(light,shine,follow);
    if(Math.abs(x)+Math.abs(y)+light>.00001 || (moving && progress>.98)){
      stack.style.setProperty('--yaw',x*4.9+'deg');
      stack.style.setProperty('--pitch',y*-5.2+'deg');
      stack.style.setProperty('--mx',x*-9+'%');
      stack.style.setProperty('--my',y*-8+'%');
      stack.style.setProperty('--glint',x*61+'%');
      stack.style.setProperty('--gloss',light*.27);
    }
    let active=Math.abs(x-tx)+Math.abs(y-ty)+Math.abs(light-shine)>.002;
    const sway=moving?sin(2*pi*progress)*(open?1:-1):0;
    if(!drag && (active||moving||Math.abs(vx)+Math.abs(vy)+Math.abs(spin)+Math.abs(ox+69-6*x)+Math.abs(oy-166-2*y)+Math.abs(angle-18+6*x)>.025)){
      const targetX=-69+6*x-15*sway, targetY=166+2*y+5*sway;
      const targetA=18-6*x-25*sway;
      vx=(vx+(targetX-ox)*.042*dt)*.85**dt;
      vy=(vy+(targetY-oy)*.074*dt)*.79**dt;
      spin=(spin+(targetA-angle)*.047*dt)*.89**dt;
      ox+=vx*dt;oy+=vy*dt;angle+=spin*dt;
      active ||= (Math.abs(ox-targetX)+Math.abs(oy-targetY)+Math.abs(angle-targetA)+Math.abs(vx)+Math.abs(vy)+Math.abs(spin)>.09);
      drawChain();
    }
    if(active||moving||turning)frame=requestAnimationFrame(animate);
  }
  function reflect(e){
    if(open||moving||drag||prefersStill.matches)return;
    const rect=stage.getBoundingClientRect();
    tx=limit((e.clientX-rect.left)/rect.width*2-1,-1,1);
    ty=limit((e.clientY-rect.top)/rect.height*2-1,-1,1);
    shine=1;wake();
  }
  function rest(){
    if(prefersStill.matches || drag)return;
    tx=ty=shine=0;wake();
  }
  face.addEventListener('pointermove',reflect);
  face.addEventListener('pointerleave',rest);
  face.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')rest()});
  pendant.addEventListener('pointerdown',e=>{
    if(e.button!==0 || drag || moving)return;
    pendant.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox,oy,moved:false};
    vx=vy=spin=0;
  });
  pendant.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const size=open?opened:unit;
    const dx=(e.clientX-drag.x)/size,dy=(e.clientY-drag.y)/size;
    if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;
    const a=(open?0:4.6)*pi/180;
    let nextX=drag.ox+dx*cos(a)-dy*sin(a);
    let nextY=drag.oy+dx*sin(a)+dy*cos(a);
    const u=Math.max(1,Math.hypot(nextX-16,nextY-45)/191);
    vx=limit((nextX-16)/u+16-ox,-8,8);
    vy=limit((nextY-45)/u+45-oy,-8,8);
    ox=limit(16+(nextX-16)/u,-176,178);
    oy=limit(45+(nextY-45)/u,-14,243);
    angle=limit(15-10*vx,-52,72);drawChain();
  });
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.moved){vx=-7.6;vy=1.5;spin=6}
    drag=null;
    if(prefersStill.matches){ox=-69;oy=166;angle=18;vx=vy=spin=0;drawChain();return}
    rest();
  }
  pendant.addEventListener('lostpointercapture',release);
  pendant.addEventListener('click',e=>{
    if(e.detail===0&&!prefersStill.matches){vx=-7.6;spin=6;wake()}
  });
  window.addEventListener('resize',measure);
  document.fonts.ready.then(measure);
  function revealCard(){measure();document.body.classList.add('ready')}
  if(document.readyState==='complete')revealCard();
  else window.addEventListener('load',revealCard,{once:true});
  setTimeout(()=>{if(!document.body.classList.contains('ready'))revealCard()},1000);
  measure();drawChain();
})();
