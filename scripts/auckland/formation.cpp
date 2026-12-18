// Road and footpath cross sections in NZTM. The centre line profiles
// are solved on unsplit ways so adjacent 1.2 km sheets share a grade.
// Input heights are bare earth in 1/32 m. Output is a signed adjustment
// in 1/128 m at the vertices of the actual pedestrian mesh.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <limits>
#include <unordered_map>
#include <vector>
using namespace std;

namespace {
struct Pos {
    double x,z;
    Pos operator+(Pos p) const {return {x+p.x,z+p.z};}
    Pos operator-(Pos p) const {return {x-p.x,z-p.z};}
    Pos operator*(double v) const {return {x*v,z*v};}
    double dot(Pos q) const {return x*q.x+z*q.z;}
    double length() const {return sqrt(dot(*this));}
    Pos norm() const {return *this*(1./max(length(),.000001));}
    Pos left() const {return {z,-x};}
    int64_t key() const {return llround(x*20)*8388608LL+llround(z*20);}
};
struct Sample {
    Pos p;
    float dx,dz,level,grade,fall,radius;
    int16_t kind,flags;
};
struct Patch {
    vector<int16_t> heights,base;
    vector<Sample> samples;
};
struct Way {
    int kind,width,flags;
    vector<Pos> p;
    bool road() const {return kind<=9||kind==16;}
};
struct End {
    int id,index;
    int delta() const {return index?-1:1;}
};
unordered_map<int,Patch> pages;
vector<Way> roads;
unordered_map<int64_t,vector<End>> ends;
// Level and overlap of the two possible bridge connections on an OSM way.
struct Seat {double level,run;};
unordered_map<int64_t,Seat> seats;
const int gridSide=601;
inline int page(int x,int z){return x*65536+z;}
inline int sheet(double x){return int(floor(x/1200));}
inline double smooth(double v){
    v=clamp(v,0.,1.);
    return v*v*(3-2*v);
}
inline double mix(double a,double b,double t){return a+t*(b-a);}
double dem(Pos p){
    int i=sheet(p.x),j=sheet(p.z);
    const auto rec=pages.find(page(i,j));
    if(rec==pages.end())return -2.2;
    const double x=(p.x-i*1200)*.25,z=(p.z-j*1200)*.25;
    const int a=clamp(int(x),0,299),b=clamp(int(z),0,299);
    const auto h=rec->second.heights.data()+b*301+a;
    return mix(mix(h[0],h[1],x-a),mix(h[301],h[302],x-a),z-b)/32;
}
struct Knot {
    Pos p,t;
    double dist,raw,fall,fit,grade;
};
double lateral(Pos p,Pos v,double half,double &fall){
    const double core=dem(p);
    const double step=max(.854,half*.521);
    const double a=dem(p-v*step),b=dem(p+v*step);
    fall=(b-a)/(2*step);
    // A tree pit or a retaining bank affects one wheel track, rarely both.
    const double mid=clamp(core,min(a,b),max(a,b));
    return core+clamp(mid-core,-.213,.213)*.46;
}
void extension(int id,int ix,Pos toward,vector<Pos> &into,double span){
    int previous=id;
    Pos p=roads[id].p[ix];
    for(int n=0;n<9&&span>0;n++){
        auto found=ends.find(p.key());
        if(found==ends.end())break;
        double best=.411;
        End pick={-1,0};
        for(End e:found->second){
            if(e.id==previous||e.id==id)continue;
            auto &w=roads[e.id];
            if(w.road()!=roads[id].road())continue;
            Pos dir=(w.p[e.index+e.delta()]-p).norm();
            const double score=toward.dot(dir)-.042*abs(w.kind-roads[id].kind);
            if(score>best){pick=e;best=score;}
        }
        if(pick.id<0)return;
        auto &w=roads[pick.id];
        int i=pick.index,dt=pick.delta();
        for(i+=dt;i>=0&&i<int(w.p.size());i+=dt){
            auto q=w.p[i];
            double l=(q-p).length();
            if(l<.005)continue;
            toward=(q-p)*(1/l);
            if(l>=span){
                into.push_back(p+toward*span);return;
            }
            into.push_back(q);
            p=q;
            span-=l;
        }
        previous=pick.id;
    }
}
void form(int id){
    const auto &r=roads[id];
    const bool street=r.road(),highway=r.kind>=2&&r.kind<=5;
    const bool main=street&&r.kind!=9;
    const int end=int(r.p.size())-1;
    const double half=r.width*.005;
    const double reach=highway?39.:main?23.:9.;
    vector<Pos> axis;
    extension(id,0,(r.p[0]-r.p[1]).norm(),axis,reach);
    reverse(axis.begin(),axis.end());
    const int first=int(axis.size()),last=first+end;
    axis.insert(axis.end(),r.p.begin(),r.p.end());
    extension(id,end,(r.p[end]-r.p[end-1]).norm(),axis,reach);
    vector<double> lengths(axis.size());
    for(size_t i=1;i<axis.size();i++)lengths[i]=lengths[i-1]+(axis[i]-axis[i-1]).length();
    const double begin=lengths[first],length=lengths[last]-begin;
    if(length<.23)return;
    const int n=max(1,int(ceil(length/1.825)));
    const double spacing=length/n;
    int before=int(ceil(begin/1.825)),after=int(ceil((lengths.back()-lengths[last])/1.825));
    vector<Knot> k(n+1+before+after);
    int ptr=0;
    for(int j=-before;j<=n+after;j++){
        double s;
        if(j<0)s=begin*(j+before)/before;
        else if(j>n)s=lengths[last]+(lengths.back()-lengths[last])*(j-n)/after;
        else s=begin+j*spacing;
        while(ptr+2<int(axis.size())&&lengths[ptr+1]<s)ptr++;
        auto &a=k[j+before];
        a.dist=s;
        a.p=axis[ptr]+(axis[ptr+1]-axis[ptr])*clamp((s-lengths[ptr])/max(1.e-7,lengths[ptr+1]-lengths[ptr]),0.,1.);
    }
    const auto seatA=seats.find(r.p.front().key()),seatB=seats.find(r.p.back().key());
    const double apronA=seatA==seats.end()?0:seatA->second.run;
    const double apronB=seatB==seats.end()?0:seatB->second.run;
    const int m=int(k.size());
    if(m<2)return;
    for(int j=0;j<m;j++){
        auto &a=k[j];
        a.t=(k[min(m-1,j+1)].p-k[max(j-1,0)].p).norm();
        if(a.t.length()<.1)a.t=(k[j?j:j+1].p-k[j?j-1:j].p).norm();
        a.raw=lateral(a.p,a.t.left(),half,a.fall);
        const double local=a.dist-begin;
        if(seatA!=seats.end()&&local>=-.01&&local<=apronA){
            double t=clamp(1-local/max(.01,apronA),0.,1.);
            a.raw=mix(a.raw,seatA->second.level,t);
        }
        if(seatB!=seats.end()&&local<=length+.01&&local>=length-apronB){
            double t=clamp(1-(length-local)/max(.01,apronB),0.,1.);
            a.raw=mix(a.raw,seatB->second.level,t);
        }
        a.fit=a.raw;
    }
    // Trench and culvert surfaces are sometimes classified as the
    // ground at a higher road. Require evidence on both sides before
    // replacing a hollow or spike. Protect long sustained gradients.
    const double limit=highway?.169:main?.284:street?.307:.579;
    const double threshold=highway?.46:main?.67:street?.71:1.15;
    for(int j=1;j<m-1;j++){
        auto &p=k[j];
        double raise[2]={0,0},cut[2]={0,0};
        for(int side=0;side<2;side++)for(int dir=side?1:-1,t=j+dir;t>=0&&t<m;t+=dir){
            const auto &q=k[t];
            double s=abs(q.dist-p.dist);
            if(s>reach)break;
            if(q.raw<-.08)continue;
            raise[side]=max(raise[side],q.raw-p.raw-s*limit);
            cut[side]=max(cut[side],p.raw-q.raw-s*limit);
        }
        const double up=min(raise[0],raise[1]),down=min(cut[0],cut[1]);
        if(max(up,down)>threshold&&p.raw>-.07)p.fit=NAN;
    }
    for(int j=1;j<m-1;j++){
        if(isfinite(k[j].fit))continue;
        const int a=j-1;
        while(j<m-1&&!isfinite(k[j].fit))j++;
        for(int t=a+1;t<j;t++){
            k[t].fit=mix(k[a].raw,k[j].raw,(k[t].dist-k[a].dist)/(k[j].dist-k[a].dist));
            k[t].fall=0;
        }
    }
    const double radius=highway?11.83:main?7.16:street?4.7:3.84;
    for(int j=before;j<=before+n;j++){
        auto &p=k[j];
        if((apronA&&p.dist-begin<apronA-.73)||(apronB&&length-p.dist+begin<apronB-.73))continue;
        if(p.raw<-.088||p.fit<.068||p.t.length()<.55)continue;
        double w=0,t=0,y=0,tt=0,ty=0,lateral=0,lweight=0;
        // The fitted tangent at every knot provides slope-corrected
        // predictions on either side of the centre line at a vertex.
        for(int i=max(0,j-12);i<=min(m-1,j+12);i++){
            auto &q=k[i];
            double u=q.dist-p.dist;
            if(abs(u)>radius||q.raw<-.08)continue;
            double strength=1-u*u/(radius*radius);
            strength*=strength;
            w+=strength;t+=u*strength;y+=q.fit*strength;
            ty+=u*q.fit*strength;tt+=u*u*strength;
            double lw=strength*clamp(1.32-abs(q.fall)*11.,.06,1.);
            lateral+=clamp(q.fall,-.054,.054)*lw;
            lweight+=lw;
        }
        const double slope=clamp((ty*w-y*t)/max(.00001,tt*w-t*t),-.82,.82);
        const double level=mix(p.fit,(y-t*slope)/w,main?.952:.67);
        const double fall=clamp(lateral/max(.001,lweight),street?-.046:-.039,street?.046:.039);
        const float range=float(half+4.8);
        Sample a{p.p,float(p.t.x),float(p.t.z),float(level),float(slope),float(fall),float(half),int16_t(r.kind),int16_t(r.flags&0x7fff)};
        for(int i=sheet(p.p.x-range);i<=sheet(p.p.x+range);i++){
            for(int z=sheet(p.p.z-range);z<=sheet(p.p.z+range);z++){
                auto f=pages.find(page(i,z));
                if(f!=pages.end())f->second.samples.push_back(a);
            }
        }
    }
}
struct Estimate {
    double sum=0,weight=0,fade=0,core=0;
};
struct Bin {
    Estimate car,walk;
};
} // namespace

