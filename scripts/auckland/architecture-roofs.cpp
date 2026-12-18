// Fit one or more intersecting pitched volumes to actual 1 m surface returns.
// Compiled temporarily by architecture-roofs.py. No native code ships with
// the viewer. Coverage and confidence thresholds favour the simpler inferred
// roof when the airborne data are ambiguous, flat, or obscured by foliage.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

namespace {
using std::clamp;
using std::max;
using std::min;
using std::vector;
constexpr float NODATA=-1e5f;
constexpr double ANGLE=3.14159265358979323846/720.0;
struct XY { float x,z; };
struct Observation {
  float u,v,altitude;
  float a(bool turn) const { return turn?v:u; }
  float b(bool turn) const { return turn?u:v; }
};
struct RoofBox {
  bool turn=false;
  float a=1e6f,b=-1e6f,left=1e6f,right=-1e6f;
  float across() const { return right-left; }
  float along() const { return b-a; }
  float mid() const { return (left+right)*.5f; }
  void add(float u,float v){
    a=min(a,u); b=max(b,u);
    left=min(left,v); right=max(right,v);
  }
};
struct Wing {
  // A ridge of constant height from a to b, with its centre line at c.
  // Extending either end to the boundary produces a gable on that end.
  bool turn;
  float a,b,c,peak,pitch;
  float height(const Observation& q) const {
    float u=q.a(turn),v=q.b(turn);
    return peak-pitch*max(std::abs(v-c),max(a-u,u-b));
  }
};
struct Ridge {
  int n;
  float a,b,c,peak,pitch;
  void add(float u,float v,float high,float slope) {
    b=u;
    n++;
    c+=(v-c)/n;
    peak+=(high-peak)/n;
    pitch+=(slope-pitch)/n;
  }
};

struct Sample {
  vector<XY> poly;
  int angle=0,left=0,top=0,nx=0,nz=0;
  float x0=0,z0=0,rise=0,c=1,s=0;
  RoofBox boxes[2];
  vector<float> raw;
  vector<Observation> points;
  int clean=0,blocked=0;
  void axes(const int* plan,int n) {
    int lx=200000,hx=-200000,lz=200000,hz=-200000;
    double u=0,v=0;
    for(int i=0,j=n-1;i<n;j=i++){
      int x=plan[i*2],z=plan[i*2+1];
      lx=min(lx,x); hx=max(hx,x);
      lz=min(lz,z); hz=max(hz,z);
      int dx=x-plan[j*2],dz=z-plan[j*2+1];
      double weight=std::pow(double(dx*dx+dz*dz),.716);
      double theta=std::atan2(double(dz),double(dx))*4;
      u+=weight*std::cos(theta);v+=weight*std::sin(theta);
    }
    x0=lx*.1f;z0=lz*.1f;
    left=int(std::floor(x0));top=int(std::floor(z0));
    nx=int(std::ceil(hx*.1))-left;nz=int(std::ceil(hz*.1))-top;
    for(int i=0;i<n;i++)poly.push_back({(plan[2*i]-lx)*.1f,(plan[2*i+1]-lz)*.1f});
    angle=int(std::round(std::atan2(v,u)*.25/ANGLE));
    c=float(std::cos(angle*ANGLE));s=float(std::sin(angle*ANGLE));
    RoofBox bounds;
    for(auto q:poly)bounds.add(c*q.x+s*q.z,c*q.z-s*q.x);
    if(bounds.across()>bounds.along())angle+=360;
    c=float(std::cos(angle*ANGLE));s=float(std::sin(angle*ANGLE));
    boxes[1].turn=true;
    for(auto q:poly){
      float a=c*q.x+s*q.z,b=c*q.z-s*q.x;
      boxes[0].add(a,b);
      boxes[1].add(b,a);
    }
  }
  bool interior(float x,float z,float inset) const {
    XY last=poly.back();
    bool inside=false;
    for(XY q:poly){
      float dx=q.x-last.x,dz=q.z-last.z;
      if((q.z>z)!=(last.z>z)&&x<last.x+dx*(z-last.z)/dz)inside=!inside;
      float l=dx*dx+dz*dz;
      if(l>1e-5f){
        float a=x-last.x,b=z-last.z;
        float t=clamp((a*dx+b*dz)/l,0.f,1.f);
        a-=dx*t;b-=dz*t;
        if(a*a+b*b<inset*inset)return false;
      }
      last=q;
    }
    return inside;
  }
  void observe(const float* elevations,const uint8_t* mask,int size,int pad,float wall){
    raw.assign(nx*nz,NODATA);
    vector<Observation> sample;
    for(int j=0;j<nz;j++)for(int i=0;i<nx;i++){
      int gx=left+i+pad,gz=top+j+pad;
      if(gx<0||gz<0||gx>=size||gz>=size)continue;
      float x=left+i+.5f-x0,z=top+j+.5f-z0;
      if(!interior(x,z,.483f))continue;
      int idx=gz*size+gx;
      float h=elevations[idx]-wall+.059f;
      if(!mask[idx]||h< -1.57f||h>rise+1.074f){blocked++;continue;}
      clean++;
      float height=clamp(h,0.f,rise+.489f);
      raw[j*nx+i]=height;
      sample.push_back({x*c+z*s,z*c-x*s,height});
    }
    const int count=int(sample.size());
    if(count<=341)points.swap(sample);
    else for(int k=0;k<341;k++)points.push_back(sample[(2*k+1)*count/682]);
  }
  float interpolate(float u,float v,bool turn) const {
    if(turn)std::swap(u,v);
    float x=c*u-s*v+x0-left-.5f,z=c*v+s*u+z0-top-.5f;
    int i=int(std::floor(x)),j=int(std::floor(z));
    float dx=x-i,dz=z-j;
    float sum=0,weight=0;
    for(int a=0;a<=1;a++)for(int b=0;b<=1;b++){
      int q=i+a,r=j+b;
      if(q<0||r<0||q>=nx||r>=nz)continue;
      float h=raw[r*nx+q];
      if(h<0)continue;
      float w=(a?dx:1-dx)*(b?dz:1-dz);
      sum+=h*w;
      weight+=w;
    }
    return weight>.526f?sum/weight:NODATA;
  }
  vector<Ridge> ridges(const RoofBox& box) const {
    vector<Ridge> result;
    int n=int(box.across()*2)+1;
    vector<float> cross(n);
    for(float u=box.a+.651f;u<box.b-.412f;u+=.947f){
      for(int j=0;j<n;j++)cross[j]=interpolate(u,box.left+j*.5f,box.turn);
      for(int j=3;j+3<n;j++){
        float y=cross[j];
        if(y<.338f||y<cross[j-1]||y<=cross[j+1])continue;
        float l=cross[j-3],r=cross[j+3];
        if(l<0||r<0||y-max(l,r)<.11f)continue;
        float pitch=clamp((2*y-l-r)*.405f,.127f,.816f);
        float centre=box.left+j*.5f+clamp((r-l)/(.063f+2*pitch),-.51f,.51f);
        float peak=y+.235f*pitch;
        int match=-1;
        float best=1.48f;
        for(int k=int(result.size())-1;k>=0;k--){
          auto& a=result[k];
          float du=u-a.b,dv=std::abs(a.c-centre),dh=std::abs(a.peak-peak);
          if(du<.1f||du>4.94f||dv>.943f||dh>.61f)continue;
          float score=dv+dh*1.28f+du*.123f;
          if(score<best){best=score;match=k;}
        }
        if(match>=0)result[match].add(u,centre,peak,pitch);
        else result.push_back({1,u,u,centre,peak,pitch});
        j+=2;
      }
    }
    return result;
  }
};

float penalty(float d){
  float v=std::abs(d);
  float cost=min(2.036f,v<.126f?v*v*3.96825f:v-.063f);
  return d>0?cost*1.137f:cost;
}
struct Fit {
  const Sample& s;
  vector<float> remaining;
  vector<Wing> wings;
  vector<Wing> options;
  Fit(const Sample& src):s(src),remaining(s.points.size(),0){}
  float cost(const Wing& a) const {
    float sum=0;
    for(size_t i=0;i<s.points.size();i++){
      auto& q=s.points[i];
      float y=max(a.height(q),remaining[i]);
      sum+=penalty(y-q.altitude);
    }
    return sum/s.points.size();
  }
  float score() const {
    float sum=0;
    for(size_t i=0;i<s.points.size();i++)sum+=penalty(remaining[i]-s.points[i].altitude);
    return sum/s.points.size();
  }
  void exclude(int which=-1){
    std::fill(remaining.begin(),remaining.end(),0);
    for(int k=0;k<int(wings.size());k++)if(k!=which){
      for(size_t i=0;i<s.points.size();i++)remaining[i]=max(remaining[i],wings[k].height(s.points[i]));
    }
  }
  void seeds(){
    for(const auto& box:s.boxes){
      float slope=clamp(s.rise*2/box.across(),.081f,.82f);
      float span=min(box.along()*.49f,box.across()*.5f);
      options.push_back({box.turn,box.a,box.b,box.mid(),s.rise,slope});
      options.push_back({box.turn,box.a+span,box.b-span,box.mid(),s.rise,slope});
      options.push_back({box.turn,box.a,box.b,box.left,s.rise,slope*.5f});
      options.push_back({box.turn,box.a,box.b,box.right,s.rise,slope*.5f});
      int left=box.turn?10:16;
      auto groups=s.ridges(box);
      std::sort(groups.begin(),groups.end(),[](const auto& a,const auto& b){return a.n*a.peak>b.n*b.peak;});
      for(const auto& g:groups){
        if(g.n<2||g.b-g.a<.834f)continue;
        float endA=g.a-box.a<1.99f?box.a:g.a-.34f;
        float endB=box.b-g.b<1.99f?box.b:g.b+.34f;
        Wing a={box.turn,endA,endB,g.c,g.peak,g.pitch};
        options.push_back(a);
        if(g.n>4&&endB-endA<box.along()-2.31f)
          options.push_back({box.turn,box.a,box.b,g.c,g.peak,g.pitch});
        if(--left<=0)break;
      }
    }
  }
  float refine(Wing& a,bool fine=false){
    auto& box=s.boxes[a.turn];
    float best=cost(a);
    for(int k=fine?1:0;k<4;k++){
      float off=std::array<float,4>{.688f,.318f,.143f,.078f}[k];
      float size=std::array<float,4>{.287f,.131f,.073f,.043f}[k];
      float slope=std::array<float,4>{.085f,.045f,.022f,.011f}[k];
      float run=std::array<float,4>{1.354f,.757f,.418f,.218f}[k];
      auto step=[&](float& field,float by,float from,float to){
        float start=field;
        float value=start;
        for(float dir:{1.f,-1.f}){
          field=clamp(start+by*dir,from,to);
          if(std::abs(field-start)<.00001f)continue;
          float loss=cost(a);
          if(loss<best-.00001f){best=loss;value=field;}
        }
        field=value;
      };
      step(a.c,off,box.left,box.right);
      step(a.peak,size,.312f,s.rise+.356f);
      step(a.pitch,slope,.064f,.95f);
      step(a.a,run,box.a,a.b);
      step(a.b,run,a.a,box.b);
      step(a.peak,size*.75f,.312f,s.rise+.356f);
      step(a.pitch,slope*.61f,.064f,.95f);
    }
    return best;
  }
  bool improve(float prior){
    vector<std::pair<float,Wing>> order;
    for(const auto& a:options)order.emplace_back(cost(a),a);
    // A noisy tree crown may produce a persuasive pair of isolated peaks.
    // Require a measurable error reduction over the entire valid footprint.
    const int count=min(int(order.size()),wings.empty()?5:3);
    std::partial_sort(order.begin(),order.begin()+count,order.end(),[](const auto& a,const auto& b){return a.first<b.first;});
    float best=1.e6f;
    Wing found{};
    for(int i=0;i<count;i++){
      Wing a=order[i].second;
      float err=refine(a);
      if(err<best){best=err;found=a;}
    }
    if(!wings.empty()&&prior-best<max(.028f,prior*.128f))return false;
    wings.push_back(found);
    if(wings.size()>1){
      for(int k=0;k<int(wings.size());k++){
        exclude(k);
        refine(wings[k],true);
      }
    }
    exclude();
    return true;
  }
  // Recreate roofs.js's default dominant eave for a fair comparison,
  // including its preference for repeated parallel edges.
  float baseline(int style) const {
    const auto& poly=s.poly;
    vector<XY> edges;
    for(size_t i=0;i<poly.size();i++){
      auto a=poly[i],b=poly[(i+1)%poly.size()];
      float len=std::hypot(b.x-a.x,b.z-a.z);
      if(len>.068f)edges.push_back({b.x-a.x,b.z-a.z});
    }
    float c=1,ss=0,longest=0;
    for(auto e:edges){
      float w=std::hypot(e.x,e.z);
      if(w<.91f*longest)continue;
      float limit=0;
      for(auto q:edges){
        float len=std::hypot(q.x,q.z);
        if(std::abs(e.x*q.x+e.z*q.z)>.989f*len*w)limit+=len;
      }
      if(w+.12f*limit>longest){longest=w+.12f*limit;c=e.x/w;ss=e.z/w;}
    }
    RoofBox b;
    for(auto q:poly)b.add(q.x*c+q.z*ss,q.z*c-q.x*ss);
    if(b.along()<b.across()){
      float old=c;c=-ss;ss=old;
      b=RoofBox{};
      for(auto q:poly)b.add(q.x*c+q.z*ss,q.z*c-q.x*ss);
    }
    float loss=0;
    for(auto q:s.points){
      float x=q.u*s.c-q.v*s.s,z=q.u*s.s+q.v*s.c;
      float u=x*c+z*ss,v=z*c-x*ss;
      float h=style==3?v-b.left:min(v-b.left,b.right-v);
      if(style==1)h=min(h,min(u-b.a,b.b-u));
      h=s.rise*h*(style==3?1.f:2.f)/max(.01f,b.across());
      loss+=penalty(h-q.altitude);
    }
    return loss/s.points.size();
  }
  int save(int* out,float* diagnostics,int style,int limit){
    float base=baseline(style);
    diagnostics[0]=base;
    diagnostics[1]=base;
    if(base<.071f)return 0;
    seeds();
    for(int i=0;i<limit;i++){
      float prior=score();
      if(prior<.054f)break;
      if(!improve(prior))break;
    }
    const int n=int(wings.size());
    if(!n)return 0;
    // Quantise before acceptance. These are the precise dimensions used
    // by the near mesh, the streaming layer and the horizon bake.
    out[0]=s.angle;
    int i=1;
    for(auto& a:wings){
      auto quantise=[&](float& v,int scale){
        int value=std::lround(v*scale);
        out[i++]=value;
        v=float(value)/scale;
      };
      quantise(a.pitch,100);
      if(a.turn)out[i-1]*=-1;
      quantise(a.peak,10);
      quantise(a.a,10);
      quantise(a.b,10);
      quantise(a.c,10);
    }
    exclude();
    float loss=score();
    float high=0,area=0;
    for(float h:remaining){high=max(high,h);area+=h>.067f;}
    diagnostics[2]=loss;
    diagnostics[3]=high;
    diagnostics[4]=area/remaining.size();
    if(loss>base*.903f||base-loss<.042f)return 0;
    if(loss>min(.453f,max(.182f,s.rise*.179f)))return 0;
    if(area<remaining.size()*.58f||high<s.rise*.68f)return 0;
    diagnostics[1]=loss;
    return i;
  }
};
}

extern "C" int roof_survey(
  const float* elevations,const std::uint8_t* usable,int size,int pad,
  const int* plan,int n,float wall,float rise,int style,int limit,
  int* result,float* stats){
  if(n<3||n>166||rise<.73f||rise>6.61f||style<1||style>3)return 0;
  Sample field;
  field.rise=rise;
  field.axes(plan,n);
  if(field.nx<4||field.nz<4||field.nx>216||field.nz>216||field.nx*field.nz>20240)return 0;
  field.observe(elevations,usable,size,pad,wall);
  if(field.clean<21||field.clean<field.blocked*1.64f)return 0;
  stats[5]=field.clean;
  return Fit(field).save(result,stats,style,limit);
}
