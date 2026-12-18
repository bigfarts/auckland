// Offline conversion of the CC BY 4.0 Comrade1280 cars. Input folders are
// models/import/ and textures/ from the Sumonity-PassengerCars repository.
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
import * as T from 'three'

const input=process.argv[2]+'/',textures=(process.argv[3]||process.argv[2])+'/'
const out='public/assets/fleet/'
mkdirSync(out,{recursive:true})
const images=['WagonBlue','MinivanRed','HatchbackYellow','SUVBlack','SedanYellow','OffroadGreen','PickupGreen']
const names=['wagon','multivan','hatchback','suv','sedan','offroad','pickup']
T.TextureLoader.prototype.load=()=>new T.Texture()
const num=v=>+v.toFixed(5)
const data=[],desc=[]
let offset=0
function push(typed){
  const bytes=Buffer.from(typed.buffer,typed.byteOffset,typed.byteLength)
  const info=[offset,typed.length]
  data.push(bytes)
  offset+=bytes.length
  if(offset%4){data.push(Buffer.alloc(4-offset%4));offset+=4-offset%4}
  return info
}
function material(name,id){
  // Pack the model's cavity detail, enamel mask and gloss into three channels.
  const raw=(name,fmt)=>execFileSync('magick',[textures+name+'.png',...(fmt==='gray'?['-set','colorspace','Gray']:[]),'-depth','8',fmt+':-'],{maxBuffer:32e6})
  const colour=raw(name,'rgb'),gloss=raw(name.replace(/Blue|Red|Green|Yellow|Black/,'_Glossiness'),'gray')
  const amp=i=>Math.max(colour[3*i],colour[3*i+1],colour[3*i+2])
  const hist=new Uint32Array(256)
  for(let i=0;i<gloss.length;i++)if(gloss[i]===228)hist[amp(i)]++
  function percentile(f){
    let n=f*hist.reduce((a,b)=>a+b)
    for(let j=0;j<256;j++)if((n-=hist[j])<=0)return j
  }
  const peak=percentile(.93)
  console.log(name,[.01,.05,.25,.5,.72,.93,.99].map(percentile))
  for(let i=0;i<gloss.length;i++){
    const paint=Math.min(1,Math.max(0,(13-Math.abs(gloss[i]-228))/10)),level=amp(i)
    let value=Math.min(255,level*255/peak)
    // Undo most of the diffuse lighting in the source, preserve tight seams.
    value=255*Math.pow(value/255,.45)
    colour[3*i]=Math.round(value*paint+level*(1-paint))
    colour[3*i+1]=Math.round(255*paint)
    colour[3*i+2]=gloss[i]
  }
  execFileSync('magick',['-size','2048x2048','-depth','8','rgb:-','-sampling-factor','4:4:4','-quality','95',out+id+'.jpg'],{input:colour})
}

for(let i=0;i<names.length;i++){
  const f=names[i]
  const object=new FBXLoader().parse(new Uint8Array(readFileSync(input+f+'.fbx')).buffer,input)
  object.updateMatrixWorld(true)
  const wheels=[]
  let shell
  object.traverse(c=>{
    if(!c.geometry)return
    if(/body/i.test(c.name)){shell=c;return}
    const bb=new T.Box3().setFromObject(c)
    wheels.push({center:bb.getCenter(new T.Vector3()),span:bb.getSize(new T.Vector3())})
  })
  wheels.sort((a,b)=>a.center.z-b.center.z)
  const rear=wheels[0].center.clone().lerp(wheels[1].center,.5)
  const front=wheels[2].center.clone().lerp(wheels[3].center,.5)
  const dir=front.clone().sub(rear)
  const wheel=wheels[0].span
  const g=shell.geometry.clone().applyMatrix4(shell.matrixWorld)
  const mid=front.clone().lerp(rear,.5)
  const rot=Math.PI-Math.atan2(dir.x,dir.z)
  g.translate(-mid.x,-mid.y,-mid.z)
  g.rotateY(rot)
  g.scale(.01,.01,.01)
  g.computeBoundingBox()
  const size=g.boundingBox.getSize(new T.Vector3()),bias=g.boundingBox.getCenter(new T.Vector3()).z
  const radius=wheel.z*.005
  g.translate(0,radius,-bias)
  const parts={}
  for(const [index,kind] of ['body','lights','glass'].entries()){
    const geom=new T.BufferGeometry()
    for(let name of ['position','normal','uv']){
      const attr=g.attributes[name]
      const chunks=[]
      for(const group of g.groups)if(group.materialIndex===index){
        const start=group.start*attr.itemSize
        chunks.push(...attr.array.subarray(start,start+group.count*attr.itemSize))
      }
      geom.setAttribute(name,new T.Float32BufferAttribute(chunks,attr.itemSize))
    }
    const part=mergeVertices(geom,1e-5)
    part.computeBoundingBox()
    const box=part.boundingBox
    console.log(f,kind,part.index.count/3,[...box.min,...box.max].map(num).join(' '))
    parts[kind]={pos:push(part.attributes.position.array),uv:push(part.attributes.uv.array),
      normal:push(part.attributes.normal.array),index:push(new Uint16Array(part.index.array))}
  }
  const axles=[front,rear].map(p=>num(p.clone().sub(mid).applyAxisAngle(new T.Vector3(0,1,0),rot).z*.01-bias))
  const track=wheels.reduce((v,w)=>v+Math.abs(w.center.clone().sub(mid).applyAxisAngle(new T.Vector3(0,1,0),rot).x),0)*.0025
  const info={f,length:num(size.z),height:num(g.boundingBox.max.y),track:num(track),radius:num(radius),axles,parts}
  console.log(f,info.length,info.height,info.track,info.radius,info.axles)
  desc.push(info)
  if(!process.env.MESH_ONLY)material(images[i],f)
}
const header=Buffer.from(JSON.stringify(desc))
const length=Buffer.from(new Uint32Array([header.length]).buffer)
writeFileSync(out+'bodies.bin',gzipSync(Buffer.concat([length,header,Buffer.alloc((4-header.length%4)%4),...data]),{level:9}))
writeFileSync(out+'lights.jpg',readFileSync(textures+'lights.jpg'))
