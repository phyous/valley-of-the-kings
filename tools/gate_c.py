"""Gate C, seen from B. The surviving painted area above the visitor
handrail in 209. The title strip in 220 is on the inside left reveal.
Reference coordinates start at column 178 in the 900px view of 209.
"""
from survey_b import *

# The ends of the lintel, jambs and soffit have common camera corners.
TL,TR,BL,BR=(12,52),(493,53),(46.2,117.8),(460.6,117.8)
UL,UR=(79.6,147),(432,147)
views={
    'c-wing':([(46,52),(461,53),BR,BL],(1536,222)),
    'c-jamb-l':([TL,(46,52),(51.3,472),(18.8,472)],(136,1344)),
    'c-jamb-r':([(461,53),TR,(492.6,443),(460.2,443)],(136,1344)),
    'c-soffit':([BL,BR,UR,UL],(1420,318)),
    'c-return':([UR,BR,(460.2,443),(432,425)],(354,1096)),
    'cartouche':([BL,UL,(83,449),(51.3,472)],(764,1130)),
}
# Coordinates on the upright 220 plate and on a 228 x 720 reference
# projection of the complete reveal. Pair the bee, basket, discs, scar
# and lower title. The low camera angle in 209 limits lateral accuracy.
source=[[131,53],[198,53],[130,137],[198,137],[161,171],[74,209],[251,206],
        [163,267],[179,307],[135,365],[201,365],[165,426]]
target=[[70,272],[155,272],[73,365],[157,365],[112,403],[5,447],[216,446],
        [119,518],[132,558],[77,623],[158,623],[117,690]]
A=cv.findHomography(np.float32(source),np.float32(target),0)[0]
plate=transform(np.float32([[6,3],[666,3],[667,897],[1,894]])*S,np.float32(UNIT)*[336,450])
def generate():
    front=cv.imread('work/kv9/full209.jpg')
    for key,(quad,base) in views.items():
        w,h=(1610,3190) if key=='cartouche' else (base[0]*2,base[1]*2)
        hom=transform((np.float32(quad)+[178,0])*S,np.float32(UNIT)*[w,h])
        img=cv.warpPerspective(front,hom,(w,h),flags=cv.INTER_LANCZOS4)
        if key=='cartouche':
            m=np.diag([w/228,h/720,1])@A
            art=cv.warpPerspective(cv.imread('work/kv9/full220.jpg'),m@plate,(w,h),flags=cv.INTER_LANCZOS4)
            x,y=np.meshgrid(np.arange(w,dtype='float32'),np.arange(h,dtype='float32'))
            x,y=cv.perspectiveTransform(cv.merge([x,y]),np.linalg.inv(m)).transpose(2,0,1)
            weight=ramp((np.minimum(x-67,255-x))/24)*ramp((np.minimum(y,449-y)-2)/42)
            img=np.uint8(balance(img)*(1-weight[...,None])+balance(art)*weight[...,None])
        else:
            img=balance(img)
        publish(key,img,base)
if __name__=='__main__':generate()
