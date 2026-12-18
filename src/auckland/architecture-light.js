import * as T from '../../vendor/three/three.module.js'

// Retail and wayfinding signs share the same texture atlas. Label the
// light-box faces separately so pole plates, kerb notices and sign backs
// keep their daylight reflectance. The clock is illustrative, never a
// source of actual opening hours.
export function signLight(text,kind){
  if(!text||kind!=='shopfront'&&kind!=='shop')return 0
  let seed=0
  for(let i=0;i<text.length;i++)seed=(Math.imul(seed,31)+text.charCodeAt(i))>>>0
  const late=/restaurant|grill|pizza|burger|bar\b|hotel|takeaway|noodle|kebab|diner|curry|chicken|thai|sushi|food|night/i.test(text)
  const day=/centre|college|school|church|library|tutor|dental|dentist|clinic|therapy|vet\b|museum|academy/i.test(text)
  return Math.round((late?171:day?18:kind==='shopfront'?75:39)+seed%(late?82:day?46:85))
}

export function illuminateLabels(face,geometry,lights){
  if(!lights.some(Boolean))return
  geometry.setAttribute('letterLight',new T.Uint8BufferAttribute(lights,1,true))
  face.customProgramCacheKey=()=> 'Lit retail lettering'
}

export function fixtureMaterials(mat){
  const lantern=mat.archLantern=new T.MeshBasicMaterial({vertexColors:true})
  lantern.customProgramCacheKey=()=> 'Canopy and aisle lamps'
  lantern.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
  }
  for(const id of ['archBeacon','archSign']){
    const m=mat[id]=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    m.customProgramCacheKey=()=>id
  }
}
