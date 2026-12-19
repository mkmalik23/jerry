"""Placeholder character cut-outs (RGBA busts) until the creator's real images are copied in.
Each is a dark rim-lit silhouette with a few identifying shapes, labelled PLACEHOLDER."""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'public', 'chars'))
W, H = 900, 1200
GOLD, CRIMSON, SKIN, VIOLET = (212, 175, 55), (120, 14, 14), (58, 40, 30), (150, 90, 220)
try:
    FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 34)
except OSError:
    FONT = ImageFont.load_default()


def bust(d, robe, skin=SKIN):
    d.polygon([(90, H), (150, 860), (300, 760), (600, 760), (750, 860), (810, H)], fill=robe)   # shoulders
    d.rectangle([390, 640, 510, 790], fill=skin)                                                  # neck
    d.ellipse([300, 300, 600, 680], fill=skin)                                                    # head


def finish(img, name, aura=None, rim=(255, 190, 110)):
    a = img.split()[3]
    edge = a.filter(ImageFilter.MaxFilter(9)).point(lambda v: 255 if v > 0 else 0)
    rim_layer = Image.new('RGBA', img.size, rim + (0,)); rim_layer.putalpha(Image.eval(edge, lambda v: int(v * 0.9)))
    rim_layer.paste((0, 0, 0, 0), mask=a)
    rim_layer = rim_layer.filter(ImageFilter.GaussianBlur(3))
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    if aura:                                    # Vespera-only royal aura (gold + faint violet)
        g = Image.new('RGBA', img.size, aura + (0,)); g.putalpha(a.filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(28)).point(lambda v: int(v * 0.55)))
        out = Image.alpha_composite(out, g)
    out = Image.alpha_composite(out, rim_layer); out = Image.alpha_composite(out, img)
    d = ImageDraw.Draw(out)
    tag = f'PLACEHOLDER · {name}'
    w = d.textlength(tag, font=FONT)
    d.rectangle([(W - w) / 2 - 16, H - 74, (W + w) / 2 + 16, H - 22], fill=(0, 0, 0, 200))
    d.text(((W - w) / 2, H - 68), tag, font=FONT, fill=(234, 227, 210, 255))
    out.save(f'{P}/{name.lower()}.png')


def new():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)

# Vespera: blunt bob + bangs, gold diadem with crimson gem, turquoise-gold collar
im, d = new(); bust(d, (20, 60, 70))
d.pieslice([270, 270, 630, 700], 180, 360, fill=(12, 10, 10)); d.rectangle([270, 470, 335, 640], fill=(12, 10, 10)); d.rectangle([565, 470, 630, 640], fill=(12, 10, 10))
d.rectangle([300, 400, 600, 440], fill=(12, 10, 10))
d.rectangle([300, 380, 600, 398], fill=GOLD); d.ellipse([435, 365, 465, 400], fill=(170, 20, 30))
for i, c in enumerate([GOLD, (30, 150, 150), GOLD]):
    d.arc([250 + i * 18, 700 + i * 18, 650 - i * 18, 900 - i * 18], 0, 180, fill=c, width=16)
finish(im, 'Vespera', aura=(220, 170, 90))
# Philip II: beard, gold wreath, scar over the right eye, crimson cloak
im, d = new(); bust(d, CRIMSON)
d.polygon([(330, 540), (570, 540), (540, 720), (450, 760), (360, 720)], fill=(25, 18, 14))
d.arc([300, 290, 600, 520], 200, 340, fill=GOLD, width=22)
d.line([(500, 420), (540, 520)], fill=(140, 60, 50), width=10)
finish(im, 'Philip')
# Alexander: tousled lion-mane hair, no beard, white chiton + gold clasp
im, d = new(); bust(d, (200, 190, 170))
for x in range(290, 620, 40): d.ellipse([x - 40, 250, x + 40, 360], fill=(95, 65, 30))
d.ellipse([480, 820, 520, 860], fill=GOLD)
finish(im, 'Alexander')
# Pausanias: bodyguard helmet with crest, bronze cuirass
im, d = new(); bust(d, (110, 75, 35))
d.pieslice([290, 260, 610, 600], 180, 360, fill=(120, 85, 40)); d.rectangle([290, 430, 340, 600], fill=(120, 85, 40)); d.rectangle([560, 430, 610, 600], fill=(120, 85, 40))
d.polygon([(380, 280), (450, 140), (520, 280)], fill=CRIMSON)
finish(im, 'Pausanias', rim=(140, 170, 255))
# Attalus: older noble, short beard, raised goblet
im, d = new(); bust(d, (60, 40, 70))
d.polygon([(350, 560), (550, 560), (520, 690), (380, 690)], fill=(80, 70, 60))
d.rectangle([700, 560, 760, 640], fill=GOLD); d.rectangle([650, 640, 730, 860], fill=(60, 40, 70))
finish(im, 'Attalus')
print(sorted(os.listdir(P)))
