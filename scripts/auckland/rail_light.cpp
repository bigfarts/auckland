// Local hemispherical occlusion and visibility of the two lines of
// ceiling lights. Run via rail_light.mjs. Geometry and ray directions
// are in car space so the result travels with the individual car.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <vector>

using std::vector;
constexpr float pi=3.14159265359f;
struct V {
    float x,y,z;
    float operator[](int k)const{return k==0?x:k==1?y:z;}
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(float s)const{return {x*s,y*s,z*s};}
};
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static V cross(V a,V b){return {a.y*b.z-b.y*a.z,a.z*b.x-b.z*a.x,a.x*b.y-b.x*a.y};}
static V unit(V a){return a*(1.f/std::sqrt(std::max(1e-14f,dot(a,a))));}
static V invert(V v){
    const auto r=[](float x){return std::abs(x)<1e-9f?std::copysign(1e9f,x):1/x;};
    return {r(v.x),r(v.y),r(v.z)};
}
static float clamp(float x){return std::max(0.f,std::min(1.f,x));}
struct Triangle {
    V a,b,c,centre;
    Triangle(V p,V q,V r):a(p),b(q-p),c(r-p),centre((p+q+r)*(1.f/3.f)){}
    float intersect(V origin,V ray,float best)const{
        V x=cross(ray,c);
        float determinant=dot(b,x);
        if(std::abs(determinant)<1e-10f)return best;
        float r=1.f/determinant;
        V e=origin-a;
        float u=dot(e,x)*r;
        if(u<0||u>1)return best;
        V y=cross(e,b);
        float v=dot(ray,y)*r;
        if(v<0||v>1-u)return best;
        float t=dot(c,y)*r;
        return t>.0007f&&t<best?t:best;
    }
};
struct Node {
    V lo={1e6f,1e6f,1e6f},hi={-1e6f,-1e6f,-1e6f};
    int start=0,count=0,left=-1,right=-1,axis=-1;
    void include(V p){
        lo={std::min(lo.x,p.x),std::min(lo.y,p.y),std::min(lo.z,p.z)};
        hi={std::max(hi.x,p.x),std::max(hi.y,p.y),std::max(hi.z,p.z)};
    }
    bool visible(V p,V inv,float distance)const{
        float ax=(lo.x-p.x)*inv.x,bx=(hi.x-p.x)*inv.x;
        float ay=(lo.y-p.y)*inv.y,by=(hi.y-p.y)*inv.y;
        float az=(lo.z-p.z)*inv.z,bz=(hi.z-p.z)*inv.z;
        float a=std::max(std::min(ax,bx),std::max(std::min(ay,by),std::min(az,bz)));
        float b=std::min(std::max(ax,bx),std::min(std::max(ay,by),std::max(az,bz)));
        return b>0&&a<=b&&a<distance;
    }
};
struct Geometry {
    vector<Triangle> faces;
    vector<Node> nodes;
    int partition(int i,int j){
        Node b,points;
        for(int k=i;k<j;k++){
            auto& f=faces[k];
            b.include(f.a);b.include(f.a+f.b);b.include(f.a+f.c);points.include(f.centre);
        }
        const int pos=nodes.size();
        nodes.push_back(b);
        if(j-i<=6){
            nodes[pos].start=i;
            nodes[pos].count=j-i;
            return pos;
        }
        V size=points.hi-points.lo;
        int axis=size.x>size.y?0:1;
        if(size.z>size[axis])axis=2;
        int mid=(i+j)/2;
        std::nth_element(faces.begin()+i,faces.begin()+mid,faces.begin()+j,
            [axis](const Triangle& a,const Triangle& b){return a.centre[axis]<b.centre[axis];});
        int left=partition(i,mid),right=partition(mid,j);
        nodes[pos].axis=axis;
        nodes[pos].left=left;nodes[pos].right=right;
        return pos;
    }
    float trace(V p,V ray,float best,bool stop=false)const{
        V inv=invert(ray);
        int stack[64],n=1;stack[0]=0;
        while(n){
            const Node& v=nodes[stack[--n]];
            if(!v.visible(p,inv,best))continue;
            if(v.count){
                for(int i=0;i<v.count;i++){
                    float d=faces[v.start+i].intersect(p,ray,best);
                    if(stop&&d<best)return d;
                    best=d;
                }
            }else{
                bool ordered=ray[v.axis]>0;
                stack[n++]=ordered?v.right:v.left;
                stack[n++]=ordered?v.left:v.right;
            }
        }
        return best;
    }
};

