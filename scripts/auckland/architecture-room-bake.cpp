// Small orthographic light baker for the room and retail display layers.
// Input comes from architecture-rooms.py. Oriented boxes, ellipsoids
// and capped cylinders are intersected in unit primitive coordinates.
// The large aperture and one reflected diffuse bounce are integrated
// offline. At runtime the viewer changes parallax and room exposure.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <limits>
#include <thread>
#include <vector>

namespace {
using std::min;
using std::max;
using std::sqrt;
constexpr float pi=3.14159265359f,eps=.00008f;
struct Vec {
    float x=0,y=0,z=0;
    float operator[](int i)const{return i==0?x:i==1?y:z;}
    Vec operator+(Vec q)const{return {x+q.x,y+q.y,z+q.z};}
    Vec operator-(Vec q)const{return {x-q.x,y-q.y,z-q.z};}
    Vec operator*(Vec q)const{return {x*q.x,y*q.y,z*q.z};}
    Vec operator*(float a)const{return {x*a,y*a,z*a};}
    float dot(Vec q)const{return x*q.x+y*q.y+z*q.z;}
    Vec cross(Vec a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
    Vec unit()const{return *this*(1.f/sqrt(max(1.e-17f,dot(*this))));}
    Vec abs()const{return {std::abs(x),std::abs(y),std::abs(z)};}
};
Vec read(){Vec p;std::cin>>p.x>>p.y>>p.z;return p;}
Vec inv(Vec q){
    return {1.f/(q.x==0?1.e-29f:q.x),1.f/(q.y==0?1.e-29f:q.y),1.f/(q.z==0?1.e-29f:q.z)};
}
Vec lo(Vec a,Vec b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
Vec hi(Vec a,Vec b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Random {
    uint32_t state;
    float next(){
        state^=state<<13;state^=state>>17;state^=state<<5;
        return float(state>>8)*5.96046447754e-8f;
    }
    Vec diffuse(Vec n){
        const Vec u=n.cross(std::abs(n.x)<.9f?Vec{1,0,0}:Vec{0,0,1}).unit();
        float a=next()*2*pi,s=next(),r=sqrt(s);
        return u*(std::cos(a)*r)+n.cross(u)*(std::sin(a)*r)+n*sqrt(1-s);
    }
};
struct Ray{
    Vec p,v,iv;
    Ray(Vec p,Vec v):p(p),v(v),iv(inv(v)){}
    Vec at(float t)const{return p+v*t;}
};
struct Hit{
    float t;
    int id=-1;
    Vec n{},uv{};
};
struct Object {
    int kind=0,finish=0;
    bool visible=true;
    Vec centre,rx,ry,rz,ext,colour;
    Vec local(Vec d)const{return {rx.dot(d),ry.dot(d),rz.dot(d)};}
    bool test(const Ray& ray,int index,Hit& hit)const{
        const Vec p=local(ray.p-centre),d=local(ray.v);
        float t;
        Vec normal;
        if(kind==0){
            const Vec r=inv(d),a=r*(Vec{-1,-1,-1}-p),b=r*(Vec{1,1,1}-p);
            const Vec near=lo(a,b),far=hi(a,b);
            t=max(near.x,max(near.y,near.z));
            if(t>=hit.t||t<eps||t>min(far.x,min(far.y,far.z)))return false;
            normal=t==near.x?rx*(d.x<0?1.f:-1.f):
                   t==near.y?ry*(d.y<0?1.f:-1.f):rz*(d.z<0?1.f:-1.f);
        }else{
            const bool tube=kind==2;
            const Vec o=tube?Vec{p.x,0,p.z}:p,v=tube?Vec{d.x,0,d.z}:d;
            const float a=v.dot(v),b=v.dot(o),c=o.dot(o)-1,disc=b*b-a*c;
            if(disc<0||(tube&&a<1.e-22f&&c>0))return false;
            t=(-b-sqrt(disc))/max(a,1e-30f);
            float end=(-b+sqrt(disc))/max(a,1e-30f);
            if(tube){
                if(a<1.e-22f){t=-1.e27f;end=1.e27f;}
                const float top=(d.y<0?1.f:-1.f);
                const float r=1.f/(d.y==0?1.e-29f:d.y),enter=(top-p.y)*r;
                if(t>min(end,(-top-p.y)*r)||enter>end)return false;
                if(enter>t){t=enter;normal=ry*top;}
                else normal=rx*(p.x+d.x*t)+rz*(p.z+d.z*t);
            }else{
                Vec u=p+d*t;
                normal=rx*u.x+ry*u.y+rz*u.z;
            }
            if(t<eps||t>=hit.t)return false;
        }
        hit={t,index,normal.unit(),p+d*t};
        return true;
    }
};
struct Node {
    Vec lower,upper;
    int start,count,child;
    bool touches(const Ray& ray,float limit)const{
        const Vec a=(lower-ray.p)*ray.iv,b=(upper-ray.p)*ray.iv;
        const Vec n=lo(a,b),f=hi(a,b);
        return max(eps,max(n.x,max(n.y,n.z)))<=min(limit,min(f.x,min(f.y,f.z)));
    }
};
struct Scene {
    std::vector<Object> objects;
    std::vector<Node> nodes;

    int group(int first,int end){
        Vec lower{1e9,1e9,1e9},upper{-1e9,-1e9,-1e9};
        for(int i=first;i<end;i++){
            const auto& a=objects[i];
            lower=lo(lower,a.centre-a.ext);upper=hi(upper,a.centre+a.ext);
        }
        int k=int(nodes.size());
        nodes.push_back({lower,upper,first,end-first,0});
        if(end-first>3){
            const Vec d=upper-lower;
            const int axis=d.x>d.y&&d.x>d.z?0:d.y>d.z?1:2;
            const int mid=(first+end)/2;
            std::nth_element(objects.begin()+first,objects.begin()+mid,objects.begin()+end,
                             [axis](const Object& a,const Object& b){return a.centre[axis]<b.centre[axis];});
            group(first,mid);
            const int next=group(mid,end);
            nodes[k].child=next;
        }
        return k;
    }
    void load(int n){
        objects.reserve(n);
        for(int i=0;i<n;i++){
            Object s;
            std::cin>>s.kind>>s.finish>>s.visible;
            s.centre=read();
            const Vec x=read(),y=read(),z=read();
            s.rx=x*(1/x.dot(x));s.ry=y*(1/y.dot(y));s.rz=z*(1/z.dot(z));
            s.ext=x.abs()+y.abs()+z.abs()+Vec{eps,eps,eps};
            s.colour=read();
            objects.push_back(s);
        }
        group(0,n);
    }
    bool cast(const Ray& ray,Hit& hit,bool primary=false,bool shadow=false,int k=0)const{
        const auto& node=nodes[k];
        if(!node.touches(ray,hit.t))return false;
        if(node.child){
            bool found=cast(ray,hit,primary,shadow,k+1);
            if(found&&shadow)return true;
            return cast(ray,hit,primary,shadow,node.child)||found;
        }
        bool found=false;
        for(int i=node.start;i<node.start+node.count;i++){
            if(primary&&!objects[i].visible)continue;
            if(objects[i].test(ray,i,hit)){if(shadow)return true;found=true;}
        }
        return found;
    }
    bool shop=false;
    Vec shade(const Ray& ray,const Hit& hit,Random& rnd,int bounce=1)const{
        const auto& obj=objects[hit.id];
        const Vec p=ray.at(hit.t)+hit.n*(eps*2),n=hit.n;
        const Vec white{1,.997f,.99f};
        if(obj.finish==5)return obj.colour*1.39f;
        // Sample the external window by area and transform its solid
        // angle to irradiance. Geometry is kept in metres.
        const Vec to=shop?Vec{5.8f*(rnd.next()-.5f),.57f+rnd.next()*2.1f,-2.28f}-p:
            Vec{3.57f*(rnd.next()-.5f),.22f+rnd.next()*2.17f,-3.65f}-p;
        const Vec sun=to.unit();
        const float cosine=max(0.f,n.dot(sun));
        Vec diffuse{.048f,.041f,.033f},spec;
        if(cosine>0){
            Hit obstruction{.999f};
            if(!cast({p,to},obstruction,false,true)){
                const float k=max(0.f,-sun.z)*(shop?12.2f:10.08f)/(.01f+to.dot(to));
                diffuse=diffuse+Vec{.913f,.966f,1.f}*(cosine*k);
                if(obj.finish==2||obj.finish==3){
                    float s=max(0.f,n.dot((sun-ray.v).unit()));
                    const float gain=obj.finish==2?.473f:.131f;
                    spec=white*(gain*k*std::pow(s,48.f));
                }
            }
        }
        if(bounce){
            const Ray gather(p,rnd.diffuse(n));
            Hit indirect{12.f};
            if(cast(gather,indirect))diffuse=diffuse+shade(gather,indirect,rnd,0)*.894f;
        }
        Vec colour=obj.colour;
        if(obj.finish==1||obj.finish==4){
            const Vec u=hit.uv;
            float a=obj.finish==1?u.x:u.y,b=obj.finish==1?u.y:u.x;
            float w=std::sin(b*153.f+.927f*std::sin(8.f*b+1.24f*a)+a*2.396f);
            colour=colour*(.989f+.082f*w+.047f*std::sin(b*46.39f-a*1.94f));
        }
        return colour*diffuse+spec;
    }
};
float srgb(float v){
    const float c=v<.69f?max(0.f,v):1.f-.31f/(1.f+(v-.69f)/.31f);
    return c<.0031308f?12.92f*c:1.055f*std::pow(c,1.f/2.4f)-.055f;
}
} // namespace

int main(){
    int width,samples,workers,retail;
    if(!(std::cin>>width>>samples>>workers>>retail)||width<64||width>4096||samples<1||workers<1)return 1;
    const int height=width/2;
    for(int tile=0;tile<5;tile++){
        int count;
        if(!(std::cin>>count)||count<1||count>20000)return 1;
        Scene s;
        s.shop=retail!=0;
        s.load(count);
        std::vector<unsigned char> image(width*height*4);
        std::vector<std::thread> jobs;
        for(int j=0;j<workers;j++)jobs.emplace_back([&,j](){
            for(int y=j;y<height;y+=workers)for(int x=0;x<width;x++){
                const int pixel=x+y*width;
                Random rnd{(uint32_t(pixel+1)*747796405u)^((tile+7)*314159265u)};
                Vec colour{};
                int coverage=0;
                for(int a=0;a<samples;a++){
                    Vec p{5.12f*(x+rnd.next())/width-2.56f,2.56f*(1.f-(y+rnd.next())/height),-4.05f};
                    Ray primary(p,{0,0,1});
                    Hit hit{12.f};
                    if(s.cast(primary,hit,true)){
                        colour=colour+s.shade(primary,hit,rnd);
                        coverage++;
                    }
                }
                if(!coverage)continue;
                for(int i=0;i<3;i++)image[pixel*4+i]=uint8_t(255.f*srgb(colour[i]*(retail?.875f:tile<3?1.f:.674f)/coverage)+.5f);
                image[pixel*4+3]=uint8_t((255*coverage+samples/2)/samples);
            }
        });
        for(auto& j:jobs)j.join();
        std::cout.write(reinterpret_cast<char*>(image.data()),std::streamsize(image.size()));
        std::cerr<<"Layer "<<tile<<", "<<count<<" primitives\n";
    }
}
