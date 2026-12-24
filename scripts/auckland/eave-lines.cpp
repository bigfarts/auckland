// A surface grid can locate the roof-to-ground transition. It cannot
// resolve a wall below an overhang. Only report supported edge offsets.
#include <algorithm>
#include <cmath>
#include <vector>

namespace {
using namespace std;

struct Point {
    double x, z;
    Point operator+(Point p) const { return {x + p.x, z + p.z}; }
    Point operator-(Point p) const { return {x - p.x, z - p.z}; }
    Point operator*(double n) const { return {n*x, n*z}; }
    double dot(Point p) const { return x*p.x + z*p.z; }
};

struct Wing {
    Point tangent, normal;
    double slope, height, left, right, offset;
};

double level(const vector<Wing>& roof, Point p, double minimum) {
    for (const Wing& w : roof) {
        double u=p.dot(w.tangent), v=p.dot(w.normal);
        double run=max({w.left-u, u-w.right, abs(v-w.offset)});
        minimum=max(minimum, w.height-w.slope*run);
    }
    return minimum;
}

double median(vector<double> v) {
    sort(v.begin(), v.end());
    return .5*(v[v.size()/2] + v[(v.size()-1)/2]);
}

double sample(const float* grid, Point p, double base) {
    int i=int(p.x-.5), j=int(p.z-.5);
    double u=p.x-.5-i, v=p.z-.5-j;
    const float* q=grid+1200*j+i;
    if (min({q[0],q[1],q[1200],q[1201]}) < -500) return -1e4;
    return (1-v)*((1-u)*q[0]+u*q[1])+v*((1-u)*q[1200]+u*q[1201])-base;
}
}

extern "C" int driplines(const float* grid, const int* xy, int n, const int* shape, int count,
                          double base, double wall, double drop, int* report) {
    if (n<4 || n>20 || count<6 || count>21 || (count-1)%5) return 0;
    vector<Point> polygon;
    Point origin={1200,1200};
    for (int i=0;i<n;i++) {
        Point p={.1*xy[2*i],.1*xy[2*i+1]};
        if (min(p.x,p.z)<2.1 || max(p.x,p.z)>1197.9) return 0;
        origin.x=min(origin.x,p.x);
        origin.z=min(origin.z,p.z);
        polygon.push_back(p);
    }
    double a=shape[0]*acos(-1.)/720, c=cos(a), s=sin(a);
    vector<Wing> roof;
    for (int j=1;j<count;j+=5) {
        Point u={c,s}, v={-s,c};
        if (shape[j]<0) swap(u,v);
        double left=1e4, right=-1e4;
        for (auto p:polygon) {
            double t=(p-origin).dot(u);
            left=min(t,left);
            right=max(t,right);
        }
        double lo=.1*shape[j+2], hi=.1*shape[j+3];
        if (lo<=left+.052) lo=-1e4;
        if (hi>=right-.052) hi=1e4;
        roof.push_back({u,v,.01*abs(shape[j]),.1*shape[j+1],lo,hi,.1*shape[j+4]});
    }
    int mask=0;
    for (int j=0;j<n;j++) {
        Point start=polygon[j], e=polygon[(j+1)%n]-start;
        double length=hypot(e.x,e.z);
        if (length<4.2 || length>29) continue;
        Point normal={-e.z/length,e.x/length};
        int stations=int(length/.74);
        vector<double> edges, split[2];
        for (int k=0;k<stations;k++) {
            double along=.74+(length-1.48)*k/(stations-1);
            Point p=start+e*(along/length);
            double expected=wall+level(roof,p-origin,-drop);
            double q[39];
            bool valid=true;
            for (int i=0;i<39;i++) {
                q[i]=sample(grid,p+normal*(.08*(i-19)),base);
                if (!isfinite(q[i]) || q[i]<-500) valid=false;
            }
            if (!valid) continue;
            // Require both a continuation of the existing pitch inside
            // the plan and an independent patch of low ground outside.
            double outer=(q[36]+q[37]+q[38])/3;
            double inner=.25*(q[0]+q[1]+q[2]+q[3]);
            if (abs(inner-expected)>=.91 || outer>=1.18) continue;
            double ground=clamp(median({q[36],q[37],q[38]}),-.77,.98);
            double threshold=.52*expected+.48*ground;
            if (q[0]<=threshold || q[38]>=threshold) continue;
            int i=1;
            while (i<38 && q[i]>=threshold) i++;
            // Multiple transitions can be a tree, a gap or another roof.
            bool second=false;
            for (int l=i+1;l<39;l++) if (q[l]>threshold+.18) second=true;
            if (second) continue;
            double hit=.08*(i-19.5);
            edges.push_back(hit);
            split[k%2].push_back(hit);
        }
        if (int(edges.size())<max(5,int(ceil(.57*stations))) ||
            min(split[0].size(),split[1].size())<2) continue;
        double center=median(edges), even=median(split[0]), odd=median(split[1]);
        for (double& value:edges) value=abs(value-center);
        double spread=median(edges);
        if (center<-.56 || center>.13 || spread>.17 || abs(even-odd)>.26 ||
            max(even,odd)>.205 || min(even,odd)<-.68) continue;
        mask|=1<<j;
        if (report) {
            report[j*5]=int(edges.size());
            report[j*5+1]=lround(center*100);
            report[j*5+2]=lround(spread*100);
            report[j*5+3]=lround(even*100);
            report[j*5+4]=lround(odd*100);
        }
    }
    return mask;
}
