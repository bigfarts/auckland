// Surface export and clearance tests for mature survey trees.
// See vegetation-lower-forks.md for the offline preparation order.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {frames,branchSurface} from './vegetation-lower-forks.mjs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {PlantingSite} from '../../src/auckland/vegetation-sites.js'
import {vergeLanes} from '../../src/auckland/streetscape-verge.js'
import {restoredWalks} from '../../src/auckland/streetscape-walkway.js'
import {nearSegment} from '../../src/auckland/world.js'
import {crown} from '../../src/auckland/vegetation-growth.js'
import {stemSurvey} from '../../src/auckland/vegetation-stem-survey.js'

const models=new Map(),forms=new Map()
function parts(form,level){
  const key=form*3+level
  if(!models.has(key)){
    const meshes=crown('vault'+form,level,forms)
    models.set(key,meshes.map(([g,id])=>({p:g.attributes.position.array,wood:id.startsWith('treeWood')})))
  }
  return models.get(key)
}

function probes(frame){
  const {p}=parts(frame.form,0).find(t=>!t.wood)
  const out=new Float32Array(Math.ceil(p.length/45)*4)
  const a=branchSurface(frame,p,true)
  for(let i=0,k=0;i<p.length;i+=45,k+=4){
    const j=i/3*8
    out[k]=a[j];out[k+1]=a[j+1];out[k+2]=a[j+2];out[k+3]=p[i+1]
  }
  return out
}

// Check the same walk links and building volumes that constrain
// the general planting solver. Work in metres relative to the root.
export function planting(){
  const {world,area}=district()
  return ({base:[x,y,z]})=>{
    area(x,z,180)
    const block=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,2)
    const site=new PlantingSite(block,14)
    const walls=[],walks=[]
    for(const {a,b,c,d,r,s} of site.houses){
      const high=(r[2]+r[3])*.1-y+.18
      if(r[6]===11||r[6]===13||x+19<a||z+19<b||x-19>c||z-19>d||high<.2)continue
      const p=r[1].map((v,k)=>k%2?s.z+v*.1-z:s.x+v*.1-x)
      walls.push({p,high,x0:a-x-.1,z0:b-z-.1,x1:c-x+.1,z1:d-z+.1})
    }
    function strip(r){
      const {ax,az,bx,bz,half}=r
      if(!(half>.09)||nearSegment(x,z,ax,az,bx,bz)>(half+6)**2)return
      const u=bx-ax,v=bz-az
      const f=Math.min(1,Math.max(0,((x-ax)*u+(z-az)*v)/Math.max(.001,u*u+v*v)))
      const top=site.elevation(ax+f*u,az+f*v)+.132-y+2.205
      walks.push({ax:ax-x,az:az-z,bx:bx-x,bz:bz-z,top,r2:(half-.09)**2})
    }
    for(const r of world.segments(x,z,17)){
      if(r.flags&6||r.k<3||r.k>14)continue
      if(r.k>=10)strip(r)
      if(r.k===12)for(const path of restoredWalks(world,r))strip(path)
      if(r.k<=8&&r.flags&768)for(const lane of vergeLanes(r))strip(lane)
    }
    for(const path of site.paths)strip(path)
    const maxWalk=Math.max(...walks.map(w=>w.top))
    const maxWall=Math.max(...walls.map(w=>w.high))
    return (x,y,z)=>{
      if(y<maxWalk&&x*x+z*z>.73**2){
        for(const r of walks)if(y<r.top&&nearSegment(x,z,r.ax,r.az,r.bx,r.bz)<r.r2)return true
      }
      if(y>=maxWall)return false
      for(const {p,high,x0,z0,x1,z1} of walls){
        if(y>=high||x<x0||z<z0||x>x1||z>z1)continue
        let inside=false
        for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
          if(nearSegment(x,z,p[i],p[i+1],p[j],p[j+1])<.01)return true
          if((p[i+1]>z)!==(p[j+1]>z)&&x<p[i]+(z-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1]))inside=!inside
        }
        if(inside)return true
      }
      return false
    }
  }
}

