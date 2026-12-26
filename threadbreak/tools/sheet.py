import sys
from PIL import Image
out,cols,w,*fs=sys.argv[1:]; cols=int(cols); w=int(w); ims=[]
for f in fs:
    try: im=Image.open(f).convert('RGB')
    except Exception: im=Image.new('RGB',(w,w//2))
    ims.append(im.resize((w,int(im.height*w/im.width))))
h=max(i.height for i in ims); rows=-(-len(ims)//cols); S=Image.new('RGB',(w*cols,h*rows))
for i,im in enumerate(ims): S.paste(im,(i%cols*w,i//cols*h))
S.save(out)
