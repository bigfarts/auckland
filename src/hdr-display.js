// Use one WebGPU canvas on both SDR and extended-range displays.
// A monitor change or the checkbox can switch output without reloading
// the world, shadow maps or the camera's scene-linear history.
export function displayOutput(view,quality,refresh){
  const {info,uniforms,gpu}=view
  const mode=new URLSearchParams(location.search).get('display')
  if(!quality||mode==='sdr'||!info.hdr)return
  const media=matchMedia('(dynamic-range: high)')
  const checkbox=document.getElementById('displayHDR')
  let requested=true
  function update(){
    const supported=mode==='hdr'||media.matches
    const on=gpu.setHDR(requested&&supported)
    checkbox.parentElement.hidden=!supported||(requested&&!on)
    checkbox.checked=on
    if(info.displayHDR===on)return
    info.displayHDR=uniforms.extended.value=on
    view.invalidate()
    refresh()
  }
  checkbox.onchange=()=>{requested=checkbox.checked;update()}
  media.addEventListener('change',update)
  update()
}
