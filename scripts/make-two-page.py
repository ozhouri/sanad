"""
Builds a two-page document: a title page, then the clauses.

Why it exists: the badge this tool shows when a record cannot be proven is part
of the product, and the honest way to show it is a document where a record is
real but the page it names does not carry the sentence. A second page is the
cheapest true way to make that possible.

Synthetic, like the other samples.
"""
import os

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(__file__), "..", "samples")

PAGE_ONE = [
    ("CONTRAT CADRE", 18),
    ("Annexe financiere", 13),
    ("", 10),
    ("Entre ATLAS EMBALLAGE SARL et MENARA DISTRIBUTION SARL", 10),
    ("", 10),
    ("Document en deux pages. Les conditions figurent en page 2.", 10),
]

PAGE_TWO = [
    ("Conditions particulieres", 14),
    ("", 8),
    ("Article 1 - Le Client regle la facture dans un delai de 45 jours a compter", 10),
    ("de la date de facturation.", 10),
    ("", 8),
    ("Article 2 - Tout retard de paiement entraine une penalite de 2 % par mois,", 10),
    ("appliquee au montant restant du.", 10),
    ("", 8),
    ("Article 3 - Le Fournisseur livre dans un delai de 20 jours ouvres.", 10),
    ("", 8),
    ("Article 4 - Le contrat est conclu pour 18 mois, renouvelable une fois.", 10),
]


def build():
    path = os.path.join(OUT, "contrat-deux-pages.pdf")
    c = canvas.Canvas(path, pagesize=A4)
    w, h = A4
    for page, lines in ((1, PAGE_ONE), (2, PAGE_TWO)):
        y = h - 40 * mm
        for text, size in lines:
            if text:
                c.setFont("Helvetica-Bold" if size > 12 else "Helvetica", size)
                c.drawString(25 * mm, y, text)
            y -= size * 1.7 + 2
        c.showPage()
    c.save()
    return path


if __name__ == "__main__":
    print(build())
