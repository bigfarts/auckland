// URL=http://127.0.0.1:5196/ node scripts/survey/sky-weather-cover.mjs
// Sample the shipped GLSL over a 96 km square. Invert each response at
// the knots in sky-weather-strata.js. --verify uses different winds,
// thermal phases, base heights and elevations on smaller Auckland tiles.
import {chromium} from 'playwright-core'
import {areaKnots,solarKnots} from '../../src/auckland/sky-weather-strata.js'

const base=new URL(process.env.URL||'http://127.0.0.1:5196/')
const verify=process.argv.includes('--verify')
const training=[[0,0,0,720],[0,0,0,1380],[0,0,0,2220],
  [5128,-3181,512,846],[-9317,7221,1389,1298],[17839,-6804,2410,1650]]
const unseen=[[6421,-19544,1900,560],[-1349,4321,2601,1100],[-15937,-24841,3302,1780]]
const angles=verify?[4,12,20,41,79]:solarKnots
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage()
  const sample=new URL('sky-cover-study',base).href
  await page.route(sample,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'}))
  await page.goto(sample,{timeout:90000})
  const curves=await page.evaluate(async({sites,angles,verify})=>{
    const T=await import('./vendor/three/three.module.js')
    const {FullScreenQuad}=await import('./vendor/three/Pass.js')
    const {weatherNoise}=await import('./src/auckland/sky-weather-noise.js')
    const {columnShader}=await import('./src/auckland/sky-weather-vapour.js')
    const {projectLayers}=await import('./src/auckland/sky-weather-strata.js')
    const loader=new T.TextureLoader()
    const survey=async name=>{
      const t=await loader.loadAsync('./assets/atmosphere/'+name+'.webp')
      t.flipY=false
      t.wrapS=T.RepeatWrapping
      if(name==='stratus')t.wrapT=T.RepeatWrapping
      t.format=T.RedFormat
      return t
    }
    const renderer=new T.WebGLRenderer({powerPreference:'high-performance'})
    const n=384,rt=new T.WebGLRenderTarget(n,n,{depthBuffer:false})
    const pixels=new Uint8Array(n*n*4)
    const slot=value=>({value}),inputs=new T.Vector4()
    const u={weatherVolume:slot(weatherNoise()),sunVector:slot(new T.Vector3()),
      cloudLayers:slot(new T.Vector4()),cloudCover:slot(0),cloudBase:slot(0),
      rainLevel:slot(0),mistDensity:slot(0),windOffset:slot(new T.Vector2()),weatherTime:slot(0),
      cirrus:slot(await survey('cirrus')),fibreTable:slot(1),stratus:slot(await survey('stratus')),
      stratusTable:slot(1),widthKm:slot(verify?24.576:96)}
    const quad=new FullScreenQuad(new T.ShaderMaterial({
      depthTest:false,depthWrite:false,uniforms:u,defines:{SHADOW_STEPS:12},
      vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:columnShader+`
        varying vec2 coord;
        uniform float widthKm;
        void main(){
          float alpha=obscuredSky((coord-.5)*widthKm,vec3(.0,1.,.0));
          gl_FragColor=vec4(vec3(alpha),1.);
        }`
    }))
    renderer.setRenderTarget(rt)
    const curves=[]
    const studies=angles.map(h=>['low',h]).concat([['mid',51],['high',51]])
    for(const [layer,angle] of studies){
      const series=[]
      const elev=angle*Math.PI/180
      u.sunVector.value.set(0,Math.sin(elev),Math.cos(elev))
      // A visible low/middle column attenuates at least 10% of the beam.
      // The thinner high ice is detectable at a lower optical depth.
      const threshold=layer==='high'?8:26
      for(let i=1;i<20;i++){
        const p=i/20
        inputs.set(layer==='low'?p:0,layer==='mid'?p:0,layer==='high'?p:0,1)
        if(verify)projectLayers(inputs,u.sunVector.value.y,u.cloudLayers.value)
        else u.cloudLayers.value.copy(inputs)
        u.cloudCover.value=u.cloudLayers.value.x
        let area=0
        for(const [x,z,s,b] of sites){
          u.windOffset.value.set(x,z)
          u.weatherTime.value=s
          u.cloudBase.value=b
          quad.render(renderer)
          renderer.readRenderTargetPixels(rt,0,0,n,n,pixels)
          for(let j=0;j<pixels.length;j+=4)area+=pixels[j]>=threshold
        }
        series.push(Math.round(1000*area/(sites.length*n*n))/1000)
      }
      if(renderer.getContext().getError())throw Error('Column readback failed')
      if(series.at(-1)<.7)throw Error('Missing cloud coverage for '+layer)
      curves.push([layer,angle,series])
    }
    quad.dispose()
    rt.dispose()
    renderer.dispose()
    return curves
  },{sites:verify?unseen:training,angles,verify})
  for(const [name,angle,values] of curves){
    if(verify){
      const errors=values.map((value,i)=>Math.abs(value-(i+1)/20))
      const mae=100*errors.reduce((a,b)=>a+b)/errors.length
      console.log(name,angle,'mean absolute error in percentage points',mae.toFixed(2))
    }else{
      const response=[0,...values,1]
      const curve=areaKnots.map(p=>{
        if(p===0||p===1)return p
        const hi=response.findIndex(v=>v>=p),lo=hi-1
        return +((lo+(p-response[lo])/(response[hi]-response[lo]))/20).toFixed(3)
      })
      console.log(name,angle,JSON.stringify(curve))
    }
  }
}finally{
  await browser.close()
}
