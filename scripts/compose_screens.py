# Composes App Store screenshots from real web-export captures (appstore/raw) with a navy caption band.
# 6.9-inch: 1320x2868 (band 561 + capture 1320x2307); 6.5-inch: 1284x2778 (band 546 + capture 1284x2232).
from PIL import Image, ImageDraw, ImageFont
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
CAPS = [('1-light-up', 'Light Up the World'), ('2-ad33', 'Begin in AD\u00a033'), ('3-gifts', 'Unlock 57 Gifts'), ('4-eras', 'Five Eras of History'), ('5-saints', 'Send Regional Missions'), ('6-choose', 'Choose Wisely'), ('7-victory', 'The World Rejoices')]
NAVY, GOLD, WHITE = (11, 30, 61), (242, 193, 78), (255, 255, 255)
def wrap(d, text, font, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur); return lines
for tag, W, H, band, folder in [('69', 1320, 2868, 561, '6.9'), ('65', 1284, 2778, 546, '6.5')]:
    for i, (name, cap) in enumerate(CAPS, 1):
        shot = Image.open('appstore/raw/%s-%s.png' % (tag, name)).convert('RGB')
        assert shot.size == (W, H - band), (name, shot.size)
        img = Image.new('RGB', (W, H), NAVY); img.paste(shot, (0, band))
        d = ImageDraw.Draw(img); size = 132
        while True:
            font = ImageFont.truetype(F, size); lines = wrap(d, cap, font, W - 140)
            if len(lines) <= 2: break
            size -= 6
        lh = size * 1.12; total = lh * len(lines); y = (band - total) / 2 - 10
        for ln in lines:
            d.text((W / 2, y), ln, font=font, fill=WHITE, anchor='ma'); y += lh
        d.rectangle([W / 2 - 90, band - 46, W / 2 + 90, band - 36], fill=GOLD)
        out = 'appstore/screenshots/%s/%02d-%s.png' % (folder, i, name)
        img.save(out); print(out, img.size, size)
