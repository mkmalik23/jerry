"""Remove burned-in captions from frames grabbed out of a finished video (test stills only).
Caption band in this source: y ~1350-1450 of 1920. Bright thin strokes found by top-hat, then inpainted."""
import cv2, sys, numpy as np
def clean(src, dst, y0=1345, y1=1450):
    im = cv2.imread(src); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    th = cv2.morphologyEx(g, cv2.MORPH_TOPHAT, cv2.getStructuringElement(cv2.MORPH_RECT, (19, 19)))
    m = np.zeros_like(g); band = th[y0:y1]
    m[y0:y1] = ((band > 45) & (g[y0:y1] > 150)).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((7, 7), np.uint8), iterations=2)
    cv2.imwrite(dst, cv2.inpaint(im, m, 9, cv2.INPAINT_TELEA))
if __name__ == '__main__':
    for a in sys.argv[1:]:
        s, d = a.split('='); clean(s, d)
