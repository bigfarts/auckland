// Colour families for ordinary Auckland housing. The survey provides
// roof colours and character districts. A few faces have direct readings.
// Use one deterministic scheme per address block and keep the original
// packed colour in the skyline archive as an input to this function.
import {hash} from './world.js'
import {measuredShell} from './architecture-street-cladding.js'
import {mappedPanel} from './architecture-house-wall.js'

const shell=[0xeeeae1,0xe7e4d8,0xebe9df,0xe6e8e6,0xdadbd2,0xe1e2dd,0xd3d4cc,0xf4f1e6]
const coast=[0xb8c3c7,0xb7c7c6,0x9eadaf,0x869a9f,0xb2b9b7,0xcad6d4,0x879694,0xa4afaa]
const stone=[0xcdbfa2,0xc5bba8,0xb7b2a5,0xcacac1,0xdccfad,0xaaa493,0xbbad95,0xd6c8b5]
const garden=[0xb4b69e,0x858e84,0x9ba69c,0xadb8aa,0xa7b6aa,0x9da79c,0x858b76,0xc5c8b7]
const deep=[0x475154,0x4c5f5d,0x53575d,0x4a4f4e,0x536669,0x66706d,0x6e6961,0x5f6260]
const iron=[0x3c4141,0x525553,0x3d434a,0x393e41,0x373638,0x464743,0x45433d,0x505557]
const clay=[0xaa7254,0xae735b,0x895645,0x9d634c,0x9a5948,0xb0765c,0x935346,0xbd8261]
const umber=[0x6b4a3d,0x80503f,0x7a554a,0x6e5148,0x816654,0x704e3d,0x875e50,0x6c4539]
const buff=[0xd3ad7e,0xc29672,0xb9936e,0xcca97d,0xdbb590,0xc39763,0xd2b38e,0xb89d7e]
const kiln=[0x9a5445,0x844332,0x703e32,0x9c533d,0xa46144,0x7e453c,0x8c4d3a,0xb46954]
const wood=[0xa77751,0x9c714f,0x7b5640,0xa58665,0xb28054,0x946344,0xaf926f,0x916e53]
const dark=[0x373d40,0x272a2a,0x444341,0x2b3031,0x353637,0x4e514f,0x453e36,0x242a2d]
const graphite=new Set([0x393c3d,0x424442,0x494c4b,0x33393c,0x4f5457])
const redClay=new Set([0x985e4d,0x8c5340,0xad6654,0xbc866f,0x7c4c3e])
const rendered=new Set([0xdddace,0xecebe3,0xe1dfd9,0xc2c0b3,0x9e9d96,0xf0ede1,0xcaccc8,0xb1aa9f])

function blend(a,b,k){
  const t=1-k
  return Math.round((a>>16)*t+(b>>16)*k)*65536+
    Math.round((a>>8&255)*t+(b>>8&255)*k)*256+
    Math.round((a&255)*t+(b&255)*k)
}

// Modern rows share the measured roof tone and much of the palette
// with the next row on a subdivision. Individual repainting introduces
// stronger variation on older streets. Use no extra random draws here.
function scheme(m,roof){
  const x=Math.floor(m.x/86),z=Math.floor(m.z/86)
  const tone=((roof>>16)+(roof>>8&255)+(roof&255))>>6
  return hash(x,z,tone+617)
}

