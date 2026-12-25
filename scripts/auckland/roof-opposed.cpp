// Paired planar slopes measured on the interior surface of one footprint.
// Plane votes depend on heights and horizontal stations, independent of
// the original (sometimes contaminated) upper quantile.
#include "roof-connected.cpp"

namespace {
struct Offset {
  double y;
  int count;
};
struct Proposal {
  Candidate wing;
  double support;
  double centre;
};

double quantile(vector<double> a,double f){
  auto i=a.begin()+int(f*(a.size()-1));
  std::nth_element(a.begin(),i,a.end());
  return *i;
}

// Retain separate intercept peaks. Using opposite slopes of equal
// magnitude puts the ridge at their intersection in the wall frame.
vector<Offset> offsets(const vector<Pixel>& samples,bool turn,double m,double origin){
  constexpr int n=640;
  int count[n]={};
  for(const auto& p:samples){
    int k=std::lround(10*(p.y-m*((turn?p.x:p.z)-origin)))+n/2;
    if(k>0&&k<n-1)count[k]++;
  }
  vector<Offset> high;
  for(int i=1;i<n-1;i++){
    if(!count[i]||count[i]<count[i-1]||count[i]<=count[i+1])continue;
    int s=count[i-1]+count[i]+count[i+1];
    if(s<4)continue;
    const double y=(i-n/2+(count[i+1]-count[i-1])/double(s))*.1;
    high.push_back({y-m*origin,s});
  }
  std::stable_sort(high.begin(),high.end(),[](Offset a,Offset b){return a.count>b.count;});
  if(high.size()>5)high.resize(5);
  return high;
}

// Quantization, thresholds for switching a hip into a gable, and the
// negative axis convention are shared by both drawing paths.
struct PlaneFit{
  vector<Pixel> train;
  double lo[2],hi[2];
  int base,lower,upper;
  double ceiling;
  static double error(double gap){
    const double d=abs(gap);
    // Keep very high returns from pulling a roof up into a tree or a
    // wire. Errors around the eaves still affect the adjustment.
    return min(.85,d)*.89+.11*min(.24,2*d);
  }
  double cost(const Profile& model)const{
    double sum=0.;
    for(auto p:train)sum+=error(p.y-model.value(p));
    return sum;
  }
  int edge(bool turn,int u,bool begin)const{
    if(begin&&.1*u<=lo[turn]+.052)return -1000;
    if(!begin&&.1*u>=hi[turn]-.052)return 1000;
    return u;
  }
  vector<Proposal> collect()const{
    vector<Proposal> scores;
    vector<double> centres;
    for(bool turn:{false,true}){
      const double origin=.5*(lo[!turn]+hi[!turn]);
      for(int slope=10;slope<=73;slope+=3){
        const double m=.01*slope;
        auto rising=offsets(train,turn,m,origin),falling=offsets(train,turn,-m,origin);
        for(Offset a:rising)for(Offset b:falling){
          const double y=.5*(a.y+b.y),centre=.5*(b.y-a.y)/m;
          if(y<=.1*lower+.2||y>ceiling||centre<lo[!turn]+.88||centre>hi[!turn]-.88)continue;
          int L=0,R=0;
          double supported=0.;
          centres.clear();
          for(const Pixel& p:train){
            double u=turn?p.z:p.x,v=(turn?p.x:p.z)-centre;
            double d=abs(y-m*abs(v)-p.y);
            if(d>.17)continue;
            if(v<-.32)L++;
            if(v>.32)R++;
            centres.push_back(u);
            supported+=1.-d*3.1;
          }
          if(min(L,R)<3||L+R<9)continue;
          const double strength=supported*.68+min(L,R)*.64;
          int peak=std::lround(10*y),station=std::lround(10*centre);
          scores.push_back({{turn?-slope:slope,peak,-1000,1000,station},strength,
                            quantile(centres,.5)});
        }
      }
    }
    std::stable_sort(scores.begin(),scores.end(),[](Proposal a,Proposal b){return a.support>b.support;});
    vector<Proposal> kept;
    for(auto& q:scores){
      bool taken=false;
      auto a=q.wing;
      for(auto& r:kept){
        auto b=r.wing;
        if(abs(a.c-b.c)<7&&abs(a.peak-b.peak)<4&&abs(a.slope-b.slope)<11){
          taken=true;
          break;
        }
      }
      if(!taken)kept.push_back(q);
      if(kept.size()>=22)break;
    }
    return kept;
  }
  // With the ridge and transverse intercepts fixed, its two hips can
  // be located independently. Start at a supported station inside the
  // run. Beyond that station each sample depends on only one end.
  Candidate place(const Profile& model,const Proposal& q)const{
    Candidate w=q.wing;
    bool turn=w.slope<0;
    int mid=std::lround(10*q.centre);
    for(bool left:{true,false}){
      int winner=left?-1000:1000;
      double loss=1e10;
      for(int u=mid;left?u>lo[turn]*10-8:u<hi[turn]*10+8;u+=left?-6:6){
        Candidate a=w;
        (left?a.a:a.b)=edge(turn,u,left);
        double e=0.;
        for(const Pixel& p:train){
          if(((turn?p.z:p.x)*10<mid)!=left)continue;
          e+=error(p.y-max(model.value(p),a.value(p)));
        }
        if(e<loss-1.e-7){
          loss=e;
          winner=left?a.a:a.b;
        }
      }
      (left?w.a:w.b)=winner;
    }
    return w;
  }
  void adjust(Profile& m)const{
    for(int gap:{4,2,1,1}){
      for(int k=0;k<int(m.rows.size());k++){
        auto& w=m.rows[k];
        vector<double> rest;
        for(const auto& p:train)rest.push_back(m.value(p,k));
        double best=cost(m);
        auto change=[&](int da,int db,int dc,int dh,int dm){
          Candidate bestRow=w;
          const bool turn=w.slope<0;
          for(int s:{1,-1}){
            Candidate row{w.slope+(turn?-s:s)*dm,w.peak+s*dh,w.a+s*da,w.b+s*db,w.c+s*dc};
            if(row.peak*.1>ceiling||row.peak<=lower+2||row.a>row.b||
               abs(row.slope)<8||abs(row.slope)>76||(turn!=(row.slope<0)))continue;
            row.a=edge(turn,row.a,true);
            row.b=edge(turn,row.b,false);
            double loss=0.;
            for(int i=0;i<int(train.size());i++)
              loss+=error(train[i].y-max(rest[i],row.value(train[i])));
            if(loss<best-.002){
              best=loss;
              bestRow=row;
            }
          }
          w=bestRow;
        };
        if(w.a> -1000)change(2*gap,0,0,0,0);
        if(w.b<1000)change(0,2*gap,0,0,0);
        change(0,0,gap,0,0);
        change(0,0,0,gap,gap*2);
        change(0,0,0,gap,0);
        change(0,0,0,0,gap);
        change(0,0,0,1,3);
        change(0,0,1,0,0);
        change(0,0,0,0,1);
        if(gap==1){
          if(w.a> -1000)change(1,0,0,0,0);
          if(w.b<1000)change(0,1,0,0,0);
        }
      }
      double best=cost(m);
      int choice=std::lround(m.floor*10);
      for(int w=lower;w<=upper;w++){
        m.floor=.1*w;
        double loss=cost(m);
        if(loss<best-.01){best=loss;choice=w;}
      }
      m.floor=.1*choice;
    }
  }
  Profile solve()const{
    auto votes=collect();
    Profile current;
    current.floor=.1*base;
    double loss=cost(current);
    for(int i=0;i<4;i++){
      Candidate winner{};
      double best=loss;
      for(auto& q:votes){
        bool tried=false;
        for(auto& r:current.rows){
          if((r.slope<0)==(q.wing.slope<0)&&abs(r.c-q.wing.c)<12){tried=true;break;}
        }
        if(tried)continue;
        Candidate a=place(current,q);
        current.rows.push_back(a);
        auto d=cost(current);
        current.rows.pop_back();
        if(d<best){best=d;winner=a;}
      }
      if(best+max(.49,train.size()*.0043)>loss)break;
      current.rows.push_back(winner);
      adjust(current);
      loss=cost(current);
    }
    return current;
  }
};
} // namespace

