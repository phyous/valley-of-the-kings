"""Rectify photographic surfaces of burial chamber J and the axial recess K.
Coordinates are pixels in long-edge previews (after EXIF orientation). Each
quadrilateral contributes to just one physical surface. See notes/chamber-j.md.
"""
from pathlib import Path
import cv2 as cv
import numpy as np

sources={'threshold':[67], 'j-west':[277,279,262,137,247,134,115,130], 'j-vault':[280,281,256,116,75,141], 'j-north':[248,119],
         'j-south':[278], 'j-lid':[99]}
cache={}
hi=Path('work/upper/hi')
hi.mkdir(exist_ok=True,parents=True)

def project(i,xy,w,h,edge=1000):
    if i not in cache:
        cache.clear()
        cache[i]=cv.imread('work/kv9/full%d.jpg'%i)
    img=cache[i]
    if img is None:raise FileNotFoundError(i)
    pts=np.float32(xy).reshape(4,2)*(max(img.shape)/edge)
    dest=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
    return cv.warpPerspective(img,cv.getPerspectiveTransform(pts,dest),(w,h),flags=cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE)

def balance(im,tint=(150,174,191),strength=.68,maximum=1.87):
    # Separate broad falloff of the visitor lighting from the brushwork.
    h,w=im.shape[:2]
    sm=cv.resize(im,(max(8,round(44*w/h)),44),interpolation=cv.INTER_AREA).astype('float32')
    low=cv.GaussianBlur(sm,(0,0),5.4)
    scale=np.clip(np.float32(tint)/(low*strength+sm.mean(axis=(0,1))*(1-strength)+.5),.55,maximum)
    return np.clip(im*cv.resize(scale,(w,h),interpolation=cv.INTER_CUBIC),0,250).astype('uint8')

def pack(tiles):
    # Real edge padding between adjacent faces. Meshes inset by four
    # texels so mipmapped oblique views do not borrow a different sign.
    return np.hstack([cv.copyMakeBorder(x,0,0,12,12,cv.BORDER_REPLICATE) for x in tiles])

def save(name,pic,base):
    img=cv.resize(pic,base,interpolation=cv.INTER_AREA)
    if not cv.imwrite(str(hi/(name+'.png')),pic,[cv.IMWRITE_PNG_COMPRESSION,1]):raise OSError(name)
    if not cv.imwrite('public/kv9/'+name+'.webp',img,[cv.IMWRITE_WEBP_QUALITY,91]):raise OSError(name)
    print(name,pic.shape,flush=True)

if __name__=='__main__':
    # Two inner piers. Crop the visitor camera and rails out of the frame.
    front=[[44,43,197,43,186,516,27,562],[202,44,247,99,242,499,192,509],
           [590,99,630,45,641,510,592,499],[638,67,792,69,801,559,648,518]]
    save('threshold',pack([balance(project(67,q,776,2390,820)) for q in front]),(1480,1104))
    # The ends of the rear atlas are transverse bays. The central four
    # strips are the returns into K and the two cartouche pilasters.
    def bays(side):
        frame=cv.imread(f'work/multiview/west-{side}.png')
        if frame is None:raise FileNotFoundError('Run tools/kv9_west.py first')
        return cv.resize(frame,(2568,2072),interpolation=cv.INTER_LANCZOS4)
    rear=[[220,223,340,221,351,735,227,697],
          [657,221,776,221,787,764,652,775],
          [355,286,423,444,422,594,360,620],[584,444,645,268,647,652,586,595]]
    panels=[balance(project(277,q,740,2072)) for q in rear]
    for i in (0,1):
        # The sign columns are in amber shadow in the photograph.
        p=panels[i]
        panels[i]=cv.addWeighted(p,.45,cv.cvtColor(cv.cvtColor(p,cv.COLOR_BGR2GRAY),cv.COLOR_GRAY2BGR),.55,12)
    # Detached, fractured granite on the ledge and tilted box near the pit.
    # Keep the two original silhouettes. Normalize the colour cast of the
    # blue floor lights against the upper fragments, preserving the cracks.
    north=project(279,[259,591,660,591,660,758,259,758],3056,704)
    grey=cv.cvtColor(north,cv.COLOR_BGR2GRAY).astype(np.float32)
    ground=cv.resize(cv.GaussianBlur(cv.resize(grey,(12,8)),(0,0),1.7),(3056,704))
    neutral=np.clip(grey/(.73*ground+16),.09,2.1)
    granite=np.uint8(np.minimum(244,neutral[:,:,None]*np.float32([89,103,125])))
    # The source lamp is very warm here. Estimate the broad cast separately
    # from the iron-bearing mineral, to avoid relighting an orange highlight.
    raw=project(277,[2,451,183,499,212,686,1,707],1528,704)
    gray=cv.cvtColor(raw,cv.COLOR_BGR2GRAY).astype(np.float32)
    native=np.minimum(np.float32(raw),gray[:,:,None]*1.3)
    broken=np.uint8(np.clip(.16*native + (.74*gray+19)[:,:,None]*np.float32([.87,.96,1.08]),0,167))
    wall=np.hstack([bays('left'),pack(panels),bays('right')])
    base=cv.resize(np.hstack([granite,broken]),(8192,704),interpolation=cv.INTER_LANCZOS4)
    save('j-west',np.vstack([wall,base]),(3040,1030))
    # Ceiling spans the barrel, including the two bands of texts at its springing.
    # kv9_vault.py checks the combined footprint of the six registered cameras.
    vault=cv.imread('work/multiview/vault.png')
    if vault is None:raise FileNotFoundError('Run tools/kv9_vault.py first')
    save('j-vault',balance(vault,(77,108,131),.08,1.24),(2048,1024))
    # Aligned, cropped side walls. Only the documented portions carry paint.
    for k in ['north','south']:
        side=cv.imread('work/multiview/'+k+'.png')
        if side is None:raise FileNotFoundError('Run tools/kv9_lunettes.py first')
        save('j-'+k,balance(side,(151,168,183),.35,1.33),(1800,1361))
    # Keep the full aspect and coordinates of Achilli's oblique photograph.
    # Its two disjoint crops map onto the stone lid and the rear wall of K.
    fig=project(99,[0,0,749,0,749,999,0,999],3000,4000)
    fig[1615:]=balance(fig[1615:],(97,112,128),.12,1.42)
    save('j-lid',fig,(1008,1344))
