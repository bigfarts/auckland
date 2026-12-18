// Pitched roof end checks against the local NZTM first-return grid.
// Read-only offline arithmetic. All emitted changes are integer decimetres
// evaluated after quantisation using the same envelope as architecture-ridges.
#include <algorithm>
#include <cmath>
#include <vector>
#include <cstdint>
using std::min;
using std::max;
using std::abs;
using std::vector;
namespace {
struct Point { double x,z; };
struct Ridge {
  int index;
  double c,s,start,end,offset,slope,height;
  double across(Point p) const {return p.x*c+p.z*s;}
  double along(Point p) const {return p.z*c-p.x*s;}
  double at(Point p) const {
    double x=across(p),v=abs(along(p)-offset);
    return height-slope*max(v,max(start-x,x-end));
  }
};
struct Measurement {
  Point p;
  double altitude;
  int fold;
};
struct Survey {
  vector<Point> ring;
  vector<Ridge> wings;
  vector<Measurement> samples;
  double floor;
  double x0,z0,x1,z1,area;
  void plan(const int *pts,int n) {
    int xmin=pts[0],zmin=pts[1],xmax=xmin,zmax=zmin;
    for(int i=0;i<n;i++){
      xmin=min(xmin,pts[2*i]); xmax=max(xmax,pts[2*i]);
      zmin=min(zmin,pts[2*i+1]); zmax=max(zmax,pts[2*i+1]);
    }
    x0=xmin*.1;z0=zmin*.1;x1=xmax*.1;z1=zmax*.1;
    area=0;
    for(int i=0;i<n;i++){
      Point p={(pts[i*2]-xmin)*.1,(pts[i*2+1]-zmin)*.1};
      if(i)area+=ring.back().x*p.z-ring.back().z*p.x;
      ring.push_back(p);
    }
    area=-.5*(area+ring.back().x*ring[0].z-ring.back().z*ring[0].x);
  }
  void add(int index,double c,double s,double a,double b,double offset,double slope,double peak) {
    double lo=1e6,hi=-1e6;
    for(Point p:ring){
      double u=p.x*c+p.z*s;
      lo=min(lo,u);hi=max(hi,u);
    }
    wings.push_back({index,c,s,a>lo+.052?a:-1e6,b<hi-.052?b:1e6,offset,slope,peak});
  }
  void read(const int *data,int count,double fall) {
    floor=-fall;
    const double angle=data[0]*3.14159265358979323846/720.;
    const double c=std::cos(angle),s=std::sin(angle);
    for(int k=1;k<count;k+=5){
      if(data[k]>0)add(k,c,s,data[k+2]*.1,data[k+3]*.1,data[k+4]*.1,data[k]*.01,data[k+1]*.1);
      else add(k,-s,c,data[k+2]*.1,data[k+3]*.1,-data[k+4]*.1,-data[k]*.01,data[k+1]*.1);
    }
  }
  // Crossing test with an independent inset from the perimeter. Samples
  // near the outline are often mixtures of the fascia and a tree or yard.
  bool inside(Point p,double inset) const {
    Point a=ring.back();
    bool in=false;
    for(auto b:ring) {
      double dx=b.x-a.x,dz=b.z-a.z, l=dx*dx+dz*dz, x=p.x-a.x,z=p.z-a.z;
      if((a.z>p.z)!=(b.z>p.z)&&x<z*dx/dz)in=!in;
      if(l>1e-8){
        double t=std::clamp((x*dx+z*dz)/l,0.,1.);
        x-=dx*t; z-=dz*t;
        if(x*x+z*z<inset*inset)return false;
      }
      a=b;
    }
    return in;
  }
  void collect(const float *height,const uint8_t *mask,int width,int pad,double origin,double rise) {
    int l=int(std::floor(x0)),r=int(std::ceil(x1)),t=int(std::floor(z0)),b=int(std::ceil(z1));
    if(l< -pad||r>=width-pad||t< -pad||b>=width-pad||l+2>r||r-l>70||b-t>70)return;
    for(int z=t;z<b;z++)for(int x=l;x<r;x++){
      int index=(z+pad)*width+x+pad;
      if(!mask[index])continue;
      double y=height[index]-origin;
      if(y< -1.34||y>rise+1.21||!std::isfinite(y))continue;
      Point p={x+.5-x0,z+.5-z0};
      if(inside(p,.283))samples.push_back({p,y,((x+z*3+102400)%5)});
    }
  }
  double body(Point p,int omit=-1) const {
    double h=floor;
    for(auto& wing:wings)if(wing.index!=omit)h=max(h,wing.at(p));
    return h;
  }
};
double median(vector<double> q) {
  int k=q.size()/2;
  if(!q.size())return -100;
  std::nth_element(q.begin(),q.begin()+k,q.end());
  double m=q[k];
  if(q.size()%2==0)m=.5*(m+*std::max_element(q.begin(),q.begin()+k));
  return m;
}
struct Edge {
  double wall=-1e6,lo=0,hi=0,tangent=0;
};
Edge face(const Survey& model,const Ridge& wing,int side) {
  Point a=model.ring.back();
  Edge result;
  for(auto p:model.ring){
    double u=side*wing.across(a),w=side*wing.across(p),v=wing.along(a)-wing.offset,d=wing.along(p)-wing.offset;
    a=p;
    if((v>0)==(d>0))continue;
    double t=-v/(d-v),wall=u+t*(w-u);
    if(wall>result.wall)result={wall,min(v,d),max(v,d),(w-u)/(d-v)};
  }
  return result;
}
struct Cell {
  double x,v,other,actual,prior;
  int fold;
};
double loss(double a,double b){return min(abs(a-b),1.38);}
struct Fit {
  vector<Cell> patch;
  vector<double> stable;
  double peak,pitch,bias=0;
  double high(const Cell& q,double end) const {
    return max(q.other,peak-pitch*max(abs(q.v),end-q.x));
  }
  double score(double d) const{
    double sum=0;
    for(auto& q:patch)if(q.fold)sum+=loss(high(q,d),q.actual-bias);
    return sum;
  }
};
int diagnose(const Survey& home,const Ridge& w,int side,double* out){
  Edge e=face(home,w,side);
  if(e.wall< -1e3||min(abs(e.lo),abs(e.hi))<.97||abs(e.tangent)>.14)return 0;
  const double old=max(0.,e.wall-(side>0?w.end:-w.start));
  const double span=abs(w.height/w.slope);
  if(w.height<.789||w.slope<.147||w.slope>.887||span<1.83||span>10.4||old>min(8.,span+1.3))return 0;
  // Do not cross the opposite end, lower a ridge or change the slope
  // to make the fit easier. Some planes are only visible for a short
  // distance because a taller wing intersects them.
  const double end=min({span+1.,8.,e.wall-(side>0?w.start:-w.end)-.23});
  if(end<max(1.65,old+.88))return 0;
  Fit fit;
  fit.peak=w.height;fit.pitch=w.slope;
  for(auto& q:home.samples){
    double x=e.wall-side*w.across(q.p),v=w.along(q.p)-w.offset;
    if(x<-.21||x>end+6.||abs(v)>span+1.1)continue;
    double other=home.body(q.p,w.index);
    double opposite=w.height-w.slope*(side>0?w.start-w.across(q.p):w.across(q.p)-w.end);
    if(opposite<max(other,w.height-w.slope*abs(v))-.05)continue;
    double y=w.at(q.p);
    if(x+abs(v)<end-.12&&other<w.height-w.slope*abs(v)-.056)
      fit.patch.push_back({x,v,other,q.altitude,max(other,y),q.fold});
    if(q.fold&&x+abs(v)>old+.08&&x+abs(v)>min(end-.28,old+1.53)&&
       abs(v)<.81*span&&other+.1<y&&abs(y-q.altitude)<.53)
      fit.stable.push_back(q.altitude-y);
  }
  if(fit.patch.size()<10||fit.stable.size()<7)return 0;
  fit.bias=median(fit.stable);
  if(abs(fit.bias)>.264)return 0;
  double lossBefore=fit.score(old),best=lossBefore,chosen=old;
  // Test in whole decimetres of the stored ridge coordinate. We only
  // shorten a crest where the descending hip plane is corroborated;
  // a tall return in the other direction can just as easily be a tree.
  int stop=0;
  for(int k=int(std::floor(10*(e.wall-old)));k>10*(e.wall-end);k--){
    const double d=e.wall-k*.1;
    const double score=fit.score(d);
    if(score<best-1e-6){best=score;chosen=d;stop=k*side;}
  }
  if(chosen<1.63||chosen-old<.88||chosen<span*.325)return 0;
  const double u=stop*.1-side*.12;
  Point crest={u*w.c-w.offset*w.s,u*w.s+w.offset*w.c};
  if(!home.inside(crest,.076))return 0;
  int a=0,b=0,support=0;
  double err1=0,err2=0,eval1=0,eval2=0,peak=0,raw1=0,raw2=0;
  for(auto& q:fit.patch){
    double before=q.prior,after=fit.high(q,chosen);
    if(abs(before-after)<.12)continue;
    double y=q.actual-fit.bias;
    if(q.fold){
      a++;
      err1+=loss(before,y);
      err2+=loss(after,y);
      raw1+=abs(before-q.actual);
      raw2+=abs(after-q.actual);
      if(loss(after,y)<.225)support++;
      peak=max(peak,abs(before-after));
    }else{
      b++;eval1+=loss(before,y);eval2+=loss(after,y);
    }
  }
  // Both raw and centred errors must drop. Fixed holdouts contribute
  // neither to these thresholds nor to the fitted local height offset.
  if(a<4||support<a*.56||err1-err2<.98||err2>err1*.67||raw2>raw1*.86||peak<.34||peak>2.64)return 0;
  int n=0;
  for(double q: {double(stop),old,chosen,span,fit.bias,double(a),double(b),err1,err2,eval1,eval2,peak})
    out[n++]=q;
  return n;
}
}
extern "C" int roof_shape(const float* grid,const uint8_t* mask,int width,int pad,const int* row,int n,
                          double wall,double rise,const int* shape,int count,double drop,double* result) {
  if(count<6||count>21||(count-1)%5||n<4||n>36)return 0;
  Survey home;
  home.plan(row,n);
  if(home.area<50||home.area>684)return 0;
  home.read(shape,count,drop);
  home.collect(grid,mask,width,pad,wall,rise);
  if(home.samples.size()<.48*home.area)return 0;
  int num=0;
  for(auto& wing:home.wings)for(int side:{-1,1}){
    double* output=result+num*14;
    if(diagnose(home,wing,side,output+2)){
      output[0]=wing.index;
      output[1]=side;
      num++;
    }
  }
  return num;
}
