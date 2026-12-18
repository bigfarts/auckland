// Convert measured NZTM reflectances in the temporary survey cache into
// independently addressable GPU texture pages. Keep source RGB at 1.2 m
// in town and 2 m in the country. One texel of apron for bilinear filtering
// avoids a visible change across the edge of a 1,200 metre street sheet.
// clang++ -std=c++17 -O3 mosaic.cpp $(pkg-config --cflags --libs libwebp) -o mosaic
#include <webp/decode.h>
#include <webp/encode.h>
#include <filesystem>
#include <iostream>
#include <sstream>
#include <fstream>
#include <thread>
#include <algorithm>
#include <cmath>
#include <atomic>
#include <vector>
#include <string>
#include <stdexcept>
using namespace std;
namespace fs=std::filesystem;
struct Image {
    int x,z,w,h;
    string path;
};
struct Sheet {
    string id;
    int x,z,size;
    vector<Image> tiles;
};
struct Buffer {
    int width,height;
    uint8_t* bytes=nullptr;
    Buffer(const string& name){
        ifstream in(name,ios::binary|ios::ate);
        if(!in)throw runtime_error("Missing "+name);
        vector<uint8_t> data(size_t(in.tellg()));
        in.seekg(0);
        in.read(reinterpret_cast<char*>(data.data()),data.size());
        bytes=WebPDecodeRGBA(data.data(),data.size(),&width,&height);
        if(!bytes)throw runtime_error("Cannot decode "+name);
    }
    ~Buffer(){WebPFree(bytes);}
};
static void write64(ofstream& out,const uint8_t* src,size_t n){
    static constexpr char table[]="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    string buffer(4*((n+2)/3),'=');
    for(size_t i=0,j=0;i<n;i+=3){
        const int a=src[i],b=i+1<n?src[i+1]:0,c=i+2<n?src[i+2]:0;
        buffer[j++]=table[a>>2];buffer[j++]=table[((a&3)<<4)|(b>>4)];
        if(i+1<n)buffer[j++]=table[((b&15)<<2)|(c>>6)];
        if(i+2<n)buffer[j++]=table[c&63];
    }
    out<<buffer;
}
static size_t page(const fs::path& output,const Sheet& s,bool refresh){
    auto dest=output/(s.id+".js");
    if(!refresh&&fs::exists(dest))return fs::file_size(dest);
    int size=s.size+2;
    vector<uint8_t> rgb(size*size*3);
    double step=1200./s.size;
    for(const auto& src:s.tiles){
        const int x0=max(0,int(floor((src.x-s.x)/step))+1),x1=min(size,int(ceil((src.x+src.w-s.x)/step))+1);
        const int y0=max(0,int(floor((src.z-s.z)/step))+1),y1=min(size,int(ceil((src.z+src.h-s.z)/step))+1);
        if(x1<=x0||y1<=y0)continue;
        Buffer image(src.path);
        for(int v=y0;v<y1;++v){
            const int z=int(floor((s.z-src.z+(v-.5)*step)*image.height/src.h));
            if(z<0||z>=image.height)continue;
            for(int u=x0;u<x1;++u){
                const int x=int(floor((s.x-src.x+(u-.5)*step)*image.width/src.w));
                if(x<0||x>=image.width)continue;
                const auto p=image.bytes+(z*image.width+x)*4;
                if(p[3]<72)continue;
                copy_n(p,3,rgb.data()+(v*size+u)*3);
            }
        }
    }
    uint8_t* data=nullptr;
    size_t len=WebPEncodeRGB(rgb.data(),size,size,size*3,s.size>600?76:72,&data);
    if(!len)throw runtime_error("Cannot encode "+s.id);
    fs::path temp=output/(s.id+".part");
    ofstream out(temp,ios::binary);
    out<<"globalThis.loadAuckland(\""<<s.id<<"\",\"";
    write64(out,data,len);
    WebPFree(data);
    out<<"\");\n";
    out.close();
    if(!out)throw runtime_error("Cannot write "+s.id);
    fs::rename(temp,dest);
    return fs::file_size(dest);
}
int main(int argc,char** argv){
    if(argc<2){cerr<<"Pass the destination folder. Feed the manifest on stdin.\n";return 2;}
    fs::path output=argv[1];
    fs::create_directories(output);
    const int workers=argc>2?max(1,atoi(argv[2])):2;
    vector<Sheet> sheets;
    Sheet s;
    int n;
    while(cin>>s.id>>s.x>>s.z>>s.size>>n){
        s.tiles.clear();
        for(int i=0;i<n;i++){
            Image d;
            cin>>d.x>>d.z>>d.w>>d.h;
            getline(cin>>ws,d.path);
            s.tiles.push_back(d);
        }
        sheets.push_back(s);
    }
    if(!cin.eof()||sheets.empty())throw runtime_error("Invalid survey manifest");
    atomic<size_t> ticket{0},total{0},done{0};
    auto run=[&](){
        while(true){
            auto i=ticket++;
            if(i>=sheets.size())break;
            total+=page(output,sheets[i],argc>3);
            auto k=++done;
            if(k==10||k%250==0||k==sheets.size())cout<<k<<"/"<<sheets.size()<<" pages, "<<total/1048576<<" MiB"<<endl;
        }
    };
    vector<thread> jobs;
    for(int i=0;i<workers;i++)jobs.emplace_back(run);
    for(auto& job:jobs)job.join();
}
