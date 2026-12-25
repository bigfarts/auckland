// Diagnostic of the sampled height format in the Auckland 2024 grids.
// Only the three training groups contribute. Each compatible footprint
// has equal weight in the neighbourhood estimate.
#include "roof-shape.cpp"
extern "C" double evenFraction(const float* dsm,const float* dem,const int* plan,int n,double base){
  Survey h;
  h.plan(plan,n);
  int x0=int(std::floor(h.x0)),z0=int(std::floor(h.z0));
  if(h.area<74||h.area>750||min(x0,z0)<0||max(h.x1,h.z1)>=1200)return -1;
  int measured=0,bad=0,even=0;
  for(int j=z0;j<h.z1;j++)for(int i=x0;i<h.x1;i++){
    if((i+j*3)%5>=3)continue;
    if(!h.inside({i+.5-h.x0,j+.5-h.z0},.61))continue;
    int k=j*1200+i;
    double y=dsm[k],g=dem[k];
    if(!std::isfinite(y+g)||y-g<1.96||y-base<1.25||y-base>15.){
      bad++;
    }else{
      measured++;
      even+=std::lround(y*1000.)%2==0;
    }
  }
  int nSamples=measured+bad;
  return nSamples>=30&&bad<=.04*nSamples?double(even)/measured:-1.;
}
