// One local correction at a time on an already surveyed house. Preserve
// every existing plane outside the measured end of one crest.
#include "roof-shape.cpp"

namespace {
struct End {
  int index=0,stop=0;
  double improvement=0;
};
End endpoint(const Survey& house,const Ridge& w,int side){
  Edge faceEdge=face(house,w,side);
  if(faceEdge.wall< -1e3||min(abs(faceEdge.lo),abs(faceEdge.hi))<.97||
     abs(faceEdge.tangent)>.14)return {};
  const double wall=faceEdge.wall,span=w.height/w.slope;
  const double old=max(0.,wall-(side>0?w.end:-w.start));
  const double extent=min({span+1.,8.,wall-(side>0?w.start:-w.end)-.23});
  if(w.height<.789||w.slope<.147||w.slope>.887||span<1.83||span>10.4||
     old>min(8.,span+1.3)||extent<1.65)return {};
  Fit fit;
  fit.peak=w.height;
  fit.pitch=w.slope;
  for(const auto& q:house.samples){
    if(q.fold==4)continue;
    double x=wall-side*w.across(q.p),v=w.along(q.p)-w.offset;
    if(x<-.21||x>extent+6.||abs(v)>span+1.1)continue;
    double other=house.body(q.p,w.index);
    double opposite=w.height-w.slope*(side>0?w.start-w.across(q.p):w.across(q.p)-w.end);
    if(opposite<max(other,w.height-w.slope*abs(v))-.05)continue;
    double y=w.at(q.p);
    if(x+abs(v)<extent+.06&&other<w.height-w.slope*abs(v)-.05)
      fit.patch.push_back({x,v,other,q.altitude,max(other,y),q.fold});
    if(q.fold<3&&x+abs(v)>old+.08&&x+abs(v)>min(extent-.28,old+1.53)&&
       abs(v)<.81*span&&other+.1<y&&abs(y-q.altitude)<.53)
      fit.stable.push_back(q.altitude-y);
  }
  if(fit.stable.size()<7)return {};
  fit.bias=median(fit.stable);
  if(abs(fit.bias)>.264)return {};
  auto score=[&](double d){
    double sum=0;
    for(const auto& c:fit.patch)if(c.fold<3)sum+=loss(fit.high(c,d),c.actual-fit.bias);
    return sum;
  };
  double best=score(old),d=old;
  int stop=0;
  // Scan both directions, including the case where a visible end was
  // incorrectly inferred to be a hip. Score only the training cells.
  for(int k=int(std::lround(10*wall));k>10*(wall-extent);k--){
    const double x=wall-k*.1;
    double s=score(x);
    if(s<best-1e-6){best=s;d=x;stop=k*side;}
  }
  if(abs(d-old)<.88||max(d,old)<max(1.63,span*.325))return {};
  Point crest={(stop*.1-side*.12)*w.c-w.offset*w.s,(stop*.1-side*.12)*w.s+w.offset*w.c};
  if(!house.inside(crest,.076))return {};
  struct Group{
    int n=0,good=0,favoured=0;
    double a=0,b=0,old=0,now=0,peak=0;
    void add(double from,double to,double y,double shift){
      n++;
      old+=abs(from-y);now+=abs(to-y);
      a+=loss(from,y-shift);b+=loss(to,y-shift);
      good+=loss(to,y-shift)<.225;
      favoured+=abs(to-y)<abs(from-y);
      peak=max(peak,abs(to-from));
    }
  };
  Group train,guard;
  for(const auto& c:fit.patch){
    const double a=c.prior,b=fit.high(c,d);
    if(abs(a-b)<.12)continue;
    (c.fold<3?train:guard).add(a,b,c.actual,fit.bias);
  }
  if(train.n<4||train.good<train.n*.56||train.a-train.b<.98||train.b>train.a*.67||
     train.now>train.old*.86||train.peak<.34||train.peak>2.64)return {};
  if(guard.n<2||guard.b>guard.a-.056*guard.n||guard.b>.44*guard.n||
     guard.now>guard.old*.81||guard.favoured<guard.n*.6)return {};
  if(d<old&&(train.n<6||train.good<train.n*.72||train.now>train.old*.67||
             guard.good<guard.n*.6))return {};
  return {w.index+2+(side>0),stop,train.a-train.b};
}
}

extern "C" int survey_end(const float* grid,int width,int height,int ox,int oz,const int* ring,int n,
                          double wall,const int* shape,int count,double drop,int* result,double* stats){
  if(count<6||count>21||(count-1)%5||n<4||n>36)return 0;
  Survey home;
  home.plan(ring,n);
  if(home.area<50||home.area>684)return 0;
  home.read(shape,count,drop);
  int l=int(std::floor(home.x0)),r=int(std::ceil(home.x1));
  int t=int(std::floor(home.z0)),b=int(std::ceil(home.z1));
  if(l+ox<0||t+oz<0||r+ox>width||b+oz>height||r-l>70||b-t>70)return 0;
  for(int z=t;z<b;z++)for(int x=l;x<r;x++){
    double y=grid[(z+oz)*width+x+ox];
    if(y< -999.||!std::isfinite(y))return 0;
    Point p={x+.5-home.x0,z+.5-home.z0};
    if(home.inside(p,.49))home.samples.push_back({p,y-wall,((x+3*z)%5+5)%5});
  }
  if(home.samples.size()<home.area*.48)return 0;
  End best;
  for(const auto& w:home.wings)for(int sign:{-1,1}){
    End trial=endpoint(home,w,sign);
    if(trial.index&&trial.improvement>best.improvement)best=trial;
  }
  if(!best.index)return 0;
  result[0]=best.index;result[1]=best.stop;
  vector<int> data(shape,shape+count);
  data[best.index]=best.stop;
  if((best.index-3)%5==0?data[best.index]>=data[best.index+1]:data[best.index]<=data[best.index-1])return 0;
  Survey change;
  change.ring=home.ring;
  change.read(data.data(),count,drop);
  for(const auto& q:home.samples){
    double a=home.body(q.p),b=change.body(q.p);
    double x=abs(a-q.altitude),y=abs(b-q.altitude);
    double* out=stats+6*(q.fold<3?0:q.fold==3?1:2);
    out[0]++;out[1]+=abs(a-b)>.02;out[2]+=x;out[3]+=y;
    if(abs(a-b)>.02){out[4]+=x;out[5]+=y;}
  }
  return stats[2]-stats[3]>.5&&stats[8]-stats[9]>.05;
}
