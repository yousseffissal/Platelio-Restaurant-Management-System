package com.restaurant.fournisseur.mail;

import com.restaurant.fournisseur.dto.BonCommandeDto;
import com.restaurant.core.pdf.PlatelioPrint;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.common.PDRectangle;

/** Bon d'achat imprimable et joint aux messages fournisseur. */
public final class BonCommandePdf {
    private BonCommandePdf() {}

    public static byte[] creer(BonCommandeDto bon) throws IOException {
        try (var doc = new PDDocument(); var out = new ByteArrayOutputStream()) {
            try (var print = new PlatelioPrint(doc, PDRectangle.A4, "Bon de commande fournisseur", bon.reference(),
                    "BON:"+bon.reference(), "Référence du bon d’approvisionnement.")) {
                print.section("APPROVISIONNEMENT");
                print.row("Fournisseur", bon.fournisseur());
                print.row("Date de commande", PlatelioPrint.date(bon.dateCreation(), false));
                print.row("Livraison souhaitée", PlatelioPrint.date(bon.dateLivraisonPrevue(), false));
                print.row("Statut", PlatelioPrint.value(bon.statut()).replace('_', ' '));
                print.gap();
                print.section("ARTICLES À LIVRER");
                for (var article: bon.articles()) {
                    print.row(article.designation(), PlatelioPrint.money(article.quantite().multiply(article.prixUnitaire())),
                            true);
                    print.row(article.quantite().stripTrailingZeros().toPlainString()+" "+article.unite()+" x "+PlatelioPrint.money(article.prixUnitaire()),
                            null);
                }
                print.gap();
                print.total("TOTAL COMMANDÉ", bon.montantTotal());
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
