import * as T from '../../vendor/three/three.module.js'

// One set of stable references across the street, landscape, water,
// atmosphere and still-camera renderers. Mode zero retains the surveyed
// daylight and original HDR hemisphere for the fixed lighting study.
export function weatherUniforms(axis){
  const slot=value=>({value})
  return {
    weatherMode:slot(0),sunVector:slot(axis.clone()),moonVector:slot(axis.clone().negate()),
    weatherTime:slot(0),localHours:slot(13),canopyDay:slot(46),timeRate:slot(0),clockRevision:slot(0),
    epochMs:slot(Date.UTC(2026,11,18,0,0)),nightLevel:slot(0),cloudCover:slot(.44),
    solarScale:slot(1),fogHeight:slot(27.7),
    cloudLayers:slot(new T.Vector4(0,0,0,0)),
    cloudBase:slot(1740),rainLevel:slot(0),wetness:slot(0),sunOcclusion:slot(0),
    windVector:slot(new T.Vector2()),windOffset:slot(new T.Vector2()),
    weatherSky:slot(null),cloudShadow:slot(null),cloudShadowBox:slot(new T.Vector4()),
    solarFlux:slot(new T.Vector3(1,1,1)),diffuseFlux:slot(new T.Vector3(1,1,1)),
    twilightResponse:slot(0),sceneGrade:slot(new T.Vector3(1,1,1)),mistDensity:slot(0),
    hazeTint:slot(new T.Vector3(.56,.699,.963))
  }
}

export const weatherGLSL=`
uniform vec3 sceneGrade;
uniform float weatherMode;
uniform float weatherTime;
uniform float solarScale;
uniform float rainLevel;
uniform float wetness;
uniform float nightLevel;
uniform float cloudCover;
uniform float localHours;
uniform float mistDensity;
uniform vec3 hazeTint;
uniform vec3 sunVector;
uniform vec3 moonVector;
uniform vec2 windVector;
uniform sampler2D weatherSky;
uniform sampler2D cloudShadow;
uniform vec4 cloudShadowBox;
`
