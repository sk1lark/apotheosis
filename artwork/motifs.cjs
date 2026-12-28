const {Path2D}=require("@napi-rs/canvas")
function flourishes(c){
 c.fillStyle='#000';c.strokeStyle='#000'
 // hairlines wrapping the t and terminal
 const strokes=[
 'M 126 198.5 C 81 199 47 195 47 172 C 47 145 125 129 132 151 C 140 179 41 233 47 266 C 54 304 202 252 284 257 C 330 260 303 282 259 282 C 180 282 158 229 127 267 Q 108 292 89 292',
 'M 572.6 212 C 640 137 633 109 568 118 C 511 126 435 132 370 128 C 259 121 223 168 278 174 C 345 182 461 72 576 131 C 621 154 548 181 523 178',
 ]
 c.lineWidth=1.56
 for(let str of strokes)c.stroke(new Path2D(str))
}
function starPath(x,y,w,h){
 const p = new Path2D()
 p.moveTo(x,y-h)
 p.bezierCurveTo(x+.06*w,y-.14*h,x+.11*w,y-.08*h,x+w,y)
 p.bezierCurveTo(x+.11*w,y+.08*h,x+.06*w,y+.14*h,x,y+h)
 p.bezierCurveTo(x-.06*w,y+.14*h,x-.11*w,y+.08*h,x-w,y)
 p.bezierCurveTo(x-.11*w,y-.08*h,x-.06*w,y-.14*h,x,y-h)
 p.closePath()
 return p
}
function stars(c){
 c.fillStyle='#000'; c.strokeStyle='#000'
 c.fill(starPath(330,72,32,25))
 for(let i of [-1,1]){
  c.fill(starPath(330+i*31,72,16,10))
  c.fill(starPath(330,72+i*19,13,9))
 }
 c.save();c.globalCompositeOperation='destination-out'
 for(let i of [-1,1]){
   c.fill(starPath(330+i*31,72,6,6))
   c.fill(starPath(330,72+i*19,4,5))
 }
 c.restore()
}
module.exports={flourishes,stars,starPath}
