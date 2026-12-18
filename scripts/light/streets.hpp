// Offline light transport for the fixed spring sun. All coordinates in m.
// The same scene is shared by SH irradiance, penumbra and reflection passes.
#pragma once
#include <embree4/rtcore.h>
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <chrono>
#include <fstream>
#include <vector>
#include <string>
#include <thread>
#include <memory>
#include <stdexcept>
using std::vector;
using std::string;
using std::max;
using std::min;
using std::clamp;
using u32=uint32_t;
using Byte=uint8_t;
constexpr float pi=3.141592653589793f;
constexpr float tau=2*pi;
struct Vec {float x,y,z;};
struct UV {float x,y;};
struct Tri {u32 a,b,c;};
struct Pixel {Byte r,g,b,a;};
inline Vec operator+(Vec a,Vec b){return {a.x+b.x,a.y+b.y,a.z+b.z};}
inline Vec operator-(Vec a,Vec b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
inline Vec operator*(Vec a,Vec b){return {a.x*b.x,a.y*b.y,a.z*b.z};}
constexpr Vec operator*(Vec a,float b){return {a.x*b,a.y*b,a.z*b};}
inline Vec operator/(Vec a,float b){return a*(1/b);}
inline Vec operator-(Vec a){return {-a.x,-a.y,-a.z};}
inline Vec& operator+=(Vec& a,Vec b){return a=a+b;}
inline float dot(Vec a,Vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline Vec cross(Vec a,Vec b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline Vec normalize(Vec a){return a/std::sqrt(max(1.e-22f,dot(a,a)));}
inline float saturate(float a){return clamp(a,0.f,1.f);}
inline Vec cap(Vec a,float v){return {min(v,a.x),min(v,a.y),min(v,a.z)};}
inline float grey(Vec a){return dot(a,{.25f,.64f,.11f});}
inline float fract(float a){return a-std::floor(a);}
inline Byte unorm(float a){return Byte(.5f+255*saturate(a));}
inline Vec basis(Vec n){return normalize(std::abs(n.y)>.99f?Vec{0,-n.z,n.y}:Vec{n.z,0,-n.x});}
inline Vec sphere(float y,float a){
  float r=std::sqrt(max(0.f,1.f-y*y));return {r*cosf(a),y,r*sinf(a)};
}
inline u32 hash32(u32 i){
  i^=i>>16;i*=0x7feb352d;i^=i>>15;i*=0x846ca68b;i^=i>>16;return i;
}
struct RNG {
  u32 state;
  explicit RNG(u32 k):state(hash32(k)+1){}
  float operator()(){
    state^=state<<13;state^=state>>17;state^=state<<5;
    return (state>>8)*0x1p-24f;
  }
  Vec cosine(Vec normal){
    float y=2*(*this)()-1,theta=tau*(*this)();
    return normalize(normal+sphere(y,theta));
  }
};
using Clock=std::chrono::steady_clock;
inline const auto beginTime=Clock::now();
inline double elapsed(){return std::chrono::duration<double>(Clock::now()-beginTime).count();}
template<class Fn> void parallel(int jobs,Fn fn,bool progress=true){
  int workers=std::thread::hardware_concurrency();
  if(const char* limit=getenv("LIGHT_THREADS"))workers=atoi(limit);
  workers=clamp(workers,1,64);
  std::atomic<int> task{0},done{0};
  vector<std::thread> pool;
  for(int k=0;k<workers;k++)pool.emplace_back([&]{
    for(;;){
      int j=task++; if(j>=jobs)break;
      fn(j);
      int completed=++done;
      if(progress&&(completed%max(jobs/10,1)==0||completed==jobs)){
        printf("  %5.1f%%  %.1fs\n",100.*completed/jobs,elapsed());fflush(stdout);
      }
    }
  });
  for(auto& worker:pool)worker.join();
}
struct Reader{
  std::ifstream stream;
  explicit Reader(const string& path):stream(path,std::ios::binary){
    stream.exceptions(std::ios::failbit|std::ios::badbit);
  }
  template<class U> U get(){U v;stream.read((char*)&v,sizeof(U));return v;}
  template<class U> void get(vector<U>& v,size_t n){v.resize(n);stream.read((char*)v.data(),n*sizeof(U));}
  u32 word(){return get<u32>();}
};
template<class U> void save(string path,const vector<U>& v){
  std::ofstream f(path,std::ios::binary);
  f.exceptions(std::ios::failbit|std::ios::badbit);
  f.write((char*)v.data(),sizeof(U)*v.size());
}
struct Texture{
  u32 w=0,h=0;
  vector<Pixel> rgba;
  const Pixel& lookup(UV uv) const{
    u32 x=min(w-1,u32(fract(uv.x)*w)),y=min(h-1,u32(fract(uv.y)*h));
    return rgba[y*w+x];
  }
};
enum {Plane=1,Garden=2,Ground=4,Vehicle=8,Stem=16,Coating=32,Glazing=64,Blade=128,Twig=256,Strap=512,Sapwood=1024,Luminous=2048};
constexpr u32 MovingLeaves=Plane|Garden|Blade;
constexpr u32 Tissue=MovingLeaves|Strap;
struct Mesh{
  Texture* texture=nullptr;
  u32 flags=0,car=0;
  Vec tint;
  vector<Vec> vertices,colours,tones;
  u32 stride=0;
  std::array<u32,18> blades{};
  void expand(Reader& f,u32 n,u32 faces,u32 copies);
  vector<UV> coords,atlas;
  vector<int8_t> normals;
  vector<Tri> triangles;
  UV uv(Tri face,float u,float v) const{
    UV a=coords[face.a],b=coords[face.b],c=coords[face.c];
    return {a.x+(b.x-a.x)*u+(c.x-a.x)*v,a.y+(b.y-a.y)*u+(c.y-a.y)*v};
  }
  Vec albedo(const RTCHit& hit) const;
};
// Match the transforms in trees.js and twigs.js exactly. Tracing the actual
// creased blades gives the small apertures and the wispy shadows at their
// tips. Keep the repeated vertex colours in a single local array.
inline void Mesh::expand(Reader& f,u32 n,u32 faces,u32 copies){
  if(!n||!faces||!copies||uint64_t(n)*copies>10000000)
    throw std::runtime_error("Invalid tree instance count");
  Vec base=f.get<Vec>();
  vector<Vec> shape;
  vector<Tri> index;
  f.get(shape,n);f.get(index,faces);
  stride=n;
  vertices.resize(size_t(n)*copies+1);
  triangles.resize(size_t(faces)*copies);
  vertices.pop_back(); // one extra element is reserved for Embree's SIMD loads
  if(flags&Blade){
    blades=f.get<std::array<u32,18>>();
    for(u32 k:blades)if(k+36>n)throw std::runtime_error("Broken blade index");
    f.get(colours,n);
    vector<std::array<float,16>> matrices;
    f.get(matrices,copies);
    f.get(tones,copies);
    for(u32 j=0;j<copies;j++){
      const auto& m=matrices[j];
      const Vec u{m[0],m[1],m[2]},v{m[4],m[5],m[6]},w{m[8],m[9],m[10]};
      const Vec origin=base+Vec{m[12],m[13],m[14]};
      for(u32 k=0;k<n;k++){
        Vec p=shape[k];
        vertices[n*j+k]=origin+u*p.x+v*p.y+w*p.z;
      }
    }
  }else{
    struct Section{Vec p;float r;};
    vector<Section> a,b;
    vector<std::array<uint16_t,3>> tint16;
    f.get(a,copies);f.get(b,copies);f.get(tint16,copies);
    tones.resize(copies);
    for(u32 j=0;j<copies;j++){
      const auto& c=tint16[j];
      tones[j]=Vec{float(c[0]),float(c[1]),float(c[2])}/65535.f;
      const Vec d=normalize(b[j].p-a[j].p);
      const Vec ref=std::abs(d.y)>.95f?Vec{1,0,0}:Vec{0,1,0};
      const Vec u=normalize(cross(ref,d)),v=cross(d,u);
      for(u32 k=0;k<n;k++){
        Vec q=shape[k];
        const auto& end=q.z>0?b[j]:a[j];
        vertices[n*j+k]=base+end.p+(u*q.x+v*q.y)*end.r;
      }
    }
  }
  for(u32 j=0;j<copies;j++)for(u32 k=0;k<faces;k++){
    const Tri t=index[k];
    triangles[faces*j+k]={t.a+n*j,t.b+n*j,t.c+n*j};
  }
}
inline float linear[256];
inline Vec Mesh::albedo(const RTCHit& hit) const{
  Vec c=tint;
  Tri t=triangles[hit.primID];
  if(stride){
    c=c*tones[t.a/stride];
    t={t.a%stride,t.b%stride,t.c%stride};
  }
  if(!colours.empty()){
    c=c*(colours[t.a]*(1-hit.u-hit.v)+colours[t.b]*hit.u+colours[t.c]*hit.v);
  }
  if(texture){
    auto& pixel=texture->lookup(uv(t,hit.u,hit.v));
    c=c*Vec{linear[pixel.r],linear[pixel.g],linear[pixel.b]};
  }
  return flags&Luminous?c:cap(c,.89f);
}
// Cut-outs use each card's actual alpha at the barycentric hit. Roof racks and
// wheels for the reflecting car are excluded from its own probe.
inline void filter(const RTCFilterFunctionNArguments* args){
  const Mesh& mesh=*(const Mesh*)args->geometryUserPtr;
  auto hit=args->hit;
  unsigned n=args->N;
  for(unsigned i=0;i<n;i++){
    if(!args->valid[i])continue;
    if(mesh.car){
      if(mesh.car==RTCRayN_id(args->ray,n,i))args->valid[i]=0;
      continue;
    }
    auto t=mesh.triangles[RTCHitN_primID(hit,n,i)];
    auto st=mesh.uv(t,RTCHitN_u(hit,n,i),RTCHitN_v(hit,n,i));
    if(mesh.texture->lookup(st).a<((mesh.flags&Plane)?154:122))args->valid[i]=0;
  }
}
struct World{
  RTCDevice device;
  RTCScene scene;
  vector<Mesh> meshes;
  vector<Texture> textures;
  vector<Vec> cars,windows;
  vector<uint16_t> hdr;
  float offset;
  u32 w,h;
  Vec sun;
  explicit World(const string& file){
    device=rtcNewDevice(nullptr);
    if(!device)throw std::runtime_error("No Embree device");
    printf("Embree %ld, ray masks %ld, filters %ld\n",long(rtcGetDeviceProperty(device,RTC_DEVICE_PROPERTY_VERSION)),long(rtcGetDeviceProperty(device,RTC_DEVICE_PROPERTY_RAY_MASK_SUPPORTED)),long(rtcGetDeviceProperty(device,RTC_DEVICE_PROPERTY_FILTER_FUNCTION_SUPPORTED)));
    rtcSetDeviceErrorFunction(device,[](void*,RTCError err,const char* msg){
      fprintf(stderr,"Embree %d: %s\n",err,msg);abort();
    },nullptr);
    scene=rtcNewScene(device);
    Reader f(file);
    u32 format=f.word();
    if(format<0x41554b33||format>0x41554b35)throw std::runtime_error("Incorrect scene version");
    textures.resize(f.word());meshes.resize(f.word());
    u32 vehicles=f.word(),facades=f.word();
    sun=f.get<Vec>();offset=f.get<float>();w=f.word();h=f.word();
    f.get(hdr,w*h*4);
    f.get(cars,vehicles);f.get(windows,facades);
    for(int i=0;i<256;i++){
      float a=i/255.f;linear[i]=a<=.04045f?a/12.92f:powf((a+.055f)/1.055f,2.4f);
    }
    for(auto& t:textures){t.w=f.word();t.h=f.word();f.get(t.rgba,t.w*t.h);}
    size_t tris=0;
    for(u32 id=0;id<meshes.size();id++){
      Mesh& m=meshes[id];
      int tex=f.word();
      if(tex>=0)m.texture=&textures.at(tex);
      m.flags=f.word();m.car=f.word();
      u32 n=f.word(),count=f.word(),col=f.word();
      m.tint=f.get<Vec>();
      if(m.flags&(Blade|Twig)){
        m.expand(f,n,count/3,col);
        n=u32(m.vertices.size());
      }else{
        f.get(m.vertices,n);f.get(m.triangles,count/3);
        if(col)f.get(m.colours,n);
      }
      if(m.texture)f.get(m.coords,n);
      if(m.flags&(Glazing|Strap|Sapwood))f.get(m.normals,n*3);
      if(m.flags&(Stem|Coating)){f.get(m.atlas,n);f.get(m.normals,n*3);}
      tris+=m.triangles.size();
      RTCGeometry geo=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
      m.vertices.push_back({});
      rtcSetSharedGeometryBuffer(geo,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,m.vertices.data(),0,sizeof(Vec),n);
      rtcSetSharedGeometryBuffer(geo,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,m.triangles.data(),0,sizeof(Tri),m.triangles.size());
      // The additional bit selects the first solid surface reached
      // from above the canopy. Ordinary visibility rays still use 1|2.
      const bool receiver=(m.flags&(Coating|Stem))||(m.flags==0&&!m.car);
      rtcSetGeometryMask(geo,(m.flags&Ground)?2:receiver?5:1);
      if((m.flags&(Plane|Garden))||m.car){
        rtcSetGeometryUserData(geo,&m);
        rtcSetGeometryIntersectFilterFunction(geo,filter);
        rtcSetGeometryOccludedFilterFunction(geo,filter);
      }
      rtcCommitGeometry(geo);
      rtcAttachGeometryByID(scene,geo,id);
      rtcReleaseGeometry(geo);
    }
    rtcCommitScene(scene);
    printf("Built BVH • %zu triangles, %zu cars, %ux%u HDR in %.2fs\n",tris,cars.size(),w,h,elapsed());
    fflush(stdout);
  }
  ~World(){rtcReleaseScene(scene);rtcReleaseDevice(device);}
  Vec sky(Vec d)const{
    Vec axis=normalize({-sun.z,0,sun.x});
    float t=saturate((d.y-.02f)/.86f);
    float angle=(.83755f-asinf(sun.y))*t*t*(3-2*t);
    d=d*cosf(angle)+cross(axis,d)*sinf(angle)+axis*(dot(axis,d)*(1-cosf(angle)));
    float x=fract(std::atan2(d.z,d.x)/tau+.5f+offset);
    float y=std::asin(clamp(d.y,-1.f,1.f))/pi+.5f;
    u32 i=min(w-1,u32(x*w)),j=h-1-min(h-1,u32(y*h));
    auto half=[&](int k){
      u32 v=hdr[(j*w+i)*4+k];
      u32 e=(v>>10)&31;
      if(!e)return 0.f;
      return std::ldexp(float(1024+(v&1023)),int(e)-25);
    };
    return {half(0),half(1),half(2)};
  }
  bool visible(Vec p,Vec d,float far=85,u32 omit=0,float near=.003f)const{
    RTCRay ray{p.x,p.y,p.z,near,d.x,d.y,d.z,0,far,3,omit,0};
    rtcOccluded1(scene,&ray);
    return ray.tfar>0;
  }
  bool intersect(RTCRayHit& r,Vec p,Vec d,float far=90,u32 omit=0,u32 mask=3,float near=.002f)const{
    r.ray={p.x,p.y,p.z,near,d.x,d.y,d.z,0,far,mask,omit,0};
    r.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    r.hit.instID[0]=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&r);
    return r.hit.geomID!=RTC_INVALID_GEOMETRY_ID;
  }
  float ground(float x,float z)const{
    RTCRayHit hit;
    if(!intersect(hit,{x,14,z},{0,-1,0},50,0,2))return -90;
    return 14.f-hit.ray.tfar;
  }
};
