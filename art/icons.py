"""Makes the launcher icon, TV banner and LG icons from the rendered pictures of Nan. Run from the project folder; needs Pillow."""
from PIL import Image, ImageDraw, ImageFont
import os
nan=Image.open('art/out/happy.png').convert('RGBA'); s=nan.width/900; WALL=(64,34,58); PINK=(255,127,168)
face=nan.crop(tuple(int(v*s) for v in (235,30,665,460)))
def icon(n,r=.2):
    im=Image.new('RGBA',(n*4,n*4)); ImageDraw.Draw(im).rounded_rectangle((0,0,n*4-1,n*4-1),int(n*4*r),fill=WALL+(255,)); f=face.resize((int(n*4*.92),)*2,Image.LANCZOS); m=im.copy(); m.paste(f,(int(n*4*.04),int(n*4*.08)),f); out=Image.new('RGBA',im.size); out.paste(m,(0,0),im.split()[3]); return out.resize((n,n),Image.LANCZOS)
def banner(w,h):
    im=Image.new('RGB',(w*2,h*2),WALL); q=int(h*2*1.12); f=nan.resize((q,q),Image.LANCZOS); im.paste(f,(int(-q*.06),int(-h*.03)),f); d=ImageDraw.Draw(im); font=ImageFont.truetype('web/lilita.ttf',int(h*.62))
    for i,t in enumerate(("Nan’s","Telly")): d.text((int(w*1.06),int(h*(.36+.62*i))),t,font=font,fill=PINK if i else (255,243,228))
    return im.resize((w,h),Image.LANCZOS)
R='android/app/src/main/res/'; icon(192).save(R+'mipmap-xxhdpi/icon.png'); banner(640,360).save(R+'drawable-xhdpi/banner.png'); os.makedirs('lg',exist_ok=True); icon(80).save('lg/icon.png'); icon(130).save('lg/largeIcon.png'); icon(512).save('art/out/icon.png')
I='ios/App/Assets.xcassets/AppIcon.appiconset/'; os.makedirs(I,exist_ok=True); b=Image.new('RGB',(1024,1024),WALL); f=icon(1024,0); b.paste(f,(0,0),f); b.save(I+'icon.png')
