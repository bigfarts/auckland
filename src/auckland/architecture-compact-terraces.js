// © OpenStreetMap contributors (ODbL 1.0), LINZ and Auckland 2024
// elevation data (CC BY 4.0). See scripts/auckland/building-identity.md.
// The archive's 32 m² shed rule also caught individual terrace homes.
export const terracePages={
  '-9_5':{size:[209486,277626],sites:[
    {"source":[-1153641151,[8635,6191,8713,6212,8704,6247,8626,6226],695,52,69,5792359,9,1,2],"wall":69,"peak":69,"roof":0,"span":[205033,50,1468153225,5134686]},
    {"source":[-1153641166,[9360,6704,9322,6694,9342,6616,9380,6626],612,52,67,5331034,9,1,3,"",[],[],[418,13,16,-5,48,-57]],"wall":63,"peak":68,"roof":3,"span":[205603,59,530831908,4673104]},
    {"source":[-1153641168,[9160,6354,9122,6345,9142,6268,9180,6277],638,52,74,5726301,9,1,2,"",[],[],[417,15,22,-6,65,-46]],"wall":69,"peak":74,"roof":2,"span":[205684,61,384605545,5068627]},
    {"source":[-1153641172,[9005,6316,8966,6306,8986,6228,9025,6238],666,52,70,5529441,9,1,2,"",[],[],[418,15,19,22,76,-48]],"wall":66,"peak":71,"roof":2,"span":[205858,59,2557012017,4871512]},
    {"source":[-1153641178,[9383,6410,9344,6400,9364,6323,9402,6333],607,52,76,5134169,9,1,2],"wall":66,"peak":78,"roof":3,"fitted":[418,21,12,-6,76,-60],"span":[205961,54,218070459,4476239]},
  ]}
}

function dwelling(site,tone){
  const {source,wall,peak,roof,fitted}=site
  const [id,ring,base]=source
  const r=[id,ring,base,wall,peak,tone,2,2,roof]
  if(fitted)r.push('',[],[],fitted)
  else if(source[12]){
    // The measured pitch, ridge and extent are already correct. Rebase
    // the existing plane on its eave instead of the old shed wall cap.
    const plane=source[12].slice()
    plane[2]-=wall-source[3]
    r.push('',[],[],plane)
  }
  return r
}

export function compactTerraces(i,j,rows,coarse=false){
  const page=terracePages[i+'_'+j]
  if(!page)return
  for(const site of page.sites){
    const {source}=site
    const k=rows.findIndex(r=>r[0]===source[0])
    if(k<0)continue
    const r=rows[k],n=r.length
    // Overview sheets lack the optional roof layer.
    if(n!==source.length&&!(coarse&&n===9))continue
    if(JSON.stringify(r)===JSON.stringify(source.slice(0,n)))rows[k]=dwelling(site,r[5])
  }
}

export function previousTerrace(key,r){
  const site=terracePages[key]?.sites.find(q=>q.source[0]===r[0])
  if(site&&JSON.stringify(r)===JSON.stringify(dwelling(site,site.source[5])))return site.source
}

export function terraceRanges(i,j){
  const page=terracePages[i+'_'+j]
  if(!page)return
  return [...page.size,...page.sites.map(site=>{
    const [first,n,digest,tone]=site.span
    return [first,n,digest,dwelling(site,tone)]
  })]
}
