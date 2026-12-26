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
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

/** Export PDF A4 d'une facture, généré en mémoire via Apache PDFBox. */
public final class FacturePdf {
    private static final DateTimeFormatter FORMAT_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private FacturePdf() {}

    public static byte[] creer(FactureDetailDto detail) throws IOException {
        Facture f = detail.facture();
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

            List<String> lignes = new ArrayList<>();
            lignes.add("Date d'émission : " + (f.dateEmission() == null ? "-" : f.dateEmission().format(FORMAT_DATE)));
            lignes.add("Statut : " + libelleStatut(f.statut()));
            if (detail.numeroCommande() != null) {
                lignes.add("Commande : " + detail.numeroCommande()
                        + (detail.modeConsommation() == null ? "" : " (" + detail.modeConsommation().replace('_', ' ') + ")"));
            }
            lignes.add("");
            lignes.add("RÉCAPITULATIF FINANCIER");
            lignes.add("  Sous-total articles : " + monnaie(f.sousTotal()));
            if (f.montantRemises() != null && f.montantRemises().signum() > 0) {
                lignes.add("  Remise promotionnelle : -" + monnaie(f.montantRemises()));
            }
            if (f.fraisLivraison() != null && f.fraisLivraison().signum() > 0) {
                lignes.add("  Frais de livraison : " + monnaie(f.fraisLivraison()));
            }
            lignes.add("  TOTAL NET A PAYER : " + monnaie(f.montantNetAPayer()));
            lignes.add("  Montant payé : " + monnaie(f.montantPaye()));
            lignes.add("  Reste à payer : " + monnaie(detail.resteAPayer()));
            lignes.add("");
            lignes.add("HISTORIQUE DES PAIEMENTS");
            if (detail.paiements() == null || detail.paiements().isEmpty()) {
                lignes.add("  Aucun paiement enregistré.");
            } else {
                for (Paiement p : detail.paiements()) {
                    String date = p.datePaiement() == null ? "-" : p.datePaiement().format(FORMAT_DATE);
                    StringBuilder sb = new StringBuilder();
                    sb.append("  #").append(p.id())
                            .append(" | ").append(date)
                            .append(" | ").append(libelleMode(p.modePaiement()))
                            .append(" | ").append(monnaie(p.montant()))
                            .append(" | ").append(libelleStatutPaiement(p.statut()));
                    lignes.add(sb.toString());
                    if (p.referenceTransaction() != null && !p.referenceTransaction().isBlank()) {
                        lignes.add("     Référence : " + p.referenceTransaction());
                    }
                    if (p.montantRembourse() != null && p.montantRembourse().signum() > 0) {
                        lignes.add("     Remboursé : " + monnaie(p.montantRembourse())
                                + (p.motifRemboursement() == null ? "" : " (" + p.motifRemboursement() + ")"));
                    }
                }
            }

            List<String> wraps = new ArrayList<>();
            for (String ligne : lignes) {
                wraps.addAll(wrap(regular, ligne));
            }
            int parPage = 36;
            for (int start = 0; start < wraps.size(); start += parPage) {
                PDPage page = new PDPage(PDRectangle.A4);
                doc.addPage(page);
                try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                    ecrire(cs, bold, 20, 46, 786, "PLATELIO");
                    ecrire(cs, bold, 14, 46, 756, "Facture " + f.numeroFacture());
                    cs.setLineWidth(0.6f);
                    cs.moveTo(46, 738);
                    cs.lineTo(549, 738);
                    cs.stroke();
                    float y = 716;
                    for (String ligne : wraps.subList(start, Math.min(start + parPage, wraps.size()))) {
                        ecrire(cs, regular, 10.5f, 46, y, ligne);
                        y -= 18;
                    }
                    ecrire(cs, regular, 9.5f, 46, 38, "Page " + (start / parPage + 1) + " — Document généré par Platelio");
                }
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    private static String monnaie(BigDecimal value) {
        BigDecimal v = value == null ? BigDecimal.ZERO : value;
        return v.setScale(2, RoundingMode.HALF_UP).toPlainString() + " MAD";
    }

    private static String libelleStatut(StatutFacture statut) {
        if (statut == null) return "-";
        return switch (statut) {
            case EMISE -> "Emise";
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

    private static List<String> wrap(PDType1Font font, String raw) throws IOException {
        List<String> lines = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (int cp : raw.codePoints().toArray()) {
            String c = cp < 32 ? " " : new String(Character.toChars(cp));
            try {
                font.encode(c);
            } catch (IllegalArgumentException e) {
                c = "?";
            }
            if (font.getStringWidth(current + c) * 10.5f / 1000 > 503) {
                lines.add(current.toString());
                current.setLength(0);
            }
            current.append(c);
        }
        lines.add(current.toString());
        return lines;
    }

    private static void ecrire(PDPageContentStream cs, PDType1Font font, float size, float x, float y, String text)
            throws IOException {
        cs.beginText();
        cs.setFont(font, size);
        cs.newLineAtOffset(x, y);
        cs.showText(text);
        cs.endText();
    }
}
