/* The ribbon uses one line of the dedication or two lines of the letter
   per turn. Both the ink and the reading view come from the same text. */
function makeSpiral(canvas, note, dedication, greeting, photographs) {
  'use strict';
  const turn=2*Math.PI, span=576, length=1320, quality=2;
  const sin=Math.sin, cos=Math.cos;
  const clamp=t=>Math.min(1,Math.max(0,t));
  const smooth=t=>(t=clamp(t),t*t*(3-2*t));
  const buffer=document.createElement('canvas'), ink=buffer.getContext('2d',{willReadFrequently:true});
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  const cpu=gl?null:canvas.getContext('2d');
  let image,map;
  let W,H,strip,pitch,worldH,scale,program,vertex,texture,uploaded=false,coarse;
  let vectors=new Float32Array(2*6*320*22);
  const paper=new Image();paper.src='pulp.webp';
  let lastPhase=0,lastPull=0,cssW,cssH;
  // A small circular texture cache keeps a long letter within mobile GPU limits.
  const pages=12;
  const slots=[];
  const rows=[{script:greeting}, ...dedication.map(title=>({title})),{script:note.querySelector('h2').textContent}];
  for(const p of note.querySelectorAll('p')){
    const words=p.textContent.split(' ');
    const lines=[];
    while(words.length){
      let line=words.shift();
      while(words.length && line.length+words[0].length<28)line+=' '+words.shift();
      lines.push(line);
    }
    // Shift a word to a very short final line.
    if(lines.length>1 && lines.at(-1).length<9){
      let a=lines.at(-2).split(' ');
      while(a.length>2 && lines.at(-1).length<10)lines[lines.length-1]=a.pop()+' '+lines.at(-1);
      lines[lines.length-2]=a.join(' ');
    }
    while(lines.length)rows.push({lines:lines.splice(0,2)});
  }
  rows.push({title:note.querySelector('footer').firstChild.textContent});
  rows.push({script:note.querySelector('footer span').textContent});
  const end=rows.length-2;
  photographs.setRange(end);

  function star(x,y,size) {
    ink.save();ink.translate(x,y);ink.scale(size,size);
    ink.fill(new Path2D('M0 -1 C.06 -.13 .12 -.07 1.4 0 C.12 .07 .06 .13 0 1 C-.06 .13 -.12 .07 -1.4 0 C-.12 -.07 -.06 -.13 0 -1'));
    ink.restore();
  }
  function printing() {
    buffer.width=length*quality;buffer.height=strip*quality;
    ink.scale(quality,quality);
    slots.length=0;
    if(gl) {
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,buffer.width,buffer.height*pages,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }else map=new Uint8Array(buffer.width*buffer.height*pages);
    uploaded=true;
  }
  function typeset(row){
    const slot=row%pages;
    if(slots[slot]===row)return slot;
    slots[slot]=row;
    const entry=rows[row]||{};
    ink.save();
    ink.fillStyle='#fcfaf4';ink.fillRect(0,0,length,strip);
    if(paper.naturalWidth) {
      ink.globalAlpha=.23;
      for(let i=0;i<length;i+=375)ink.drawImage(paper,i,-(row*61%265),375,375);
      ink.globalAlpha=1;
    }
    ink.fillStyle='#b5afa4';ink.fillRect(0,0,length,1);ink.fillRect(0,strip-1.5,length,1.5);
    ink.fillStyle='#fff';ink.fillRect(0,1,length,1.5);ink.fillRect(0,strip-3,length,1.5);
    ink.fillStyle='#6d665a80';
    for(const y of [5,strip-6])ink.fillRect(0,y,length,.62);
    ink.fillStyle='#292724';
    const center=330,mid=strip*.5;
    function line(text,y,size,max,script=false){
      ink.save();
      ink.font=script?size+'px "mea culpa", serif':'italic 500 '+size+'px ink, serif';
      const m=ink.measureText(text);
      const width=Math.min(max,m.width);
      const ry=Math.min(1,1.23*width/m.width,(strip*(script ? .78 : .82))/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
      ink.translate(center,y+ry*(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
      ink.transform(width/m.width,0,script?-.12:0,ry,0,0);
      ink.fillText(text,-m.width/2,0);ink.restore();
      return width;
    }
    if(entry.lines?.length===2) {
      for(let i=0;i<2;i++)line(entry.lines[i],mid+(2*i-1)*strip*.207,strip*.388,438);
    }else{
      const script=!!entry.script,txt=entry.script||entry.title||entry.lines?.[0];
      const width=txt?line(txt,mid,strip*(script ? .91 : entry.title ? .595 : .45),script?335:445,script):0;
      if(!txt)star(center,mid,20);
      if(width<378){
        const offset=width*.5+38;
        for(const d of [-1,1]){
          star(center+d*offset,mid,script?12:8);
          if(script)star(center+d*(offset+29),mid,5);
        }
      }
    }
    ink.strokeStyle='#777267';
    ink.translate(0,mid);ink.lineWidth=1.25;
    for(const side of [1,-1]){
      ink.save();
      if(side<0){ink.translate(1980,0);ink.scale(-1,1)}
      ink.stroke(new Path2D('M620 0H726C804 0 842 -25 809 -25C781 -25 766 25 848 22C926 18 947 -17 914 -17C892 -17 858 0 940 0H951'));
      ink.restore();
    }
    star(990,0,18);star(587,0,7);star(73,0,7);
    ink.restore();
    if(gl)gl.texSubImage2D(gl.TEXTURE_2D,0,0,slot*buffer.height,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
    else {
      const rgba=ink.getImageData(0,0,buffer.width,buffer.height).data;
      const n=buffer.width*buffer.height,offset=slot*n;
      for(let i=0;i<n;i++)map[offset+i]=rgba[i*4+1];
    }
    return slot;
  }
  function setup(){
    const vs=`
      attribute vec3 position;
      attribute vec2 uv;
      attribute float lighting;
      varying vec2 coord;
      varying float value;
      void main(){
        coord=uv;value=lighting;
        gl_Position=vec4(position,1.0);
      }`;
    const fs=`
      precision mediump float;
      varying vec2 coord;
      varying float value;
      uniform sampler2D printMap;
      void main(){
        vec3 ink=texture2D(printMap,coord).rgb;
        if(value<0.0){
          ink=mix(vec3(.963,.958,.945),ink,.104);
        }
        gl_FragColor=vec4(ink*abs(value),1.);
      }`;
    program=gl.createProgram();
    for(const [source,type] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);
    }
    gl.linkProgram(program);gl.useProgram(program);
    vertex=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertex);
    for(const [name,size,offset] of [['position',3,0],['uv',2,12],['lighting',1,20]]){
      const i=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,size,gl.FLOAT,false,24,offset);
    }
    texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0,0,0,0);
  }
  if(gl){
    setup();
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{setup();printing();draw(lastPhase,lastPull)});
  }
  function resize(width,height,small) {
    const dpr=Math.max(1,Math.min(Math.max(1.4,devicePixelRatio),gl?2.3:2,2000/height));
    W=Math.round(width*dpr);H=Math.round(height*dpr);
    if(canvas.width!==W || canvas.height!==H){canvas.width=W;canvas.height=H}
    cssW=width;cssH=height;worldH=span*H/W;scale=W/span;
    if(coarse!==small || !uploaded){
      coarse=small;strip=small?98:92;printing();
    }
    pitch=Math.max(155,Math.min(small?218:185,worldH*.222),worldH/7);
    if(gl)gl.viewport(0,0,W,H);
    else if(!image || image.width!==W || image.height!==H)image=cpu.createImageData(W,H);
  }

  // Project a quad strip on the CPU. Sampling both edges at each angle lets
  // the coil breathe slightly and draw inward under the envelope's lip.
  function draw(phase,pull){
    lastPhase=phase;lastPull=pull;
    if(!uploaded||pull===0)return;
    const advance=phase-(1-pull)*(worldH+strip*2)/pitch;
    const twist=phase-(1-pull)*1.12;
    const lo=Math.max(0,phase-1.1),hi=advance+worldH/pitch+1.1;
    const pictureH=Math.min(worldH*.396,coarse?422:335);
    const gap=pictureH+strip+6;
    const header=Math.max(strip*1.04+20,Math.min(worldH*.15,154));
    const seat=header+gap*.5+1;
    if(gl)gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);

    const needed=(Math.ceil(hi-lo)+2)*261*12;
    if(vectors.length<needed)vectors=new Float32Array(needed);
    let count=0;
    const ranges=[];
    for(let row=Math.floor(lo);row<hi;row++){
      const first=count/6;
      const page=typeset(row);
      const slices=260;
      for(let i=0;i<=slices;i++){
        const t=Math.max(i/slices,lo-row);
        const s=row+t;
        const theta=turn*(s-.25-twist);
        const a=sin(theta),z=cos(theta);
        const u=s-advance-.25;
        const hinge=smooth((u-.074)/.852);
        const rise=header+u*pitch+(gap-pitch)*hinge;
        const tail=smooth((rise-worldH+(coarse?305:223))/(coarse?260:192));
        const radius=(coarse?231:215)+10*sin(rise*.009+phase*.6)-tail*(coarse?88:72);
        const drift=11*sin(rise*.012+1.9+phase*1.8)*(1-tail);
        const persp=1/(1-z*.077);
        const X=drift+radius*a*persp;
        const Y=rise-16+(17+3*sin(phase*1.2+rise*.005))*z+10*a+11*sin(phase*turn);
        const light=.77+.235*z-.086*a+.056*cos(6*a+.76)-.045*cos(4.5*a-1.7)-.106*Math.pow(Math.abs(a),16);
        const back=.51+.254*(-z)+.115*a+.02*sin(5*a);
        const occlusion=smooth((Y-worldH+146)/147);
        for(let edge=0;edge<=1;edge++){
          const x=X;
          const y=Y+(edge-.5)*strip*persp;
          vectors[count++]=x/(span/2);
          vectors[count++]=1-2*y/worldH;
          vectors[count++]=-z*.9;
          vectors[count++]=.00019+t*.99962;
          vectors[count++]=(page+.004+edge*.992)/pages;
          const lum=(z>0?light:-back)*(1-.58*occlusion)*(edge===0?1.02:.984);
          vectors[count++]=lum;
        }
      }
      ranges.push([first,2*(slices+1)]);
    }
    photographs.draw(phase,pull,cssW,cssH,seat/worldH,pictureH/worldH,vectors,count);
    if(gl){
      gl.bufferData(gl.ARRAY_BUFFER,vectors.subarray(0,count),gl.DYNAMIC_DRAW);
      for(const [offset,n] of ranges)gl.drawArrays(gl.TRIANGLE_STRIP,offset,n);
    }else{
      // Sample the same mesh in vertical spans when hardware acceleration is
      // unavailable. Every output pixel is written once per surface, so there
      // are no seams between texture facets, including on small screens.
      const pixels=image.data;
      pixels.fill(0);
      const v=vectors, width=buffer.width, height=buffer.height*pages;
      for(const front of [false,true])for(const [offset,n] of ranges){
        for(let k=offset*6;k<(offset+n-2)*6;k+=12){
          const x1=(v[k]+1)*W*.5,x2=(v[k+12]+1)*W*.5;
          if(front!==(x2>x1))continue;
          const a=Math.max(0,Math.ceil(Math.min(x1,x2)-.5));
          const b=Math.min(W,Math.ceil(Math.max(x1,x2)-.5));
          for(let px=a;px<b;px++){
            const q=(px+.5-x1)/(x2-x1);
            const y0=(1-v[k+1]+(v[k+1]-v[k+13])*q)*H*.5;
            const y1=(1-v[k+7]+(v[k+7]-v[k+19])*q)*H*.5;
            if(y1<=0 || y0>=H)continue;
            const start=Math.max(0,Math.ceil(y0-.5)),end=Math.min(H,Math.ceil(y1-.5));
            const sx=(v[k+3]+(v[k+15]-v[k+3])*q)*width-.5;
            const l=Math.max(0,Math.min(width-2,sx|0)),f=sx-l;
            const light=Math.abs(v[k+5])*(1-q)+Math.abs(v[k+17])*q;
            const ds=(v[k+10]-v[k+4])*height/(y1-y0);
            let sy=v[k+4]*height+(start+.5-y0)*ds-.5;
            let dst=(px+start*W)*4;
            for(let py=start;py<end;py++,dst+=W*4,sy+=ds){
              const t=sy|0,g=sy-t,si=l+t*width;
              const top=map[si]*(1-f)+map[si+1]*f;
              const bottom=map[si+width]*(1-f)+map[si+width+1]*f;
              const gray=top+(bottom-top)*g;
              const lum=(front?gray:217+.12*gray)*light*(1-.034*(py-y0)/(y1-y0));
              pixels[dst]=lum*1.009;pixels[dst+1]=lum;pixels[dst+2]=lum*.977;pixels[dst+3]=255;
            }
          }
        }
      }
      cpu.putImageData(image,0,0);
    }
  }
  Promise.all([document.fonts.load('italic 500 50px ink'),document.fonts.load('80px "mea culpa"'),paper.decode ? paper.decode() : Promise.resolve()]).then(()=>{
    if(strip){printing();draw(lastPhase,lastPull)}
  }).catch(()=>{});
  return {resize,draw,end};
}
