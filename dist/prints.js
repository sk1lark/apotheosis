// Keep the photos as ordinary image buttons so the same prints can be
// inspected, swiped and focused with or without hardware acceleration.
function makePrints(layer,viewer,jump){
  'use strict';
  const photos=[
    ['01.jpg','the two of us by a brick wall',-4],
    ['02.jpg','together against patterned wallpaper',3.3],
    ['03.jpg','on the sidewalk in the afternoon sun',-3.1],
    ['04.jpg','under the trees together',2.7],
    ['05.jpg','matching peace signs',-4.7],
    ['06.jpg','out walking in a patterned fleece and navy sweater',3.6],
    ['07.jpg','arm around my shoulders in the mirror',-2.4],
    ['08.jpg','making faces in the mirror',4.6],
    ['09.jpg','side by side at the table',-3.3],
    ['10.jpg','cheek to cheek with my hand on his chin',2.9],
    ['11.jpg','our hands together, my ring in the sunlight',-3.8],
    ['12.jpg','squeezing his cheeks',4.1],
    ['13.webp','malcolm beside the gilt mirror',-3.4],
    ['14.jpg','our noses almost touching',2.1],
    ['15.webp','malcolm in front of the lights on the water',-4.4],
    ['16.jpg','a sleepy smile under the covers',2.6],
    ['17.jpg','malcolm with a laptop and a bouquet of red roses',-3.6],
    ['18.webp','malcolm at dinner with an oyster',3.8],
    ['19.webp','malcolm in a dark jacket with gold buttons',-3.5]
  ].map(([file,alt,angle])=>({src:'prints/'+file,alt,angle}));
  const buttons=[...layer.querySelectorAll('button')], enlarged=viewer.querySelector('.enlarged img');
  const previous=viewer.querySelector('.previous'),next=viewer.querySelector('.next');
  const position=viewer.querySelector('.position');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const last=photos.length-1;
  let stops=[],selected=0,origin=0,focusButton=null,dragPoint=null,dragged=false;
  function setRange(end){
    // Keep the last three prints with the final paragraphs and the signature.
    const cues=[0,3,7,11,16,20,24,28,32,36,40,44,48,51,55,59,63,66,68];
    stops=photos.map((_,i)=>Math.round((end-1)*(photos.length===cues.length?cues[i]/68:i/last)));
  }
  function preload(i){
    const entry=photos[i];
    if(!entry||entry.img)return;
    const img=new Image();
    img.draggable=false; img.alt=entry.alt;
    img.decoding='async';img.src=entry.src;
    entry.img=img;
  }
  preload(0);
  function inspect(i){
    if(i<0||i>last)return;
    selected=i;
    const p=photos[i];
    preload(i);preload(i+1);preload(i-1);
    enlarged.src=p.src;enlarged.alt=p.alt;
    previous.disabled=i===0;next.disabled=i===last;
    position.textContent=String(i+1).padStart(2,'0')+' / '+photos.length;
    if(!viewer.open)viewer.showModal();
    else if(!reduced.matches)enlarged.animate([{opacity:.35,transform:'translateY(5px)'},{}],{duration:220});
  }
  buttons.forEach(button=>{
    button.addEventListener('pointerdown',e=>{dragPoint=[e.clientX,e.clientY];dragged=false});
    button.addEventListener('pointermove',e=>{
      if(!dragPoint)return;
      if(Math.hypot(e.clientX-dragPoint[0],e.clientY-dragPoint[1])>6)dragged=true;
    });
    button.addEventListener('lostpointercapture',()=>{dragPoint=null});
    button.addEventListener('click',e=>{
      if((e.detail!==0&&dragged)||!button.hasAttribute('data-i'))return;
      origin=Number(button.dataset.i);focusButton=button;
      inspect(origin);
    });
  });
  layer.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches||e.buttons)return;
    const rect=layer.getBoundingClientRect();
    layer.style.setProperty('--reflection',(50+(e.clientX-rect.left-rect.width*.5)/rect.width*165)+'%');
  });
  previous.onclick=()=>inspect(selected-1);
  next.onclick=()=>inspect(selected+1);
  viewer.querySelector('.dismiss').onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>{
    if(selected!==origin)jump(stops[selected]);
    if(focusButton)buttons[selected%2].focus({preventScroll:true});
  });
  viewer.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();inspect(selected+(e.key==='ArrowLeft'?-1:1));
    }
  });
  let start,swiped=false;
  viewer.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];swiped=false});
  viewer.addEventListener('pointerup',e=>{
    if(!start)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){
      swiped=true;inspect(selected-Math.sign(dx));
    }
  });
  viewer.addEventListener('click',e=>{
    if(!swiped&&(e.target===viewer||e.target.closest('.enlarged')))viewer.close();
  });

  // Cut only the near-facing runs of the actual projected strip out of the
  // print layer. The ribbon's return path then passes behind the photograph.
  function windowPath(v,count,w,h){
    let path='M0 0H'+w+'V'+h+'H0Z',head='',foot='';
    function edge(k){
      head+='L'+((v[k]+1)*w/2).toFixed(2)+' '+((1-v[k+1])*h/2).toFixed(2);
      foot='L'+((v[k+6]+1)*w/2).toFixed(2)+' '+((1-v[k+7])*h/2).toFixed(2)+foot;
    }
    for(let k=0;k<count;k+=12){
      if(v[k+2]<0){
        if(!head||k%36===0)edge(k);
      }else if(head){
        edge(k-12);path+='M'+head.slice(1)+foot+'Z';head=foot='';
      }
    }
    if(head)path+='M'+head.slice(1)+foot+'Z';
    layer.style.clipPath='path(evenodd, "'+path+'")';
  }
  function place(i,y,departure,swing,ht,active){
    const button=buttons[i%2],p=photos[i];
    if(!p||y<-.34||y>1.28){button.hidden=true;return}
    preload(i);
    if(button.dataset.i!==String(i)){
      button.replaceChildren(p.img);
      button.dataset.i=i;
      button.setAttribute('aria-label','enlarge photograph '+(i+1)+' of '+photos.length+', '+p.alt);
    }
    button.hidden=false;
    button.tabIndex=active?0:-1;
    button.style.pointerEvents=active?'auto':'none';
    button.setAttribute('aria-hidden',!active);
    button.style.setProperty('--print-height',ht*100+'%');
    button.style.top=y*100+'%';
    const dir=Math.sign(p.angle);
    const dx=(departure*dir*6+swing*2);
    const a=p.angle+departure*dir*9+swing*1.3;
    button.style.left=(50+dx)+'%';
    button.style.transform='translate(-50%,-50%) rotate('+a+'deg) scale('+(1-Math.abs(departure)*.17)+')';
    button.style.opacity=Math.min(1,(1-Math.abs(departure))*3.9);
  }
  function draw(phase,pull,w,h,seat,ht,v,count){
    layer.hidden=pull<.13;
    if(layer.hidden)return;
    // Maintain a thin border on landscape photos even in a tall viewport.
    const heightFor=j=>{
      const img=photos[j]?.img;
      if(!img?.naturalWidth)return ht;
      return Math.min(ht,(.61*img.naturalHeight/img.naturalWidth+.03)*w/h);
    };
    let i=0;
    while(i<last && phase>=stops[i+1])i++;
    preload(i);preload(i+1);
    if(i>0)preload(i-1);
    const travel=Math.max(0,1+phase-(stops[i+1]??Infinity));
    const t=travel*travel*(3-2*travel);
    const entering=(1-pull);
    const swing=Math.sin(phase*Math.PI*2);
    const hover=swing*.009;
    const from=1+ht*.57;
    place(i,seat-(seat+ht*.58)*t+entering*(from-seat)+hover,t-entering,swing,heightFor(i),t<.5);
    if(travel>0)place(i+1,seat+(from-seat)*(1-t+entering)+hover,t-1,swing,heightFor(i+1),t>=.5);
    else buttons[1-i%2].hidden=true;
    windowPath(v,count,w,h);
  }
  return {draw,setRange};
}
