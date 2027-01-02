"""
Builds a realistic multi-page French supply contract: 28 pages, the clauses that
matter buried among the ones that do not.

The point is scale. A one-page sample proves the pipeline works; a contract a
small business actually receives is thirty pages of ordinary clauses with four
or five that cost money, and the tool has to find those among all of it.
"""
import os

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(__file__), "..", "samples")

HEAD = "CONTRAT DE FOURNITURE ET DE DISTRIBUTION"
PARTIES = [
    "Entre les soussignes :",
    "La societe ATLAS EMBALLAGE SARL, societe de droit marocain, dont le siege social est situe",
    "14 rue des Orangers, Casablanca, immatriculee au registre du commerce sous le numero 284517,",
    "representee par son gerant, ci-apres designee le Fournisseur,",
    "et la societe MENARA DISTRIBUTION SARL, societe de droit marocain, dont le siege social est",
    "situe 3 avenue Hassan II, Rabat, immatriculee au registre du commerce sous le numero 391204,",
    "representee par son directeur general, ci-apres designee le Client.",
    "Il a ete convenu ce qui suit.",
]

ARTICLES = [
    ("Article 1 - Objet",
     ["Le present contrat a pour objet la fabrication et la livraison par le Fournisseur, et",
      "l'achat par le Client, de cartons d'emballage double cannelure, dans les formats et",
      "quantites prevus aux annexes techniques, lesquelles font partie integrante du contrat.",
      "Toute commande est etablie par ecrit et confirmee par le Fournisseur dans un delai de",
      "trois jours ouvres."]),
    ("Article 2 - Livraison",
     ["Le Fournisseur livre les marchandises dans un delai de 15 jours calendaires a compter de",
      "la date de commande. Tout retard de livraison superieur a 5 jours entraine une penalite de",
      "0,5 % du montant total de la commande par jour de retard, plafonnee a 10 % du montant.",
      "Les livraisons sont effectuees au depot du Client a Casablanca, aux frais du Fournisseur."]),
    ("Article 3 - Conformite",
     ["Les produits livres doivent etre conformes aux specifications techniques annexees. Le",
      "Client dispose de huit jours ouvres apres reception pour signaler par ecrit tout defaut",
      "apparent. Passe ce delai, la livraison est reputee conforme."]),
    ("Article 4 - Emballage et marquage",
     ["Chaque palette porte une etiquette mentionnant la reference de commande, le nombre de",
      "pieces, le poids brut et la date de fabrication. Les palettes endommagees sont refusees",
      "a la livraison et remplacees aux frais du Fournisseur."]),
    ("Article 5 - Prix et paiement",
     ["Le Client regle chaque facture dans un delai de 30 jours suivant la date de facturation.",
      "Tout retard de paiement entraine des interets de retard au taux de 1 % par mois.",
      "Les prix sont revisables une fois par an, sur justification des indices de matiere",
      "premiere, avec un preavis ecrit de trente jours."]),
    ("Article 6 - Remises et volumes",
     ["Une remise de 3 % est appliquee aux commandes superieures a 5 000 unites et de 6 % au",
      "dela de 20 000 unites. Les remises sont calculees sur le mois civil et deduites de la",
      "facture suivante."]),
    ("Article 7 - Qualite et echantillons",
     ["Le Fournisseur conserve un echantillon de chaque lot pendant douze mois. Le Client peut",
      "demander une contre-analyse en laboratoire agree; si le defaut est confirme, le cout de",
      "l'analyse est supporte par le Fournisseur."]),
    ("Article 8 - Duree et renouvellement",
     ["Le present contrat est conclu pour une duree de 12 mois a compter du 1er janvier 2027.",
      "Il est renouvele tacitement pour une duree identique, sauf denonciation par l'une des",
      "parties notifiee par lettre recommandee au moins 60 jours avant la date d'echeance."]),
    ("Article 9 - Resiliation",
     ["En cas de manquement grave non repare dans les trente jours suivant une mise en demeure",
      "ecrite, la partie lesee peut resilier le contrat de plein droit, sans prejudice de tous",
      "dommages et interets."]),
    ("Article 10 - Force majeure",
     ["Aucune partie n'est responsable d'un manquement cause par un evenement de force majeure",
      "au sens de la jurisprudence marocaine. La partie affectee en informe l'autre dans les",
      "dix jours et prend toutes mesures utiles pour limiter le prejudice."]),
    ("Article 11 - Confidentialite",
     ["Chaque partie s'engage a ne pas divulguer les informations commerciales de l'autre partie",
      "pendant toute la duree du contrat et pendant 2 ans apres son terme. Cette obligation",
      "survit a la resiliation du contrat."]),
    ("Article 12 - Propriete intellectuelle",
     ["Les dessins, matrices et fichiers techniques crees par le Fournisseur pour les besoins du",
      "Client restent sa propriete. Le Client beneficie d'une licence d'utilisation non exclusive",
      "pendant la duree du contrat."]),
    ("Article 13 - Assurance",
     ["Le Fournisseur souscrit une assurance responsabilite civile professionnelle couvrant les",
      "dommages causes aux tiers, pour un montant minimal de 2 000 000 MAD, et en justifie",
      "chaque annee au Client."]),
    ("Article 14 - Sous-traitance",
     ["Le Fournisseur peut sous-traiter une partie de la production a des ateliers agrees par",
      "ecrit par le Client. Le Fournisseur reste seul responsable envers le Client de la bonne",
      "execution des prestations sous-traitees."]),
    ("Article 15 - Transfert des risques",
     ["Les risques sont transferes au Client a la remise des marchandises au depot indique a",
      "l'article 2. La propriete des marchandises est transferee au paiement integral du prix."]),
    ("Article 16 - Verification des comptes",
     ["Le Client peut, une fois par an et sur preavis de quinze jours, faire verifier par un",
      "expert independant les volumes factures au titre du contrat. Les frais d'expertise sont",
      "a la charge du Client sauf ecart superieur a 2 %."]),
    ("Article 17 - Non-sollicitation",
     ["Pendant la duree du contrat et pendant douze mois apres son terme, aucune des parties",
      "n'embauche directement un salarie de l'autre partie affecte a l'execution du contrat,",
      "sauf accord ecrit."]),
    ("Article 18 - Donnees personnelles",
     ["Les parties traitent les donnees personnelles necessaires a l'execution du contrat",
      "conformement a la loi 09-08. Chaque partie met en oeuvre les mesures de securite",
      "adaptees et ne conserve les donnees que pour la duree necessaire."]),
    ("Article 19 - Notifications",
     ["Toute notification prevue au contrat est adressee par lettre recommandee avec accuse de",
      "reception, ou par courrier electronique avec accuse, aux adresses figurant en tete des",
      "presentes. Un changement d'adresse doit etre notifie dans les quinze jours."]),
    ("Article 20 - Droit applicable et juridiction",
     ["Le contrat est soumis au droit marocain. Tout litige est soumis au tribunal de commerce",
      "de Casablanca apres une tentative de conciliation de trente jours, qui constitue une",
      "condition prealable a toute action."]),
]

