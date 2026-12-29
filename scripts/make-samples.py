"""
Builds the three sample documents used by the evaluation set.

They are synthetic on purpose: no real contract, no real party, no real person.
Each one exercises a different path through the pipeline - a text PDF, a scan
with no text layer, and an Arabic document with right-to-left text.
"""
import os

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(__file__), "..", "samples")
os.makedirs(OUT, exist_ok=True)


def contract():
    path = os.path.join(OUT, "contrat-fourniture.pdf")
    c = canvas.Canvas(path, pagesize=A4)
    w, h = A4
    y = h - 30 * mm
    lines = [
        ("Contrat de fourniture", 16, True),
        ("Entre les soussignes :", 10, False),
        ("La societe ATLAS EMBALLAGE SARL, 14 rue des Orangers, Casablanca, ci-apres le Fournisseur,", 10, False),
        ("et la societe MENARA DISTRIBUTION SARL, 3 avenue Hassan II, Rabat, ci-apres le Client.", 10, False),
        ("", 10, False),
        ("Article 2 - Livraison", 11, True),
        ("Le Fournisseur livre les marchandises dans un delai de 15 jours calendaires a compter de la", 10, False),
        ("date de commande. Tout retard de livraison superieur a 5 jours entraine une penalite de", 10, False),
        ("0,5 % du montant total de la commande par jour de retard, plafonnee a 10 % du montant.", 10, False),
        ("", 10, False),
        ("Article 5 - Paiement", 11, True),
        ("Le Client regle chaque facture dans un delai de 30 jours suivant la date de facturation.", 10, False),
        ("Tout retard de paiement entraine des interets de retard au taux de 1 % par mois.", 10, False),
        ("", 10, False),
        ("Article 8 - Duree et renouvellement", 11, True),
        ("Le present contrat est conclu pour une duree de 12 mois a compter du 1er janvier 2027.", 10, False),
        ("Il est renouvele tacitement pour une duree identique, sauf denonciation par l'une des parties", 10, False),
        ("notifiee par lettre recommandee au moins 60 jours avant la date d'echeance.", 10, False),
        ("", 10, False),
        ("Article 11 - Confidentialite", 11, True),
        ("Chaque partie s'engage a ne pas divulguer les informations commerciales de l'autre partie", 10, False),
        ("pendant toute la duree du contrat et pendant 2 ans apres son terme.", 10, False),
        ("", 10, False),
        ("Fait a Casablanca, le 12 decembre 2026.", 10, False),
    ]
    for text, size, bold in lines:
        c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        c.drawString(25 * mm, y, text)
        y -= (7 if size >= 11 else 6) * mm
    c.save()
    return path


def scanned_letter():
    """An image-only PDF: the vision path has to read this one."""
    img = Image.new("RGB", (1240, 1754), "white")
    d = ImageDraw.Draw(img)
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 26)
    bold = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 30)
    d.text((90, 90), "MENARA DISTRIBUTION SARL", font=bold, fill="black")
    d.text((90, 140), "3 avenue Hassan II, Rabat", font=font, fill="black")
    body = [
        "Rabat, le 18 decembre 2026",
        "",
        "Objet : mise en demeure de livrer",
        "",
        "Madame, Monsieur,",
        "",
        "Par courrier du 2 decembre 2026, nous vous avons commande 400 palettes",
        "de carton double cannelure pour un montant total de 184 000 MAD.",
        "",
        "A ce jour, aucune livraison n'a ete recue. Nous vous mettons en demeure",
        "de livrer les marchandises dans un delai de 10 jours ouvres a compter de",
        "la reception de la presente.",
        "",
        "A defaut, nous appliquerons la penalite prevue a l'article 2 du contrat,",
        "soit 0,5 % du montant de la commande par jour de retard, et nous nous",
        "reserverons le droit de resilier la commande.",
        "",
        "Veuillez agreer, Madame, Monsieur, l'expression de nos salutations distinguees.",
        "",
        "Le Directeur des achats",
        "N. Bennani",
    ]
    y = 230
    for line in body:
        d.text((90, y), line, font=font, fill="black")
        y += 44
    png = os.path.join(OUT, "_lettre.png")
    img.save(png)
    path = os.path.join(OUT, "lettre-mise-en-demeure.pdf")
    c = canvas.Canvas(path, pagesize=A4)
    c.drawImage(png, 0, 0, width=A4[0], height=A4[1])
    c.save()
    os.remove(png)
    return path


def arabic_addendum():
    path = os.path.join(OUT, "avenant-bail-ar.pdf")
    c = canvas.Canvas(path, pagesize=A4)
    w, h = A4
    pdfmetrics.registerFont(TTFont("DejaVu", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
    c.setFont("DejaVu", 13)
    y = h - 30 * mm
    lines = [
        "ملحق عقد كراء",
        "",
        "بين المكري: شركة العقار المغربي، الكائن مقرها في الدار البيضاء.",
        "والمكتري: شركة سند للتجارة، الكائن مقرها في الدار البيضاء.",
        "",
        "المادة 3 - مدة الكراء",
        "تمدد مدة الكراء لمدة 24 شهرا ابتداء من فاتح فبراير 2027.",
        "",
        "المادة 4 - الثمن",
        "حدد ثمن الكراء الشهري في 9 500 درهم، يؤدى في أجل 5 أيام من بداية كل شهر.",
        "كل تأخير في الأداء يترتب عنه غرامة قدرها 2 % من المبلغ المستحق.",
        "",
        "المادة 7 - الإشعار",
        "على المكتري إشعار المكري برغبته في عدم التجديد قبل 90 يوما من نهاية المدة.",
    ]
    for line in lines:
        c.drawRightString(w - 25 * mm, y, line)
        y -= 9 * mm
    c.save()
    return path


if __name__ == "__main__":
    for fn in (contract, scanned_letter, arabic_addendum):
        print(fn())
