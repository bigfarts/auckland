// node test/bus-markings.mjs
// Capture the worker’s canvas calls for AT stops, including a shortened
// bay and a kerb ending before the approach stripes can run their full length.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {markings} from '../src/auckland/streetscape-markings.js'

const {area,world}=district()
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' differs from '+b)
let boxes=0,trimmed=0,links=0,fitted=0
for(const [x,z] of [[-426,-460],[-347,-257],[-306,-20],[-140,179],[417,-52],[3295,430],[14212,13481]]){
  area(x,z)
  const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,1)
  const stack=[]
  let path,dash,box
  const g={
    lineDashOffset:0,
    save(){stack.push([this.lineDashOffset,dash])},
    restore(){[this.lineDashOffset,dash]=stack.pop()},
    beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},
    transform(){},scale(){},translate(){},rotate(){},arc(){},closePath(){},
    fill(){},fillRect(){},measureText(){return {width:186}},
    setLineDash(d){dash=d},
    stroke(){
      if(this.strokeStyle!=='#ffffff')return
      if(this.lineWidth===.114&&path.length===4){
        const [[a,h],[u,h1],[v,t1],[d,t]]=path
        close(a,0);close(d,0);close(u,v);close(h1,h);close(t1,t)
        const width=Math.abs(u),span=t-h
        assert(width>=2.15&&width<=2.55&&span>=8.38&&span<=15)
        assert(dash.length>=10&&dash.length%2===0)
        const step=dash[1],last=dash.length-2
        assert(step>.88&&step<1.12)
        // Both transverse ends are solid, including the corners.
        close(this.lineDashOffset,0)
        close(dash[0],width+step);close(dash[last],width+step)
        for(let i=1;i<last;i++)close(dash[i],step)
        close(span,(last+1)*step)
        if(x===14212&&Math.abs(h+.68)<1e-7){
          close(t,14.17)
          close(width,2.27)
          fitted++
        }
        box={h,t,start:h}
        boxes++
        if(span<14.99)trimmed++
      }else if(box&&this.lineWidth===.116){
        const [[x,a],[y,b]]=path
        close(x,0);close(y,0)
        assert(b>a&&(b<=box.h||a>=box.t))
        assert.deepEqual(dash,[1,1])
        if(b<=box.h)box.start=a
        close(this.lineDashOffset,(a-box.start)%2)
        links++
      }
    },
    fillText(msg){if(msg==='STOP')box=null}
  }
  markings(b).paint(g)
  assert.equal(stack.length,0)
  close(g.lineDashOffset,0)
}
assert(boxes>=4&&trimmed&&links)
assert.equal(fitted,1)
console.log('Bus stop paint',{boxes,trimmed,links})
