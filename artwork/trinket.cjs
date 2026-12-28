const {make,alpha,glossy,clamp,env,blur,inflate,sharp,smooth}=require('./metal.cjs')
const {Path2D}=require('./type.cjs')
function charm(){
 const c=make(80,80,4); const w=c.canvas.width
 c.fill(new Path2D('M40 18 C 24 -3 2 9 2 29 C 2 46 20 61 36 74 Q 40 77 44 74 C 60 61 78 46 78 29 C 78 9 56 -3 40 18 Z'))
 const mask=alpha(c),z=blur(inflate(mask,w,w,1275),w,3)
 glossy(c,mask,z,.87,'charm')
 sharp(c.canvas.toBuffer('image/png')).webp({lossless:true}).toFile('./dist/heart.webp')
}
function ring(name,outer,inner,scl){
 let c=make(outer*2,outer*2,scl), d=outer*scl*2
 let im=c.createImageData(d,d),data=im.data
 for(let k=0;k<d*d;k++){
   const x=(k%d+.5)/scl-outer,y= (Math.floor(k/d)+.5)/scl-outer
   let dis=Math.hypot(x,y)
   if(dis>=outer||dis<inner)continue
   const r=inner?(2*dis-outer-inner)/(outer-inner):dis/outer,nz=Math.sqrt(1-r*r)
   let nx=x/dis*r,ny=y/dis*r
   let lum=env(2*nz*nx,2*nz*ny,2*nz*nz-1)
   lum+=-42*(ny+nx*.43)+226*Math.pow(clamp(nz*.81-nx*.35-ny*.47),55)
   if(inner && r<-.78)lum*=.65
   if(inner==0)lum*=.93
   data[k*4]=lum*.99;data[k*4+1]=lum;data[k*4+2]=lum*1.014;data[k*4+3]=255
 }
 c.putImageData(im,0,0)
 sharp(c.canvas.toBuffer('image/png')).resize(outer*8).webp({lossless:true}).toFile('./dist/'+name+'.webp')
}
charm()
ring('ball',6,0,12)
ring('eyelet',15,8,12)
ring('hoop',10,7,12)