struct Tape {
    uint32_t vertices,triangles,samples;
    // Linear fixture half-spacing, height, start, end, AO falloff.
    float x,y,left,right,radius;
};
struct Vertex {
    V p,n;
    uint32_t flags;
};
static_assert(sizeof(Tape)==32);
static_assert(sizeof(Vertex)==28);

static float access(const Geometry& mesh,V p,V n,const vector<V>& samples,float reach){
    const V base=std::abs(n.y)<.89f?V{0,1,0}:V{1,0,0};
    const V u=unit(cross(base,n)),v=cross(n,u);
    float sum=0;
    for(const V& s:samples){
        const V ray=u*s.x+v*s.y+n*s.z;
        float d=mesh.trace(p,ray,reach);
        float a=clamp(d/reach);
        sum+=a*(2.f-a);
    }
    return sum/(float)samples.size();
}
static float strips(const Geometry& mesh,V p,V n,const Tape& lights,int samples){
    if(!lights.x||p.y<.743f||p.y>lights.y-.024f||std::abs(p.x)>1.348f)return 0;
    float sum=0;
    // For an infinitely long line, the Cauchy distribution around the
    // nearest point cancels the inverse square in the form factor.
    for(int i=0;i<2;i++){
        float dx=(i?lights.x:-lights.x)-p.x,dy=lights.y-p.y;
        float axial=std::sqrt(dx*dx+dy*dy);
        for(int k=0;k<samples;k++){
            float dz=axial*std::tan(pi*((k+.5f)/samples-.5f));
            if(p.z+dz<lights.left||p.z+dz>lights.right)continue;
            V delta={dx,dy,dz};
            float weight=dot(delta,n);
            if(weight<=0)continue;
            float d2=dot(delta,delta),d=std::sqrt(d2);
            if(mesh.trace(p,delta*(1.f/d),d-.025f,true)<d-.025f)continue;
            sum+=pi*weight*dy/(axial*d2);
        }
    }
    return std::sqrt(clamp(.284f*sum/(float)samples));
}

static void read(void* ptr,size_t bytes){
    if(std::fread(ptr,1,bytes,stdin)!=bytes)std::exit(2);
}
int main(){
    Tape config;
    read(&config,sizeof(config));
    vector<Vertex> input(config.vertices);
    read(input.data(),input.size()*sizeof(Vertex));
    vector<uint16_t> index(3*config.triangles);
    read(index.data(),index.size()*sizeof(uint16_t));

    Geometry mesh;
    mesh.faces.reserve(config.triangles);
    vector<V> centres(input.size());
    vector<int> count(input.size());
    for(size_t i=0;i<index.size();i+=3){
        const auto a=index[i],b=index[i+1],c=index[i+2];
        Triangle tri(input[a].p,input[b].p,input[c].p);
        if((input[a].flags&1)==0)mesh.faces.push_back(tri);
        for(auto k:{a,b,c}){
            centres[k]=centres[k]+tri.centre;
            count[k]++;
        }
    }
    mesh.nodes.reserve(2*mesh.faces.size());
    mesh.partition(0,(int)mesh.faces.size());
    vector<V> samples;
    for(uint32_t i=0;i<config.samples;i++){
        float r2=(i+.5f)/config.samples,r=std::sqrt(r2),a=2.39996323f*i;
        samples.push_back({std::cos(a)*r,std::sin(a)*r,std::sqrt(1.f-r2)});
    }
    vector<uint8_t> buffer;
    buffer.reserve(input.size()*3);
    for(size_t k=0;k<input.size();k++){
        const auto& v=input[k];
        V centre=centres[k]*(1.f/std::max(1,count[k]));
        V inset=centre-v.p;
        const float distance=std::sqrt(dot(inset,inset));
        const V p=v.p+inset*std::min(.146f,.021f/std::max(.0001f,distance));
        const V normal=unit(v.n);
        int result=0;
        for(int side=0;side<2;side++){
            V n=normal*(side?-1.f:1.f);
            const V origin=p+n*.0026f;
            float sky=(v.flags&2)?1.f:access(mesh,origin,n,samples,config.radius);
            float light=(v.flags&4)?strips(mesh,origin,n,config,std::max<int>(8,config.samples/4)):0;
            result|=(int)std::round(sky*63.f)<<(6*side);
            result|=(int)std::round(light*63.f)<<(12+6*side);
        }
        buffer.push_back(result&255);
        buffer.push_back((result>>8)&255);
        buffer.push_back((result>>16)&255);
    }
    if(std::fwrite(buffer.data(),1,buffer.size(),stdout)!=buffer.size())return 3;
    return 0;
}
