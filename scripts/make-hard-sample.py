"""
Builds the fourth sample: a bad scan.

The first three samples are clean, and every record in them grounds. This one is
what a phone photo of a fax looks like: low resolution, blurred, noisy, slightly
crooked, saved as a compressed JPEG. The pipeline is expected to read it, extract
what it can, and mark anything it cannot prove against the page as unverified.

Synthetic like the others: no real party, no real debt, no real person.
"""
import io
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(__file__), "..", "samples")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

LINES = [
    ("AVIS DE RETARD DE PAIEMENT", 15),
    ("", 8),
    ("SARL ATLAS EMBALLAGE - 14 rue des Orangers, Casablanca", 9),
    ("", 8),
    ("Facture n 2027-118 du 4 janvier 2027", 9),
    ("Montant du : 47 250 MAD", 9),
    ("", 8),
    ("Sauf reglement sous 8 jours, une penalite de 1 % par mois", 9),
    ("de retard sera appliquee au montant du, conformement a", 9),
    ("l'article 5 du contrat cadre.", 9),
    ("", 8),
    ("Le service comptabilite", 9),
]


def build():
    random.seed(7)
    # Render small: this is the resolution of a fax, not of a document.
    w, h = 720, 1000
    img = Image.new("L", (w, h), 246)
    draw = ImageDraw.Draw(img)
    y = 70
    for text, size in LINES:
        if text:
            font = ImageFont.truetype(FONT, int(size * 1.7))
            draw.text((60, y), text, font=font, fill=40)
        y += size * 4
    # A fold or a stain across the line that carries the amount. This is the
    # part of the page that matters most and the part least likely to survive.
    stain = Image.new("L", (w, h), 0)
    sd = ImageDraw.Draw(stain)
    sd.ellipse((300, 292, 560, 336), fill=190)
    stain = stain.filter(ImageFilter.GaussianBlur(6))
    img = Image.composite(Image.new("L", (w, h), 150), img, stain)
    img = img.rotate(1.8, resample=Image.BICUBIC, fillcolor=246)
    img = img.filter(ImageFilter.GaussianBlur(1.7))
    pixels = img.load()
    for _ in range(100000):
        x = random.randrange(w)
        yy = random.randrange(h)
        pixels[x, yy] = max(0, min(255, pixels[x, yy] + random.randint(-70, 70)))
    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="JPEG", quality=24)
    buf.seek(0)

    path = os.path.join(OUT, "avis-retard-scan.pdf")
    c = canvas.Canvas(path, pagesize=A4)
    c.drawImage(__import__("reportlab").lib.utils.ImageReader(buf), 0, 0, width=A4[0], height=A4[1])
    c.save()
    return path


if __name__ == "__main__":
    print(build())
