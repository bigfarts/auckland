// Sample the actual plan, never a circular or rectangular proxy. Cross
// sections of the 2024 surface and terrain are used as corroboration.
// Their metre cells cannot establish sub-metre wall coordinates.
#include <algorithm>
#include <cmath>
#include <vector>

namespace {
struct P { double x,z; };
using Ring=std::vector<P>;
bool inside(const Ring& p, double x, double z){
  bool in=false;
  for(size_t i=0,j=p.size()-1;i<p.size();j=i++){
    const P a=p[i], b=p[j];
    if((a.z>z)!=(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x) in=!in;
  }
  return in;
}
int at(std::vector<float>& v,double q){
  if(v.empty())return -9999;
  size_t k=std::min(v.size()-1,size_t(q*v.size()));
  std::nth_element(v.begin(),v.begin()+k,v.end());
  return int(std::round(100*v[k]));
}
}

// Input rings are closed implicitly. First ring clockwise in x/z. The
// remaining rings are holes regardless of their orientation.
extern "C" int outline_measure(const float* dsm,const float* dem,int w,int h,int x0,int z0,
    const int* input,int n,int* out){
  int pos=0;
  for(int row=0;row<n;row++){
    int* stats=out+row*14;
    std::fill(stats,stats+14,0);
    stats[9]=stats[10]=stats[11]=stats[12]=stats[13]=-9999;
    const int count=input[pos++];
    std::vector<Ring> rings(count);
    int left=1000000,top=left,right=-left,bottom=-top;
    for(auto& ring:rings){
      int len=input[pos++];
      for(int j=0;j<len;j++){
        int x=input[pos++],z=input[pos++];
        left=std::min(left,x);right=std::max(right,x);
        top=std::min(top,z);bottom=std::max(bottom,z);
        ring.push_back({x*.1+x0,z*.1+z0});
      }
    }
    if(rings.empty()||rings[0].size()<3)continue;
    auto in=[&](double x,double z){
      if(!inside(rings[0],x,z))return false;
      for(size_t i=1;i<rings.size();i++)if(inside(rings[i],x,z))return false;
      return true;
    };
    auto cell=[&](int x,int z){
      if(!dsm||x<0||x>=w||z<0||z>=h)return -1;
      const int k=x+z*w;
      return dsm[k]>-100&&dem[k]>-100&&dsm[k]<1100&&dem[k]<1100?k:-1;
    };
    std::vector<float> surface,relative,ground,steps;
    if(!dsm)continue;
    // Scan-line fill uses the even/odd rule, excluding inner courts.
    std::vector<double> crossings;
    for(int z=int(std::floor(top*.1))+z0;z<std::ceil(bottom*.1)+z0;z++){
      double sample=z+.5;
      crossings.clear();
      for(const auto& ring:rings){
        for(size_t i=0,j=ring.size()-1;i<ring.size();j=i++){
          auto a=ring[i],b=ring[j];
          if((a.z>sample)!=(b.z>sample))crossings.push_back(a.x+(sample-a.z)*(b.x-a.x)/(b.z-a.z));
        }
      }
      std::sort(crossings.begin(),crossings.end());
      for(size_t i=0;i+1<crossings.size();i+=2){
        for(int x=int(std::ceil(crossings[i]-.5));x+.5<crossings[i+1];x++){
          stats[0]++;
          int k=cell(x,z);
          if(k<0)continue;
          stats[1]++;
          float height=dsm[k]-dem[k];
          if(height>=1.6)stats[2]++;
          if(height>=2.25)stats[3]++;
          surface.push_back(dsm[k]);relative.push_back(height);ground.push_back(dem[k]);
        }
      }
    }
    // Only independent reading pairs across a survey edge count. Omit
    // pairs crossing a courtyard or a narrow return of the same plan.
    const auto& p=rings[0];
    for(size_t i=0;i<p.size();i++){
      auto a=p[i],b=p[(i+1)%p.size()];
      double u=b.x-a.x,v=b.z-a.z,len=std::hypot(u,v);
      if(len<1.7)continue;
      u/=len;v/=len;
      int probes=std::max(1,int(std::round((len-1.0)/1.25)));
      for(int j=0;j<probes;j++){
        const double along=.5+(len-1)*(j+.5)/probes;
        double x=a.x+u*along,z=a.z+v*along;
        auto sample=[&](double offset){
          return cell(int(std::floor(x-v*offset)),int(std::floor(z+u*offset)));
        };
        if(!in(x+v*1.3,z-u*1.3)||in(x-v*1.3,z+u*1.3))continue;
        stats[4]++;
        int l=sample(-1.3),r=sample(1.3);
        if(l<0||r<0)continue;
        stats[5]++;
        double leftH=dsm[l]-dem[l],rightH=dsm[r]-dem[r];
        if(leftH>=1.6&&rightH<1.3&&dsm[l]-dsm[r]>=1.1){
          stats[6]++;
          double best=0,location=0;
          int prev=-1;
          for(int q=-13;q<=13;q++){
            int k=sample(.1*q);
            if(k<0)break;
            if(k!=prev&&prev>=0){
              double jump=dsm[prev]-dsm[k];
              if(jump>best){
                best=jump;
                const double x1=prev%w+.5,x2=k%w+.5,z1=prev/w+.5,z2=k/w+.5;
                location=(z1+z2-2*z)*.5*u-(x1+x2-2*x)*.5*v;
              }
            }
            prev=k;
          }
          if(best>.83)steps.push_back(float(location));
        }
        if(leftH<1.3)stats[7]++;
        if(rightH>=1.6)stats[8]++;
      }
    }
    stats[9]=at(surface,.95);stats[10]=at(relative,.5);
    stats[11]=at(ground,.5);stats[12]=at(steps,.5);
    stats[13]=at(surface,.50);
  }
  return pos;
}
