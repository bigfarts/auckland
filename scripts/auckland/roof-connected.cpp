// Independent intersecting roof pitches using bounded source heights,
// metric wall spans, and an opposing side check on each added wing.
#include "roof-compound.cpp"
namespace {
struct SurveyFit {
  FitSet data;
  int wall, peak, levels;
  bool locked,drops;
  double floor(int w) const {
    double h=w*.1;
    double drop=!drops?0.:clamp(h-2.38*levels-.186,0.,clamp(.178+(h-2.78*levels)*.24,.15,.416));
    return .1*(w-wall)-drop;
  }
  // A broad hip and a shallow porch often meet beneath a higher ridge.
  // Model the upper envelope while holding all other slopes fixed.
  double loss(const Profile& q) const{
    double sum=0;
    for(auto p:data.train)sum+=min(1.,abs(p.y-q.value(p)));
    return sum/data.train.size()+.009*q.rows.size();
  }
  int eave(Profile& q)const{
    // Unless the perimeter warrants moving the archived eave, retain it.
    int choice=wall;
    q.floor=floor(wall);
    double best=1e6;
    int radius=locked?0:8;
    for(int w=wall-radius;w<=wall+radius;w++){
      if(w!=wall&&(w<levels*24||w>levels*34+7))continue;
      q.floor=floor(w);
      double delta=loss(q)+.00145*abs(w-wall);
      if(delta<best){choice=w;best=delta;}
    }
    q.floor=floor(choice);
    return choice;
  }
  void adjust(Profile& q)const{
    vector<double> rest(data.train.size());
    for(int step:{4,2,1,1}){
      eave(q);
      for(int i=0;i<int(q.rows.size());i++){
        auto& w=q.rows[i];
        for(int t=0;t<int(rest.size());t++)rest[t]=q.value(data.train[t],i);
        auto error=[&](){
          double sum=0;
          for(int t=0;t<int(rest.size());t++){
            auto p=data.train[t];
            sum+=min(.91,abs(p.y-max(rest[t],w.value(p))));
          }
          return sum;
        };
        double best=error();
        auto move=[&](int& a,int delta,int& b,int second){
          int sign=0,base=a,base2=b;
          for(int d:{1,-1}){
            a=base+delta*d;
            if(second)b=base2+second*d;
            if(abs(w.slope)<12||abs(w.slope)>73||w.peak<2||wall+w.peak>peak+11||w.a>w.b)continue;
            const double value=error();
            if(value<best-.011){sign=d;best=value;}
          }
          a=base+delta*sign;
          if(second)b=base2+second*sign;
        };
        const int turn=w.slope<0?-1:1;
        move(w.c,step,w.c,0);
        move(w.peak,step,w.slope,turn*step*3);
        move(w.peak,step,w.peak,0);
        move(w.slope,turn*step,w.slope,0);
        if(w.a> -600)move(w.a,step*2,w.a,0);
        if(w.b<600)move(w.b,step*2,w.b,0);
        move(w.c,1,w.c,0);
        move(w.peak,1,w.slope,turn*2);
      }
    }
    eave(q);
    data.prune(q);
  }
  // Treat each measured face as a floor for the complete roof and an
  // upper bound on any one contributing wing. A low quantile of its
  // intercepts estimates the ridge without using the taller neighbour.
  Profile envelope()const{
    vector<Candidate> choices;
    for(auto& trial:data.pool){
      auto b=trial.wing;
      vector<double> intercept;
      intercept.reserve(data.train.size());
      for(int slope:{14,21,29,37,46,56,67}){
        intercept.clear();
        for(int k=0;k<int(trial.d.size());k++){
          double d=trial.d[k];
          if(d>.19)intercept.push_back(data.train[k].y-.01*slope*d);
        }
        if(intercept.size()<7)continue;
        auto rank=intercept.begin()+intercept.size()/5;
        std::nth_element(intercept.begin(),rank,intercept.end());
        double rise=.01*slope*b.half;
        double low=*rank;
        if(low< -1.45||low>1.14)continue;
        int height=std::lround(10*(rise+low));
        if(height<2||height+wall>peak+13)continue;
        double reach=min(b.half,.5*(b.b-b.a));
        choices.push_back({b.turn?-slope:slope,height,
          b.start?-600:int(std::lround(10*(b.a+reach))),
          b.end?600:int(std::lround(10*(b.b-reach))),int(std::lround(10*b.c))});
      }
    }
    Profile q;
    q.floor=floor(wall);
    vector<double> levels(data.train.size());
    for(int pass=0;pass<4;pass++){
      int pick=-1;
      for(int k=0;k<int(levels.size());k++)levels[k]=q.value(data.train[k]);
      double best=.014*levels.size()+.16;
      for(int i=0;i<int(choices.size());i++){
        auto r=choices[i];
        bool repeat=false;
        for(auto w:q.rows)if((r.slope<0)==(w.slope<0)&&abs(r.c-w.c)<14)repeat=true;
        if(repeat)continue;
        double gain=0;
        int count=0;
        for(int k=0;k<int(levels.size());k++){
          auto p=data.train[k];
          double h=r.value(p);
          if(h<=levels[k])continue;
          gain+=min(1.25,abs(p.y-levels[k]))-min(1.25,abs(p.y-h));
          count+=h>levels[k]+.125;
        }
        if(count>=6&&gain>best){best=gain;pick=i;}
      }
      if(pick<0)break;
      q.rows.push_back(choices[pick]);
    }
    return q;
  }
};

bool accept(const Stats& row,bool guard,bool upper){
  int n=row.n;
  if(n<(guard?10:34))return false;
  if(upper){
    // Here the starting pitch is often quite close, but the profile
    // needs to agree with a local maximum instead of the cell centre.
    if(row.err>n*(guard?.174:.139)||row.err>row.old*(guard?.86:.82))return false;
    if(row.old-row.err<n*(guard?.032:.039)||row.better<n*(guard?.245:.26))return false;
  }else{
    if(row.err>n*(guard?.184:.159)||row.err>row.old*(guard?.76:.69))return false;
    if(row.old-row.err<n*(guard?.061:.081)||row.better<n*(guard?.27:.34))return false;
  }
  if(row.good<n*(guard?.725:.778)||row.major>1.65)return false;
  return row.outer<6||row.outnow<=row.outprior+.014*row.outer;
}

// Both searches use the same samples and check the quantised roof before
// writing a candidate. The fifth fold remains sealed for evaluation.
int readGrid(Survey& h,SurveyFit& fit,
  const float* dsm,const float* dem,const int* plan,int n,double datum,
  int wall,int peak,int levels,int kind,double plate,const int* old,int size,double drop,
  const double* planes,int facets,double radius){
  h.plan(plan,n);
  if(h.area<79||h.area>722||h.x1-h.x0>53||h.z1-h.z0>53)return -1;
  if(size)h.read(old,size,drop);
  int angle=direction(h);
  Axis axis{std::cos(angle*step),std::sin(angle*step)};
  fit.wall=wall;fit.peak=peak;fit.levels=levels;
  fit.locked=levels==3||kind==3;
  fit.drops=kind==1||kind==2;
  auto& data=fit.data;
  data.floor=fit.floor(wall);
  int x0=int(std::floor(h.x0)),z0=int(std::floor(h.z0));
  if(min(x0,z0)<0||max(h.x1,h.z1)>1200.)return -1;
  double miss=0;
  int bad=0,rim=0,edge=0;
  for(int j=z0;j<h.z1;j++)for(int i=x0;i<h.x1;i++){
    int group=(i+3*j)%5;
    Point q{i+.5-h.x0,j+.5-h.z0};
    if(!h.inside(q,.58))continue;
    double y=dsm[j*1200+i],ground=dem[j*1200+i];
    if(!std::isfinite(y+ground)||min(y,ground)<-900)return -2;
    if(group==4){
      data.held.push_back({});
      continue;
    }
    bool outer=!h.inside(q,1.86);
    bad+=y-ground<1.93;
    if(outer){edge++;rim+=y-ground<1.91;}
    y-=datum+wall*.1;
    double prior=0;
    if(size){
      prior=h.body(q);
      if(radius)for(const auto& w:h.wings)
        prior=max(prior,min(w.height,w.at(q)+radius*w.slope));
    }
    else{
      prior=-1e6;
      for(int a=0;a<(radius?12:1);a++){
        double x=i+.5+radius*std::cos(a*step*120);
        double z=j+.5+radius*std::sin(a*step*120);
        double t=1.;
        for(int k=0;k<facets;k++){
          auto f=planes+3*k;
          t=min(t,f[0]*x+f[1]*z+f[2]);
        }
        prior=max(prior,plate-wall*.1+clamp(t,0.,1.)*clamp(peak*.1-plate,.24,6.85));
      }
    }
    if(group<3)miss+=min(1.,abs(prior-y));
    auto local=axis.project(q);
    auto& dest=group<3?data.train:data.test;
    dest.push_back({local.x,local.z,y,prior,outer,group,radius});
  }
  if(bad>int(data.train.size()*.019)||rim>edge*.027)return -3;
  if(data.train.size()<34||data.test.size()<10||data.held.size()<10)return -4;
  if(miss<data.train.size()*(radius?.098:.18))return -5;
  // Bound runtime on very large level changes best treated as a step.
  int outside=0;
  for(auto p:data.train)outside+=p.y< -1.08||p.y>(peak-wall)*.1+1.05;
  if(outside>data.train.size()*.048)return -6;
  return 0;
}
int checkRoof(SurveyFit& fit,Profile& model,int angle,double radius,int* result,double* stats){
  auto& data=fit.data;
  const int wall=fit.wall,peak=fit.peak;
  if(model.rows.empty())return -8;
  int updated=fit.eave(model),height=0;
  for(auto& row:model.rows){
    if(row.peak<4+updated-wall||abs(row.slope)>73)return -9;
    height=max(height,row.peak);
  }
  if(abs(height+wall-peak)>12)return -9;
  const auto train=report(data.train,model),test=report(data.test,model);
  if(!accept(train,false,radius>0))return -10;
  if(!accept(test,true,radius>0))return -11;
  if(!supported(data,model))return -12;
  train.save(stats);test.save(stats+6);
  // Never use or report the final fold before the registration is frozen.
  stats[12]=data.held.size();
  result[0]=updated;result[1]=height+wall;result[2]=angle;
  int j=3;
  for(auto row:model.rows)
    for(int v:{row.slope,row.peak+wall-updated,row.a,row.b,row.c})result[j++]=v;
  return j;
}
}
extern "C" int connected(const float* dsm,const float* dem,const int* plan,int n,double datum,
  int wall,int peak,int levels,int kind,double plate,const int* old,int size,double drop,
  const double* planes,int facets,int* result,double* stats,double radius){
  Survey h;
  SurveyFit fit{};
  int status=readGrid(h,fit,dsm,dem,plan,n,datum,wall,peak,levels,kind,plate,old,size,drop,planes,facets,radius);
  if(status)return status;
  const int angle=direction(h);
  Axis axis{std::cos(angle*step),std::sin(angle*step)};
  auto& data=fit.data;
  auto boxes=spans(h,axis);
  for(int j=0;j<int(boxes.size());j++){
    auto r=boxes[j];
    for(int turn=0;turn<2;turn++){
      if(turn){std::swap(r.l,r.t);std::swap(r.r,r.b);}
      double w=r.b-r.t;
      if(w>21.1||w<2.63||r.r-r.l<w*.75)continue;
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
  if(data.pool.empty())return -7;
  Profile model=fit.envelope();
  if(!model.rows.empty())fit.adjust(model);
  Profile common=data.select(4);
  if(!common.rows.empty()&&common.score<.315){
    fit.adjust(common);
    if(model.rows.empty()||fit.loss(common)<fit.loss(model))model=common;
  }
  // Also refine the archived solution directly if its axes already
  // agree within 1.5 degrees. Score it with the same measurement model.
  if(radius&&size>=6&&size<=21&&size%5==1&&abs(angle-old[0])<=6){
    Profile tested;
    tested.floor=data.floor;
    for(int k=1;k+4<size;k+=5)
      tested.rows.push_back({old[k],old[k+1],old[k+2],old[k+3],old[k+4]});
    if(!tested.rows.empty()){
      fit.adjust(tested);
      if(model.rows.empty()||fit.loss(tested)<fit.loss(model))model=tested;
    }
  }
  return checkRoof(fit,model,angle,radius,result,stats);
}
