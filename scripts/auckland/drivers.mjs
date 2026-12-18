// Geometry in the unscaled cabin coordinates of each shell. The right
// seat is negative X when facing forward. Align both wrists to the rim.
import * as T from 'three'
const v=(...p)=>new T.Vector3(...p)
const up=v(0,1,0)

export function driver(info,mesh,coarse){
  const x=-.39,base=info.height*.53
  const z=info.f==='multivan'?.5:.105
  const y=base+(info.height-base)*.628
  const rim=v(x,base+.162,info.axles[1]-.841)
  const skin=10,shirt=13,hair=14,black=15
  function oval(a,b,c,r,s,t,id,grade=255,lean=0){
    const sphere=new T.SphereGeometry(1,coarse?6:13,coarse?4:9)
    sphere.scale(r,s,t).rotateX(lean).translate(a,b,c)
    mesh(sphere,id,grade)
  }
  function join(A,B,r,k,id,grade=255){
    const diff=B.clone().sub(A)
    const g=new T.CylinderGeometry(k,r,diff.length(),coarse?5:9,1,false)
    const rotation=new T.Quaternion().setFromUnitVectors(up,diff.normalize())
    const p=A.clone().lerp(B,.5)
    g.applyQuaternion(rotation).translate(p.x,p.y,p.z)
    mesh(g,id,grade)
  }
  const height=y-base
  oval(x,base+.182,z+.143,.209,height*.474,.135,shirt,221,-.157)
  oval(x,y-.225,z+.1,.222,.104,.12,shirt)
  join(v(x,y-.226,z+.089),v(x,y-.053,z+.123),.067,.059,skin,159)
  const skull=v(x,y,z+.126)
  oval(...skull,.091,.12,.107,skin,244,-.062)
  oval(x,y-.057,z+.149,.078,.077,.083,skin,211)
  oval(x,y+.042,z+.104,.097,.096,.102,hair)
  if(coarse)return
  oval(x,y+.09,z+.144,.093,.066,.107,hair,237,-.116)
  oval(x,y-.023,z+.223,.019,.031,.023,skin,234)
  oval(x,y-.066,z+.222,.029,.005,.006,skin,77)
  for(const sign of [-1,1]){
    oval(x+sign*.09,y-.013,z+.101,.015,.031,.027,skin,183)
    oval(x+sign*.035,y+.009,z+.223,.013,.006,.005,black)
    oval(x+sign*.033,y+.024,z+.222,.024,.006,.009,hair,163)
    oval(x+sign*.091,y+.027,z+.119,.015,.046,.051,hair)
    const shoulder=v(x+sign*.18,y-.225,z+.095)
    const elbow=v(x+sign*.213,base+.116,z+.303)
    const hand=rim.clone().add(v(sign*.144,.067,.034))
    const wrist=hand.clone().lerp(elbow,.15)
    oval(...shoulder,.08,.085,.082,shirt)
    join(shoulder,elbow,.079,.051,shirt,214)
    oval(...elbow,.051,.052,.069,shirt,174)
    join(elbow,wrist,.052,.033,shirt,239)
    join(wrist,hand,.032,.039,skin,192)
    oval(...hand,.039,.04,.054,skin,229,.26)
    for(let k=0;k<4;k++){
      oval(hand.x-sign*(.009*k),hand.y+.022-.013*k,hand.z+.038,.009,.009,.023,skin,177+16*k,.31)
    }
  }
  // Diagonal lap and shoulder belt.
  join(v(x-.226,y-.151,z+.133),v(x+.171,base-.035,z+.239),.023,.023,black)
}
