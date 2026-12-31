"""Constrain the foreshortened entrance of KV9 B using overlapping cameras."""
import cv2 as cv
import numpy as np
from b_walls import ramp
from focus import axis_gain


def station(s,d,length):
    # Residual horizontal parallax in camera 243 (metres, relative to 176
    # and 198). Feature offsets at 7.8, 8.4, 9, 9.75, 10.2, 10.65 m are
    # approximately .08, .17, .24, .32, .40, .46 m down the middle.
    # The mismatch accelerates towards the floor and the projecting disk.
    # Hold the correction across the disk and relax up to the door jamb,
    # where there is no second view. Keep the abscissa strictly increasing.
    x=np.minimum(s,10.76)
    rise=np.float32(.124)*np.maximum(x-7.13,0)
    shift=(rise+.032*ramp((x-9.8)/.92)+.065*ramp((d-2.08)/.58)
           -.032*ramp((1.22-d)/.8))*ramp((x-7.13)/.59)
    return s-shift*(1-ramp((s-11.41)/(length-11.41)))


def surface(chip):
    # A 24 cm square of unpainted plaster between the beak and the disk
    # in the registered 198 close-up. Discard phase (all spatial content)
    # and keep only its fine-scale power spectrum. The noise is continuous
    # across the plate cut. It contains no borrowed inscriptions or shapes.
    y=cv.cvtColor(chip[1560:1816,2300:2556],cv.COLOR_BGR2GRAY).astype('float32')
    y-=cv.GaussianBlur(y,(0,0),7)
    window=cv.createHanningWindow((256,256),cv.CV_32F)
    spectrum=cv.dft(y*window,flags=cv.DFT_COMPLEX_OUTPUT)
    mag=cv.magnitude(spectrum[...,0],spectrum[...,1])
    mag=cv.GaussianBlur(mag,(7,7),1.3)
    impulse=cv.idft(cv.merge([mag,np.zeros_like(mag)]),flags=cv.DFT_REAL_OUTPUT|cv.DFT_SCALE)
    kernel=np.fft.fftshift(impulse)[108:149,108:149]*cv.createHanningWindow((41,41),cv.CV_32F)
    kernel/=np.linalg.norm(kernel)
    h,w=chip.shape[:2]
    rng=np.random.default_rng(701)
    def band(step):
        noise=rng.standard_normal((h//step,w//step),dtype=np.float32)
        return cv.resize(cv.filter2D(noise,-1,kernel),(w,h),interpolation=cv.INTER_CUBIC)
    return 4*band(2)+4.5*band(5)


def restore_entrance(chip,weight):
    # Work at four samples per 15 mm across the grain but keep all rows.
    # The native camera resolves about 24 to 45 px/m across this stretch.
    # Suppress fine horizontal streaks before axial deconvolution. Leave
    # the two better-resolved cameras untouched even in partial overlaps.
    h,w=chip.shape[:2]
    y=cv.cvtColor(chip,cv.COLOR_BGR2GRAY)
    small=cv.resize(y,(w//4,h),interpolation=cv.INTER_AREA).astype('float32')
    fine=small-cv.GaussianBlur(small,(1,37),0,sigmaY=6)
    filtered=small-.95*fine*np.exp(-(fine/38)**2)
    x=np.arange(filtered.shape[1],dtype=np.float32)[None,:]/filtered.shape[1]
    a=ramp((x-.15)/.85)
    delta=filtered-small+1.18*((1-a)*axis_gain(filtered,4.8,True)+a*axis_gain(filtered,7.5,True))
    delta=cv.resize(delta,(w,h),interpolation=cv.INTER_CUBIC)
    mix=weight*ramp((np.arange(w,dtype=np.float32)[None,:]-30)/317)
    adj=24*np.tanh((delta+surface(chip))/24)*mix
    chip[:]=np.uint8(np.clip(chip+adj[...,None]+.5,0,255))
