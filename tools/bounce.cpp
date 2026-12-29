// c++ -O3 -std=c++17 -pthread tools/bounce.cpp -o work/light/bounce
// work/light/bounce kv9 && gzip -9c work/light/kv9.light > public/light/kv9.bin
// Metres, Y up. Visitor fittings and lamp powers are interpretive.
// Each vertex integrates first-hit diffuse transport over its surroundings.
// Directional direct illumination is retained separately for the material pass.
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <numeric>
#include <string>
#include <thread>
#include <vector>
using namespace std;
using U=uint32_t;
struct V{
 float x=0,y=0,z=0;
 float operator[](int i)const{return i?i==1?y:z:x;}
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 V operator*(float b)const{return {x*b,y*b,z*b};}
 V& operator+=(V b){return *this=*this+b;}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V unit(V a){return a*(1/sqrtf(max(1.e-15f,dot(a,a))));}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V low(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V high(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Tri { U v[3]; V a,e,f,mid; };
struct Node {V lo{1000,1000,1000},hi{-1000,-1000,-1000}; int l=-1,r=-1,first,last,axis;};
struct Mesh{U key,n;};
vector<Mesh> meshes;
vector<Tri> faces;
vector<Node> tree;
vector<V> pos,norm,keyLight,direction,secondary,reflectance;
vector<float> sky;
int build(int i,int j){
 int k=tree.size();
 tree.emplace_back();
 auto &b=tree[k];
 for(int t=i;t<j;++t)for(U v:faces[t].v){b.lo=low(b.lo,pos[v]);b.hi=high(b.hi,pos[v]);}
 b.first=i;b.last=j;
 if(j-i>6){
  V s=b.hi-b.lo;
  int a=s.x>s.z?0:2;
  if(s.y>s[a])a=1;
  b.axis=a;
  int m=(i+j)/2;
  nth_element(faces.begin()+i,faces.begin()+m,faces.begin()+j,[a](const Tri& a1,const Tri& a2){return a1.mid[a]<a2.mid[a];});
  int l=build(i,m),r=build(m,j);
  tree[k].l=l;tree[k].r=r;
 }
 return k;
}
struct Hit {float d,u=0,v=0;int t=-1;};
struct Ray{
 V p,d,inv;
 Ray(V origin,V delta):p(origin),d(delta),inv{1/(delta.x+1e-20f),1/(delta.y+1e-20f),1/(delta.z+1e-20f)}{}
 template<bool any> bool traverse(int k,Hit& hit)const{
  auto &n=tree[k];
  V a=(n.lo-p)*inv,b=(n.hi-p)*inv,c=low(a,b),e=high(a,b);
  if(max(max(c.x,c.y),max(c.z,.001f))>min(min(e.x,e.y),min(e.z,hit.d)))return false;
  if(n.l<0){
   for(int i=n.first;i<n.last;++i){
    auto &f=faces[i];
    V P=cross(d,f.f);
    float det=dot(f.e,P);
    if(abs(det)<1e-11f)continue;
    float invD=1/det;
    V S=p-f.a;
    float u=dot(S,P)*invD;
    if(u<0||u>1)continue;
    V Q=cross(S,f.e);
    float v=dot(d,Q)*invD;
    if(v<0||u+v>1)continue;
    float dist=dot(f.f,Q)*invD;
    if(dist<.0035f||dist>=hit.d)continue;
    hit={dist,u,v,i};
    if(any)return true;
   }
  }else{
   bool flip=d[n.axis]<0;
   if(traverse<any>(flip?n.r:n.l,hit)&&any)return true;
   if(traverse<any>(flip?n.l:n.r,hit)&&any)return true;
  }
  return hit.t!=-1;
 }
};
struct Source {V p,c;float radius;bool up;float share=1;};
vector<Source> lights;
void lamp(float x,float y,float z,float power,float radius=.48f,bool up=true,V c={1,.776f,.536f}){
 lights.push_back({{x,y,z},c*power,radius,up});
}
// Height of the KV9 visitor route. Evaluate at each sample so a wide
// source follows changes in pitch without disappearing under the floor.
float ground(float z){
 constexpr float path[][2]={{45.68,1.67},{33.02,.91},{30.74,.63},{20.39,.63},
  {17.61,.41},{8.62,.41},{6.48,.2},{3.333,.2},{0,0},{-7.19,-2.72},
  {-10.46,-3.23},{-16.35,-3.23},{-28.8,-5.45},{-31.5,-5.55},{-33.29,-5.63},{-33.83,-5.66}};
 auto prev=path[0];
 for(auto point:path){
  if(z>=point[0]){
   if(prev==point)return point[1];
   return point[1]+(prev[1]-point[1])*(z-point[0])/(prev[0]-point[0]);
  }
  prev=point;
 }
 return prev[1];
}
void rig(string id){
 if(id=="kv9"){
  for(float s:{-1.f,1.f}){
   // Approximate the long diffused uplights on either side of the deck
   // with equal-area strata across their virtual emitting strips. A single
   // point per 2.42 m projected a repeated, razor-sharp rail onto the roof.
   // Stagger samples across the width so the same few rays don't line up
   // with a post. Trace each sample before applying its radiometric weight.
   constexpr int samples=24;
   for(float z=44.63;z>-33;z-=2.42f){
    if(z<0&&z>-7.19)continue;
    for(int j=0;j<samples;j++){
     float u=(j+.5f)/samples-.5f,v=((7*j)%samples+.5f)/samples-.5f;
     float along=z+2.42f*v;
     lamp(s*(1.14f+.24f*u),ground(along)+.22f,along,1.56f,.64f);
     lights.back().share=1.f/samples;
    }
   }
   for(float z:{-2.22f,-4.99f})for(float t:{-1.f,1.f}){
    lamp(s*2.1f,.198f,z+t*.679f,1.45f,.50f);
    lamp(s*(2.1f+t*.71f),.222f,z,.81f,.51f);
   }
   for(float z:{-1.3f,-3.65f,-6.22f}){
    lamp(s*3.78f,.19f,z,1.3f);
    lamp(s*1.22f,ground(z)+.23f,z,1.21f);
   }
   // Low-level strips either side of the display and the raised ledges in J.
   for(float z:{-37.65f,-39.55f,-41.7f}){
    lamp(s*6.06f,-4.31f,z,2.2f,.92f);
    lamp(s*2.72f,-4.38f,z,1.8f,.81f);
   }
   // Diffusers beside the cast and along the painted bays. Several
   // samples give the breaks in the lid a soft shadow on the board.
   for(int i=0;i<12;i++){
    float f=(i+.5f)/12;
    lamp(s*1.045f,-5.25f,-42.06f-3.37f*f,.53f,.60f);
    lamp(s*(2.56f+3.76f*f),-4.30f,-42.45f,.47f,.95f);
   }
   // A broad return from the vault.
   for(int i=0;i<5;i++)lamp(s*(.35f+.37f*i),-2.12f,-39.1f-.31f*i,.32f,1.65f,false);
   lamp(s*.65f,-4.58f,-46.08f,2.98f,1.16f);
   lamp(s*1.13f,-5.58f,-35.24f,1.51f,.70f);
   lamp(s*.81f,-5.92f,-44.61f,2.95f,.94f);
   lamp(s*1.72f,.24f,-6.68f,1.88f);
   lamp(s*.93f,3.32f,46.09f,8.f,1.14f,false,{.81f,.91f,1.06f});
  }
  // Oblique light from the two heads beside the south pier only.
  for(int i=0;i<4;i++)lamp(-1.01f,-3.56f-i*.068f,-42.91f-i*.032f,2.94f,.76f,false);
 }else if(id=="kv17"){
  for(float s:{-1.f,1.f}){
   for(float x:{-.81f,2.f})for(float z:{1.20f,-1.42f}){
    lamp(x+s*.622f,.327f,z,1.74f,.54f);
    lamp(x,.327f,z+s*.622f,1.74f,.54f);
   }
   for(float z:{-3.18f,-1.18f,1.05f,3.13f})lamp(s*3.53f,.31f,z,1.21f);
   for(float x:{-2.86f,-1.1f,1.86f,3.15f})lamp(x,.35f,3.84f*s,1.07f);
  }
  lamp(.5f,2.2f,4.02f,1.04f,.8f,false,{.80f,.9f,1.f});
 }else{
  for(float x:{-2.21f,-.14f,2.02f})lamp(x,.136f,-1.69f,2.87f,.57f);
  lamp(-2.89,.136,-.77,2.7);lamp(-2.89,.136,1.07,2.6);
  lamp(2.89,.136,-.25,2.7);lamp(2.89,.136,1.12,2.7);
  lamp(-1.78,.136,1.69,2.7);
  lamp(1.1,1.089,3.72,3.28,.68);lamp(-.14,1.089,8.12,3.1,.62);
  lamp(6.85,-.013,-.15,2.1);lamp(-2.5,.02,9.65,2.55);
  lamp(4.05,1.18,-.65,1.54,.84,false);
  lamp(2.8,2.74,6.7,2.2,.81,false);
  lamp(11.84,5.28,6.55,6.1,.9,false,{.77f,.90f,1.f});
 }
}
template<typename Fn> void parallel(Fn fn){
 atomic<int> next{0};
 vector<thread> jobs;
 for(int j=0;j<12;j++)jobs.emplace_back([&](){
  while(true){
   int start=next.fetch_add(160);
   if(start>=pos.size())return;
   for(int i=start;i<min(start+160,int(pos.size()));i++)fn(i);
  }
 });
 for(auto &job:jobs)job.join();
}
void direct(int k){
 V p=pos[k],n=unit(norm[k]),colour,axis;
 norm[k]=n;
 for(auto& l:lights){
  V d=l.p-p;
  float q=dot(d,d);
  if(q>38||q<.00001f)continue;
  float r=sqrtf(q);
  d=d*(1/r);
  float cosine=dot(n,d);
  float nl=abs(cosine);
  if(nl<.003f)continue;
  float amount=nl/(q+l.radius*l.radius);
  if(l.up)amount*=.07f+.93f*clamp(.71f-d.y,0.f,1.f);
  if(amount*l.c.x<.002f)continue;
  Hit h{r-.01f};
  if(Ray(p+n*(cosine<0?-.004f:.004f),d).traverse<true>(0,h))continue;
  amount*=l.share;
  colour+=l.c*amount;
  axis+=d*(l.c.x*amount);
 }
 keyLight[k]=colour;
 direction[k]=unit(axis);
}
vector<V> rays;
void bounce(int k){
 V n=norm[k],p=pos[k],sum;
 float occlusion=0;
 for(V d:rays){
  float cosine=dot(n,d);
  V from=p+n*(cosine<0?-.006f:.006f);
  Hit h{10};
  if(!Ray(from,d).traverse<false>(0,h))continue;
  auto &tr=faces[h.t];
  auto light=[](U i){return low(keyLight[i],{1.6f,1.6f,1.6f})*reflectance[i];};
  V incoming=light(tr.v[0])*(1-h.u-h.v)+light(tr.v[1])*h.u+light(tr.v[2])*h.v;
  sum+=incoming*abs(cosine);
  occlusion+=abs(cosine)*max(0.f,1-h.d/.61f);
 }
 secondary[k]=sum*(4.f/rays.size());
 sky[k]=min(1.f,4*occlusion/rays.size());
}
int main(int argc,char **argv){
 if(argc!=2&&argc!=3)return 1;
 bool ancient=argc==3&&string(argv[2])=="--ancient";
 string id=argv[1],base="work/light/"+id+(ancient?"-ancient":"");
 ifstream in(base+".bin",ios::binary);
 if(!in)return 2;
 auto read=[&](){U v;in.read((char*)&v,4);return v;};
 U count=read();
 for(U m=0;m<count;m++){
  U key=read(),n=read(),indices=read(),offset=pos.size();
  meshes.push_back({key,n});
  pos.resize(offset+n);norm.resize(pos.size());
  in.read((char*)&pos[offset],n*12);
  for(int i=0;i<indices;i+=3){
   U a=read()+offset,b=read()+offset,c=read()+offset;
   if(max({a,b,c})>=pos.size())return 3;
   V p=pos[a],e=pos[b]-p,f=pos[c]-p,N=cross(e,f);
   if(dot(N,N)<1e-18f)continue;
   norm[a]+=N;norm[b]+=N;norm[c]+=N;
   faces.push_back({{a,b,c},p,e,f,p+(e+f)*(1.f/3)});
  }
 }
 if(!in)return 4;
 printf("%s %zu vertices, %zu faces\n",id.c_str(),pos.size(),faces.size());fflush(stdout);
 build(0,faces.size());
 if(ancient){
  ifstream sources(base+".lamps");
  float x,y,z,power;
  while(sources>>x>>y>>z>>power)lamp(x,y,z,power,.82f,true,{1,.64f,.34f});
  if(lights.empty())return 5;
  // Diffuse light through the open entry, with no modern fittings.
  if(id=="kv9")for(float s:{-1.f,1.f})lamp(s*.70f,3.84f,46.04f,8.4f,1.6f,false,{.84f,.93f,1.f});
  if(id=="kv62")lamp(11.84f,5.28f,6.55f,6.1f,.9f,false,{.77f,.90f,1.f});
 }else rig(id);
 for(int i=0;i<64;i++){
  float y=(i+.5f)/32-1,r=sqrtf(1-y*y),phi=i*2.39996323f;
  rays.push_back({r*cosf(phi),y,r*sinf(phi)});
 }
 keyLight.resize(pos.size());direction.resize(pos.size());
 secondary.resize(pos.size());sky.resize(pos.size());
 for(auto p:pos){
  V colour=id=="kv62"?V{.724f,.532f,.297f}:V{.71f,.608f,.497f};
  // The wood is below handrail height. Reflecting the centre of the roof
  // as timber would reintroduce a darker band in the diffuse field.
  if(!ancient&&id=="kv9"&&p.z>-38.30f&&abs(p.x)<1.08&&p.y<ground(p.z)+1.1f)colour={.35f,.194f,.104f};
  if(id=="kv17"&&p.y>3.03)colour={.184f,.228f,.326f};
  reflectance.push_back(colour);
 }
 parallel(direct);
 parallel(bounce);
 // Low-pass the hemispherical estimate only. The directional field
 // preserves the boundaries of the independently traced lamp shadows.
 for(int pass=0;pass<4;pass++){
  vector<V> sum(pos.size());
  vector<float> weight(pos.size()),shade(pos.size());
  for(auto &t:faces)for(int i=0;i<3;i++){
   U a=t.v[i],b=t.v[(i+1)%3];
   V d=pos[a]-pos[b];
   if(dot(d,d)>.05)continue;
   sum[a]+=secondary[b];sum[b]+=secondary[a];
   shade[a]+=sky[b];shade[b]+=sky[a];
   weight[a]++;weight[b]++;
  }
  for(U i=0;i<pos.size();i++){
   secondary[i]=(secondary[i]*3+sum[i])*(1/(3+weight[i]));
   sky[i]=(sky[i]*3+shade[i])/(3+weight[i]);
  }
 }
 ofstream out(base+".light",ios::binary);
 out.write((char*)&count,4);
 U i=0;
 for(auto mesh:meshes){
  out.write((char*)&mesh,8);
  auto emit=[&](float f){out.put(char(clamp(int(255*f+.5f),0,255)));};
  for(U j=0;j<mesh.n;j++,i++){
   V indirect=secondary[i],dir=direction[i];
   emit(sqrtf(indirect.x));emit(sqrtf(indirect.y));emit(sqrtf(indirect.z));emit(sky[i]);
   emit(.5f+.5f*dir.x);emit(.5f+.5f*dir.y);emit(.5f+.5f*dir.z);emit(sqrtf(keyLight[i].x)*.5f);
  }
 }
}
