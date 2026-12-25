// Register jointly surveyed houses against a read-only prior checkout.
// See house-frontages.md and street-rings.md for replay and licensing.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {level,plane,wallSegments} from '../../src/auckland/architecture-wing-math.js'
import {panelTints} from '../../src/auckland/architecture-panel-tints-data.js'
import {streetCladding as current} from '../../src/auckland/architecture-street-cladding-data.js'

const [prior,work,out]=process.argv.slice(2).map(k=>resolve(k))
const load=(root,name)=>import(pathToFileURL(join(root,name+'.js')).href)
const before=name=>load(prior,'src/auckland/'+name)
const {unpackSheet}=await before('archive')
const {corners,edges}=await before('roofs')
const {structureStamp}=await before('architecture-plan-stamp')
const {streetCladding}=await before('architecture-street-cladding-data')
const {hash,pathBounds}=await before('world')
const {withSeed}=await load(prior,'src/mesh')
const {housePeriod}=await before('architecture-front')
const {finishes}=await before('architecture-residence')
const {roofColour}=await before('homes')
const inside=JSON.parse(readFileSync(join(work,'frontages.json')))
const perimeter=inside.every(row=>row.ringOnly)
assert(inside.length&&inside.every(row=>!!row.ringOnly===perimeter))
const keys={},pages={},spans={},retire={},absent=[]
for(const row of inside){
  const [x,z]=row.base
  ;(keys[Math.floor(x/1200)+'_'+Math.floor(z/1200)]??=[]).push(row.id)
}
const raw=(key,layer)=>gunzipSync(Buffer.from(readFileSync(
  join(prior,'Auckland-data',layer,key+'.js'),'utf8').split('"')[3],'base64'))
const deci=n=>Math.round(n*10)
const cm=n=>Math.round(n*100)
function peak(roof){
  const [[l,r,a,b],planes]=roof
  const candidates=[[l,a],[l,b],[r,a],[r,b]]
  // Include every feasible intersection of the pitch and footprint lines.
  const lines=[[1,0,l],[1,0,r],[0,1,a],[0,1,b]]
  for(let i=0;i<planes.length;i++)for(let j=0;j<i;j++){
    const [d,x,z]=planes[i].map((v,k)=>v-planes[j][k])
    lines.push([x,z,-d])
  }
  for(const [i,[x,z,t]] of lines.entries())for(const [u,v,h] of lines.slice(0,i)){
    const den=x*v-z*u
    if(Math.abs(den)<1e-9)continue
    const m=(v*t-z*h)/den,n=(x*h-u*t)/den
    if(m>=l&&m<=r&&n>=a&&n<=b)candidates.push([m,n])
  }
  return Math.max(...candidates.map(([u,w])=>Math.min(...planes.map(([h,x,z])=>h+u*x+w*z))))
}

// A single surveyed plane is an existing ridge record with the apex
// beyond the high edge. Its anchor depends on the revised wall ring.
function planeRecord(input,outline,r){
  const {base:[x,z,c,s],roofs,projection}=input
  assert.equal(roofs.length,1)
  assert.equal(roofs[0][1].length,1)
  const [h,a,b]=roofs[0][1][0],dx=a*c+b*s,dz=a*s-b*c
  const theta=Math.atan2(dz,dx)+Math.PI/2
  const axis=Math.round(theta*720/Math.PI),slope=cm(Math.hypot(dx,dz))
  assert(slope>=4&&slope<=11&&projection>=.2&&projection<=.7&&outline.length===4)
  const x0=Math.min(...outline.map(p=>p[0])),z0=Math.min(...outline.map(p=>p[1]))
  const ux=Math.cos(axis*Math.PI/720),uz=Math.sin(axis*Math.PI/720)
  const centre=outline.reduce(([u,w],[x,z])=>[u+(x-x0)/4,w+(z-z0)/4],[0,0])
  const [X,Z]=centre
  const top=r[4]*.1,goal=h+dx*(x0+X-x)+dz*(z0+Z-z)
  const offset=deci((goal-top)*100/slope-X*uz+Z*ux)
  const along=outline.map(([a,d])=>(a-x0)*ux+(d-z0)*uz)
  for(const [a,d] of outline){
    const down=offset*.1+(a-x0)*uz-(d-z0)*ux
    const height=top+down*slope*.01
    assert(down<-projection&&height>r[3]*.1)
    assert(Math.abs(height-h-dx*(a-x)-dz*(d-z))<.025)
  }
  return [axis,slope,r[4]-r[3],Math.floor(10*(Math.min(...along)-1)),
    Math.ceil(10*(Math.max(...along)+1)),offset]
}

// Retain aperture sizes and divider spacing. The metric observations
// stay on the same physical stretch of street, including a return for
// which the wall's original end lies beyond the new corner.
function onRing(e,source){
  const [a,b,c,d,bands,slots]=structuredClone(source)
  const length=Math.hypot(c-a,d-b)
  const along=((e.x*10-a)*(c-a)+(e.z*10-b)*(d-b))/length
  assert(((c-a)*e.nz-(d-b)*e.nx)/length>.999)
  assert(Math.abs((e.x*10-a)*(d-b)-(e.z*10-b)*(c-a))<16*length)
  const shift=Math.round(-10*along)
  for(const band of bands)if(band[0]!==1000){
    band[0]=Math.round((length*.001*band[0]-along)*100/e.w)
    assert(band[0]>0&&band[0]<1000)
  }
  const result=[...[e.x,e.z,e.u,e.v].map(deci),bands]
  if(!slots)return result
  const move=(data,...indices)=>{
    for(const i of indices)if(data){
      data[i]+=shift
      assert(data[i]>=0&&data[i]<=cm(e.w))
    }
  }
  const window=q=>{
    move(q,0,1)
    q[4]=q[4].map(u=>u+shift)
    assert(q[0]>=17&&q[1]<=cm(e.w)-17)
  }
  const {entry,visible}=slots
  for(const row of (Array.isArray(slots)?[slots]:[slots.upper,slots.ground]))
    if(row)row.forEach(window)
  if(entry){
    entry.u+=shift
    for(const q of [entry.garage,entry.canopy,entry.platform])move(q,0,1)
    move(entry.sheet,2)
    move(entry.spots,0)
    if(entry.repeat)window(entry.repeat)
  }
  if(visible){
    move(visible.extent,0,1)
    move(visible.cap,0)
    if(visible.repeat)window(visible.repeat)
  }
  return [...result,slots]
}

