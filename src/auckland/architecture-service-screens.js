// Folded metal grilles and rebated precast panels. Dimensions in metres,
// local +Z outward. At walking distances the lips cast real shadows.
import {shade} from '../mesh.js'

export function grille(b,x,y,z,w,h,tone){
  if(w<.211||h<.108||b.level>1)return
  b.box(x,y,z+.016,w,h,.032,0x343937,'metal')
  if(b.level)return
  const rim=shade(tone,.843)
  const n=Math.max(3,Math.floor((h-.031)/.057))
  for(let i=0;i<n;i++){
    const v=y+h*.5-.018-i*(h-.033)/n
    const d=Math.min(.047,(h-.033)/(n+.514))
    const a=x-.5*w+.013,c=x+.5*w-.013
    b.face('metal',tone,[a,v-d,z+.058],[c,v-d,z+.058],[c,v,z+.033],[a,v,z+.033])
    b.face('metal',rim,[a,v-d-.008,z+.058],[c,v-d-.008,z+.058],[c,v-d,z+.058],[a,v-d,z+.058])
  }
  for(const side of [-1,1]){
    b.box(x+side*(.5*w-.009),y,z+.035,.022,h,.046,tone,'metal')
    b.box(x,y+side*(.5*h-.009),z+.035,w-.023,.018,.045,rim,'metal')
  }
}

// Narrow flutes are formed from a trapezoidal profile. Use a constant
// pitch between returns, with full-height shadows on the side faces.
export function ribWall(b,l,r,y,top,tint,pitch=.125){
  if(b.level||top-y<.156||r-l<.095)return
  const n=Math.floor((r-l)/pitch)
  const shadeL=shade(tint,.813),shadeR=shade(tint,.661)
  for(let i=0;i<n;i++){
    const x=l+(r-l)*(i+.5)/n
    const w=pitch*.229,d=pitch*.223
    const a=x-w,c=x+w
    const u0=x-1.227*w,u1=x+1.227*w
    b.face('plaster',tint,[a,y,d],[c,y,d],[c,top,d],[a,top,d],
      [a,y,c,y,c,top,a,top],[.686,.693,.956,.943])
    b.face('paint',shadeL,[u0,y,.001],[a,y,d],[a,top,d],[u0,top,.001])
    b.face('paint',shadeR,[c,y,d],[u1,y,.001],[u1,top,.001],[c,top,d])
  }
}
