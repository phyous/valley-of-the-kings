"""Build the East Valley mesh. Run under work/ext with dem.tif and kings.osm.
Requires rasterio, scipy, numpy, opencv-python-headless and pydelatin.
Coordinates are local metres, order east / up / south. Origin 25.74083,32.60222.
"""
from pathlib import Path
import xml.etree.ElementTree as ET
import numpy as np
import rasterio, cv2, gzip, json
from scipy.ndimage import gaussian_filter
from pydelatin import Delatin
out=Path('../../public/valley')
n=1793
rng=np.random.default_rng(1859)
def sat(t): return np.clip(t,0,1)
def smooth(a,b,x):
    v=sat((x-a)/(b-a))
    return v*v*(3-2*v)
def noise(size):
    grid=rng.standard_normal((round(n*.25/size),)*2,dtype=np.float32)
    return cv2.resize(grid,(n,n),interpolation=cv2.INTER_CUBIC)
def metres(u):
    return u*(1+np.maximum(abs(u)-120,0)**3*.000003)
ix=np.arange(n,dtype=np.float32)
world=metres((ix-(n-1)/2)*.25)
x,z=np.meshgrid(world-60,world+65)
with rasterio.open('dem.tif') as f:
    a,b=~f.transform*(32.60222+x.astype('float64')/100300,25.74083-z.astype('float64')/110800)
    raw=cv2.remap(f.read(1),(a-.5).astype('f'),(b-.5).astype('f'),cv2.INTER_CUBIC)-177.
print('elevation', raw.min(),raw.max())
root=ET.parse('kings.osm')
nodes={t.get('id'):((float(t.get('lon'))-32.60222)*100300,(25.74083-float(t.get('lat')))*110800) for t in root.iter('node')}
paths=[]
def pix(pts):
    return np.rint(np.interp(np.array(pts)+[60,-65],world,ix)).astype('int32')
for t in root.iter('way'):
    d={item.get('k'):item.get('v') for item in t.findall('tag')}
    if 'highway' not in d or d.get('tunnel') or d.get('level','').startswith('-'):continue
    pts=[nodes[v.get('ref')] for v in t.findall('nd')]
    if max(abs(pts[0][0]+60),abs(pts[0][1]-65))>215 or d['highway']=='path':continue
    w=3.1 if d['highway']=='pedestrian' else 1.8
    if len(pts)>10 and pts[0][0]>60 and pts[0][1]<0: w=5.3
    paths.append((w,pts))
paths.extend([(4,[(-84,59),(-73,67),(-67,62),(-72,40),(-75,45)]),(3,[(-68,35),(-66,61)]),
              (4,[(-110,78),(-80,67)]),(2,[(-70,41),(-60,43)]),(4,[(-110,83),(-110,78)]),
              (4,[(76,-113),(96,-157),(171,-241)])])
(out/'paths.json').write_text(json.dumps([[[round(i,1),round(j,1)] for i,j in p] for w,p in paths],separators=(',',':')))
base=np.zeros((n,n),np.uint8)
track=base.copy()
for width,pts in paths:
    cv2.polylines(track,[pix(pts)],False,1,round(width*7))
    cv2.polylines(base,[pix(pts)],False,1,round(8*(width+1.45)))
# Open courts and rock-cut approaches around entrances.
for poly in [
    [(-92,42),(-84,29),(-74,23),(-53,20),(-38,20),(-26,35),(-38,42),(-40,72),(-68,76),(-82,72),(-97,57)],
    [(-116,-3),(-83,6),(-61,22),(-50,30),(-70,38),(-105,16),(-117,11)],
    [(-12,0),(-18,27),(-30,18)], [(-121,79),(-87,61),(-74,84),(-116,92)],
    [(-39,81),(-53,82),(-29,107),(-14,98),(-7,96)], [(-142,82),(-112,78),(-139,95)],
    [(-64,7),(-48,11),(-49,24),(-62,22)], [(-9,95),(8,102),(7,115),(-2,116)]
]:
    cv2.fillPoly(base,[pix(poly)],1)
def distance(mask):
    return cv2.distanceTransform(1-mask,cv2.DIST_L2,5)*.25
