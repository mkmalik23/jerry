"""Depth maps for painted stills with MiDaS v2.1 small (ONNX, CPU). Output: <name>_depth.png, near = bright."""
import cv2, numpy as np, onnxruntime as ort, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
sess = ort.InferenceSession(f'{ROOT}/tools/models/midas/model-small.onnx', providers=['CPUExecutionProvider'])
inp = sess.get_inputs()[0].name
for path in sys.argv[1:]:
    im = cv2.cvtColor(cv2.imread(path), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    h, w = im.shape[:2]
    x = cv2.resize(im, (256, 256), interpolation=cv2.INTER_CUBIC)
    x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
    d = sess.run(None, {inp: x})[0].squeeze()
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC)
    d = (d - np.percentile(d, 1)) / (np.percentile(d, 99) - np.percentile(d, 1) + 1e-6)
    d = np.clip(d, 0, 1)
    d = cv2.bilateralFilter((d * 255).astype(np.uint8), 9, 40, 9)          # keep edges, smooth noise
    d = cv2.GaussianBlur(d, (0, 0), 3)                                       # soften seams for parallax
    cv2.imwrite(path.replace('.png', '_depth.png'), d)
    print('depth', os.path.basename(path))
