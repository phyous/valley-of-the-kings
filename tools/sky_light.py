import cv2 as cv
import numpy as np

def ceiling_cast(photo, key):
    # The railing is already present in both source photographs as a cast
    # shadow. It would be lit a second time by the modelled visitor lamps.
    # Estimate the illuminant from the brighter plaster in small transverse
    # strips, ignoring the dark signs. Interpolate the unshadowed baseline
    # between the two shoulders. Apply gain only, with no moved image data.
    across = key == 'c-sky'
    plate = photo if across else cv.transpose(photo)
    h, w = plate.shape[:2]
    # C has a hard lower edge and a softer penumbra on the far side.
    # B includes surviving blue pigment along the axis. Use a broader, more
    # conservative luminance correction there so the painted blue survives.
    bins, rows = (12, 192) if across else (20, 128)
    preview = cv.resize(plate, (bins*120, rows*6), interpolation=cv.INTER_AREA)
    strips = preview.reshape(rows, 6, bins, 120, 3)
    plaster = np.float32(np.percentile(strips, 86, axis=(1, 3)))
    lo, hi = (.425, .74) if across else (.32, .74)
    y = np.float32(np.arange(rows)+.5) / rows
    def shoulder(at):
        return plaster[np.abs(y-at)<.019].mean(0)
    t = np.clip((y-lo)/(hi-lo),0,1)[:,None,None]
    target = (1-t)*shoulder(lo) + t*shoulder(hi)
    if across:
        gain = np.clip(target/np.maximum(plaster, 30), 1, [2.12, 1.94, 1.78])
        gain = cv.GaussianBlur(np.float32(gain), (0,0), .58, sigmaY=.72)
    else:
        ratio = target[...,1] / np.maximum(plaster[...,1], 30)
        gain = cv.GaussianBlur(np.clip(ratio, 1, 1.68), (0,0), 1, sigmaY=2)
        gain = 1+(gain[...,None]-1)*np.float32([.96,.94,.87])
        # The lower plaster in 176 carries a warm secondary cast. Blend
        # gradually to channel-specific gains after the blue field ends.
        weight = np.clip((np.arange(bins)-9)/3,0,1)[None,:,None]
        neutral = cv.GaussianBlur(np.clip(target/np.maximum(plaster, 30),1,1.92), (0,0), .7, sigmaY=1.25)
        gain = np.float32(gain*(1-weight) + neutral*weight)
    edge = np.clip(np.minimum(y-lo,hi-y)/.045,0,1)[:,None,None]
    gain = 1+(gain-1)*edge**2*(3-2*edge)
    result = plate * cv.resize(gain, (w,h), interpolation=cv.INTER_CUBIC)
    return result if across else cv.transpose(result)
