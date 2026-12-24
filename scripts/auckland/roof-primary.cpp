// Supplement the first-pass LINZ fit with primary ridges supported across
// both halves of the actual dwelling. Reuse the survey and clipping axes.
#include "architecture-roofs.cpp"
#include <limits>
namespace {
struct Point {
  Observation pos;
  float before;
  int group;
  int pixel;
};

struct Shape {
  float base=0,peak=0,drop=0;
  int angle=0;
  vector<Wing> wings;

  // The shader and opening planner both use these same quantized planes.
  float elevation(const Observation& q)const{
    float h=-drop;
    for(const auto& w:wings)h=max(h,w.height(q));
    return h+base;
  }
  void quantize(const Sample& s,int wall,int n,const vector<Wing>& list){
    base=wall*.1f;
    drop=clamp(base-2.38f*n-.186f,0.f,clamp(.178f+(base-2.78f*n)*.24f,.15f,.416f));
    angle=s.angle;
    wings=list;
    peak=0;
    auto dm=[](float v){return .1f*std::round(10*v);};
    for(auto& w:wings){
      w.a=dm(w.a);w.b=dm(w.b);w.c=dm(w.c);w.peak=dm(w.peak-drop);
      w.pitch=std::round(w.pitch*100)*.01f;
      peak=max(peak,w.peak+base);
    }
  }
  int save(int* p)const{
    p[0]=std::lround(base*10);p[1]=std::lround(peak*10);p[2]=angle;
    int j=3;
    for(auto w:wings){
      p[j++]=std::lround(w.pitch*(w.turn?-100:100));
      for(float f:{w.peak,w.a,w.b,w.c})p[j++]=std::lround(f*10);
    }
    return j;
  }
};

// Form families of opposed slopes. A pair of distant neighbouring roofs,
// a chimney and a lone patch of canopy should not look like two sides of
// the same ridge, even if they happen to vote for the same height.
void opposing(Fit& fit){
  struct Proposal{float score; Wing w;};
  vector<Proposal> seeds;
  for(auto box:fit.s.boxes){
    const bool turn=box.turn;
    for(int ip=18;ip<=88;ip+=5){
      const float s=ip*.01f;
      constexpr int bins=480;
      constexpr float q=5.f;
      int peaks[2][bins]={};
      for(const auto& point:fit.s.points){
        float v=point.b(turn)-box.mid();
        for(int k=0;k<2;k++){
          int y=std::lround(q*(point.altitude+(k?-s:s)*v))+bins/2;
          if(y<1||y+1>=bins)continue;
          peaks[k][y-1]++;peaks[k][y]+=2;peaks[k][y+1]++;
        }
      }
      int best[2][2]={};
      for(int k=0;k<2;k++){
        for(int j=0;j<2;j++){
          for(int i=0;i<bins;i++){
            if((!j||std::abs(best[k][0]-i)>2)&&peaks[k][i]>peaks[k][best[k][j]])best[k][j]=i;
          }
        }
      }
      for(int i:best[0])for(int j:best[1]){
        if(peaks[0][i]<12||peaks[1][j]<12)continue;
        float peak=(i+j-bins)*.5f/q,mid=(i-j)*.5f/(q*s)+box.mid();
        if(peak<.76f||peak>fit.s.rise+.33f||mid<box.left+1.56f||mid>box.right-1.56f)continue;
        float a=box.b,b=box.a,mass[2]={};
        for(const auto& point:fit.s.points){
          float v=point.b(turn)-mid,u=point.a(turn);
          if(std::abs(v)<.25f)continue;
          float err=std::abs(peak-s*std::abs(v)-point.altitude);
          if(err>.26f)continue;
          if(std::abs(v)<1.9f){a=min(a,u);b=max(b,u);}
          mass[v>0]+=1-err*2;
        }
        if(b-a<2||min(mass[0],mass[1])<3.85f)continue;
        a=a-box.a<1.69f?box.a:a-.24f;
        b=box.b-b<1.69f?box.b:b+.24f;
        seeds.push_back({mass[0]+mass[1]+min(mass[0],mass[1]),{turn,a,b,mid,peak,s}});
      }
    }
  }
  std::sort(seeds.begin(),seeds.end(),[](auto a,auto b){return a.score>b.score;});
  vector<Wing> added;
  for(auto p:seeds){
    auto w=p.w;
    bool similar=false;
    for(auto q:added)if(q.turn==w.turn&&std::abs(q.c-w.c)<.48f&&std::abs(q.peak-w.peak)<.37f)similar=true;
    if(similar)continue;
    fit.options.push_back(w);
    added.push_back(w);
    if(added.size()>=5)break;
  }
}

struct Evidence {
  int n=0,inside=0;
  float prior=0,current=0,loss=0,before=0;
  void add(float observed,float from,float to){
    float a=std::abs(from-observed),b=std::abs(to-observed);
    n++;inside+=b<.32f;
    prior+=a;current+=b;
    loss+=min(b,1.f);
    before+=min(a,1.f);
  }
};
struct RoofTest{
  Sample s;
  vector<Point> obs;
  int levels=0;
  float oldWall=0,oldPeak=0,oldBase=0;
  bool measured=false,native=false;
  const double* planes=nullptr;
  int nplanes=0;
  Shape original;
  float co=0,si=0;
  void add(float x,float z,float h){
    float dx=x-s.x0,dz=z-s.z0;
    if(!s.interior(dx,dz,.49f))return;
    if(!std::isfinite(h)||h< -999.f)return;
    const int px=int(std::floor(x)),pz=int(std::floor(z));
    if(px<s.left||pz<s.top||px>=s.left+s.nx||pz>=s.top+s.nz)return;
    int index=(pz-s.top)*s.nx+px-s.left;
    float before=0;
    if(measured){
      before=original.elevation({dx*co+dz*si,dz*co-dx*si,0});
    }else{
      double a=1;
      for(int i=0;i<3*nplanes;i+=3)a=min(a,planes[i]*x+planes[i+1]*z+planes[i+2]);
      before=oldBase+clamp(oldPeak-oldBase,.24f,6.85f)*clamp(float(a),0.f,1.f);
    }
    int group=((px+3*pz)%5+5)%5;
    obs.push_back({{dx*s.c+dz*s.s,dz*s.c-dx*s.s,h},before,group,index});
  }
  // Resolve systematic offsets introduced by fitting both sides of a
  // valley together. Every proposal is on the actual packed pitch grid.
  void settle(Shape& shape){
    auto objective=[&](){
      float sum=0;
      for(const auto& q:s.points){
        const float delta=shape.elevation(q)-shape.base+shape.drop-q.altitude;
        sum+=delta*delta/(.068f+delta*delta);
      }
      return sum;
    };
    float lowest=objective();
    for(int i:{3,1,1}){
      for(auto& wing:shape.wings){
        auto& box=s.boxes[wing.turn];
        auto test=[&](float& field,float step,float low,float high){
          float old=field,keep=field;
          for(float dir:{-1.f,1.f}){
            field=old+dir*step;
            if(field<low||field>high)continue;
            float value=objective();
            if(value<lowest-.0001f){lowest=value;keep=field;}
          }
          field=keep;
        };
        test(wing.c,i*.1f,box.left+.75f,box.right-.75f);
        test(wing.peak,i*.1f,.71f,6.f);
        test(wing.pitch,i*.01f,.106f,.89f);
        test(wing.a,i*.2f,box.a-.05f,wing.b-1.6f);
        test(wing.b,i*.2f,wing.a+1.6f,box.b+.05f);
        test(wing.peak,.1f,.71f,6.f);
      }
    }
    shape.peak=0;
    for(const auto& a:shape.wings)shape.peak=max(shape.peak,shape.base+a.peak);
  }
  int fit(int* result,float* stats,Shape* solution=nullptr){
    vector<float> levelsY;
    float loss=0;
    int count=0;
    for(auto& q:obs){
      if(q.group>2)continue;
      count++;
      float h=q.pos.altitude;
      loss+=min(std::abs(h-q.before),1.f);
      if(h>1.39f&&h<=oldPeak+.961f)levelsY.push_back(h);
    }
    if(count<32||levelsY.size()<count*.63||loss<(measured?.221f:.205f)*count)return 0;
    std::sort(levelsY.begin(),levelsY.end());
    size_t m=levelsY.size();
    float top=levelsY[m*88/100],bottom=levelsY[m*11/100];
    if(top-bottom<.77f)return 0;
    int floorWall=int(std::ceil(23.8f*levels));
    int wall=clamp(int(std::lround(oldWall*10)),floorWall,132);
    // Start at the observed eave. The extra mesh drop continues sloping
    // faces to the gutter below the 1 m survey's low quantile.
    wall=clamp(int(std::lround(bottom*10)),max(floorWall,wall-9),wall+9);
    float base=wall*.1f;
    float drop=clamp(base-2.38f*levels-.186f,0.f,clamp(.178f+(base-2.78f*levels)*.24f,.15f,.416f));
    float floor=base-drop;
    if(top-floor<.76f)return 0;
    s.rise=clamp(top-floor+.425f,.7f,5.58f);
    s.raw.assign(s.nx*s.nz,NODATA);
    vector<int> bins(s.raw.size());
    for(const auto& q:obs){
      if(q.group>2)continue;
      auto pt=q.pos;
      pt.altitude-=floor;
      if(pt.altitude< -1.08f||pt.altitude>s.rise+.99f)continue;
      pt.altitude=max(pt.altitude,0.f);
      s.points.push_back(pt);
      auto& value=s.raw[q.pixel];
      if(!bins[q.pixel])value=0;
      value+=(pt.altitude-value)/(++bins[q.pixel]);
    }
    if(s.points.size()<.56*count||s.points.size()<29)return 0;
    if(s.points.size()>355){
      vector<Observation> subset;
      for(int i=0;i<355;i++)subset.push_back(s.points[(2*i+1)*s.points.size()/710]);
      s.points.swap(subset);
    }
    Fit fit(s);
    fit.seeds();
    opposing(fit);
    Shape answer;
    float lowest=99;
    for(int k=0;k<2;k++){
      if(!fit.improve(fit.score()))break;
      Shape shape;shape.quantize(s,wall,levels,fit.wings);
      Evidence e;
      for(auto& q:obs)if(q.group<=2)e.add(q.pos.altitude,q.before,shape.elevation(q.pos));
      float current=e.loss/e.n+k*.028f;
      if(current<lowest){answer=shape;lowest=current;}
    }
    if(answer.wings.empty())return 0;
    settle(answer);
    if(solution)*solution=answer;
    return evaluate(answer,result,stats);
  }
  // Optimise the actual quantised profile, preserving the peak as the
  // eave moves. A global base translation also moves the fitted planes.
  // Most houses only need the top or pitch changed by a few units.
  void adjust(Shape& m){
    const float old=oldWall;
    const int floor=24*levels;
    auto objective=[&](){
      float loss=0;
      for(const auto& q:obs)if(q.group<3){
        float d=std::abs(m.elevation(q.pos)-q.pos.altitude);
        loss+=min(d,1.f)+.088f*d*d/(d*d+.046f);
      }
      return loss+.001f*obs.size()*std::abs(m.base-old);
    };
    float best=objective();
    auto trial=[&](float& field,float step,float left,float right){
      float start=field,result=field;
      for(int side:{1,-1}){
        field=start+step*side;
        if(field<left||field>right)continue;
        float loss=objective();
        if(loss<best-.0001f){best=loss;result=field;}
      }
      field=result;
    };
    auto moveWall=[&](bool preserve,int step){
      int start=std::lround(m.base*10),chosen=start;
      auto set=[&](int wall){
        float base=wall*.1f;
        if(preserve)for(auto& w:m.wings)w.peak+=m.base-base;
        m.base=base;
        m.drop=clamp(base-2.38f*levels-.186f,0.f,clamp(.178f+(base-2.78f*levels)*.24f,.15f,.416f));
      };
      for(int side:{1,-1}){
        int wall=start+side*step;
        if(wall<floor||std::abs(wall-std::lround(oldWall*10))>7)continue;
        set(wall);
        float loss=objective();
        if(loss<best-.0001f){chosen=wall;best=loss;}
      }
      set(chosen);
    };
    for(int i:{3,2,1,1}){
      moveWall(false,i);
      moveWall(true,i);
      for(auto& w:m.wings){
        const auto& box=s.boxes[w.turn];
        trial(w.peak,.1f*i,.695f,5.61f);
        trial(w.pitch,i==1?.01f:.02f*i,.159f,.91f);
        trial(w.c,.1f*i,box.left+1.f,box.right-1.f);
        trial(w.a,.3f*i,box.a-.05f,w.b-1.9f);
        trial(w.b,.3f*i,w.a+1.9f,box.b+.05f);
        trial(w.peak,.1f,.695f,5.61f);
        // Pitch and crest height are correlated. Joint moves preserve
        // elevation on an outer course while changing the ridge.
        float rise=w.peak,slope=w.pitch,keep=0;
        for(int side:{1,-1}){
          w.peak=rise+side*.1f;
          w.pitch=slope+side*.04f;
          if(w.peak<.695f||w.pitch<.159f||w.pitch>.91f)continue;
          float loss=objective();
          if(loss<best-.0001f){keep=side;best=loss;}
        }
        w.peak=rise+keep*.1f;
        w.pitch=slope+keep*.04f;
        trial(w.pitch,.01f,.159f,.91f);
      }
      moveWall(true,i);
    }
    // A ridge can hide the entire low wall. Return to the surveyed wall
    // when that produces the identical visible heights on all samples.
    moveWall(true,std::abs(int(std::lround(10*(old-m.base)))));
    m.peak=0;
    for(const auto& w:m.wings)m.peak=max(m.peak,m.base+w.peak);
  }
  // A quantised shift of the crest should not introduce an arbitrary
  // bevel on a gable. Restore the original end unless the changed cells
  // support that particular move with all other planes fixed.
  bool ends(Shape& m)const{
    for(size_t i=0;i<m.wings.size();i++)for(bool start:{true,false}){
      auto& w=m.wings[i];
      const auto& prev=original.wings[i];
      float& field=start?w.a:w.b;
      const float before=start?prev.a:prev.b,after=field;
      if(std::abs(before-after)<.01f)continue;
      Evidence train,guard;
      for(const auto& q:obs){
        if(q.group==4)continue;
        float high=m.elevation(q.pos);
        field=before;
        float prior=m.elevation(q.pos);
        field=after;
        if(std::abs(high-prior)>.045f)
          (q.group<3?train:guard).add(q.pos.altitude,prior,high);
      }
      if(train.n<3||train.before-train.loss<.045f*train.n)field=before;
      else if(guard.n&&guard.loss>guard.before+.025f*guard.n)return false;
      if(w.b-w.a<1.899f)return false;
    }
    return true;
  }
  // Re-score the perimeter and the high part separately. Lower returns
  // can sit under an overhang, while an elevated crown can cross the ridge.
  bool supported(const Shape& answer,float* stats)const{
    Evidence outer,crest;
    int improved=0,observed=0;
    for(const auto& q:obs){
      if(q.group==4)continue;
      float y=answer.elevation(q.pos),h=q.pos.altitude;
      float dx=q.pos.u*s.c-q.pos.v*s.s,dz=q.pos.u*s.s+q.pos.v*s.c;
      if(!s.interior(dx,dz,1.46f))outer.add(h,q.before,y);
      if(y>answer.peak-.47f)crest.add(h,q.before,y);
      improved+=std::abs(h-y)+.05f<std::abs(h-q.before);
      observed++;
    }
    int t=38;
    for(const auto& e:{outer,crest}){
      if(e.n<4||e.loss>e.before+.015f*e.n)return false;
      stats[t++]=e.n;stats[t++]=e.prior;stats[t++]=e.current;
    }
    return improved>=.55f*observed;
  }
  int refine(int* result,float* stats){
    Shape answer;
    if(measured){
      if(original.angle!=s.angle)return 0;
      float prior=0;
      int count=0;
      for(const auto& q:obs)if(q.group<3){
        prior+=min(std::abs(q.before-q.pos.altitude),1.f);
        count++;
      }
      // No possible solution can pass the 9.1 cm reduction check below
      // this bound. Very large residuals suggest a changed building.
      if(count<32||prior<.091f*count||prior>.67f*count)return 0;
      answer=original;
    }else{
      if(!fit(result,stats,&answer))return 0;
    }
    adjust(answer);
    if(measured&&!ends(answer))return 0;
    if(!supported(answer,stats))return 0;
    return evaluate(answer,result,stats);
  }
  int evaluate(const Shape& answer,int* result,float* stats){
    Evidence train,guard,held;
    for(auto& q:obs){
      float y=answer.elevation(q.pos);
      (q.group<3?train:q.group==3?guard:held).add(q.pos.altitude,q.before,y);
    }
    int w=0;
    for(const auto& e:{train,guard,held}){
      stats[w++]=e.n;stats[w++]=e.inside;stats[w++]=e.prior;stats[w++]=e.current;
      stats[w++]=e.before;stats[w++]=e.loss;
    }
    // Each sufficiently supported ridge needs witnesses on both sides,
    // lying on its own competing planes and extending along the slope.
    for(auto a:answer.wings){
      int count[2]={},crest=0;
      float near=1e3f,far=-1e3f,extent[2]={};
      for(auto& q:obs){
        if(q.group==4)continue;
        auto pt=q.pos;
        float h=a.height(pt);
        float dx=pt.a(a.turn),dz=pt.b(a.turn)-a.c;
        if(h<.115f||std::abs((h+answer.base)-pt.altitude)>.277f||
           answer.elevation(pt)>answer.base+h+.005f||std::abs(dz)+.05f<max(a.a-dx,dx-a.b))continue;
        if(std::abs(dz)<.91f)crest++;
        near=min(near,dx);far=max(far,dx);
        if(std::abs(dz)>.26f){
          count[dz>0]++;
          extent[dz>0]=max(extent[dz>0],std::abs(dz));
        }
      }
      stats[w++]=count[0];stats[w++]=count[1];stats[w++]=crest;
      stats[w++]=far-near;stats[w++]=min(extent[0],extent[1]);
    }
    return answer.save(result);
  }
};
}
extern "C" int primary_roof(
  const float* source,int width,int height,int offx,int offz,
  const int* polygon,int vertices,float base,int wall,int peak,int n,float oldBase,
  const int* pitch,int npitch,float drop,const double* planes,int nplanes,
  int* result,float* stats,int refine){
  if(npitch>21)return 0;
  RoofTest site;
  site.levels=n;
  site.oldWall=wall*.1f;site.oldPeak=peak*.1f;site.oldBase=oldBase;
  site.planes=planes;site.nplanes=nplanes;
  auto& s=site.s;
  s.axes(polygon,vertices);
  if(s.nx>48||s.nz>48||s.nx<5||s.nz<5||s.nx*s.nz>1670)return 0;
  if(npitch>=6){
    auto& f=site.original;
    f.base=site.oldWall;f.drop=drop;
    f.angle=pitch[0];
    site.co=std::cos(ANGLE*f.angle);site.si=std::sin(ANGLE*f.angle);
    for(int k=1;k+4<npitch;k+=5){
      f.wings.push_back({pitch[k]<0,pitch[k+2]*.1f,pitch[k+3]*.1f,pitch[k+4]*.1f,pitch[k+1]*.1f,std::abs(pitch[k])*.01f});
    }
    site.measured=true;
  }
  site.native=width==0;
  if(site.native){
    for(int k=0;k<height;k++){
      auto p=source+3*k;
      site.add(p[0],p[1],p[2]-base);
    }
  }else{
    if(s.left+offx<0||s.top+offz<0||s.left+offx+s.nx>width||s.top+offz+s.nz>height)return 0;
    for(int z=s.top;z<s.top+s.nz;z++)for(int x=s.left;x<s.left+s.nx;x++){
      float y=source[(offz+z)*width+x+offx];
      if(refine&&(!std::isfinite(y)||y< -999.f))return 0;
      site.add(x+.5f,z+.5f,y-base);
    }
  }
  return refine?site.refine(result,stats):site.fit(result,stats);
}
