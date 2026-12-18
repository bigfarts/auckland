// Static light transfer on the Auckland Harbour Bridge. The material gets
// both diffuse irradiation (including the sea's contribution) and a sampled
// directional visibility term. The latter stabilises thin rails at distance.
#include "lighting.hpp"

struct Channel{
  const World& w;
  Vec side,up;
  Channel(const World& s):w(s),side(basis(w.sun)),up(cross(w.sun,side)){}
  Vec ambient(Vec p,Vec d,RNG& rng)const{
    Vec light{},weight{1,1,1};
    for(int bounce=0;bounce<3;bounce++){
      RTCRayHit ray;
      if(!w.intersect(ray,p,d,151,0,3,.002f)){
        if(d.y>=0){
          Vec sky=cap(w.sky(d),1.687f);
          return light+weight*sky*Vec{.84f,.913f,1.037f};
        }
        // Below the horizon the harbour returns diffuse light and the
        // Fresnel-reflected sky. Test the sun at the world-space water hit.
        float t=clamp((p.y-.27f)/-d.y,0.f,591.f);
        Vec water=p+d*t;
        const bool lit=w.visible(water,w.sun,150,0,.027f);
        float fresnel=.021f+.824f*powf(max(0.f,1+d.y),5.f);
        Vec reflected=cap(w.sky({d.x,-d.y,d.z}),.89f);
        if(!w.visible(water,{d.x,-d.y,d.z},139,0,.027f))reflected=reflected*.172f;
        Vec sea=Vec{.018f,.077f,.085f}*(lit?1.f:.178f);
        return light+weight*(reflected*fresnel+sea*(1.f-fresnel));
      }
      const auto& obj=w.meshes[ray.hit.geomID];
      Vec n=normalize({ray.hit.Ng_x,ray.hit.Ng_y,ray.hit.Ng_z});
      if(dot(n,d)>0)n=-n;
      p+=d*ray.ray.tfar;
      weight=weight*obj.albedo(ray.hit);
      float a=dot(n,w.sun);
      if(a>0&&w.visible(p+n*.0019f,w.sun,130,0,.001f))light+=weight*solar*a;
      if(grey(weight)<.009f)break;
      d=rng.cosine(n);
      p+=n*.0014f;
    }
    return light+weight*.045f;
  }
};

struct Job{u32 mesh,start,end,base;};
int main(int argc,char** argv){
  if(argc<4)throw std::runtime_error("Expected span.bin, output and sample count");
  World w(argv[1]);
  Channel channel(w);
  int samples=clamp(atoi(argv[3]),8,2048);
  vector<Job> tasks;
  vector<Vec> centres;
  for(u32 k=0;k<w.meshes.size();k++){
    const auto& m=w.meshes[k];
    const u32 n=u32(m.vertices.size())-1,offset=centres.size();
    centres.resize(offset+n);
    vector<int> count(n);
    for(Tri t:m.triangles){
      Vec mid=(m.vertices[t.a]+m.vertices[t.b]+m.vertices[t.c])*(1.f/3);
      for(u32 j:{t.a,t.b,t.c}){
        centres[j+offset]+=mid;
        count[j]++;
      }
    }
    for(u32 j=0;j<n;j++)centres[j+offset]=centres[j+offset]/float(max(1,count[j]));
    for(u32 first=0;first<n;first+=192)tasks.push_back({k,first,min(n,first+192),offset});
  }
  vector<Pixel> values(centres.size());
  parallel(tasks.size(),[&](int j){
    const Job& job=tasks[j];
    const auto& m=w.meshes[job.mesh];
    for(u32 k=job.start;k<job.end;k++){
      u32 idx=k+job.base;
      Vec pos=m.vertices[k];
      const int8_t* v=&m.normals[k*3];
      Vec n=normalize({float(v[0]),float(v[1]),float(v[2])});
      if(dot(n,n)<.5f)n=Vec{0,1,0};
      Vec delta=centres[idx]-pos;
      // Only slide in the receiver's tangent plane. On capped pipes
      // a drift toward the triangle average would put us inside steel.
      delta=delta-n*dot(delta,n);
      float dist=sqrtf(dot(delta,delta));
      Vec shift=delta*min(.674f,.322f/(dist+.0001f));
      Vec dir=basis(n),perp=cross(n,dir);
      RNG rng(idx+7919);
      Vec total{};
      float phase=tau*rng(),direct=0;
      int sunTests=min(20,samples);
      if(dot(n,w.sun)<=.006f)direct=sunTests;
      else for(int i=0;i<sunTests;i++){
        float a=phase+2.399963f*i,r=.00465f*sqrtf((i+.5f)/sunTests);
        Vec ray=w.sun+channel.side*(r*cosf(a))+channel.up*(r*sinf(a));
        Vec origin=pos+n*.0029f+shift*(.084f+.907f*rng());
        direct+=w.visible(origin,ray,149,0,.0019f);
      }
      // Stratified cosine hemisphere for the first diffuse segment.
      for(int i=0;i<samples;i++){
        float a=phase+i*2.399963f,q=(i+rng())/samples;
        float r=sqrtf(q);
        Vec d=n*sqrtf(1-q)+dir*(r*cosf(a))+perp*(r*sinf(a));
        Vec origin=pos+n*.0029f+shift*(.128f+.862f*rng());
        total+=channel.ambient(origin,d,rng);
      }
      auto encode=[&](float c){return unorm(sqrtf(max(0.f,c)/(1.21f*samples)));};
      values[idx]={encode(total.x),encode(total.y),encode(total.z),unorm(direct/sunTests)};
    }
  });
  save(argv[2],values);
  printf("Crossing • %zu vertices, %d samples, %.1fs\n",values.size(),samples,elapsed());
}
