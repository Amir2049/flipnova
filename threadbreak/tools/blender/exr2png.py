"""blender -b -P exr2png.py -- IN.exr OUT.png GAIN : linear picture to a normal one, with a soft shoulder (the game undoes nothing: it reads it as colour)"""
import bpy, sys, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]; im = bpy.data.images.load(a[0]); w, h = im.size; p = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(p); p = p.reshape(-1, 4); c = np.maximum(p[:, :3], 0) * float(a[2])
print('mean', c.mean(0), 'p50', np.percentile(c, 50), 'p99', np.percentile(c, 99)); l = c.max(1, keepdims=True) + 1e-6; t = np.where(l > .6, .6 + .4 * (1 - np.exp(-(l - .6) / .4 / 1.6)), l); c = c * t / l; c = np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-8), 1 / 2.4) - .055)
o = bpy.data.images.new('o', w, h); o.colorspace_settings.name = 'Non-Color'; p[:, :3] = c; p[:, 3] = 1; o.pixels.foreach_set(p.ravel()); o.file_format = 'PNG'; o.filepath_raw = a[1]; o.save()
