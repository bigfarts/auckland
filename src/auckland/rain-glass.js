// Small beads fixed to the actual glass, plus larger coalescing drops
// sliding down it. Object-space metres avoid stretching as a car moves
// and preserve sub-millimetre detail far from the map origin.
const installed=new WeakSet()
const bindings=new WeakMap()
const plain=new Set(['glass','stationGlass','podGlass','screenGlass','balustrade',
  'glennScreen','ferryGlass','pierGlass','libraryPane','windscreen'])
const selective=new Set(['urbanGlass','housePane','windows','growPane','glennPane','coachPane'])

export function paneWeather(weather,cover,cache){
  bindings.set(weather,{
    beadMap:cover.rainCapture,beadBox:cover.rainBox,beadProbe:cache.rainProbe,
    beadClock:weather.weatherTime,beadWet:weather.wetness,beadRain:weather.rainLevel,
    beadWind:weather.windVector
  })
}

export function rainPanes(mat){
  const {weather}=mat
  if(!weather)return
  for(const [id,m] of Object.entries(mat)){
    if(!m?.isMaterial||installed.has(m))continue
    const finish=plain.has(id)||/^window(Street)?\d+$/.test(id)?'plain':selective.has(id)?id:null
    if(!finish)continue
    installed.add(m)
    const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+' wet glazing '+finish
    m.onBeforeCompile=function(s,renderer){
      previous.call(this,s,renderer)
      const inputs=bindings.get(weather)
      if(!inputs)return
      Object.assign(s.uniforms,inputs)
      if(id==='windscreen')s.defines={...s.defines,VEHICLE_GLAZING:1}
      if(id==='ferryGlass')s.defines={...s.defines,FERRY_GLAZING:1}
    }
  }
}
