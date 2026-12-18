// An independent fit for domestic roofs which failed the first survey.
// Reuse its observed coordinate system, robust pitch estimates, numerical
// refinement and decimetre profile representation.
#include "architecture-roofs.cpp"

namespace {
struct Returns {
  vector<Observation> train, hold;
  vector<float> altitude;
  vector<int> pixels;
  int available=0;

  void measure(const Sample& f,const float* levels,const uint8_t* mask,
               int size,int pad,float base,float wall,float top){
    for(int j=0;j<f.nz;j++)for(int i=0;i<f.nx;i++){
      int ix=i+f.left+pad,iz=j+f.top+pad;
      if(ix<0||ix>=size||iz<0||iz>=size)continue;
      float x=f.left+i+.5f-f.x0,z=f.top+j+.5f-f.z0;
      if(!f.interior(x,z,.54f))continue;
      available++;
      int k=iz*size+ix;
      float y=levels[k]-base+.048f;
      if(!mask[k]||y<max(1.62f,wall-4.4f)||y>top+.7f)continue;
      Observation p={x*f.c+z*f.s,z*f.c-x*f.s,y};
      // Keep one fifth of the observations out of the fit, including
      // the local ridge detector and the estimate of eave elevation.
      if((ix+3*iz)%5==0)hold.push_back(p);
      else {
        train.push_back(p);
        pixels.push_back(j*f.nx+i);
        altitude.push_back(y);
      }
    }
    std::sort(altitude.begin(),altitude.end());
  }
  float percentile(float r) const {
    return altitude[int((altitude.size()-1)*r+.5f)];
  }
  void prepare(Sample& s,float wall,float rise) const {
    s.raw.assign(s.nx*s.nz,NODATA);
    s.rise=rise;
    s.points=train;
    for(int k=0;k<int(train.size());k++){
      float h=s.points[k].altitude-=wall;
      s.raw[pixels[k]]=clamp(h,0.f,rise+.36f);
    }
    if(s.points.size()>336){
      size_t length=s.points.size();
      for(int k=0;k<336;k++)s.points[k]=s.points[(2*k+1)*length/672];
      s.points.resize(336);
    }
  }
};

// The older generic roof is clipped to the plan's dominant box. The
// reference loss uses that same orientation on the held-out observations.
float prior(Sample& s,const vector<Observation>& points,float eave,float rise,int style){
  s.rise=rise;
  s.points=points;
  for(auto& q:s.points)q.altitude-=eave;
  return Fit(s).baseline(style);
}

struct Error {
  float cost=0,near=0,covered=0;
};

Error check(const vector<Wing>& wings,const vector<Observation>& source,float wall){
  Error result;
  for(const auto& q:source){
    float y=wall;
    for(auto& a:wings)y=max(y,a.height(q)+wall);
    result.covered+=y>wall+.063f;
    result.cost+=penalty(y-q.altitude);
    result.near+=std::abs(y-q.altitude)<.361f;
  }
  result.cost/=source.size();
  result.near/=source.size();
  result.covered/=source.size();
  return result;
}

struct Solution {
  vector<Wing> wings;
  float wall=0,score=1e6;