// Preserve the luminance of the exposure-normalised field swatch.
// A close view of an open wall helps estimate the relative paint
// channels where bright sky bled into the original wide-angle pass.
function boardColour(tone,samples,frames){
  const luma=(r,g,b)=>.2126*r+.7152*g+.0722*b
  const reference=luma(tone>>16,tone>>8&255,tone&255)
  assert(new Set(samples.map(q=>q[0])).size>=3)
  const values=samples.map(([i,,x,y,u,v,...rgb])=>{
    assert(frames.includes(i)&&u-x>14&&v-y>31&&rgb.length===3)
    assert(rgb.every(a=>a>=48&&a<=243))
    return rgb.map(a=>a*reference/luma(...rgb))
  })
  return [0,1,2].reduce((t,j)=>{
    const channel=values.map(q=>q[j]).sort((a,b)=>a-b)
    assert(channel.at(-1)-channel[0]<10&&channel.at(-1)<255)
    return t*256+Math.round(channel[channel.length>>1])
  },0)
}

function checkBlind(pitch,frames,row){
  assert(Number.isInteger(pitch)&&pitch>=24&&pitch<=63)
  assert(new Set(frames).size>=2&&frames.every(f=>row.frames.includes(f)))
}

// The photographs can establish a window treatment even when a
// balcony rail hides the sill. Keep those observations separate from
// the stronger paired-edge checks for complete openings and slats.
function covering(row,o){
  if(o==null)return null
  const {frames,roller,sheer,estimatedSlats,curtains}=o
  assert(Object.keys(o).length===2&&new Set(frames).size>=2)
  assert(frames.every(f=>row.frames.includes(f)))
  if(roller!=null){
    assert(Number.isFinite(roller)&&roller>=0&&roller<=1)
    return {roller}
  }
  if(sheer!=null){
    assert(Number.isFinite(sheer)&&sheer>=1/32&&sheer<=12/32)
    return {sheer}
  }
  if(estimatedSlats!=null){
    checkBlind(estimatedSlats,frames,row)
    return {slats:estimatedSlats}
  }
  const [l,r]=curtains
  assert(curtains.length===2&&curtains.every(Number.isFinite)&&0<=l&&l<=r&&r<=1)
  return {curtains}
}