function paintAt(x,z,body,salt,form){
  if(form===10)return body
  const red=(body>>16)>(body&255)*1.26
  const decide=hash(x,z,body+salt*5801)
  const chance=(decide&1023)/1024
  const repeated=graphite.has(body)||rendered.has(body)||redClay.has(body)
  const cluster=repeated?hash(x,z,613):decide
  const index=(chance<.47?cluster:decide)>>>13&7
  let tones
  if(form===15){
    if(redClay.has(body)){
      const type=(cluster>>>8)&7
      tones=type===0?umber:type===1?stone:kiln
    }else{
      tones=chance<.49?clay:chance<(red?.69:.766)?buff:chance<.949?umber:stone
    }
  }else if(graphite.has(body))tones=chance>.856?deep:iron
  else if(rendered.has(body)){
    const preference=(cluster>>>8)&7
    tones=preference<4?shell:preference<7?stone:coast
  }else if((body>>16)<144)tones=deep
  else{
    const heritage=form===11||form===13
    const white=heritage?.448:.338
    tones=chance<white?shell:chance<white+.209?coast:
      chance<white+.364?stone:chance<(heritage?.929:.875)?garden:deep
    if(red&&tones===coast&&index<3)tones=garden
  }
  const residual=tones===deep?.09:form===15?.162:repeated?.24:.226
  return blend(tones[index],body,residual)
}

// The distant shell carries its 60 m owner cell, four wall flags and a
// fractional tenant number. These survive both packed and legacy sheets.
// Keep the stored meshes byte-for-byte compatible with their survey.
export function streetPaint(city){
  if(!city)return
  const {colour,owner,uv}=city
  for(let k=0;k+15<colour.length;k+=4){
    const code=colour[k+3]
    if(code!==139&&code!==140&&code!==141&&code!==143&&code!==146)continue
    if(colour[k+7]!==code+32||colour[k+11]!==code+96||colour[k+15]!==code+64)continue
    const j=k>>1,salt=uv[j]-1
    if(salt<0||salt>58)continue
    // A short solid return (18) has no windows. Keep it solid even on a
    // brick wall. Photographed panels take priority over whole-house tags.
    const mapped=mappedPanel(city,k,salt)
    if(code===146&&mapped?.tone==null)continue
    const observed=measuredShell(city,k,salt,!mapped)
    const form=observed==null&&code!==146&&mapped?.form!=null?mapped.form:code-128
    const body=(colour[k]<<16)|(colour[k+1]<<8)|colour[k+2]
    const tint=observed??mapped?.tone??paintAt(owner[j],owner[j+1],body,salt,form)
    if(form!==code-128){
      colour[k+3]=128+form;colour[k+7]=160+form
      colour[k+11]=224+form;colour[k+15]=192+form
    }
    for(let q=k;q<k+16;q+=4){
      colour[q]=tint>>16
      colour[q+1]=tint>>8&255
      colour[q+2]=tint&255
    }
    k+=12
  }
}

// Painted infill above an older brick veneer commonly echoes the
// joinery. Keep a light ground even where the frame is dark aluminium.
export function infillPaint(p){
  return blend(shell[p.salt>>>2&7],p.trim,.334)
}

// A later roof observation can change the inferred date of the
// joinery. Preserve the wall pigment used by the skyline when it does.
export function modernTrim(m,p){
  const schemeKey=scheme(m,p.roof)
  // Group the metal trims and select one supporting colour. Carry
  // the same cladding around window returns and the entrance soffit.
  const darkWall=(p.body>>16)<121
  const trim=schemeKey>>>13&7,choice=schemeKey&7
  p.frame=blend(dark[trim],p.frame,.166)
  p.trim=p.frame
  p.cedar=wood[schemeKey>>>7&7]
  p.accent=choice<4?p.cedar:choice<6||darkWall?shell[schemeKey>>>19&7]:iron[trim]
  p.surround=choice<3?p.cedar:choice<5||darkWall?shell[schemeKey>>>9&7]:iron[trim]
}

export function coordinatedPaint(m,p){
  if(p.shed)return p
  const form=p.period==='villa'?11:p.brick?15:p.bungalow?13:12
  p.body=paintAt(Math.floor(m.x/60),Math.floor(m.z/60),p.body,p.salt%59,form)
  if(p.modern)modernTrim(m,p)
  else if(p.old){
    const individual=hash(p.salt,m.id,2785)
    const trim=individual>>>16&7
    const pale=(p.body>>16)>197
    p.trim=blend(p.trim,shell[trim],.406)
    if(pale&&individual%9===3)p.frame=deep[trim]
    if(!pale&&individual%5===0)p.frame=p.trim
  }
  return p
}
