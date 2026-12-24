import assert from 'node:assert/strict'
import {accessFinish,finishFor} from '../src/auckland/access-surface.js'

// At the centre of a wheel strip the highest cut coverage should survive
// an entire pour. Record the actual strokes and material tags emitted by
// the access painter on ordinary and diagonal lots.
function draw(path,detail=true){
  const strokes=[]
  let lines=[],u,z
  accessFinish({
    save(){},restore(){},transform(){},setLineDash(){},fillRect(){},
    getTransform(){return {a:32,b:0}},
    moveTo(x,y){u=x;z=y},
    lineTo(x,y){lines.push([u,z,x,y]);u=x;z=y},
    bezierCurveTo(){lines.push('tyre')},
    beginPath(){lines=[]},
    stroke(){
      const [wear,green,blue]=this.strokeStyle.match(/\d+/g).map(Number)
      strokes.push({lines,wear,green,blue})
    }
  },path,detail)
  return strokes
}
for(const drive of [true,false]){
  const finishes=new Set()
  for(let i=0;i<256;i++){
    const path={ax:i*.42,az:0,bx:i*.42+(i%3),bz:8.5,drive,half:drive?1.39:.692}
    const {kind}=finishFor(path)
    finishes.add(kind)
    const strokes=draw(path)
    assert.deepEqual(draw(path,false),[])
    for(const {green,blue,wear} of strokes){
      assert.equal(green,drive?219:255)
      assert.equal(blue,8+kind*10)
      assert(wear<50,'the red channel must not identify this as a road')
    }
    const tyres=strokes.filter(s=>s.lines.includes('tyre'))
    assert.equal(tyres.length,drive?2:0)
    const cuts=strokes.filter(s=>s.wear===44)
    if(kind===4){assert.equal(cuts.length,0);continue}
    assert.equal(cuts.length,1)
    assert.equal(strokes.at(-1),cuts[0])
    assert(cuts[0].lines.some(([a,b,c,d])=>a===-path.half&&b===d&&c===path.half))
  }
  assert.equal(finishes.size,drive?5:4)
}
console.log('Driveway joints survive wheel wear on concrete, aggregate, brick and stone')
