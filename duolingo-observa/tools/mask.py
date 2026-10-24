"""Person mattes for the face frames (frame-break / text behind Pedro): python -I tools/mask.py <root>
MediaPipe selfie_multiclass (class 0 = background); soft matte = 1 - p(background), smoothed over 3 frames."""
import sys
from pathlib import Path
import numpy as np
import mediapipe as mp
from PIL import Image, ImageFilter
R = Path(sys.argv[1])
src = sorted((R / 'assets/face').glob('f*.jpg')); out = R / 'assets/mask'; out.mkdir(exist_ok=True)
opts = mp.tasks.vision.ImageSegmenterOptions(base_options=mp.tasks.BaseOptions(model_asset_path=str(R / 'models/selfie_multiclass.tflite')),
                                             running_mode=mp.tasks.vision.RunningMode.IMAGE, output_confidence_masks=True)
seg = mp.tasks.vision.ImageSegmenter.create_from_options(opts)
prev = []; last = None
for i, f in enumerate(src):
    im = Image.open(f).convert('RGB').resize((360, 640), Image.LANCZOS)
    r = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(im)))
    m = 1 - r.confidence_masks[0].numpy_view().astype(np.float32).squeeze()
    # a jump cut (prep.py silence trim) resets the 3-frame smoothing, or two poses ghost into one matte
    g = np.asarray(im.convert('L').resize((90, 160)), np.float32)
    if last is not None and np.mean(np.abs(g - last)) > 12: prev = []
    last = g
    prev = (prev + [m])[-3:]
    m = np.clip((np.mean(prev, 0) - .35) / .3, 0, 1)
    a8 = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)); la = Image.new('LA', a8.size, 255); la.putalpha(a8); la.save(out / (f.stem + '.png'))  # matte in ALPHA: canvas compositing reads alpha
    if i % 200 == 0: print(i, len(src))