function smooth(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

const reach=[0,.144,-.234,-.535],lift=[0,.66,1.32,-.66]
export function unpack(m){
  const a=-m[1]*2**44-1,b=-m[9]*2**44-1
  return Array.from({length:8},(_,i)=>((i<4?a:b)>>>((i&3)*6))&63)
}

// Resolve only branches that can touch the walk or neighbouring wall.
// The branch samples are exactly those used by all three levels.
export function meshes(frame){
  const out=[]
  for(let level=0;level<=2;level++)for(const {p,wood} of parts(frame.form,level)){
    out.push({p,wood,a:branchSurface(frame,p,true)})
  }
  return out
}

// Match pollardPose at rest. Respect the existing trunk collar and
// validate even the coarsest leaf cards. Keep road reach within the
// lower-fork envelope and measure the peak error against the template.
export function inspect(frame,geometry,blocked,codes,profile=frame.profile){
  const [nx,nz,gap]=frame.curb
  let lower=0,upper=0,count=0,raised=0,spread=0,peak=0,oldPeak=0
  const scores=new Uint32Array(8),early=new Uint32Array(8)
  const h=profile%3,l=[0,1,-1][Math.floor(profile/3)]
  for(const {a,p} of geometry){
    for(let i=0,k=0;i<p.length;i+=3,k+=8){
      const level=p[i+1]
      if(level<=.544)continue
      count++
      const x=a[k],y=a[k+1],z=a[k+2]
      if(level<=1.4||level<=2.55&&x*x+z*z<(2.55/.91)**2){
        const u=x+h*a[k+3]+l*a[k+6],v=y+h*a[k+4],w=z+h*a[k+5]+l*a[k+7]
        if(blocked(u,v,w))lower++
        continue
      }
      const ax=Math.abs(x),az=Math.abs(z),r=Math.max(ax,az)
      const side=ax>az?(x<0?2:0):(z<0?3:1)
      const corner=4+(x<0?1:0)+(z<0?2:0)
      const t=Math.min(ax,az)/Math.max(.01,r)
      const s=codes[side],d=codes[corner]
      const weight=smooth(2.55,4.15,level)
      const scale=weight*((1-t)*reach[s&3]+t*reach[d&3])
      const lo=.864*((1-t)*((s>>2)&3)+t*((d>>2)&3))
      const hi=((1-t)*lift[s>>4]+t*lift[d>>4])*(1-smooth(8.12,10.31,level))
      const span=Math.sqrt(x*x+z*z)
      const weightY=smooth(2.55,4.15,Math.max(level,.91*span))*smooth(.46,2.18,r)
      const dy=weightY*(lo+(hi-lo)*smooth(4.9,9.08,level))
      const u=x*(1+scale)+h*a[k+3]+l*a[k+6],v=y+dy+h*a[k+4],w=z*(1+scale)+h*a[k+5]+l*a[k+7]
      raised=Math.max(raised,dy)
      spread=Math.max(spread,Math.abs(scale)*span)
      peak=Math.max(peak,v);oldPeak=Math.max(oldPeak,y)
      const before=x*nx+z*nz-gap,after=u*nx+w*nz-gap
      const road=v<2.291&&after>Math.max(0,before)+.00001||
        v<4.198&&after>Math.max(1.92,before)+.00001
      if(road||blocked(u,v,w)){
        upper++
        const j=t>.5?corner:side,other=t>.5?side:corner
        const which=(codes[j]&15)===15?other:j
        scores[which]++
        if(level<4.91)early[which]++
      }
    }
  }
  return {count,lower,upper,scores,early,spread,raised,peak:peak-oldPeak}
}

// Keep the measured stem and turn. Raise a low arm first and trim
// only the side that infringes a mapped volume. The strongest width
// reduction is reserved for these obstacles. Reject unresolved cases.
function prune(frame,blocked,codes){
  const geometry=meshes(frame)
  let profile=frame.profile
  const before=inspect(frame,geometry,blocked,new Array(8).fill(0))
  for(let i=0;i<32;i++){
    const check=inspect(frame,geometry,blocked,codes,profile)
    if(check.lower){
      if(profile%3===2)return
      profile++
      continue
    }
    if(!check.upper)return {profile,before,check}
    const j=check.scores.indexOf(Math.max(...check.scores))
    const value=codes[j]&3
    if((codes[j]&12)<12&&check.early[j]>check.scores[j]*.15)codes[j]+=4
    else if(value!==3)codes[j]=(codes[j]&60)+[2,0,3][value]
    else if((codes[j]&12)<12)codes[j]+=4
    else return
  }
}

function main(dir,fit){
  if(!dir)throw Error('Supply a working directory')
  if(!fit){
    mkdirSync(dir,{recursive:true})
    const list=[]
    for(const {m,...frame} of frames()){
      const row={...frame,m:[...m]}
      writeFileSync(dir+'/'+list.length+'.bin',probes(row))
      list.push(row)
    }
    writeFileSync(dir+'/frames.json',JSON.stringify(list))
    writeFileSync(dir+'/stems.json',JSON.stringify(stemSurvey))
    return
  }
  const data=JSON.parse(readFileSync(dir+'/frames.json'))
  const site=planting(),accepted={}
  for(const [id,codes] of Object.entries(JSON.parse(readFileSync(dir+'/target.json')))){
    const frame=data[id]
    const result=prune(frame,site(frame),codes)
    if(!result){
      console.log('unresolved',id)
      continue
    }
    const {profile,before,check}=result
    console.log(id,profile,before.lower,before.upper,check.spread.toFixed(2),check.raised.toFixed(2),check.peak.toFixed(3))
    accepted[id]={codes,profile,wall:before.upper>0}
  }
  writeFileSync(dir+'/approved.json',JSON.stringify(accepted))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main(...process.argv.slice(2))
