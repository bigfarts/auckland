// The illuminated surfaces must be present in the reflection camera,
// including the parts of the steel hidden behind the span from the street.
// Keep the extra radiance in the same HDR domain as the daylight materials.
// The city and harbour passes apply their atmospheric grades afterwards.
function illuminate(m,name,eveningOnly=false){
  const hook=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+' lights '+name
  m.onBeforeCompile=(s,r)=>{
    hook.call(m,s,r)
    if(!s.uniforms.nightLevel||!s.uniforms.sceneGrade)return
    s.uniforms.fixtureNight=s.uniforms.nightLevel
    if(eveningOnly)s.uniforms.fixtureHours=s.uniforms.localHours||{value:0}
    s.uniforms.fixtureGrade=s.uniforms.sceneGrade
  }
}

// Representative non-event neutral white, without a programmed show.

export function bridgeLights(m,kind){
  if(kind==='concrete'||kind==='steel')illuminate(m,kind,true)
}

// The standard white lighting scheme of the Sky Tower. Model the
// upward and downward throws separately. The splayed piers and octants
// of the lift shaft intercept the spill from the lower catwalk.
export function towerLights(mat){
  // These materials also serve trees, roofs and signs elsewhere. Scope the
  // shader and its program cache key to the tower's own draw calls.
  const set=Object.create(mat)
  for(const id of ['paint','plaster','metal','podGlass']){
    const source=mat[id],m=set[id]=source.clone()
    m.onBeforeCompile=source.onBeforeCompile
    m.customProgramCacheKey=source.customProgramCacheKey
    illuminate(m,id==='podGlass'?'pod':'tower')
  }
  return set
}