function trace(row,walls,paint){
  const groups=new Map()
  for(const {face,windows,inferred,door,garage,start=0,reverse,estimated,viewPairs,narrow,...extra} of row.faces){
    const e=walls[face],s=reverse?-1:1
    const p=row.path[face],q=row.path[(face+1)%walls.length]
    const length=Math.hypot(p[0]-q[0],p[1]-q[1])
    // Keep the measurements on the original line. Move only its origin
    // onto the decimetre lattice used by collision and packed geometry.
    const mid=(reverse?length:0)-length*.5
    const x=cm(mid-start*s)
    const horizontal=f=>s>0?[cm(f[0]),cm(f[1])]:[-cm(f[1]),-cm(f[0])]
    const light=f=>[...horizontal(f),cm(f[2]),cm(f[3]),cm(f[3]),
      f[4]?.map(z=>cm(s*z)).sort((a,b)=>a-b)??[],f[5]?.length>1?f[5].map(cm):f[5]?.length?cm(f[5][0]):null]
    const o={x,y:cm(row.datum),windows:windows.map(light),...extra}
    assert(Math.abs(length-e.w)<.14)
    for(const i of narrow??[]){
      const [l,r,low,high,posts,bars]=windows[i]
      assert(viewPairs&&new Set(viewPairs[i][0]).size>=3&&r-l>=.36&&r-l<.48)
      assert(!reverse&&!posts.length&&!bars.length&&high-low>=.8)
    }
    if(o.turnDeck){
      const [turn,depth,station,span,count,run,rail,side]=o.turnDeck
      assert(side==null||Math.abs(side)===1)
      assert(door&&!o.veranda&&row.portico&&row.timber&&Math.abs(turn)===1)
      assert(depth>1.2&&depth<6&&span>.818&&station>span/2&&station+span/2<depth)
      assert(Number.isInteger(count)&&count>0&&count<8&&run>.21&&run<.39&&rail>.59&&rail<1.23)
      assert((row.portico.side+2)%walls.length===face)
    }
    if(o.segment){
      const [i,spring,rise]=o.segment
      const [l,r,,,posts,rails]=windows[i]
      assert(viewPairs?.[i]&&!reverse&&!o.arch&&!rails.length&&posts.length===1)
      assert(spring>.06&&spring<.62&&rise>.12&&rise<(r-l)*.5)
    }
    if(o.relieving){
      const [i,gap,rise]=o.relieving
      assert(windows.concat(inferred??[])[i]&&gap>.04&&gap<.3&&rise>.06&&rise<.4)
    }
    if(o.porchDepth!=null){
      assert(door&&!o.veranda&&!reverse&&o.porchDepth>1&&o.porchDepth<3.8)
      if(row.arcade)assert(Math.abs(row.path[face][1]-o.porchDepth-row.arcade.front)<.25)
      else{
        const [u,w]=row.path[face],station=u+(door[0]+door[1])*.5
        assert(row.path[(face+1)%row.path.length][1]===w)
        assert(row.balconies.some(({front,back})=>front[0]<station&&station<front[4]&&
          Math.abs(back-w)<.08&&w-o.porchDepth>Math.max(front[1],front[5])))
      }
    }
    if(o.arch){
      const [k,jamb,sill,head,rise]=o.arch
      const [l,r,a,c,bars,rails]=windows[k]
      assert(!bars.length&&!rails.length&&jamb>.08&&sill>.068&&head>.068&&rise>.034)
      assert(r-l>2*jamb+.3&&c-a>sill+head+rise+.17)
    }
    if(o.railPanes)for(const [i,panes] of o.railPanes.entries()){
      const unit=o.windows[i]
      assert(!reverse&&unit?.[6]!=null&&panes.length&&new Set(panes).size===panes.length)
      assert(panes.every(k=>Number.isInteger(k)&&k>=0&&k<=unit[5].length))
    }
    if(o.slats){
      assert(o.slats.length===windows.length&&viewPairs&&!o.whiteBlinds&&!o.arch)
      for(const [i,mm] of o.slats.entries())if(mm!=null)checkBlind(mm,viewPairs[i][0],row)
    }
    if(o.whiteBlinds){
      assert(o.whiteBlinds.length<=windows.length)
      for(const [i,h] of o.whiteBlinds.entries())if(h!=null)
        assert(h>=windows[i][2]&&h<=windows[i][3])
    }
    if(inferred)o.secondary=inferred.map(light)
    if(o.coverings){
      assert(!o.slats&&!o.whiteBlinds&&!reverse&&!o.arch)
      assert(o.coverings.length===windows.length+(inferred?.length||0))
      o.coverings=o.coverings.map(c=>covering(row,c))
    }
    // A raked transom belongs to the same inferred fanlight as its
    // hidden lower jamb. Keep it out of the complete-window tally.
    if(o.fallLight){
      const [index,fall]=o.fallLight
      const slot=o.secondary[index]
      assert(!reverse&&slot&&slot[5].length===0&&slot[6]==null)
      // The same rake can descend towards either jamb. The source
      // height is always the taller of the two jambs.
      slot[fall>0?4:3]-=cm(Math.abs(fall))
      assert(Math.abs(fall)>.08&&Math.min(slot[3],slot[4])>slot[2]+15)
      slot[5]=null
      delete o.fallLight
    }
    if(door){
      o.door=[...horizontal(door),...door.slice(2,5).map(cm),door[5]]
      if(estimated)o.estimated=true
    }
    const check=row.windowChecks?.find(v=>v[0]===face)
    if(check?.[2]){
      assert(check[2]>.018&&check[2]<=.105&&o.windows.some(q=>q[5].length))
      o.postHalf=check[2]
    }
    if(o.sidelight){
      const [end,low]=o.sidelight
      assert(door&&o.reveal&&!reverse&&end>start&&end<start+length&&low>door[2]&&low<door[2]+.52)
      const width=Math.max(door[0]-end,end-door[1])
      assert(width>.24&&width<.94)
    }
    if(o.reveal!=null)assert(estimated&&door&&!o.veranda&&o.reveal>.115&&o.reveal<.37)
    if(o.flatLeaf)assert(o.reveal&&door[4]===door[3])
    if(o.spandrels){
      assert(!reverse&&o.sidelight&&row.paletteChecks)
      for(const [l,r,a,c,tint] of o.spandrels){
        assert(c-a>.18&&a===door[4]&&row.paletteChecks.some(q=>q[2]===tint))
        assert(windows.concat(inferred??[]).some(([u,v,low])=>l===u&&r===v&&low===c))
      }
      if(o.rake){
        const [a,d,tint,l]=o.rake
        assert(a>l&&a<row.wall&&d>.1&&d<.9&&row.paletteChecks.some(q=>q[2]===tint))
      }
      if(o.canopy){
        const [l,r,h,d,t,,z,posts]=o.canopy
        assert(h-t/2>door[4]+.11&&d>z&&z>1&&posts.length)
        assert(posts.every(v=>v>l+.04&&v<r-.04))
      }
    }
    if(o.brickReturn){
      // Continue adjacent masonry into the recessed entry. A return
      // does not establish a new sample or a surveyed exterior wall.
      const [source,k]=o.brickReturn
      const [,kind,body,mm]=paint[5][source][4][k]
      assert(!o.clad&&kind==='b'&&mm>0)
      o.clad=[body,'archBrick',mm]
      delete o.brickReturn
    }
    for(const [l,r,y] of o.caps??[]){
      assert(!reverse&&l>=0&&l<r&&r<=length&&y>0&&y<row.wall)
      assert(!windows.concat(inferred??[]).some(([a,b,c,d])=>a<r&&b>l&&c<y&&d>y-.1))
    }
    if(o.sections!=null)assert(garage&&Number.isInteger(o.sections)&&o.sections>=2&&o.sections<=8)
    if(o.soldiers){
      const [rise,pitch,depth]=o.soldiers
      assert(garage&&rise>.128&&rise<.29&&pitch>.06&&pitch<rise&&depth>.1&&depth<.53)
      const sample=row.walls.find(([index])=>index===face)
      assert(sample&&paint[5][sample[1]][4].every(([,kind])=>kind==='b'))
    }
    if(garage)o.garage=[...horizontal(garage),cm(garage[2]),cm(garage[3]),garage[4]]
    // Several homes can share a long measured wall and roof. Keep the
    // traces in street order so each landing has its own clear interval.
    const group=groups.get(face)??[]
    if(group.length)assert(o.door&&group.at(-1).door&&o.x>group.at(-1).x)
    if(viewPairs)assert(viewPairs.length===windows.length)
    group.push(o)
    groups.set(face,group)
  }
  return [...groups]
}