extern "C" void terrain(int i,int j,const int16_t *data){
    pages[page(i,j)].heights.assign(data,data+301*301);
}
extern "C" void linkLevel(double x,double z,double y,double range){
    auto &s=seats[Pos{x,z}.key()];
    if(s.run<=range)s={y,range};
}
extern "C" void cap(int x,int z,double y){
    for(int i=sheet(x-.01);i<=sheet(x);i++)for(int j=sheet(z-.01);j<=sheet(z);j++){
        auto pagePtr=pages.find(page(i,j));
        if(pagePtr==pages.end())continue;
        auto &surface=pagePtr->second;
        if(surface.base.empty())surface.base=surface.heights;
        auto &value=surface.heights[(x-i*1200)/4+(z-j*1200)/4*301];
        value=max(value,int16_t(lround(y*32)));
    }
}
extern "C" void way(int kind,int width,int flags,int n,const double *raw){
    Way w{kind,width,flags,{}};
    w.p.reserve(n);
    for(int k=0;k<n;k++){
        const Pos q={round((raw[2*k]-1756000)*20)*.05,round((5919600-raw[2*k+1])*20)*.05};
        if(!w.p.empty()&&(w.p.back()-q).length()<.049)continue;
        w.p.push_back(q);
    }
    if(w.p.size()<2)return;
    int id=int(roads.size());
    ends[w.p[0].key()].push_back({id,0});
    ends[w.p.back().key()].push_back({id,int(w.p.size())-1});
    roads.push_back(std::move(w));
}
extern "C" int prepare(){
    for(int i=0;i<int(roads.size());i++)form(i);
    size_t n=0;
    for(auto &p:pages)n+=p.second.samples.size();
    return int(n);
}

