// Offline colour observations at centres of pixels safely inside a roof.
// Inputs are 10 cm plans (sheet-relative) and a one-texel-collar BGR mosaic.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

using namespace std;

struct Pixel { int r,g,b,y; };

struct Samples {
    int n=0;
    vector<Pixel> image;
    void add(Pixel p) {
        n++;
        if(p.r|p.g|p.b)image.push_back(p);
    }
    void describe(int32_t* q) const {
        int m=image.size();
        q[0]=n; q[1]=m;
        if(!m)return;
        int rgb[4][256]={};
        for(auto p:image) {
            ++rgb[0][p.r]; ++rgb[1][p.g]; ++rgb[2][p.b]; ++rgb[3][p.y];
        }
        auto level=[&](int k,int percentile) {
            int i=0, cumulative=0;
            while(i<255 && ((cumulative+=rgb[k][i])*100<percentile*m))++i;
            return i;
        };
        int r=level(0,50),g=level(1,50),b=level(2,50),y=level(3,50);
        q[2]=r; q[3]=g; q[4]=b; q[5]=level(3,10); q[6]=y; q[7]=level(3,90);
        for(auto p:image) {
            double a=(p.r-p.g)/(p.y+12.)-(r-g)/(y+12.);
            double b0=(p.g-p.b)/(p.y+12.)-(g-b)/(y+12.);
            q[8]+=a*a+b0*b0<.01;
            q[9]+=p.g>p.r*1.105 && p.g>p.b*1.135;
            q[10]+=p.y<35||p.y>249;
        }
    }
};

extern "C" void observations(const uint8_t* photo,int size,const int32_t* plans,int count,int32_t* result) {
    const double step=1200./(size-2);
    for(int row=0;row<count;row++,result+=55) {
        const int n=*plans++;
        const auto path=plans;
        plans+=n;
        int left=12000,top=12000,right=0,bottom=0;
        for(int i=0;i<n;i+=2) {
            left=min(left,path[i]); top=min(top,path[i+1]);
            right=max(right,path[i]); bottom=max(bottom,path[i+1]);
        }
        if(left<0||top<0||right>12000||bottom>12000||
            min(bottom-top,right-left)<34||max(bottom-top,right-left)>1250)continue;
        // The unfiltered inner band tests stability against boundary offsets.
        // A second validation set is never read by the candidate filter.
        array<Samples,5> sets;
        for(int v=int(top*.1/step)+1;v<=int(bottom*.1/step)+1;v++) {
            const double z=(v-.5)*step*10;
            for(int u=int(left*.1/step)+1;u<=int(right*.1/step)+1;u++) {
                const double x=(u-.5)*step*10;
                double d=1e30;
                bool inside=false;
                for(int i=0,j=n-2;i<n;j=i,i+=2) {
                    const double a=path[i],b=path[i+1],dx=path[j]-a,dz=path[j+1]-b;
                    if((b>z)!=(path[j+1]>z)&&x<a+dx*(z-b)/dz)inside=!inside;
                    if(!dx&&!dz)continue;
                    const double t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0.,1.);
                    const double ex=x-a-t*dx,ez=z-b-t*dz;
                    d=min(d,ex*ex+ez*ez);
                }
                if(!inside||d<100)continue;
                const auto c=photo+3*(v*size+u);
                Pixel p{c[2],c[1],c[0],(5*c[2]+11*c[1]+4*c[0]+10)/20};
                const int k=(u+3*v)%7;
                if(k>=5) {
                    if(d>=324)sets[4].add(p);
                    else sets[3].add(p);
                }else {
                    sets[0].add(p);
                    if(d>=324)sets[1].add(p);
                    if(d>=676)sets[2].add(p);
                }
            }
        }
        for(int i=0;i<5;i++)sets[i].describe(result+11*i);
    }
}
