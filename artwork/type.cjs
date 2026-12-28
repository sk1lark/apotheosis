const {createCanvas,GlobalFonts,Path2D}=require('@napi-rs/canvas'), fs=require('fs')
for (const file of fs.readdirSync('./dist/fonts').filter(s=>s.endsWith('.woff2'))) {
  GlobalFonts.registerFromPath('./dist/fonts/'+file,file.split('.')[0])
}
function make(w,h,s=1){
 const canvas=createCanvas(w*s,h*s), c=canvas.getContext('2d'); c.scale(s,s);return c
}
function address(c){
 c.fillStyle='black'; c.strokeStyle='black';c.lineJoin='round';c.lineCap='round'
 c.font='180px "mea-culpa"'
 const m=c.measureText('to malcolm')
 c.save()
 const w=463/m.width
 c.translate(89,244)
 c.transform(w,0,-.235,104/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent),0,0)
 c.fillText('to malcolm',0,0)
 c.lineWidth=0.88; c.strokeText('to malcolm',0,0)
 c.restore()
}
module.exports={make,address,Path2D}
