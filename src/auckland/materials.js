import {conductorShadow} from './conductor-shadow.js'
import {conductorMaterial} from './conductor-material.js'
import * as T from '../../vendor/three/three.module.js'
import {weather} from './quay-finish.js'
import {basaltWall} from './streetscape-basalt.js'
import {coastalStone} from './ground-finish.js'
import {signalMaterial} from './signals.js'
import {chipseal,bridgeRoad} from './chipseal.js'
import {airportMaterials} from './airport-materials.js'
import {architectureMaterials} from './architecture-materials.js'
import {vegetationMaterials} from './vegetation-materials.js'
import {courtMaterial} from './streetscape-court.js'
import {twineMaterial} from './streetscape-twine.js'
import {palingMaterial} from './streetscape-paling.js'
import {kerbMaterial} from './streetscape-kerb-material.js'
import {tactileMaterial} from './streetscape-tactile.js'
import {stationMaterials} from './station-materials.js'
import {cityRill} from './urban-rill.js'
import {cityPool,civicMosaic} from './urban-pool.js'
import {hangingMirror} from './architecture-public-mirror.js'
import {portersScreen} from './terrain-porters-screen.js'
import {lightWellMaterials} from './terrain-daylight-finish.js'
import {tunnelMaterials} from './night-lamps-tunnel-finish.js'
import {curvedMaterials} from './night-lamps-curves.js'
import {reflections,weathering} from '../materials.js'
export function cityMaterials(mat,quality=0,home=null){
  weathering(mat)
  mat.diode=signalMaterial(mat.weather)
  mat.outcrop=coastalStone(mat)
  mat.basaltWall=basaltWall(mat)
  mat.ashlar=basaltWall(mat,true)
  mat.patina=basaltWall(mat,true)
  mat.patina.metalness=.61
  mat.patina.roughness=.484
  mat.patina.normalScale.set(.092,.092)
  mat.lookoutRail=new T.MeshStandardMaterial({color:new T.Color(1.14,1.12,1.076),vertexColors:true,
    side:T.DoubleSide,metalness:.237,roughness:.403,envMapIntensity:.989})
  mat.lookoutDeck=weather(new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide}),'boards')
  mat.tihiDeck=weather(new T.MeshStandardMaterial({vertexColors:true,roughness:.81,side:T.DoubleSide}),'tonka')
  mat.tihiMesh=weather(new T.MeshStandardMaterial({vertexColors:true,roughness:.724,metalness:.193,side:T.DoubleSide}),'grating')
  vegetationMaterials(mat)
  mat.resin=new T.MeshStandardMaterial({map:mat.road.map,normalMap:mat.road.normalMap,normalScale:new T.Vector2(.27,.27),
    color:new T.Color(2.39,.162,.856),roughness:.777,vertexColors:true,side:T.DoubleSide})
  mat.screenGlass=new T.MeshPhongMaterial({color:0x77909a,specular:0xc0cac7,shininess:47,side:T.DoubleSide,
    transparent:true,opacity:.156,depthWrite:false})
  mat.paua=new T.MeshPhongMaterial({vertexColors:true,specular:0x859494,shininess:42,side:T.DoubleSide,
    transparent:true,opacity:.67,depthWrite:false})
  mat.fluoro=new T.MeshBasicMaterial({color:new T.Color(4.7,4.37,3.8)})
  mat.podGlass=new T.MeshStandardMaterial({vertexColors:true,metalness:.763,roughness:.154,envMapIntensity:1.11})
  mat.pierFace=mat.plaster.clone()
  mat.pierFace.side=T.DoubleSide
  mat.tidalConcrete=weather(new T.MeshStandardMaterial({
    map:mat.fractures,normalMap:mat.aggregate.normalMap,normalScale:new T.Vector2(.516,.516),
    color:new T.Color(2.18,2.16,2.08),roughness:.742,vertexColors:true,side:T.DoubleSide
  }),'footing')
  mat.motorway=chipseal(mat)
  mat.bridgeRoad=bridgeRoad(mat)
  mat.court=courtMaterial(mat)
  mat.twine=twineMaterial()
  mat.conductor=conductorMaterial()
  mat.paling=palingMaterial(mat)
  mat.binSheet=new T.MeshStandardMaterial({vertexColors:true,metalness:.605,roughness:.416})
  mat.binSheet.customProgramCacheKey=()=> 'grain bin'
  mat.tactile=tactileMaterial(mat)
  mat.backboard=mat.court
  mat.kerb=kerbMaterial(mat.path,mat.aggregate)
  mat.kerb.side=T.DoubleSide
  reflections(mat.glass,'house')
  const facade=mat.windows=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  facade.customProgramCacheKey=()=> 'Regional windows'
  mat.bark.side=T.DoubleSide
  mat.siding.side=T.DoubleSide
  architectureMaterials(mat,quality,home)
  airportMaterials(mat)
  stationMaterials(mat)
  mat.cityRill=cityRill(mat)
  mat.cityPool=cityPool(mat)
  mat.civicMosaic=civicMosaic(mat)
  mat.streetMirror=hangingMirror(mat.weather)
  mat.portersScreen=portersScreen()
  tunnelMaterials(mat,T)
  lightWellMaterials(mat,T)
  curvedMaterials(mat)
  return mat
}
export function meshFrom(part,mat,district){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(part.p,3))
  g.setAttribute('normal',new T.BufferAttribute(part.n,3,true))
  const c=new T.Float16BufferAttribute(0,3);c.array=part.c;c.count=part.c.length/3
  g.setAttribute('color',c)
  g.setAttribute('uv',new T.BufferAttribute(part.u,2))
  if(part.lining)g.setAttribute('lining',new T.BufferAttribute(part.lining,4))
  if(part.chain){
    g.setAttribute('chain',new T.BufferAttribute(part.chain,2))
    g.setAttribute('kerbs',new T.BufferAttribute(part.kerbs,4))
  }
  g.setIndex(new T.BufferAttribute(part.i,1))
  const m=mat[part.id]
  if(!m)throw Error('Missing '+part.id)
  const sheet=m.onSheet&&district&&mat.ortho?.at(district.x+.5,district.z+.5)
  const mesh=new T.Mesh(g,sheet?m.onSheet(sheet,g):m)
  mesh.name='Auckland '+part.id
  if(part.id==='archIron'||part.id==='panTiles'||part.id==='roof')mesh.userData.paneOccluder=true
  if(part.id==='conductor')conductorShadow(mesh)
  mesh.receiveShadow=true
  // Low mulch follows the lawn. The depth pass cannot see its cut
  // edges and would cast the whole supporting polygon into the grass.
  mesh.castShadow=!['autumnLeaf','plantBed','stripe','kerb','tactile','glass','screenGlass','winterGlass','balustrade','diode','archRecess','court','twine','stationGlass','airportPane','stationMark'].includes(part.id)
  return mesh
}