extern "C" int raster(int i,int j,int16_t *output){
    auto &patch=pages.at(page(i,j));
    if(patch.samples.empty()&&patch.base.empty())return 0;
    vector<Bin> fields(gridSide*gridSide);
    for(const auto &p:patch.samples){
        const bool motor=p.kind<=9||p.kind==16;
        const bool primary=motor&&p.kind!=9;
        const bool sealed=motor&&!(p.flags&2048);
        const double outside=p.radius+(primary?2.73:motor?1.83:2.336);
        const double inside=p.radius+(primary?.56:motor?.16:.629);
        const double radius=hypot(outside,2.764);
        const double px=p.p.x-1200*i,pz=p.p.z-1200*j;
        const int a=max(0,int(ceil((px-radius)*.5))),b=min(600,int((px+radius)*.5));
        const double crown=sealed&&!(p.flags&1)?.014:0.;
        for(int z=max(0,int(ceil((pz-radius)*.5)));z<=min(600,int((pz+radius)*.5));z++){
            for(int x=a;x<=b;x++){
                double u=2*x-px,v=2*z-pz;
                double run=u*p.dx+v*p.dz,off=u*p.dz-v*p.dx;
                if(abs(run)>2.76||abs(off)>outside)continue;
                double across=smooth((outside-abs(off))/(outside-inside));
                double along=1.-run*run/(2.76*2.76);
                double weight=along*along*across/(1+.133*off*off);
                if(weight<.0001)continue;
                auto &q=fields[x+z*gridSide];
                Estimate &out=motor?q.car:q.walk;
                if(p.kind==9)weight*=.129;
                const double y=p.level+p.grade*run+p.fall*off-abs(off)*crown;
                out.sum+=y*weight;
                out.weight+=weight;
                out.fade=max(out.fade,across*smooth(along*1.934));
                out.core=max(out.core,smooth((inside-abs(off)+.27)*1.4)*smooth(along*2.175));
            }
        }
    }
    const auto h=patch.heights.data(),g=patch.base.empty()?h:patch.base.data();
    int modified=0;
    for(int z=0;z<gridSide;z++)for(int x=0;x<gridSide;x++){
        int k=x+z*gridSide;
        const auto &f=fields[k];
        if(h==g&&f.car.fade+f.walk.fade<.001)continue;
        const int a=(z/2)*301+x/2,b=a+x%2,c=a+301*(z%2),d=c+x%2;
        const double raw=(h[a]+h[b]+h[c]+h[d])/128.;
        if(raw<-.53)continue;
        const double cg=f.car.weight>0?f.car.sum/f.car.weight:raw;
        const double fg=f.walk.weight>0?f.walk.sum/f.walk.weight:raw;
        // Preserve grassy side slopes. Paved accessways and the roadway
        // own their common edge, even where a side path follows a bank.
        double dy=clamp(fg-raw,-1.27,1.46)*f.walk.fade;
        dy=mix(dy,clamp(cg-raw,-3.72,12.686),f.car.fade);
        dy+=raw-(g[a]+g[b]+g[c]+g[d])/128.;
        if(abs(dy)<.011||!isfinite(dy))continue;
        output[k]=int16_t(round(dy*128));modified++;
    }
    return modified;
}