  void consider(const Fit& fit,const Returns& data,float base,float reference){
    vector<Wing> proposed=fit.wings;
    for(auto& a:proposed){
      auto dm=[](float u){return std::round(u*10)*.1f;};
      a.peak=dm(a.peak);a.a=dm(a.a);a.b=dm(a.b);a.c=dm(a.c);
      a.pitch=std::round(a.pitch*100)*.01f;
      if(a.peak<.307f||a.pitch>.91f||a.b<a.a)return;
    }
    std::stable_sort(proposed.begin(),proposed.end(),[](const auto& a,const auto& b){
      return a.peak>b.peak;
    });
    if(proposed.front().peak<.34f||proposed.front().peak>5.6f)return;
    const auto result=check(proposed,data.train,base);
    if(result.covered<.234f||result.near<.379f)return;
    const float loss=result.cost+.039f*proposed.size()+.031f*std::abs(base-reference)+.172f*std::abs(.817f-result.covered);
    if(loss<score){
      score=loss;
      wings=proposed;
      wall=base;
    }
  }
};

void returnsAlong(Fit& fit){
  // A row of shallow units often has several short, near-parallel
  // ridgelines. The ordinary single-hip hypothesis can bury the end ones.
  for(const auto& box:fit.s.boxes){
    auto& s=fit.s;
    if(box.across()<9.7f||box.across()<box.along()*.63f)continue;
    for(int count=2;count<=4;count++){
      const float span=box.across()/count;
      if(span<4.41f||span>13.32f)continue;
      const float hip=min(box.along()*.41f,span*.5f);
      const float pitch=clamp(s.rise*2/span,.181f,.692f);
      for(int k=0;k<count;k++){
        float offset=box.left+span*(k+.5f);
        fit.options.push_back({box.turn,box.a,box.b,offset,s.rise,pitch});
        fit.options.push_back({box.turn,box.a+hip,box.b-hip,offset,s.rise,pitch});
      }
    }
  }
}

int supplement(Sample& field,const Returns& data,float wall,float top,int style,int* out,float* stats){
  if(data.train.size()<22||data.hold.size()<6||
     data.train.size()+data.hold.size()<data.available*.482f)return 0;
  const float low=data.percentile(.083f);
  const float high=data.percentile(.956f);
  if(high-low<.19f||high<2.62f||high>top+.59f)return 0;

  float rise=top-wall;
  const float span=field.boxes[0].across()*.5f;
  if(span>=1.62f&&rise>=2.76f&&rise>span*.861f){
    rise+=(min(span*.733f,3.662f)-rise)*clamp((rise/span-.861f)/.241f,0.f,1.f);
  }
  const float before=prior(field,data.train,top-rise,rise,style);
  if(before<.24f)return 0;
  const float probe=prior(field,data.hold,top-rise,rise,style);
  if(probe<.193f)return 0;

  float minWall=max(2.34f,max(min(2.63f,wall-.11f),wall-1.85f));
  float maxWall=min(high-.31f,wall+1.53f);
  if(maxWall<minWall)return 0;
  const int limit=data.train.size()>=118&&field.boxes[0].along()>19.8f?4:
                  data.train.size()>=60?3:2;
  Solution best;
  vector<float> tested;
  for(float hint:{low-.24f,wall,low-.83f,data.percentile(.29f)-.19f}){
    const float base=.1f*std::round(10*clamp(hint,minWall,maxWall));
    if(std::any_of(tested.begin(),tested.end(),[&](float v){return std::abs(v-base)<.24f;}))continue;
    tested.push_back(base);
    const float crest=clamp(high+.122f,base+.47f,top+.51f);
    if(crest-base>5.8f)continue;
    data.prepare(field,base,crest-base);
    Fit fit(field);
    fit.seeds();
    returnsAlong(fit);
    for(int i=0;i<limit;i++){
      const float cost=fit.score();
      if(cost<.093f||!fit.improve(cost))break;
      best.consider(fit,data,base,wall);
    }
  }
  if(best.wings.empty())return 0;
  const auto train=check(best.wings,data.train,best.wall);
  const auto test=check(best.wings,data.hold,best.wall);
  const auto peak=best.wall+best.wings.front().peak;
  const auto delta=peak-top;
  if(test.cost>min(.598f,probe*.708f)||probe-test.cost<.134f||
     train.cost>min(.573f,before*.711f)||before-train.cost<.162f||
     test.near<.378f||test.covered<.327f)return 0;
  if(delta>1.18f||delta< -4.33f)return 0;
  if(best.wings.front().peak<.68f&&(test.near<.64f||test.cost>.31f))return 0;
  if((std::abs(delta)>2.25f||std::abs(best.wall-wall)>1.22f)&&
     (test.near<.557f||train.near<.614f||train.cost>before*.45f))return 0;
  // Remove tiny false appendages and reject an isolated high return
  // carried by a handful of pixels or belonging to the neighbour.
  for(const auto& a:best.wings){
    int visible=0,clear=0,ridge=0;
    for(const auto& q:data.train){
      const float y=a.height(q);
      if(y<.25f)continue;
      if(std::any_of(best.wings.begin(),best.wings.end(),[&](const Wing& w){
        return &w!=&a&&w.height(q)>y-.011f;
      }))continue;
      visible++;
      if(std::abs(y+best.wall-q.altitude)<.43f){
        clear++;
        ridge+=y>a.peak-.551f;
      }
    }
    if(visible<5||clear<4||clear<visible*.35f||ridge<2)return 0;
  }
  int offset=0;
  out[offset++]=int(std::round(best.wall*10));
  out[offset++]=field.angle;
  for(const auto& w:best.wings){
    out[offset++]=int(std::round(w.pitch*100))*(w.turn?-1:1);
    for(float v:{w.peak,w.a,w.b,w.c})out[offset++]=int(std::round(v*10));
  }
  stats[0]=before;stats[1]=train.cost;
  stats[2]=probe;stats[3]=test.cost;
  stats[4]=data.hold.size();stats[5]=delta;
  return offset;
}
}

extern "C" int roof_returns(
  const float* elevations,const std::uint8_t* usable,int size,int pad,
  const int* plan,int n,float base,float wall,float top,int style,
  int* result,float* stats){
  if(n<3||n>40||top-wall<.77f||style<1||style>2)return 0;
  Sample field;
  field.axes(plan,n);
  if(field.nx<4||field.nz<4||field.nx>72||field.nz>72||field.nx*field.nz>2684)return 0;
  Returns data;
  data.measure(field,elevations,usable,size,pad,base,wall,top);
  return supplement(field,data,wall,top,style,result,stats);
}