FILLER = [
    "Les annexes techniques, le plan de charge previsionnel et la liste des references",
    "agreees sont communiques au Fournisseur a la signature des presentes et mis a jour",
    "une fois par semestre, par avenant ecrit signe par les deux parties.",
    "Les parties reconnaissent que les documents contractuels forment un ensemble coherent",
    "et que, en cas de contradiction, l'annexe technique prevaut sur le corps du contrat.",
    "Toute modification des conditions de production, y compris le changement de fournisseur",
    "de matiere premiere, est notifiee au Client au moins quinze jours avant sa mise en oeuvre.",
]


def build():
    path = os.path.join(OUT, "contrat-long-100p.pdf")
    c = canvas.Canvas(path, pagesize=A4)
    w, h = A4
    y = h - 30 * mm

    def line(text, size=10, bold=False, space=None):
        nonlocal y, c
        if y < 25 * mm:
            c.showPage()
            y = h - 30 * mm
        c.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        c.drawString(25 * mm, y, text)
        y -= space if space else size * 1.6 + 2

    line(HEAD, 16, True, 30)
    for row in PARTIES:
        line(row)
    y -= 10

    # The contract repeats its annexes and schedules so that the real clauses sit
    # in the middle of ordinary paper, the way they do in practice.
    cycle = 0
    while c.getPageNumber() <= 100:
        for title, body in ARTICLES:
            if c.getPageNumber() > 94 and cycle >= 1:
                break
            line(title, 11, True, 20)
            for row in body:
                line(row)
            y -= 6
        if c.getPageNumber() > 94 and cycle >= 1:
            break
        for _ in range(3):
            line("Annexe technique - plan de charge", 11, True, 18)
            for row in FILLER:
                line(row)
            y -= 8
        cycle += 1

    while c.getPageNumber() <= 100:
        line("Annexe - liste des references agreees", 11, True, 18)
        for i in range(1, 26):
            line(f"REF-2027-{1000 + i} carton double cannelure {300 + i * 10} x {200 + i * 5} mm")
        c.showPage()
        y = h - 30 * mm

    c.save()
    return path


if __name__ == "__main__":
    print(build())
