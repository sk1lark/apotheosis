const {make,address,Path2D}=require('./type.cjs')
const {flourishes,stars}=require('./motifs.cjs')
const sharp=require('sharp')
const clamp=(v,m=0,M=1)=>Math.min(Math.max(v,m),M)
function alpha(ctx){
 const b=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data;let a=new Float32Array(b.length/4)
 for(let i=0;i<a.length;i++)a[i]=b[4*i+3]/255
 return a
}
let seed=1066
function rnd(){
 seed= Math.imul(seed,1664525)+1013904223|0
 return seed/2147483648
}
const gauss=()=>rnd()+rnd()+rnd()
function blur(arr,w,r,rounds=2){
 let a=new Float32Array(arr),b=new Float32Array(a.length),n=2*r+1
 for(let p=0;p<rounds;p++){
 for(let y=0;y<a.length;y+=w){
 let sum=0
 for(let x=-r;x<w;x++){if(x+r<w)sum+=a[y+x+r];if(x>r)sum-=a[y+x-r-1];if(x>=0)b[y+x]=sum/n}
 }
 for(let x=0;x<w;x++){
 let sum=0;const d=w*r;
 for(let k=x-d;k<a.length;k+=w){if(k+d<a.length)sum+=b[k+d];if(k>=d+w)sum-=b[k-w-d];if(k>=0)a[k]=sum/n}
 }
 }
 return a
}
// Solve Poisson's equation for the inflated surface within each outline.
function inflate(mask,w,h,iterations){
 let z=new Float32Array(mask.length)
 for(let p=0;p<iterations;p++){
   let omega=1.63
   for(let i=w;i<z.length-w;i++){
    if(mask[i]<.18) continue
    const dest=(z[i+1]+z[i-1]+z[i-w]+z[i+w]+2)*.25*mask[i]
    z[i]+=omega*(dest-z[i])
   }
 }
 for(let i=0;i<z.length;i++)z[i]=Math.sqrt(Math.max(z[i],0))
 return z
}
function smooth(a,b,c){
 const t=clamp((c-a)/(b-a))
 return t*t*(3-2*t)
}
function env(u,v,depth,shine=1){
 const x=u+.12*depth,y=v+.23*u-.04*depth
 let lum=118-58*y
 lum+=117*smooth(-1,-.27,y)*smooth(-.20,-.44,y)
 lum+=(-99+12*x)*smooth(-.34,-.06,y)*smooth(.18,.12,y)
 lum+=96*smooth(.045,.45,y)
 lum-=40*smooth(.42,.96,y)
 lum+=172*smooth(.03,-.04,x+.7)*smooth(-.99,-.97,x)*smooth(.53,.23,y)
 lum-=114*smooth(.34,.42,x)*smooth(.58,.48,x)*smooth(.18,.67,y)
 lum+=142*smooth(.77,.82,x)*smooth(.24,.13,y)
 lum+=120*smooth(.26,.29,x)*smooth(.37,.33,x)*smooth(-.19,-.34,y)
 lum-=56*smooth(.60,.92,y)
 lum+= (111+86*x)*smooth(-.52,-.56,y)*smooth(-.88,-.83,y)*smooth(.96,.65,x)
 lum-= 122*smooth(-.69,-.97,y)
 lum+= 204*smooth(.28,.295,y+.11*x)*smooth(.7,.42,y+.25*x)*smooth(.49,.4,x)
 lum-= 99*smooth(.73,.76,y+.3*x)*smooth(.97,.84,y)
 lum-= 132*smooth(-.19,-.25,x-.3*y)*smooth(-.49,-.37,x-.3*y)*smooth(-.08,-.42,y)
 lum-= 165*smooth(-.55,-.73,x)*smooth(-.66,-.63,y)*smooth(-.17,-.30,y)
 lum+= 178*smooth(-.27,-.31,x)*smooth(.02,.03,y-.14*x)*smooth(.09,.055,y-.14*x)
 lum-= 160*smooth(.61,.67,x)*smooth(.87,.81,x)*smooth(-.51,-.26,y)
 lum += 35*Math.sin(16*x+2*y)*smooth(.2,.7,y) + depth*16
 return clamp(lum,10,255)
}
function glossy(c,mask,z,amt,type='type'){
 const w=c.canvas.width,h=c.canvas.height
 let id=c.createImageData(w,h),d=id.data
 for(let k=0;k<mask.length;k++){
  if(mask[k]===0)continue
  const x=k%w,y=(k-x)/w
  let nx=(z[k-1]-z[k+1])*amt*.5,ny=(z[k-w]-z[k+w])*amt*.5
  let val
  if(type==='type'){
   let p=ny+.46*nx+.13*Math.sin(x/w*10+y/h*8)+.065*Math.cos(x/w*35-y/h*6)
   const f=Math.hypot(nx,ny)
   val=26+230*smooth(-.02,-.22,p)+103*smooth(.32,.94,p)
   val+=138*smooth(.071,0,Math.abs(p+.04))
   val-=162*smooth(.62,1.3,f)*smooth(-.25,-.55,p)
   val+=133*smooth(.15,0,Math.abs(p-.35))*smooth(.35,.65,f)
   val+=17*gauss()
  }else{
   nx+=.085*Math.sin(6*x/w+4*y/h)+.04;ny+=.07*Math.cos(3*x/w+7*y/h)-.04
   nx+=.14*Math.sin((x/w-.5)*11)*Math.exp(-Math.pow((y/h-.26)*5,2))
   ny+=.09*Math.cos(17*x/w+1)*Math.sin(y/h*5)
   const l=2/(1+nx*nx+ny*ny)
   val=env(l*nx,l*ny,l-1)
  }
  d[4*k]=val*.99; d[4*k+1]=val;d[4*k+2]=val*1.012;d[4*k+3]=mask[k]*255
 }
 c.resetTransform();c.putImageData(id,0,0)
}
function chrome(){
 seed=1066
 const scale=5,w=660*scale,h=392*scale
 let c=make(660,392,scale);address(c);flourishes(c); stars(c)
 const mask=alpha(c)
 let z=blur(inflate(mask,w,h,78),w,2,2)
 glossy(c,mask,z,.89)
 let out=make(660,392,scale)
 for(let [x,y,b,a] of [[1,2.7,3.25,.28],[.5,1.25,1.12,.62],[-.2,.55,.47,.97]]){
  out.save()
  out.shadowColor='rgba(24,19,20,'+a+')'
  out.shadowBlur=b*scale;out.shadowOffsetX=x*scale;out.shadowOffsetY=y*scale
  out.drawImage(c.canvas,0,0,660,392);out.restore()
 }
 // export crisp neutral relief layer
 return sharp(out.canvas.toBuffer('image/png')).resize(1980).webp({lossless:true}).toFile('./dist/raised.webp')
}
function noise(w,h,intensity=1){
 const c=make(w,h)
 const img=c.createImageData(w,h),data=img.data
 for(let i=0;i<data.length;i+=4){
  let n=gauss()*intensity+128
  data[i]=data[i+1]=data[i+2]=n;data[i+3]=255
 }
 c.putImageData(img,0,0);return c
}
function brush(){
 const w=1980,h=1176
 const c=make(w,h),img=c.createImageData(w,h),d=img.data
 let n1=0,n2=0;
 for(let y=0;y<h;y++){
  let n3=gauss()*1.55,n4=gauss()*6.0
  for(let x=0;x<w;x++){
   n1=n1*.967+gauss()*2.2;n2=n2*.825+gauss()*3.4
   if(rnd()<-.991)n4=gauss()*4
   let g=gauss()*12+n3+n4+n1+n2
   let k=(y*w+x)*4
   d[k]=d[k+1]=d[k+2]=g+128;d[k+3]=255
  }
 }
 c.putImageData(img,0,0)
 for(let i=0;i<2400;i++){
  let x=(rnd()+1)*w/2, y=(rnd()+1)*h/2, l=Math.pow((rnd()+1)/2,4)*248+6
  let v=rnd()<0?'255,255,255':'11,11,11'
  let gradient=c.createLinearGradient(x,y,x+l,y)
  gradient.addColorStop(0,'rgba('+v+',0)');gradient.addColorStop(.45,'rgba('+v+','+(rnd()*.12+.16)+')');gradient.addColorStop(1,'rgba('+v+',0)')
  c.strokeStyle=gradient;c.lineWidth=rnd()*.68+1.1;c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+gauss()*l*.007);c.stroke()
 }
 return sharp(c.canvas.toBuffer('image/png')).webp({quality:86}).toFile('./dist/brush.webp')
}
function paper(){
 const w=750,h=750,n=noise(w,h,36),c=make(w,h)
 c.drawImage(n.canvas,0,0)
 for(const [s,a] of [[2,.49],[3,.25],[6,.21],[10,.11],[20,.10],[50,.08]]){
   c.globalAlpha=a;c.drawImage(n.canvas,0,0,s*w,s*h)
 }
 c.globalAlpha=1
 for(let i=0;i<31050;i++){
  let x=(rnd()+1)*w/2, y=(rnd()+1)*h/2, l=Math.pow((rnd()+1)/2,5)*21+3
  let v=rnd()<.07?'255,255,255':'33,33,33'
  let ang=rnd()*Math.PI,sx=Math.cos(ang)*l,sy=Math.sin(ang)*l
  c.strokeStyle='rgba('+v+','+(rnd()*.11+.145)+')';c.lineWidth=rnd()*.88+1.4
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+sx*.55+rnd()*2,y+sy*.55+rnd()*2,x+sx,y+sy);c.stroke()
 }
 return sharp(c.canvas.toBuffer('image/png')).webp({quality:90}).toFile('./dist/pulp.webp')
}
if(require.main===module){
 if(process.argv[2]!=='chrome'){brush();paper()}
 chrome()
}
module.exports={make,alpha,glossy,clamp,env,blur,inflate,sharp,smooth}