d=distance(base)
dist=distance(track)
path=1-smooth(.05,1.05,dist+noise(1.8)*.19+noise(.3)*.13)
near=np.maximum(abs(x+60),abs(z-65))
d=gaussian_filter(d,4)
# Copernicus cells cannot resolve the edges of the wadi. Sculpt talus and
# eroded limestone shelves near mapped paths, keeping the regional ridge heights.
d=np.maximum(0,d+smooth(0,9,d)*(noise(6)*1.4+noise(1.7)*.41+noise(.7)*.12))
floor=(.033*(z-65)-.017*(x+60))*.82
rough=noise(16)*1.86+noise(6)*.68+noise(2.5)*.25+noise(.95)*.12+noise(.43)*.045
mass=np.maximum(0,raw-floor)
steep=smooth(3,17,mass+noise(11)*5)
ledge=smooth(2,12,d)*steep
slope=d*(.66+steep*.28) + ledge*6
height=np.minimum(slope, mass*.87+d*.23)
height=height*(1-smooth(19,58,d))+mass*smooth(19,58,d)
height=floor+height+smooth(.4,14,d)*rough
h=height*(1-smooth(139,208,near))+(raw+rough*1.7)*smooth(139,208,near)
# Differential weathering of bedding planes
rock=smooth(0,6,d)*smooth(1,9,h-floor)*smooth(180,95,near)
v=h+noise(15)*.34+noise(4)*.15+noise(1)*.04
h+=(np.sin(v*1.14)*.46+np.sin(v*3.25)*.122+np.sin(v*6.82)*.051)*rock
h+=(noise(3)*.067+noise(.8)*.032)*(1-.88*path)
h=gaussian_filter(h,.67)
# Cut retaining walls and stairs with the same coordinates as the architecture.
for key,k,X,Z,dx,dz,length,width in json.loads(Path('../../src/entries.json').read_text()):
    along=(x-X)*dx+(z-Z)*dz
    side=np.abs((x-X)*dz-(z-Z)*dx)
    inside=smooth(width/2+.37,width/2-.03,side)*smooth(length+.45,length,along)*smooth(-.4,.35,along)
    edge=.82*(.033*(Z-65)-.017*(X+60))
    if key == 'kv17':
        # Sheet 2 section. A short visitor stair and a level landing precede
        # the deep staircase down to Gate B. Keep the mesh below each tread.
        depth = 1.305*sat(along/2.12) + 6.498*sat((along-6.05)/8.40)
        inside = smooth(width/2+.55,width/2+.16,side)*smooth(length+.75,length+.21,along)*smooth(-.35,.05,along)
        bed = edge-.39-depth
    elif key == 'kv62':
        # The modern stair enters from the north. The ancient flight is
        # perpendicular to it and runs west from the side of the landing.
        across = (x-X)*dz-(z-Z)*dx
        run = 1.45-across
        width_mask = smooth(1.39,1.06,np.abs(along-10.65))
        stair = width_mask*smooth(6.45,5.95,run)*smooth(.24,.8,run)
        inside = smooth(width/2+.58,width/2+.12,side)*smooth(length+.52,length+.13,along)*smooth(-.35,.05,along)
        inside = np.maximum(inside, stair)
        bed = edge-.36-1.84*sat(along/3.26)-3.805*sat((run-.81)/4.8)*stair
    elif key == 'kv9':
        # The 30 m grid cannot resolve the walls of entryway A. Follow
        # the TMP longitudinal section and taper the bank into the DEM.
        reach = sat(along / (length-2.85))
        brow = edge + 1.53 + 4.93*reach
        shoulder = smooth(-.6, 2., along)*smooth(length+8.,length+1.,along)*smooth(12.,2.1+3.55*reach**3,side)
        h = np.maximum(h,h+(brow-h)*shoulder)
        inside = smooth(width/2+.65,width/2+.17,side)*smooth(length+.76,length+.19,along)*smooth(-.2,.14,along)
        bed = edge-.28-2.22*sat(along/length)
    else:
        bed = edge-.25-3.16*sat(along/length)
    h=h*(1-inside)+bed*inside
    path=np.maximum(path,inside)
# Precompute openness in sixteen azimuths. The sun and smaller prop shadows
# are applied in the viewer from a single, fixed directional depth map.
occlusion=np.zeros_like(h)
for theta in np.arange(16)*np.pi/8:
    horizon=np.zeros_like(h)
    for r in [2,5,10,20,40,76,122,210,315]:
        delta=np.roll(h,(round(np.sin(theta)*r),round(np.cos(theta)*r)),(0,1))-h
        np.maximum(horizon,delta/(r*.25),out=horizon)
    occlusion+=horizon/np.sqrt(1+horizon*horizon)/16.
ao=np.minimum(1,1-occlusion*1.35*smooth(265,130,near))
light=np.stack([path,ao,sat(.55+noise(4)*.12+noise(14)*.12+noise(.5)*.055)],axis=-1)
cv2.imwrite(str(out/'surface.webp'),np.uint8(sat(light[:,:,::-1])*255),[cv2.IMWRITE_WEBP_QUALITY,88])
# Vary simplification error with distance, retain the near field at high density.
scaled=h/(1+smooth(100,210,near)*5+smooth(200,700,near)*20)
tin=Delatin(scaled,max_error=.076,max_points=134000)
col,row,_=tin.vertices.T.astype(int)
row=n-1-row
ys=h[row,col]
print('mesh',len(row),ys.min(),ys.max())
with gzip.open(out/'valley.bin','wb',compresslevel=9) as f:
    f.write(np.array([len(row),len(tin.triangles)],dtype='<u4').tobytes())
    f.write(np.column_stack((col,row,(ys+100)*135)).astype('<u2').tobytes())
    f.write(tin.triangles.astype('<u4').tobytes())
# Ground sampling and stone distribution grid for collision and instancing
sub=h[384:1409:2,384:1409:2]
with gzip.open(out/'ground.bin','wb') as f:
    f.write(np.rint(sub*200).astype('<i2').tobytes())
    f.write((path[384:1409:2,384:1409:2]*255).astype('u1').tobytes())
