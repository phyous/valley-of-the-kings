"""Camera calibrations for the right side of B before projection into metres."""
import cv2 as cv
import numpy as np


# Homographies of the 5712 x 4284 sources into normalized upper-b-sun.
# 243 and 176 look in opposite directions. Manual correspondences on the
# large central losses were refined by matching locally normalized patches.
# 209 is registered to 243 with SIFT in the last columns of the inscription.
WIDE = {
    176: [[-.00067186434084, .00000243429609, 2.65841858371],
          [-.00016636304983, -.00027505358814, .92768463206],
          [-.00037217996281, -.00000239929555, 1.]],
    243: [[.00075752481693, -.00002508949354, -1.43013323652],
          [-.00035372020969, .00023712004595, .41594095236],
          [-.00038198979187, .00001164810861, .99966535320]],
    209: [[.00020098442943, .00002069186818, .31802725875],
          [-.00036120871694, -.00032825523591, 1.60869357374],
          [-.00048261782214, -.00000961021959, 1.34390025689]],
}


def ramp(x):
    x = np.clip(x, 0, 1)
    return x*x*(3 - 2*x)


def correct(src):
    # Modest directional edge contrast in camera space, before perspective
    # stretches each horizontal pixel. Only luminance is adjusted.
    grey = np.float32(cv.cvtColor(src, cv.COLOR_BGR2GRAY))
    fine = grey - cv.GaussianBlur(grey, (7,3), 1.16, sigmaY=.51)
    delta = np.clip(.70*fine, -16., 16.)[:, :, None]
    return np.uint8(np.clip(src + delta + .5, 0, 255))
