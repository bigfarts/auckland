// Build one sum over a rectangular array of downlights. Compile groups
// of three across the longer axis to share the remaining coordinates.
// u,v and y are in metres in the receiving room's local coordinates.
export function downlights({u,v,y,radius}){
  const row=u.length>v.length
  const axis=row?'z':'x',along=row?'x':'z',swap=row?'.zyx':''
  const terms=[],points=row?u:v
  for(const x of row?v:u){
    for(let i=0;i<points.length;i+=3){
      const span=points.slice(i,i+3),n=span.length
      if(n===2)span.push(span[1])
      terms.push(`fittingRow(${x.toFixed(4)}-p.${axis},${y.toFixed(4)}-p.y,vec3(${span.map(a=>a.toFixed(4)).join(',')})-p.${along},n${swap},reflected${swap},${radius.toFixed(4)},${n})`)
    }
  }
  return terms.join('\n    +')
}

export const indoorOptics=`
// Evaluate a row of three co-planar fittings together. The first
// component is the cosine-weighted diffuse term, the second the
// reflection of each lens broadened by the honed tile finish.
vec2 fittingRow(float x,float h,vec3 z,vec3 n,vec3 reflected,float radius,int count){
  vec3 inverseR=inversesqrt(z*z+vec3(x*x+h*h+radius*radius));
  vec3 cosine=max(vec3(0.),h*inverseR);
  vec3 facing=max(vec3(0.),(x*n.x+h*n.y+z*n.z)*inverseR);
  vec3 flux=facing*cosine*cosine*inverseR*inverseR;
  if(count<3)flux.z=0.;
  if(count<2)flux.y=0.;
  vec3 alignment=(x*reflected.x+h*reflected.y+z*reflected.z)*inverseR;
  vec3 lobe=1./(1.+max(vec3(0.),1.-alignment)*163.);
  return vec2(dot(flux,vec3(1.)),dot(flux,lobe*lobe));
}
`
