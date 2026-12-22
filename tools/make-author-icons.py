import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps
SRC=sys.argv[1]; OUT=sys.argv[2]  # usage: python3 tools/make-author-icons.py photo.jpg public
FONT=sys.argv[3] if len(sys.argv)>3 else 'Unbounded-Bold.ttf'; NAVY=(29,74,134); WHITE=(255,255,255)
im=Image.open(SRC).convert('RGB')
# Page portrait 4:5
im.crop((268,440,548,790)).resize((800,1000),Image.LANCZOS).save(OUT+'/author/julia.jpg',quality=86,progressive=True)
face=im.crop((312,462,502,652)).resize((1024,1024),Image.LANCZOS)

def icon(S, safe):
    """Navy tile, round portrait with white ring, 'Julia Polyglot' below. safe = fraction of the tile used (maskable needs ~0.8)."""
    s=S*4; img=Image.new('RGB',(s,s),NAVY); d=ImageDraw.Draw(img)
    box=s*safe; off=(s-box)/2
    dia=int(box*0.66); cx=s//2; cy=int(off+box*0.40)
    ring=int(dia*0.05)
    d.ellipse((cx-dia//2-ring,cy-dia//2-ring,cx+dia//2+ring,cy+dia//2+ring),fill=WHITE)
    f=face.resize((dia,dia),Image.LANCZOS); m=Image.new('L',(dia,dia),0); ImageDraw.Draw(m).ellipse((0,0,dia-1,dia-1),fill=255)
    img.paste(f,(cx-dia//2,cy-dia//2),m)
    fs=int(box*0.105); font=ImageFont.truetype(FONT,fs)
    txt='Julia Polyglot'
    while d.textlength(txt,font=font)>box*0.94: fs-=2; font=ImageFont.truetype(FONT,fs)
    ty=int(off+box*0.84)
    d.text((cx,ty),txt,font=font,fill=WHITE,anchor='mm')
    return img.resize((S,S),Image.LANCZOS)
def round_only(S):
    s=S*4; img=Image.new('RGBA',(s,s),(0,0,0,0)); d=ImageDraw.Draw(img)
    d.ellipse((0,0,s-1,s-1),fill=NAVY+(255,)); dia=int(s*0.9); o=(s-dia)//2
    m=Image.new('L',(dia,dia),0); ImageDraw.Draw(m).ellipse((0,0,dia-1,dia-1),fill=255)
    img.paste(face.resize((dia,dia),Image.LANCZOS),(o,o),m); return img.resize((S,S),Image.LANCZOS)
I=OUT+'/icons/'
icon(512,0.96).save(I+'icon-512.png'); icon(192,0.96).save(I+'icon-192.png')
icon(512,0.80).save(I+'maskable-512.png'); icon(192,0.80).save(I+'maskable-192.png')
icon(180,0.96).save(I+'apple-touch-icon.png')
round_only(32).save(I+'favicon-32.png')
round_only(256).save(OUT+'/author/julia-round.png')
