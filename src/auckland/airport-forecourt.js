import {apronHeight,apronWidth} from './airport-access.js'
import {steel} from './airport-frame.js'

// Curved, mitred pavement continuous across doorways and shopfronts.
// The eastern domestic bays stop at the bus kerb. Their depth tapers
// where the drive bends by the pedestrian overbridge.
export function approachSlabs(f,bay,L,R){
  const {length:w,door,name}=bay
  const international=name==='International'
  const transfer=international?door===8:door===1
  const colour=international?0xc7c4ba:0xbebbb1
  const pt=(t,d,dh=0)=>{
    const h=apronHeight(bay,d,t)+dh
    if(t<.001)return L(h,d)
    if(t>w-.001)return R(h,d)
    return bay.pt(t,h,d)
  }
  const strip=(l,r,a,b,c,d,col,material='airportPavers',lift=0)=>{
    const vertices=[pt(l,a,lift),pt(r,b,lift),pt(r,c,lift),pt(l,d,lift)]
    f.b.face(material,col,...vertices.map(p=>f.top(...p)),[l,a,r,b,r,c,l,d])
  }
  const n=16
  for(let j=0;j<n;j++){
    const l=w*j/n,r=w*(j+1)/n
    const da=apronWidth(bay,l),db=apronWidth(bay,r)
    const K=(d,t)=>-.242-(d-.242)*t
    const lift=(t,d)=>Math.max(0,f.floor(...bay.at(t,d),.151)-apronHeight(bay,d,t))
    // Blend to the local scan at the edge, where a curved lane or truck
    // crossing can deviate from a straight interpolation by centimetres.
    const P=(t,d)=>pt(t,d,lift(t,d))
    for(let k=0;k<4;k++){
      const a=K(da,k/4),b=K(db,k/4),c=K(db,(k+1)/4),d=K(da,(k+1)/4)
      const q=[P(l,a),P(r,b),P(r,c),P(l,d)]
      f.b.face('airportPavers',colour,...q.map(p=>f.top(...p)),[l,a,r,b,r,c,l,d])
    }
    const p=P(l,-da),q=P(r,-db),low=p=>[p[0],p[1]-.384,p[2]]
    f.face(0x989893,p,q,low(q),low(p))
    if(j===0&&bay.i===0||j+1===n&&bay.i===(international?13:16)){
      const t=j===0?l:r
      const A=j===0?p:pt(t,-.242),B=j===0?pt(t,-.242):q
      f.face(0x928f87,A,B,low(B),low(A))
    }
  }
  if(!door)return
  const c=w*.5
  // Recessed ribbed entry mat with brushed stainless edging.
  const depth=international?-1.987:-1.694
  for(const s of [-1,1]){
    const l=s<0?c-2.783:c,r=s<0?c:c+2.783
    strip(l,r,-.234,-.234,depth,depth,0x32383a,'paint',.013)
    strip(l,r,-.227,-.227,-.292,-.292,steel,'metal',.019)
    strip(l,r,depth+.021,depth+.021,depth-.047,depth-.047,steel,'metal',.021)
    if(f.b.level===0){
      for(let j=1;j<=17;j++){
        const d=depth+(-.302-depth)*j/18
        strip(l,r,d,d,d-.023,d-.023,0x454b4d,'paint',.018)
      }
    }
  }
  if(!transfer)return
  // Continue the green route over the raised paving to the landing mat.
  // The international path approaches the door at an oblique angle.
  const [a,d0]=bay.near(...(international?[-1.27,99.46]:[354,450.19]))
  const [b,e]=bay.near(...(international?[-18.64,124.42]:[354,455.61]))
  const edge=-apronWidth(bay,c)
  const stripe=(d,t)=>pt(b+(a-b)*(d-e)/(d0-e)+t,d,.032)
  for(let i=0;i<8;i++){
    const p=edge+(depth-edge)*i/8,q=edge+(depth-edge)*(i+1)/8
    f.face(0x188c62,stripe(q,-.127),stripe(q,.127),stripe(p,.127),stripe(p,-.127))
  }
}
