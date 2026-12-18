export const surfaceFrag=`
var<private> fragmentIn: FragmentInput;
`

export const outcropFrag=`
var<private> fragmentIn: FragmentInput;
var<private> landSlope: vec2f;
var<private> landRoughness: f32;
var<private> shoreWeight: f32;
var<private> shoreAlbedo: vec3f;
var<private> rockSlope: vec3f;
`

export const autumnLeafVert=`
var<private> vertexIn: VertexInput;
var<private> vertexOut: VertexOutput;
`

export const canopyVert=`
var<private> vertexOut: VertexOutput;
var<private> instanceMatrix: mat4x4f;
`

export const canopyVertTreeBlade=`
var<private> vertexIn: VertexInput;
var<private> vertexOut: VertexOutput;
var<private> instanceMatrix: mat4x4f;
`

export const physicalFrag=`
var<private> fragmentIn: FragmentInput;
var<private> laneRoughness: f32;
`

export const groundMorphVert=`
var<private> vertexIn: VertexInput;
`

export const groundFlatFrag=`
var<private> fragmentIn: FragmentInput;
var<private> hardstand: f32;
var<private> sealedTar: f32;
var<private> constructed: f32;
var<private> reserveWeight: f32;
var<private> stemShade: f32;
var<private> shelter: f32;
var<private> landSlope: vec2f;
var<private> landRoughness: f32;
var<private> shoreWeight: f32;
var<private> shoreAlbedo: vec3f;
var<private> rockSlope: vec3f;
var<private> lipShade: f32;
var<private> roadPits: f32;
var<private> sealAge: f32;
`
