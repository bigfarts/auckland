import * as T from '../../vendor/three/three.module.js'
import {home,toRegion,toVilla} from './archive.js'

// Keep an overhead profile in vessel metres. Rebuilding a world-space
// roof map as a boat sails would leave a displaced shadow on the sea.
// The static triangles already contain the real hatches and roof cutouts,
// including the asymmetric vehicle deck. Ignore hinged loading plates.
const width=160,rows=400,scale=10,count=width*rows,limit=4
const profiles=new WeakMap()
const surface=/^Passenger ferry (?:hull|cabin) /

function trace(field,geometry){
  const p=geometry.attributes.position.array,idx=geometry.index.array
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
    const x=p[a]*scale+width*.5-.5,z=(1-p[a+2])*scale-.5
    const u=(p[b]-p[a])*scale,v=(p[a+2]-p[b+2])*scale
    const l=(p[c]-p[a])*scale,m=(p[a+2]-p[c+2])*scale
    const det=u*m-v*l
    if(Math.abs(det)<.0001)continue
    const left=Math.max(0,Math.ceil(x+Math.min(0,u,l)))
    const right=Math.min(width-1,Math.floor(x+Math.max(0,u,l)))
    const start=Math.max(0,Math.ceil(z+Math.min(0,v,m)))
    const end=Math.min(rows-1,Math.floor(z+Math.max(0,v,m)))
    const y=p[a+1],h=p[b+1]-y,k=p[c+1]-y
    for(let j=start;j<=end;j++)for(let t=left;t<=right;t++){
      const s=((t-x)*m-(j-z)*l)/det
      const f=((j-z)*u-(t-x)*v)/det
      if(s<-.00001||f<-.00001||s+f>1.00001)continue
      const slot=j*width+t
      field[slot]=Math.max(field[slot],y+h*s+k*f)
    }
  }
}

function profile(root){
  // Instantiated vessels share the geometry of their hull class. Use
  // the cabin when present so the open seating also receives splashes.
  const pieces=[]
  let key
  for(const group of root.children)for(const mesh of group.children){
    if(!surface.test(mesh.name)||!mesh.geometry?.index)continue
    pieces.push(mesh.geometry)
    if(!key||mesh.name.startsWith('Passenger ferry cabin '))key=mesh.geometry
  }
  if(!key)return
  let field=profiles.get(key)
  if(!field){
    field=new Float32Array(count)
    for(const geometry of pieces)trace(field,geometry)
    profiles.set(key,field)
  }
  return field
}

export const vesselGLSL=`
  uniform highp sampler2D rainFleet;
  uniform int rainHulls;
  uniform vec4 vesselStern[${limit}],vesselBasis[${limit}];

  // Return xz displacement during a splash, plus the elevation of the
  // exposed deck or roof, all relative to the moving eye. The opposing
  // track is allowed to go astern under its own power.
  vec3 vesselRoof(vec2 point,float age){
    for(int i=0;i<${limit};i++){
      if(i>=rainHulls)break;
      vec4 stern=vesselStern[i],frame=vesselBasis[i];
      vec2 forward=frame.yx*vec2(1.,-1.);
      vec2 delta=forward*(age*frame.w);
      vec2 p=point+delta-stern.xz;
      vec2 q=vec2(dot(p,frame.xy),dot(p,forward));
      if(abs(q.x)>frame.z||q.y<-.6||q.y>stern.w)continue;
      ivec2 address=ivec2(floor((q+vec2(8.,1.))*${scale}.));
      address.y+=i*${rows};
      float surface=texelFetch(rainFleet,address,0).r;
      if(surface>.02)return vec3(delta.x,stern.y+surface,delta.y);
    }
    return vec3(0.,-10000.,0.);
  }
`