for(const [key,ids] of Object.entries(keys)){
  const sheet=raw(key,'sheets')
  const s=unpackSheet(sheet,false,raw(key,'roofs'))
  const coarse=unpackSheet(sheet,false)
  const originals=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b
  const page=pages[key]={plans:[],drop:[]}
  for(const id of ids){
    const input=inside.find(v=>v.id===id)
    const {base,roofs,edge,portico,joints,pipes,rear,trim,frame,stamp:before,datum}=input
    const old=s.b.find(r=>r[0]===id),small=coarse.b.find(r=>r[0]===id)
    assert(structureStamp(old)===before&&structureStamp(small)===before)
    const house=old[6]===1||(input.timber||input.sideSurvey)&&old[6]===2&&old[7]===input.levels&&input.levels<=2
    assert(old[2]===deci(datum)&&house&&!old[9]&&!old[10]?.length&&!old[11]?.length&&!old[14]?.length)
    if(perimeter){
      assert.equal(old[12]?.length,6)
      assert.equal(old[7],input.levels)
    }else if(old[13]?.length){
      const [,u,w,a,b,rise]=old[13]
      assert.equal(old[13].length,6)
      assert.deepEqual(input.flue,[s.x+u/10,s.z+w/10,a/10,b/10,rise/10])
    }else assert(!input.flue)
    const [x,z,c,v]=base
    const ring=input.path.map(([u,w])=>[deci(x+c*u+v*w-s.x),deci(z+v*u-c*w-s.z)])
    const path=ring.slice().reverse().flat()
    const outline=corners(path,s),walls=edges(outline)
    if(!perimeter){
      assert.equal(edge.length,walls.length)
      const local=(a,b)=>[c*(a-x)+v*(b-z),v*(a-x)-c*(b-z)]
      for(const [k,zones] of edge.entries())if(Array.isArray(zones)){
        // The surveyed apertures share one datum across a valley. A
        // real step in eave height needs a separate wall registration.
        assert.equal(wallSegments(walls[k],zones,roofs,local,[],datum).length,1)
      }
    }
    const r=[id,path,old[2],deci(input.wall),deci(Math.max(...roofs.map(peak))),old[5],old[6],input.levels,2]
    if(perimeter){
      r.push('',[],[],planeRecord(input,outline,r))
      // Keep any existing stack in sheet coordinates.
      if(old[13]?.length)r.push(old[13])
    }
    const m={id,r,s,...pathBounds(path,.1,s.x,s.z)}
    const archived=r.slice()
    withSeed(hash(m.x,m.z,id),()=>{
      archived[5]=roofColour(old[5])
      const p=finishes(m,housePeriod(null,m),archived[5],true)
      archived[9]=[p.body,p.salt,p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
    })
    if(input.clear){
      const {id:former,stamp:digest,ring}=input.clear
      const prior=s.b.find(r=>r[0]===former)
      assert(prior&&structureStamp(prior)===digest)
      assert(prior[6]===9&&prior.length===9)
      if(input.clear.overbuilt){
        // A replacement may occupy part of a former garage. Its former
        // height and roof colour must still agree with the source survey.
        assert.deepEqual(prior.slice(2),input.clear.overbuilt)
      }else assert(!prior[5])
      assert.deepEqual(corners(prior[1],s).flat().map(deci),ring.flat().map(deci))
      page.drop.push([former,digest,prior.slice(2)])
      ;(retire[key]??=[]).push([former,prior[1],null])
      if(!input.clear.span)absent.push([key,former])
    }
    // Perimeter records still carry the archived stamp, but their
    // aperture measurements may have improved since the baseline.
    // A later survey can add a wall to a sheet already registered from
    // this checkout. Accept the new swatch only on the original stamp.
    const paint=(perimeter?current:streetCladding).find(q=>q[0]===id)??current.find(q=>q[0]===id)
    if(paint)assert.equal(before,paint[1])
    else{
      // The only visible wall can stand above a lower roof. Its
      // paired observations belong to the joint, never the perimeter.
      assert(!perimeter&&!input.walls.length&&input.returnChecks?.length)
      assert(input.faces.every(o=>!o.windows.length))
    }
    const surface=input.walls.map(([i,j,joint,panels])=>{
      const wall=walls[i],prev=paint[5][j]
      const [a,b,c,d]=prev
      const field=input.fieldChecks?.find(q=>q.face===i)
      if(field){
        // Keep the capture registration on the original structure, but
        // store the new plane's own measured colour, pitch and endpoints.
        const alignment=((c-a)*wall.nz-(d-b)*wall.nx)/Math.hypot(c-a,d-b)
        assert(!perimeter&&input.timber&&!joint&&!panels&&alignment>.95)
        assert(field.body>0&&field.mm>=100&&field.mm<=225&&prev[4][0][1]==='w')
        assert(input.faces.some(q=>q.face===i&&q.viewPairs?.some(([frames])=>
          frames.length>=2&&frames.every(k=>field.frames.includes(k)))))
        return [...[wall.x,wall.z,wall.u,wall.v].map(deci),[[1000,'w',field.body,field.mm]]]
      }
      assert((c-a)*wall.nz-(d-b)*wall.nx>wall.w*7)
      if(perimeter)return onRing(wall,prev)
      // A skew roof outline can collapse several straight wall returns
      // into one edge. Place the verified swatches at the visible joints
      // on the new exterior, in metres from its new left corner.
      const swatch=panels?panels.map(([end,source,k],index)=>{
        const [,kind,body,pitch]=paint[5][source][4][k]
        assert((end==null)===(index===panels.length-1))
        const stop=end==null?1000:Math.round(end*1000/wall.w)
        assert(stop>Math.round((panels[index-1]?.[0]??0)*1000/wall.w)&&stop<=1000)
        return [stop,kind,body,pitch]
      }):structuredClone(prev[4])
      assert(!(joint&&panels))
      if(joint)swatch[0][4][0]=cm(joint)
      if(input.boardSamples&&j===0){
        assert(swatch.length===1&&swatch[0][1]==='w')
        swatch[0][2]=boardColour(swatch[0][2],input.boardSamples,input.frames)
      }
      return [...[wall.x,wall.z,wall.u,wall.v].map(deci),swatch]
    })
    const sections={base,roofs,joints,portico,pipes,rear,trim,frame,rim:input.rim,underlap:input.underlap,
      dormers:input.dormers,stack:input.stack,mast:input.mast,rakes:input.rakes,piers:input.piers,heads:input.heads}
    if(input.balconies){
      for(const {front,back,low,lip,seat,colour,columns,terrace,skirt} of input.balconies){
        const [u,w,a,d,l,r]=front
        assert(front.length===6&&u<a&&a<l&&[w,d,r].every(x=>x<back))
        assert(low>2.24&&low+.13<seat&&seat<lip&&lip<input.wall)
        assert(surface.some(q=>q[4].some(([,kind,tint])=>kind==='p'&&tint===colour)))
        if(skirt)assert(terrace)
        if(terrace){
          const [left,right,edge,h,rail]=terrace
          if(skirt){
            const [a,b,toe,landing,foot,head]=skirt
            assert(skirt.length===6&&a<b&&b-a>.1&&b-a<.75)
            assert(toe<edge&&landing>edge&&landing<back&&foot<head&&Math.abs(head-h)<.15)
            assert(columns.some(([x,z,w])=>x+w*.5>a&&x-w*.5<b&&z>toe&&z<landing))
          }
          assert(left<right&&edge<w&&back>edge&&h>0&&rail>.82&&rail<1.27)
          assert(columns?.length&&columns.every(([x,z,t])=>x>u&&x<l&&z<back&&z>w&&t>.12&&t<.65))
        }
      }
      sections.balconies=input.balconies
    }
    if(input.arcade){
      const {roof,posts,front,sill,beam,rails,crosses,drain}=input.arcade
      const [[l,r,a,d],pitch]=roofs[roof]
      assert(front>a&&front<d&&posts.length>=2&&pitch.length===1)
      assert(posts.every((x,i)=>x>l&&x<r&&(!i||x>posts[i-1]+.5)))
      assert(beam>sill+2&&posts.every(x=>level(pitch,x,front)>beam+.071))
      assert(drain.every(x=>posts.includes(x)))
      for(const [start,end] of rails)assert(l<start&&start<end&&end<r)
      for(const [k,u,w,h] of crosses){
        const [[x,z,p,q],cap]=roofs[k]
        assert(x<u&&u<z&&w>=p-.04&&w<q&&Math.abs(level(cap,u,w)-h)<.08)
      }
      sections.arcade=input.arcade
    }
    if(input.corners){
      assert(input.timber&&input.dormers&&joints.length&&input.corners>=.102&&input.corners<=.191)
      sections.corners=input.corners
    }
    if(input.rakeMetal){
      assert(input.rakes?.length&&input.rim&&input.timber)
      sections.rakeMetal=true
    }
    if(input.outlets){
      for(const [j,station,reach] of input.outlets){
        const [,,a,b,c,d]=joints[j]
        assert(input.dormers&&reach>.17&&reach<1.3&&station>.05&&station<Math.hypot(c-a,d-b)-.05)
        assert(input.dormers.every(([index,l,r])=>index!==j||station<l-.09||station>r+.09))
      }
      sections.outlets=input.outlets
    }
    if(input.shade){
      const [l,r,back,front,high,low,rise,count]=input.shade
      assert(input.dormers&&l<r&&back>front&&high>low&&low>=2&&rise>0&&rise<.45)
      assert(Number.isInteger(count)&&count>0&&count<100)
      sections.shade=input.shade
    }
    if(input.carport){
      // A formerly enclosed frontage can be the trim above a clear
      // vehicle approach. Preserve the signed gable colour at its
      // revised span. No material is transferred to the wall behind.
      const {wing,source,span:[a,b,g,d],mm,head,posts,jamb,returnDepth}=input.carport
      const sample=panelTints.find(q=>q[0]===id&&q[1]===before)
      const prior=edges(corners(old[1],s))[source]
      const from=sample.slice(7,11)
      assert.deepEqual([prior.x,prior.z,prior.u,prior.v].map(deci),from)
      const at=(u,w)=>[deci(x+c*u+v*w),deci(z+v*u-c*w)]
      const panel=[...at(a,b),...at(g,d)]
      const length=Math.hypot(panel[2]-panel[0],panel[3]-panel[1])
      const [[l,h,A,D],planes]=roofs[wing]
      assert(l<a&&a<g&&g<h&&A<b&&b===d&&b<D&&input.timber)
      assert([a,g].every(u=>level(planes,u,b)>head+.19))
      assert(posts.length>=4&&posts.every(([u,w,t])=>l<u&&u<h&&A<w&&w<D&&t>.06&&t<.27))
      assert(jamb.every(u=>u>.07&&u<1)&&g-a-jamb[0]-jamb[1]>2.38)
      assert(mm>=105&&mm<=225&&returnDepth>.19&&returnDepth<1)
      assert((panel[2]-panel[0])*prior.nz-(panel[3]-panel[1])*prior.nx>.994*length)
      for(const i of [0,2])assert(Math.hypot(from[i]-panel[i],from[i+1]-panel[i+1])<9)
      sections.carport={wing,from,panel,head,mm,posts,jamb,returnDepth}
      if(input.carport.porch){
        const [index,left,right,w,rear,first,last,rail,beam]=input.carport.porch
        const [[x,z,i,j],sheets]=roofs[index]
        assert(index!==wing&&sheets.length===2&&x<left&&right<z&&i<w&&w<rear&&rear<=j)
        assert(left+.18<first&&first+.84<last&&last+.18<right&&rear-w>.713&&rail>0&&beam>rail+.654)
        assert([left,right].every(u=>level(sheets,u,w)>beam+.148))
        sections.carport.porch=input.carport.porch
      }
    }
    if(portico?.framing){
      const [drop,beam,width]=portico.framing
      assert(input.timber&&drop>.052&&drop<.215&&beam>drop&&beam<.36&&width>.121&&width<.245)
    }
    for(const [,,,,,,tie,loop] of input.rakes??[])if(loop){
      const [low,reach,bow]=loop
      assert(tie>.23&&low>bow&&low<tie&&Math.abs(reach)>.15&&bow>.055&&low+bow<tie)
    }
    if(input.roofLights){
      // The upstand and its flashing must fit entirely on one pitch.
      for(const [wing,pitch,u,w,width,depth,rise] of input.roofLights){
        const [[l,r,a,d],surfaces]=roofs[wing]
        const top=surfaces[pitch]
        assert(input.dormers&&top&&width>.2&&depth>.2&&rise>.049&&rise<.27)
        for(const i of [-1,1])for(const j of [-1,1]){
          const x=u+i*(width/2+.067),y=w+j*(depth/2+.067)
          assert(l<x&&x<r&&a<y&&y<d)
          const h=plane(top,x,y)
          assert(level(surfaces,x,y)===h)
          for(const [[L,R,A,D],p] of roofs)if(L<x&&x<R&&A<y&&y<D)assert(level(p,x,y)<=h+1e-5)
        }
      }
      sections.roofLights=input.roofLights
    }
    if(input.reflector){
      const [u,w,h,r,yaw]=input.reflector
      assert(input.dormers&&h>0&&r>.1&&r<1&&Number.isFinite(yaw))
      assert(roofs.some(([[a,b,c,d]])=>a<u&&u<b&&c<w&&w<d))
      sections.reflector=input.reflector
    }
    for(const pier of input.piers??[]){
      const mm=pier[6]
      if(mm!=null)assert(mm>0&&paint[5].some(w=>w[4].some(([,kind,,step])=>kind==='b'&&step===mm)))
    }
    if(input.cover){
      assert(input.cover.length===roofs.length&&input.cover.every(k=>k==='panTiles'||k==='archIron'))
      sections.cover=input.cover
    }
    const veranda=input.faces?.some(o=>o.veranda)
    if(veranda||input.timber){
      // An open veranda does not imply an upper floor. Require a separate
      // registered timber face above the lower cap for two-storey timber.
      const storeys=input.levels===1||(!veranda&&input.levels===2&&old[7]===2&&
        input.returnChecks?.length&&input.fieldChecks?.length)
      assert(!perimeter&&storeys&&(paint?.[5][0][4][0][1]==='w'||sections.carport))
      sections.timber=true
      archived[9]=[surface[0]?.[4][0][2]??archived[9][0],archived[9][1],veranda?11:12]
    }
    if(input.dormers)sections.dormers=input.dormers.map(row=>{
      const [j,l,r,a,b,x,y,swatch,partial]=row
      const [,,u,w,t,h]=joints[j]
      const bars=Array.isArray(x)?x:[x]
      assert(0<l&&bars.length&&bars.every((v,i)=>(i?bars[i-1]:l)<v&&v<r))
      assert(r<Math.hypot(t-u,h-w)&&a<b)
      assert(y==null||a<y&&y<b)
      const verified=input.returnChecks?.find(q=>q.joint===j)
      if(verified){
        const place=input.dormers.filter(v=>v[0]===j).indexOf(row)
        const {body,mm,posts}=verified
        const half=posts[place]
        if(verified.slats){
          assert(!verified.peaked&&!verified.partial&&verified.slats.length===posts.length)
          if(verified.slats[place]!=null)checkBlind(verified.slats[place],verified.frames,input)
        }
        if(verified.peaked){
          const [rise,side]=verified.peaked
          assert(!swatch&&body>0&&half===0&&bars.length===2&&y==null)
          assert(rise>.2&&rise<1.25&&Math.abs(side)<=1&&l>.09&&r-l>.94&&a>0&&b-a>.3)
          const pitch=mm||sections.carport?.mm
          assert(pitch>=100&&pitch<=225)
          return [j,l,r,a,b,x,y,[body,pitch],!!verified.partial,0,verified.peaked]
        }
        assert(!swatch&&!partial&&body>0&&mm>=100&&mm<=225&&half>=0&&half<=.105)
        const light=[j,l,r,a,b,x,y,[body,mm],false,half]
        if(verified.slats?.[place]!=null)light.push(null,verified.slats[place])
        return light
      }
      if(!paint)assert(!swatch&&partial)
      if(!swatch)return row
      const [source,k]=swatch
      const [,kind,body,mm]=paint[5][source][4][k]
      assert(kind==='w'&&mm>=100&&mm<=225)
      return [j,l,r,a,b,x,y,[body,mm],!!partial]
    })
    if(input.upperCoverings){
      assert(input.upperCoverings.length===sections.dormers.length)
      for(const [k,c] of input.upperCoverings.entries())if(c){
        const q=sections.dormers[k]
        assert(!q[10]&&!q[11])
        q[12]=covering(input,c)
      }
    }
    const traceRows=perimeter?[]:trace(input,walls,paint)
    if(input.sideSurvey){
      // Only the exposed side and a short return were visible. Keep
      // actual openings on those planes and retain ordinary entrance
      // placement elsewhere. The centimetre trace drives the inspector
      // and the same wall in the walking model.
      assert(!perimeter&&!input.timber&&input.levels===old[7]&&old[7]===2)
      assert(input.walls.length&&input.cover.every(material=>material==='archIron'))
      const faces={}
      for(const [index,units] of traceRows){
        const [q]=units
        const source=input.faces.find(o=>o.face===index)
        assert(units.length===1&&!q.door&&!q.garage&&!source.start&&!source.reverse)
        const siding=input.siding?.find(([i])=>i===index)
        assert(q.windows.length||q.secondary?.length||siding&&q.blank)
        if(q.blank)assert(!q.windows.length&&!q.secondary&&siding)
        const measured=input.walls.findIndex(([face])=>index===face)
        const target={},wall=walls[index]
        if(q.windows.length){
          assert(measured>=0&&source.viewPairs?.length===q.windows.length)
          assert(source.viewPairs.every(([frames])=>new Set(frames).size>=2&&
            frames.every(f=>input.frames.includes(f))))
        }
        if(measured>=0){
          const [x,z,u,v,bands]=surface[measured]
          const [,,tone,mm]=bands[0]
          const sample=paint[5][input.walls[measured][1]]
          assert.deepEqual([x,z,u,v],sample.slice(0,4))
          assert(bands.length===1&&bands[0][1]==='v'&&tone&&mm>=105&&mm<=225)
        }else{
          // A corner screen conceals part of this return. Keep its
          // repeated finish and openings out of the measured count.
          assert(!q.windows.length&&(q.secondary?.length||q.blank))
          const [,,body,mm]=surface[0][4][0]
          target.finish={material:'batten',body,brick:false,wallCourse:mm*.001}
          if(siding){
            const [,frame,pitch,patches]=siding
            assert(input.frames.includes(frame)&&pitch>=100&&pitch<=225&&patches.length>=2)
            target.finish={material:'siding',body,brick:false,wallCourse:pitch*.001}
          }
        }
        for(const [a,b,y,h] of q.windows.concat(q.secondary??[])){
          const l=(a+q.x)*.01,r=(b+q.x)*.01
          assert(l>-.5*wall.w+.08&&r<.5*wall.w-.08&&r-l>.4&&y<h)
        }
        faces[index]=target
      }
      for(const {face,frames,box,drain,seam,sconces} of input.service??[]){
        const target=faces[face],span=walls[face].w
        assert(target&&!target.service&&frames.length>=2&&frames.every(i=>input.frames.includes(i)))
        const trace=traceRows.find(([i])=>i===face)[1][0]
        for(const [left,right,low,high] of trace.windows.concat(trace.secondary??[])){
          const a=left*.01,d=right*.01
          assert(low*.01>seam+.043||high*.01<seam-.043)
          if(box)assert(high*.01<box[2]||low*.01>box[3]||a>box[0]+box[1]/2+.08||d<box[0]-box[1]/2-.08)
          if(drain)assert(drain[0]+.083<a||drain[0]-.083>d)
          if(sconces){
            const [l,r,y]=sconces
            for(const x of [l,r])assert(y+.083<low*.01||y-.083>high*.01||x+.095<a||x-.095>d)
          }
        }
        if(box){
          const [x,w,l,h,z]=box
          assert(x>w/2&&x<span-w/2&&w>.22&&w<.56&&h-l>.68&&h-l<1.2&&z>.1&&z<.23)
        }
        if(drain){
          const [x,k,d,h,turn=0]=drain
          assert(x>.14&&x<span-.14&&k<h&&h<input.wall&&d>.076&&d<.56&&Math.abs(turn)<1)
        }
        if(sconces)assert(sconces[0]>.2&&sconces[1]<span-.2&&sconces[2]>1.5)
        target.service={box,drain,seam,sconces}
      }
      assert(input.walls.every(([index])=>faces[index]))
      const ledges={}
      for(const [index,lower,upper] of input.sideSurvey){
        // Repeated flat slabs on the downhill side establish a lower
        // room. Keep these heights local to that wall.
        assert(!faces[index]&&walls[index]&&!ledges[index])
        const [a,d]=ledges[index]=[lower,upper].map(k=>{
          const [,planes]=roofs[k]
          const [[h,x,z]]=planes
          assert(planes.length===1&&!x&&!z)
          return h
        })
        assert(d-a>2.7&&d-a<3.3)
      }
      sections.ledges=ledges
      sections.levels=input.levels
      sections.material='archIron'
      const finish={trim,frame,modern:true,rowDeck:1}
      if(input.siding){
        // A single view can support the board pitch on the returns,
        // never a surveyed paint transfer to the unseen walls.
        for(const [index] of input.siding)assert(faces[index]?.finish.material==='siding')
        const [,,body]=surface[0][4][0]
        const pitch=input.siding[0][2]
        Object.assign(finish,{material:'siding',brick:false,body,wallCourse:pitch*.001})
      }
      if(input.patio){
        const {cover,compare,deck,screen}=input.patio
        assert(!edge.includes(cover)&&edge.includes(compare))
        const [[l,r,a,d],planes]=roofs[cover]
        assert(planes.length===1&&deck.length===10&&screen>.8&&screen<1.4)
        const [left,toe,crown,right,front,corner,rear,low,top,n]=deck
        assert(left<toe&&l<crown&&crown<right&&right<=r&&a<=front&&front<corner&&corner<rear&&rear<=d)
        assert(Number.isInteger(n)&&n>1&&n<14&&low<top&&(top-low)/n<.19)
        assert((crown-toe)/n>.21&&(crown-toe)/n<.39)
        assert(level(planes,right,front)>top+2.31&&level(planes,right,rear)>top+2.31)
        const at=input.path.findIndex(([u,w])=>u===left&&w===corner)
        assert(at>=0)
        const [p,q]=[1,2].map(t=>input.path[(at+t)%input.path.length])
        const inner=p[0]
        assert(p[1]===corner&&q[0]===inner&&q[1]===rear&&toe<inner&&inner<crown)
        sections.patio={cover,deck,screen,inner}
      }
      sections.elevation={finish,faces}
    }
    const surfaces=new Set(input.walls.map(w=>w[0]))
    const extraFaces=traceRows.filter(([k,row])=>!surfaces.has(k)&&row.some(o=>o.windows.length)).length
    const photo=input.frames.concat(input.reverseFrames??[])
    const record={id,before,original:old.slice(2),coarse:small.slice(2),stamp:structureStamp(r),r,
      ...(perimeter?{projection:input.projection,surface}:{edge,sections,surface,trace:traceRows,extraFaces}),photo,
      owner:[Math.floor(m.x/60),Math.floor(m.z/60),archived[9][1]%59],archived}
    if(input.sideSurvey)record.volumes=true
    page.plans.push(record)
    assert.equal(structureStamp(originals.find(v=>v[0]===id)),before)
  }
}
writeFileSync(join(work,'package.json'),'{"type":"module"}')
writeFileSync(join(work,'prior.json'),JSON.stringify(keys))
writeFileSync(join(work,'retire.json'),JSON.stringify(retire))
// The original AKV2 range must still be uniquely replayable. Its old
// chimney observation is compared above and rechecked against LAS.
execFileSync(process.execPath,['scripts/auckland/architecture-registration.mjs',
  '--baseline='+prior,'--changes='+join(work,'retire.json'),'--roof='+join(work,'prior.json'),
  '--output='+work,'--report='+join(work,'claims.json')])
const report=JSON.parse(readFileSync(join(work,'claims.json')))
assert.equal(report.registered,inside.length+inside.filter(row=>row.clear?.span).length)
assert.deepEqual(report.walkOnly,absent)
for(const k of ['towers','reserved','skipped'])assert(!report[k].length)
const expected=inside.filter(row=>row.envelope)
assert.equal(report.overrides.length,expected.length)
for(const [key,id] of report.overrides)assert(expected.some(row=>row.id===id)&&keys[key].includes(id))
const {registeredPages}=await load(work,'architecture-registration-data')
for(const [key,blob] of Object.entries(registeredPages)){
  const page=spans[key]=typeof blob==='string'?JSON.parse(gunzipSync(Buffer.from(blob,'base64'))):blob
  for(const span of page.slice(2)){
    if(span[3]===null){
      // A former structure can also have its own AKV2 triangles.
      // Bind the exact range and digest to its replacement survey.
      const source=inside.find(o=>o.clear?.span?.[0]===span[0]&&keys[key].includes(o.id))
      assert(source?.clear?.overbuilt)
      assert.deepEqual(span.slice(0,3),source.clear.span)
      continue
    }
    const plan=pages[key].plans.find(q=>q.id===span[3][0])
    assert(plan?.archived)
    // A prior low eave may already replace the original AKV2 span.
    // Retain its exact source so a later correction to either record
    // can never inherit this replacement by ID or position alone.
    const priorSpan=inside.find(row=>row.id===plan.id)?.envelope
    if(priorSpan){
      assert.deepEqual(span.slice(0,3),priorSpan)
      const [i,j]=key.split('_').map(Number)
      const bytes=raw(key,'outlook')
      const start=16+14*bytes.readUInt32LE(8),n=bytes.readUInt32LE(start)
      const {oldEnvelopes}=await before('architecture-recovery-far')
      const old=oldEnvelopes(i,j,bytes.subarray(start+8),n).find(q=>q.first===priorSpan[0])
      assert(old&&old.end===old.first+priorSpan[1]&&!old.parts)
      assert.equal(old.r[0],plan.id)
      assert.equal(old.r[2],plan.r[2])
      span.push(old.r)
    }
    span[3]=plan.archived
    delete plan.archived
  }
}
const docs=perimeter?'street-rings':inside.some(v=>v.arcade)?'covered-rows':inside.some(v=>v.faces.some(o=>o.veranda))?
  'veranda-surveys':'house-frontages'
const header='// Generated by scripts/auckland/register-frontages.mjs. See '+docs+'.md.\n'+
  '// KartaView contributor 40982 and Grab, CC BY-SA 4.0. See public/credits.txt.\n'
const kind=perimeter?'ring':'band'
writeFileSync(out,header+'export const '+kind+'Pages='+JSON.stringify(pages)+'\n'+
  'export const '+kind+'Spans='+JSON.stringify(spans)+'\n')
console.log(report)
