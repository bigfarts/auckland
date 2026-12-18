// Run after the shared AKV2 registration has been regenerated. These checks
// compare near/far envelopes, including court walls and roofs above slopes.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync,existsSync} from 'node:fs'
import {corners,edges} from '../src/auckland/roofs.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {surveyRoof,drawSurveyRoof} from '../src/auckland/architecture-roof-survey.js'
import {wallSpans} from '../src/auckland/architecture-survey-shell.js'
import {surveyFacets} from '../src/auckland/architecture-roof-survey-data.js'

const pages=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):
  (await import('../src/auckland/architecture-registration-data.js')).registeredPages
function load(k,name){
  const path=new URL('../Auckland-data/'+name+'/'+k+'.js',import.meta.url)
  return existsSync(path)?gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64')):null
}
const area=ring=>Math.abs(edges(ring).reduce((v,e)=>v+e.x*e.v-e.z*e.u,0))*.5
function render(roof,level){
  let triangles=0,walls=0
  const sink={level,mode:28,face(material,colour,a,b,c,d,uv){
    if(level===3)assert.equal(this.mode,material==='archIron'?19:18)
    for(const q of [a,b,c,d])if(q)assert(q.every(Number.isFinite))
    if(uv)assert(uv.every(Number.isFinite))
    if(material==='archIron')triangles++
    if(material==='plaster')walls++
  }}
  drawSurveyRoof(sink,roof)
  assert.equal(sink.mode,28)
  assert.equal(triangles,roof.faces.length)
  assert.equal(walls,roof.steps.length)
}
const seen=new Set()
let faces=0,treads=0,foot=0
for(const page of Object.keys(pages)){
  const s=unpackSheet(load(page,'sheets'),false,load(page,'roofs'))
  for(const r of s.b){
    const id=r[0]
    if(!surveyFacets[id])continue
    const roof=surveyRoof({r,s,id})
    assert(roof,'Stale plan '+id)
    assert(!seen.has(id),'Duplicate plan '+id)
    seen.add(id)
    assert.equal(surveyRoof({r:[...r.slice(0,2),r[2]+1,...r.slice(3)],s,id}),undefined)
    const outline=corners(r[1],s),holes=(r[11]||[]).map(h=>corners(h,s).reverse())
    const areaOfPlan=area(outline)-holes.reduce((sum,h)=>sum+area(h),0)
    let areaOfRoof=0
    for(const f of roof.faces){
      assert(f.det<0)
      assert(Number.isFinite(f.dx+f.dz+f.gx+f.gz))
      areaOfRoof-=.5*f.det
      const [x,y,z]=f.a.map((a,i)=>(a+f.b[i]+f.c[i])/3)
      assert(Math.abs(roof.height(x,z)-y)<.0001,'Coverage '+id)
    }
    assert(Math.abs(areaOfRoof-areaOfPlan)<Math.max(.07,areaOfPlan*.00006),'Area '+id)
    for(const ring of [outline,...holes])for(const e of edges(ring)){
      const spans=wallSpans(roof,e,r[2]*.1+r[3]*.1)
      let stop=0
      for(const {l,r:right,parts,ridge,low,high} of spans){
        assert(parts.length>0&&low<=high&&ridge>=l&&ridge<=right,'Invalid roof section '+id)
        assert(Math.abs(l-stop)<.00002,'Separated wall span '+id)
        for(const q of parts){
          assert(q.a<q.b&&Math.abs(stop-q.a)<.00002,'Discontinuity on wall '+id)
          assert(q.y0>=low&&q.y0<=high&&q.y1>=low&&q.y1<=high,'Height range '+id)
          stop=q.b
        }
        assert.equal(stop,right)
      }
      assert(Math.abs(e.w-stop)<.00002,'Wall span width '+id)
      let cursor=0
      for(const part of roof.runs(e)){
        assert(Math.abs(cursor-part.a)<1e-5,'Gap '+id)
        assert(part.b>part.a)
        assert(Number.isFinite(part.y0+part.y1))
        cursor=part.b
      }
      assert(Math.abs(e.w-cursor)<1e-5,'Eave '+id)
    }
    for(const t of roof.steps)assert(t.w>0&&t.y0>=t.low0-1e-7&&t.y1>=t.low1-1e-7)
    for(const level of [0,1,2,3])render(roof,level)
    faces+=roof.faces.length
    treads+=roof.steps.length
    foot+=areaOfRoof
  }
}
assert.equal(seen.size,Object.keys(surveyFacets).length,'Missing registered roof')
console.log('Survey roofs',seen.size,'projected square metres',Math.round(foot),
            'facets',faces,'upper walls',treads)