const bound=new WeakSet()
function wetDeck(m,uniforms,wetness){
  if(!m||bound.has(m))return
  bound.add(m)
  const before=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+' exposed deck'
  m.onBeforeCompile=function(s,r){
    before.call(this,s,r)
    Object.assign(s.uniforms,uniforms,{deckMoisture:wetness})
    s.fragmentShader=vesselGLSL+'uniform float deckMoisture;\n'+s.fragmentShader.replace(
      '#include <opaque_fragment>',`
        #include <opaque_fragment>
        if(deckMoisture>.001&&(transpose(mat3(viewMatrix))*normal).y>.858){
          vec3 deckPoint=-transpose(mat3(viewMatrix))*vViewPosition;
          float deckHeight=vesselRoof(deckPoint.xz,0.).y;
          if(deckHeight<deckPoint.y+.176)gl_FragColor.a=.375;
        }`)
  }
  m.needsUpdate=true
}

export function vesselCover(view){
  const fleet={value:null},hulls={value:0}
  const stern=new Float32Array(limit*4),basis=new Float32Array(limit*4)
  const uniforms={rainFleet:fleet,rainHulls:hulls,vesselStern:{value:stern},vesselBasis:{value:basis}}
  const slots=[],near=[],cache=new WeakMap()
  function update(wet){
    const {info,region,weather}=view
    const harbour=region?.marina,sim=harbour?.ferries
    hulls.value=info.rainHulls=info.rainCabin=0
    wetDeck(harbour?.mat?.landing,uniforms,weather.wetness)
    wetDeck(harbour?.mat?.linkPaint,uniforms,weather.wetness)
    if(!wet||!sim?.active?.length)return
    const eye=view.camera.position
    if(Math.abs(eye.y+home.alt)>62)return
    const [x,z]=toRegion(eye.x,eye.z)
    near.length=0
    for(const boat of sim.active){
      const d=(x-boat.x)**2+(z-boat.z)**2
      if(d<52*52)near.push(boat)
    }
    if(!near.length)return
    if(near.length>limit){
      const d=b=>(b.x-x)**2+(b.z-z)**2
      near.sort((a,b)=>d(a)-d(b))
    }
    for(const boat of near){
      const ship=sim.display?.visible.get(boat.id)
      if(!ship)continue
      let field=cache.get(ship.root)
      if(!field){
        field=profile(ship.root)
        if(!field)continue
        cache.set(ship.root,field)
      }
      const i=hulls.value++,k=i*4
      if(!fleet.value){
        const pixels=new Float32Array(limit*count)
        fleet.value=new T.DataTexture(pixels,width,rows*limit,T.RedFormat,T.FloatType)
      }
      if(slots[i]!==field){
        slots[i]=field
        fleet.value.image.data.set(field,count*i)
        fleet.value.needsUpdate=true
      }
      const f=boat.model,[a,b]=toVilla(f.x,f.z)
      const u=f.r+home.angle,C=Math.cos(u),S=Math.sin(u)
      stern[k]=a-eye.x
      stern[k+1]=f.y-boat.path.f.y-home.alt-eye.y
      stern[k+2]=b-eye.z
      stern[k+3]=Math.min(38.999,f.l+.568)
      basis[k]=C;basis[k+1]=S
      basis[k+2]=Math.min(7.999,f.w+.523)
      basis[k+3]=(boat.speed??0)*Math.cos((boat.course??f.r)-f.r)
      // Use the same profile in the audio mix and for deciding whether
      // transparent saloon glass is in front of the falling streaks.
      const j=Math.floor(width*.5-scale*(C*stern[k]+S*stern[k+2]))
      const t=Math.floor(scale*(1-S*stern[k]+C*stern[k+2]))
      if(j>=2&&j<width-2&&t>=2&&t<rows-2){
        let shade=0
        for(const dx of [-2,0,2])for(const dz of [-2,0,2]){
          const h=field[(t+dz)*width+j+dx]
          if(h>.02&&h+stern[k+1]>.105)shade++
        }
        info.rainCabin=Math.max(info.rainCabin,shade/9)
      }
      if(hulls.value===limit)break
    }
    info.rainHulls=hulls.value
  }
  return {uniforms,update}
}
