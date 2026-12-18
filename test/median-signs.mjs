// node test/median-signs.mjs
// Check the actual built faces, their backing and the walking slot
// between islands, including posts owned by two adjacent cells.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {usableRoad} from '../src/auckland/streetscape-access.js'
import {lanesAcross} from '../src/auckland/streetscape-markings.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const {world,area}=district()
const close=(a,b,eps=.001)=>assert(Math.abs(a-b)<eps,a+' vs '+b)
const results={islands:0,discs:0,kerbVertices:0,levels:0}
const crossing=r=>r.k===17&&!(r.flags&6)
const endpoints=(p,q)=>(p.x-q.x)*p.tx+(p.z-q.z)*p.tz

class Check extends District{
  posts=[]
  at(x,y,z,a,fn,rx,rz){
    if(this.inside)return super.at(x,y,z,a,fn,rx,rz)
    const start=this.labels.length,kerb=this.batches.get('kerb')?.p.length||0
    this.inside=true
    super.at(x,y,z,a,fn,rx,rz)
    this.inside=false
    const labels=this.labels.slice(start),points=this.batches.get('kerb')?.p
    if(!labels.length||!points||points.length===kerb)return
    const f=labels[0][0]
    if(!(f.type==='left'||f.type==='right'||f.type==='warn'&&f.msg==='5'))return
    const [, ,radius]=this.obstacles.at(-1)
    const post={x,y,z,tx:Math.sin(a),tz:Math.cos(a),labels,half:0,tail:0,kerb:[]}
    for(let i=kerb;i<points.length;i+=3){
      const u=points[i]+this.ox,v=points[i+2]+this.oz
      post.half=Math.max(post.half,Math.abs((u-x)*post.tz-(v-z)*post.tx))
      post.tail=Math.max(post.tail,endpoints(post,{x:u,z:v}))
      post.kerb.push([u,points[i+1],v])
    }
    for(const [,u,,v,heading] of labels){
      const d=(u+this.ox-x)*Math.sin(heading)+(v+this.oz-z)*Math.cos(heading)
      assert(d>radius+.006,'lettering behind mast')
    }
    this.posts.push(post)
  }
}

function collect(x,z,range,level){
  area(x,z,334)
  const posts=[]
  for(let i=Math.floor((x-range-2)/60);i<=Math.floor((x+range+2)/60);i++)
    for(let j=Math.floor((z-range-2)/60);j<=Math.floor((z+range+2)/60);j++){
      const b=new Check(world,i*60,j*60,60,level,1),all=survey(b,31)
      all.nodes=junctions(b)
      signposts(b,all)
      for(const p of b.posts)if(Math.hypot(p.x-x,p.z-z)<=range)posts.push(p)
    }
  return posts
}

function pair(x,z,range,expected,level){
  const posts=collect(x,z,range,level)
  assert.equal(posts.length,2,'two approaches at '+x+','+z)
  const [a,b]=posts,d=Math.hypot(a.x-b.x,a.z-b.z)
  assert(d-a.tail-b.tail>=1.85,'clear walking slot')
  assert(endpoints(a,b)>.97*d&&endpoints(b,a)>.97*d,'face opposing approaches')
  assert.deepEqual(posts.map(p=>p.labels.length).sort(),expected)
  for(const p of posts){
    const {road:r,d}=world.roadAt(p.x,p.z,.04,usableRoad,true)
    assert(d<.001&&sealDistance(world,p.x,p.z)<-1.47)
    const {median}=lanesAcross(r.half*2,r.lanes,r.flags,r.name,r.id)
    assert(p.half<=.33||p.half+.11<=median,'clear running lanes')
    for(const [face,,y,,angle,w] of p.labels){
      assert(Math.sin(angle)*p.tx+Math.cos(angle)*p.tz>.999)
      if(face.type==='warn')continue
      close(w,p.labels.length===2?.3:.4)
      assert(y-w*.5>=p.y+.27&&y+w*.5<p.y+.91)
      results.discs++
    }
    for(const [u,y,v] of p.kerb){
      assert(Number.isFinite(y)&&sealDistance(world,u,v)<-.18)
      assert(!world.roadAt(u,v,0,crossing),'kerb on crossing')
      results.kerbVertices++
    }
    results.islands++
  }
  return posts
}

for(const level of [0,1]){
  // AT 299802 and 306329 are both RG 17.1, on one undivided road.
  const dom=pair(-137.035,2847.416,4,[2,2],level).sort((a,b)=>a.z-b.z)
  close(dom[0].x,-136.485,.004)
  close(dom[1].z,2849.346,.004)
  for(const p of dom){
    assert(p.half>.63)
    close(Math.abs(p.labels[0][2]-p.labels[1][2]),.326)
  }
  pair(970.18,2287.04,4,[1,1],level)
  pair(-310,-120,5,[1,1],level)
  pair(-7609.8,5639.6,6,[1,1],level)
  // Lupton and Wellington have repeated inventory within a crossing.
  pair(12348.2,18873.9,5,[1,2],level)
  pair(12317,39590,5,[1,2],level)
  pair(4576.69,13504.83,9,[2,2],level)
  pair(-8740.13,-1552.1,11,[1,1],level)
  // The first marker at the rail overbridge sits above the cut bank.
  for(const p of pair(949.1,1321.4,5,[1,1],level)){
    const deck=world.bridges.at(p.x,p.z,world.terrain(p.x,p.z))
    assert(deck.route.ramp)
    close(p.y,deck.height+.052,.003)
  }
  // When only a single marker exists, its reverse face stays legible.
  const [lone]=collect(-12440.8,-4194.1,1.7,level)
  assert.equal(lone.labels.length,4)
  assert(Math.cos(lone.labels[0][4]-lone.labels[1][4])<-.999)
  results.levels++
}
console.log(results)
