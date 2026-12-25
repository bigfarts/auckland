// Quantized hipped and gabled wings inferred from projecting walls and
// the 1 m surface. Reuse the exact signed-axis and ridge-end conventions.
#include "roof-shape.cpp"
#include <array>
#include <numeric>
namespace {
using std::clamp;
constexpr double step=3.14159265358979323846/720;
struct Axis {
  double c,s;
  Point project(Point q)const{return {q.x*c+q.z*s,q.z*c-q.x*s};}
  Point restore(Point q)const{return {q.x*c-q.z*s,q.z*c+q.x*s};}
};
struct Rectangle {
  double l,r,t,b;
  double area() const{return (r-l)*(b-t);}
};
int direction(const Survey& h){
  double c=0,s=0;
  Point prev=h.ring.back();
  for(auto p:h.ring){
    double x=p.x-prev.x,z=p.z-prev.z,d=x*x+z*z;
    prev=p;
    if(d<1.)continue;
    double a=std::atan2(z,x)*4;
    c+=d*std::cos(a);s+=d*std::sin(a);
  }
  return int(std::round(std::atan2(s,c)*.25/step));
}
// Collect shared wall stations. Gaps narrower than 28 cm cannot determine
// an independent pitch on a metre surface and stay in the hard outline.
vector<double> stations(vector<double> a){
  std::sort(a.begin(),a.end());
  vector<double> r;
  for(unsigned i=0;i<a.size();){
    unsigned j=i+1;
    while(j<a.size()&&a[j]-a[i]<.28)j++;
    r.push_back(std::accumulate(a.begin()+i,a.begin()+j,0.)/(j-i));
    i=j;
  }
  return r;
}
vector<Rectangle> spans(const Survey& h,Axis e){
  vector<double> x,z;
  auto last=e.project(h.ring.back());
  double tilted=0,total=0;
  for(auto p:h.ring){
    auto t=e.project(p);
    double l=abs(t.x-last.x),w=abs(t.z-last.z);
    if(min(l,w)>.22)tilted+=min(l,w);
    total+=max(l,w);
    last=t;
    x.push_back(t.x);z.push_back(t.z);
  }
  if(tilted>total*.033)return {};
  x=stations(x);z=stations(z);
  const int nx=int(x.size())-1,nz=int(z.size())-1;
  if(nx<1||nz<1||nx>22||nz>22)return {};
  // Maximal rectangles in an irregular grid whose edges follow the
  // returns. An interior wall or a courtyard cannot be bridged here.
  int mask[24]={};
  for(int j=0;j<nz;j++)for(int i=0;i<nx;i++){
    Point q=e.restore({(x[i]+x[i+1])*.5,(z[j]+z[j+1])*.5});
    if(h.inside(q,0.))mask[j]|=1<<i;
  }
  vector<Rectangle> result;
  for(int a=0;a<nz;a++){
    int row=mask[a];
    for(int b=a;b<nz&&row;b++){
      row&=mask[b];
      if(z[b+1]-z[a]<3.68)continue;
      for(int i=0;i<nx;){
        if(!(row&(1<<i))){i++;continue;}
        int l=i;
        do{i++;}while(i<nx&&(row&(1<<i)));
        int bits=(1<<i)-(1<<l);
        if((a&&(mask[a-1]&bits)==bits)||((mask[b+1]&bits)==bits))continue;
        Rectangle r{x[l],x[i],z[a],z[b+1]};
        if(r.r-r.l>=3.68&&r.area()>=26)result.push_back(r);
      }
    }
  }
  std::sort(result.begin(),result.end(),[](auto a,auto b){
    if(a.area()!=b.area())return a.area()>b.area();
    if(a.l!=b.l)return a.l<b.l;
    if(a.t!=b.t)return a.t<b.t;
    return a.r<b.r;
  });
  if(result.size()>10)result.resize(10);
  return result;
}
struct Pixel{
  double x,z,y,prior;
  bool rim;
  int group;
  // On a highest-return grid the measured surface can be on the
  // uphill side of a cell. A centre-sampled survey has zero radius.
  double radius=0.;
};
struct Bay{
  bool turn;
  double a,b,c,half;
  bool start=false,end=false;
  double depth(const Pixel& p)const{
    double x=turn?p.z:p.x,z=turn?p.x:p.z;
    double d=half-abs(z-c);
    if(!start)d=min(d,x-a);
    if(!end)d=min(d,b-x);
    return d;
  }
};
// A gable can end only on a supported outer face. Interior ends of a
// secondary ridge descend into the adjacent pitch.
bool exposed(const Survey& h,Axis axis,const Bay& b,int side){
  for(double k:{-.48,0.,.48}){
    double v=b.c+k*b.half,u=side<0?b.a:b.b;
    auto at=[&](double d){
      return axis.restore(b.turn?Point{v,u+d*side}:Point{u+d*side,v});
    };
    if(h.inside(at(.37),0.)||!h.inside(at(-.65),0.))return false;
  }
  // Do not extend an end over the garden cut of a second return.
  for(auto p:h.ring){
    auto q=axis.project(p);
    double v=b.turn?q.x:q.z,u=b.turn?q.z:q.x;
    if(abs(v-b.c)<b.half+.1&&side*(u-(side<0?b.a:b.b))>.49)return false;
  }
  return true;
}
struct Candidate{
  int slope,peak,a,b,c;
  double value(const Pixel& p)const{
    double u=slope<0?p.z:p.x,v=slope<0?p.x:p.z;
    double d=max(abs(v-c*.1),max(a*.1-u,u-b*.1));
    return peak*.1-abs(slope)*.01*max(0.,d-p.radius);
  }
};
struct Trial{
  int rank;
  Bay wing;
  vector<double> d;
};
struct Profile {
  vector<Candidate> rows;
  double floor,score=1e6;
  double value(const Pixel& p,int skip=-1)const{
    double y=floor;
    for(int i=0;i<int(rows.size());i++)if(i!=skip)y=max(y,rows[i].value(p));
    return y;
  }
};
struct FitSet{
  vector<Pixel> train,test,held;
  vector<Trial> pool;
  double floor;
  // The common pitch and eave use robust regression on depth to
  // the closest edge of the winning wing. A low return at one edge
  // cannot pull all other ridges down.
  double evaluate(const vector<double>& depths,double& slope,double& eave)const{
    slope=.37;eave=-.16;
    for(int it=0;it<3;it++){
      double u=0,v=0,x=0,y=0,w=0;
      for(int k=0;k<int(train.size());k++){
        double d=depths[k];if(d<.05)continue;
        double a=train[k].y;
        double r=it?1./max(.134,abs(a-d*slope-eave)):1.;
        x+=d*r;y+=a*r;w+=r;
        u+=d*d*r;v+=d*a*r;
      }
      double det=u*w-x*x;
      if(det<.014*w*w||w<1)return 1e6;
      slope=clamp((v*w-x*y)/det,.165,.66);
      eave=clamp((y-slope*x)/w,-.57,.287);
    }
    double sum=0;
    for(int k=0;k<int(train.size());k++)
      sum+=min(1.,abs(train[k].y-max(floor,eave+slope*depths[k])));
    return sum/train.size();
  }
  Profile select(int n)const{
    Profile result;result.floor=floor;
    vector<int> used;
    vector<double> d(train.size(),-10.),next(d);
    double loss=1e6;
    for(int pass=0;pass<n;pass++){
      int best=-1;
      double score=loss,s=0,e=0;
      for(int k=0;k<int(pool.size());k++){
        const auto& b=pool[k];
        bool duplicate=false;
        for(int j:used)if(pool[j].rank==b.rank)duplicate=true;
        if(duplicate)continue;
        for(int j=0;j<int(d.size());j++)next[j]=max(d[j],b.d[j]);
        double slope,eave;
        double cost=evaluate(next,slope,eave);
        if(cost<score-1e-6){score=cost;best=k;s=slope;e=eave;}
      }
      if(best<0||score>loss-.006)break;
      used.push_back(best);loss=score;
      for(int j=0;j<int(d.size());j++)d[j]=max(d[j],pool[best].d[j]);
      result.rows.clear();
      int slope=std::lround(s*100);
      for(int k:used){
        auto b=pool[k].wing;
        int peak=std::lround((b.half*s+e)*10);
        double span=(peak*.1-e)/s;
        double left=b.start?-60.:b.a+span;
        double right=b.end?60.:b.b-span;
        if(left>right)left=right=(left+right)*.5;
        result.rows.push_back({b.turn?-slope:slope,peak,int(std::lround(left*10)),
                               int(std::lround(right*10)),int(std::lround(b.c*10))});
      }
      result.score=loss;
    }
    return result;
  }
  void prune(Profile& q)const{
    // Collapse superfluous intersections before any acceptance check.
    // A short unsupported interior facet does not justify an extra wing.
    while(q.rows.size()>1){
      int cut=-1;
      double least=1e6;
      for(int i=0;i<int(q.rows.size());i++){
        int count=0;
        double gain=0;
        for(auto p:train){
          double old=q.value(p,i),now=max(old,q.rows[i].value(p));
          if(now>old+.092)count++;
          gain+=abs(p.y-old)-abs(p.y-now);
        }
        if((count<5||gain<.31)&&gain<least){least=gain;cut=i;}
      }
      if(cut<0)return;
      q.rows.erase(q.rows.begin()+cut);
    }
  }
  void refine(Profile& q)const{
    // All coordinates below are the exact decimetres stored by the
    // application. Bound movement at each station and keep a common
    // pitch so a dormer cannot become an independent tall tower.
    vector<double> other(train.size());
    auto penalty=[&](const Candidate& a){
      double total=0;
      for(unsigned i=0;i<train.size();i++){
        double err=abs(train[i].y-max(other[i],a.value(train[i])));
        total+=min(err,1.);
      }
      return total;
    };
    for(int pass=0;pass<2;pass++)for(int k=0;k<int(q.rows.size());k++){
      for(unsigned i=0;i<train.size();i++)other[i]=q.value(train[i],k);
      auto& a=q.rows[k];
      auto step=[&](int& field,int radius,double cost){
        int base=field,best=base;
        double least=penalty(a);
        for(int j=-radius;j<=radius;j++)if(j){
          field=base+j;
          if(a.b<a.a||a.peak<4)continue;
          double err=penalty(a)+cost*abs(j);
          if(err<least-1e-6){least=err;best=field;}
        }
        field=best;
      };
      step(a.peak,pass?1:3,.041);
      step(a.c,pass?1:3,.05);
      if(a.a> -600)step(a.a,pass?2:4,.046);
      if(a.b<600)step(a.b,pass?2:4,.046);
    }
  }
};
struct Stats {
  int n=0,better=0,good=0,outer=0;
  double old=0,err=0,major=0,outprior=0,outnow=0,change=0;
  void add(const Pixel& p,double y){
    double a=abs(p.y-p.prior),b=abs(p.y-y);
    n++;old+=a;err+=b;
    if(a>b+.04)better++;
    if(b<.235)good++;
    if(p.rim){outer++;outprior+=a;outnow+=b;}
    major=max(major,b);change=max(change,abs(y-p.prior));
  }
  bool pass(bool fit)const{
    if(!n||err>n*(fit?.134:.158)||err>old*(fit?.66:.74)||old-err<n*(fit?.058:.048))return false;
    if(better<n*(fit?.43:.37)||good<n*(fit?.855:.805)||major>1.27)return false;
    if(outer>=7&&outnow>outprior+.005*outer)return false;
    return true;
  }
  void save(double* q)const{q[0]=n;q[1]=change;q[2]=old;q[3]=err;q[4]=good;q[5]=major;}
};
Stats report(const vector<Pixel>& samples,const Profile& model){
  Stats s;
  for(auto p:samples)s.add(p,model.value(p));
  return s;
}
bool supported(const FitSet& data,const Profile& model){
  for(int i=0;i<int(model.rows.size());i++){
    int left=0,right=0,close=0,on=0;
    Stats train,test;
    auto& wing=model.rows[i];
    for(auto cells:{&data.train,&data.test})for(auto p:*cells){
      double y=wing.value(p);
      if(y<model.value(p,i)+.092)continue;
      auto& scores=cells==&data.train?train:test;
      scores.add(p,y);
      double side=(wing.slope<0?p.x:p.z)-wing.c*.1;
      if(abs(y-p.y)<.24){
        close+=abs(wing.peak*.1-y)<.39;
        left+=side<-.38;right+=side>.38;
        on++;
      }
    }
    if(train.n<4||test.n<1||left<2||right<2||!close||on<(train.n+test.n)*.765)return false;
    if(train.old+test.old+.06*(train.n+test.n)<train.err+test.err)return false;
  }
  return true;
}
}
extern "C" int compound(const float* dsm,const int* plan,int n,double datum,int wall,int peak,
    int levels,const int* old,int size,double drop,const double* planes,int facets,
    int* result,double* stats){
  Survey h;
  h.plan(plan,n);
  if(h.area<72||h.area>495||h.x1-h.x0>45||h.z1-h.z0>45)return -1;
  if(size)h.read(old,size,drop);
  const double floor=-clamp(wall*.1-2.38*levels-.186,0.,clamp(.178+(wall*.1-2.78*levels)*.24,.15,.416));
  int angle=direction(h);
  Axis axis{std::cos(angle*step),std::sin(angle*step)};
  FitSet data;data.floor=floor;
  int x0=int(std::floor(h.x0)),z0=int(std::floor(h.z0));
  if(min(x0,z0)<0||max(h.x1,h.z1)>1200.)return -1;
  double miss=0;
  for(int j=z0;j<h.z1;j++)for(int i=x0;i<h.x1;i++){
    double y=dsm[j*1200+i];
    if(!std::isfinite(y)||y< -980.)return -2;
    Point q{i+.5-h.x0,j+.5-h.z0};
    if(!h.inside(q,.58))continue;
    int group=(i+3*j)%5;
    y-=datum+wall*.1;
    if(group<4&&(y< -1.31||y>(peak-wall)*.1+1.84))return -3;
    double prior=0;
    if(size)prior=h.body(q);
    else{
      double t=1.;
      for(int k=0;k<facets;k++){
        const auto* f=planes+3*k;
        t=min(t,f[0]*(i+.5)+f[1]*(j+.5)+f[2]);
      }
      prior=max(0.,t)*clamp((peak-wall)*.1,.24,6.85);
    }
    if(group<3)miss+=abs(prior-y);
    auto local=axis.project(q);
    bool rim=!h.inside(q,1.86);
    auto& dest=group<3?data.train:group==3?data.test:data.held;
    dest.push_back({local.x,local.z,y,prior,rim,group});
  }
  if(data.train.size()<33||data.test.size()<10||data.held.size()<9)return -4;
  if(miss<data.train.size()*.126)return -5;
  auto boxes=spans(h,axis);
  for(int j=0;j<int(boxes.size());j++){
    auto r=boxes[j];
    for(int turn=0;turn<2;turn++){
      if(turn){std::swap(r.l,r.t);std::swap(r.r,r.b);}
      double w=r.b-r.t;
      if(w>15.9||r.r-r.l<w-.16)continue;
      Bay line{bool(turn),r.l,r.r,(r.t+r.b)*.5,w*.5};
      int left=exposed(h,axis,line,-1),right=exposed(h,axis,line,1);
      for(int start=0;start<=left;start++)for(int end=0;end<=right;end++){
        line.start=start;line.end=end;
        Trial candidate{j,line,{}};
        for(const auto& p:data.train)candidate.d.push_back(line.depth(p));
        data.pool.push_back(candidate);
      }
    }
  }
  if(data.pool.empty())return -6;
  auto model=data.select(4);
  if(model.rows.empty()||model.score>.194)return -7;
  for(const auto& a:model.rows)if(a.peak<4)return -8;
  data.refine(model);
  data.prune(model);
  auto train=report(data.train,model),test=report(data.test,model);
  if(!train.pass(true))return -9;
  if(!test.pass(false))return -10;
  if(!supported(data,model))return -11;
  const auto held=report(data.held,model);
  train.save(stats);test.save(stats+6);held.save(stats+12);
  result[0]=wall;result[1]=peak;result[2]=angle;
  int j=3;
  for(auto a:model.rows){
    for(int v:{a.slope,a.peak,a.a,a.b,a.c})result[j++]=v;
  }
  return j;
}