extern "C" int opposed(const float* dsm,const float* dem,const int* plan,int n,double datum,
  int wall,int peak,int levels,int kind,double plate,const int* old,int size,double drop,
  const double* planes,int facets,int* result,double* stats,double radius){
  Survey h;
  SurveyFit fit{};
  int status=readGrid(h,fit,dsm,dem,plan,n,datum,wall,peak,levels,kind,plate,old,size,drop,planes,facets,radius);
  if(status)return status;
  const int angle=direction(h);
  Axis axis{std::cos(angle*step),std::sin(angle*step)};

  PlaneFit mode;
  mode.lo[0]=mode.lo[1]=1e5;
  mode.hi[0]=mode.hi[1]=-1e5;
  for(auto p:h.ring){
    Point local=axis.project(p);
    mode.lo[0]=min(mode.lo[0],local.x);mode.lo[1]=min(mode.lo[1],local.z);
    mode.hi[0]=max(mode.hi[0],local.x);mode.hi[1]=max(mode.hi[1],local.z);
  }
  vector<double> heights;
  for(auto p:fit.data.train){
    p.y+=wall*.1;
    heights.push_back(p.y);
    mode.train.push_back(p);
  }
  mode.ceiling=min(peak*.1+1.1,quantile(heights,.946)+.68);
  mode.lower=max(23*levels,wall-8);
  mode.upper=wall+3;
  mode.base=clamp(int(std::round(10*(quantile(heights,.08)-.21))),mode.lower,mode.upper);
  Profile model=mode.solve();
  if(model.rows.empty())return -7;
  for(auto& row:model.rows){
    row.peak-=wall;
    if(abs(row.slope)<12)return -9;
  }
  model.floor-=wall*.1;
  fit.adjust(model);
  return checkRoof(fit,model,angle,radius,result,stats);
}
