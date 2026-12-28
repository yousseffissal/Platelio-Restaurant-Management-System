package com.restaurant.facturation.pdf;

import com.restaurant.facturation.dto.FactureDetailDto;
import com.restaurant.facturation.model.Facture;
import com.restaurant.facturation.model.ModePaiement;
import com.restaurant.facturation.model.Paiement;
import com.restaurant.facturation.model.StatutFacture;
import com.restaurant.facturation.model.StatutPaiement;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;
import org.apache.pdfbox.pdmodel.PDDocument;
import com.restaurant.core.pdf.PlatelioPrint;

/** Export PDF ticket 80 mm d'une facture, généré en mémoire via Apache PDFBox. */
public final class FacturePdf {

    private FacturePdf() {}

    public static byte[] creer(FactureDetailDto detail) throws IOException {
        return creer(detail, List.of());
    }

    public static byte[] creerAddition(FactureDetailDto detail, List<String> articles) throws IOException {
        return render(detail, articles, true);
    }

    public static byte[] creer(FactureDetailDto detail, List<String> articles) throws IOException {
        return render(detail, articles, false);
    }

    private static byte[] render(FactureDetailDto detail, List<String> articles, boolean addition) throws IOException {
        Facture f = detail.facture();
        try (var doc = new PDDocument();var out = new ByteArrayOutputStream()) {
            String title = !addition && detail.paiements() != null && detail.paiements().stream().anyMatch(p -> p.montantRembourse() != null && p.montantRembourse()
                    .signum()>0) ? "Avoir / remboursement" : addition || f.statut() != StatutFacture.PAYEE || !"TERMINEE".equals(detail.statutCommande()) ? "Addition" : "Facture";
            try (var print = new PlatelioPrint(doc, PlatelioPrint.RECEIPT, title, f.numeroFacture(),
                    "FAC:"+f.numeroFacture(), "Scannez ce QR code pour retrouver la facture.")) {
                print.section("INFORMATIONS");
                print.row("Date d’émission", PlatelioPrint.date(f.dateEmission(), true));
                print.row("Statut", libelleStatut(f.statut()));
                if (detail.numeroCommande() != null) print.row("Commande", detail.numeroCommande());
                if (detail.modeConsommation() != null) print.row("Mode", switch (detail.modeConsommation()) {
                    case "SUR_PLACE" -> "Sur place";
                    case "A_EMPORTER" -> "À emporter";
                    case "LIVRAISON" -> "Livraison";
                    default -> detail.modeConsommation().replace('_', ' ');
                });
                if (!articles.isEmpty()) {
                    print.gap();
                    print.section("ARTICLES COMMANDÉS");
                    for (String article: articles) {
                        int sep = article.lastIndexOf(" : ");
                        if (sep<0) print.row(article, null);
                        else {
                            String montant = article.substring(sep+3);
                            if (montant.endsWith(" MAD")) {
                                try {
                                    montant = PlatelioPrint.money(new BigDecimal(montant.substring(0, montant.length()-4)));
                                } catch (NumberFormatException ignored) {}
                            }
                            print.row(article.substring(0, sep), montant);
                        }
                    }
                }
                print.gap();
                print.section("RÉCAPITULATIF");
                print.row("Sous-total articles", PlatelioPrint.money(f.sousTotal()));
                if (f.montantRemises() != null && f.montantRemises().signum()>0) print.row("Remise promotionnelle",
                        "- "+PlatelioPrint.money(f.montantRemises()));
                if (f.fraisLivraison() != null && f.fraisLivraison().signum()>0) print.row("Frais de livraison",
                        PlatelioPrint.money(f.fraisLivraison()));
                if (f.fraisReservation() != null && f.fraisReservation().signum()>0) print.row("Frais de réservation",
                        PlatelioPrint.money(f.fraisReservation()));
                print.gap();
                print.total("TOTAL NET À PAYER", f.montantNetAPayer());
                print.row("Montant net encaissé", PlatelioPrint.money(f.montantPaye()));
                print.row("Reste à payer", PlatelioPrint.money(detail.resteAPayer()), true);
                print.gap();
                print.section("PAIEMENTS");
                if (detail.paiements() == null || detail.paiements().isEmpty()) print.row("Aucun paiement enregistré.",
                        null);
                else for (Paiement paiement: detail.paiements()) {
                    print.row("#"+paiement.id()+" | "+libelleMode(paiement.modePaiement())+" | "+libelleStatutPaiement(paiement.statut()),
                            PlatelioPrint.money(paiement.montant()));
                    print.row("Date du paiement", PlatelioPrint.date(paiement.datePaiement(), true));
                    if (paiement.referenceTransaction() != null && !paiement.referenceTransaction().isBlank()) print.row("Référence",
                            paiement.referenceTransaction());
                    if (paiement.montantRembourse() != null && paiement.montantRembourse().signum()>0) {
                        print.row("Remboursé", PlatelioPrint.money(paiement.montantRembourse().negate()));
                        if (paiement.motifRemboursement() != null) print.row("Motif : "+paiement.motifRemboursement(),
                                null);
                    }
                }
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    private static String libelleStatut(StatutFacture statut) {
        if (statut == null) return "-";
        return switch (statut) {
            case EMISE -> "À payer";
            case PARTIELLEMENT_PAYEE -> "Partiellement payée";
            case PAYEE -> "Payée";
            case ANNULEE -> "Annulée";
            case REMBOURSEE -> "Remboursée";
        };
    }

    private static String libelleMode(ModePaiement mode) {
        if (mode == null) return "-";
        return switch (mode) {
            case ESPECES -> "Espèces";
            case CARTE_BANCAIRE -> "Carte bancaire";
            case MOBILE -> "Paiement mobile";
            case VIREMENT -> "Virement";
            case TICKET_RESTAURANT -> "Ticket restaurant";
        };
    }

    private static String libelleStatutPaiement(StatutPaiement statut) {
        if (statut == null) return "-";
        return switch (statut) {
            case EN_ATTENTE -> "En attente";
            case VALIDE -> "Validé";
            case ECHOUE -> "Echoué";
            case REMBOURSE -> "Remboursé";
            case PARTIELLEMENT_REMBOURSE -> "Partiellement remboursé";
        };
    }

}
