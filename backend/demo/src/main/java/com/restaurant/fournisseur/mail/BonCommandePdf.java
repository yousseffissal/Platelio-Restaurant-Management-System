package com.restaurant.fournisseur.mail;

import com.restaurant.fournisseur.dto.BonCommandeDto;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

/** Bon imprimable en plusieurs pages, généré en mémoire (sans données privées de connexion). */
public final class BonCommandePdf {
    private BonCommandePdf() {}
    public static byte[] creer(BonCommandeDto bon) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            List<String> lignes = new ArrayList<>();
            lignes.add("Fournisseur : " + bon.fournisseur());
            lignes.add("Date : " + bon.dateCreation() + " | Livraison souhaitée : " + bon.dateLivraisonPrevue());
            lignes.add("");
            for (var a : bon.articles()) {
                lignes.add(a.designation());
                lignes.add("  " + a.quantite().stripTrailingZeros().toPlainString() + " " + a.unite()
                        + " x " + a.prixUnitaire().toPlainString() + " DH = "
                        + a.quantite().multiply(a.prixUnitaire()).setScale(2, RoundingMode.HALF_UP).toPlainString() + " DH");
            }
            lignes.add("");
            lignes.add("TOTAL : " + bon.montantTotal().toPlainString() + " DH");
            List<String> wraps = new ArrayList<>();
            for (String ligne : lignes) wraps.addAll(wrap(regular, ligne));
            for (int start = 0; start < wraps.size(); start += 36) {
                PDPage page = new PDPage(PDRectangle.A4);
                doc.addPage(page);
                try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                    ecrire(cs, bold, 20, 46, 786, "PLATELIO");
                    ecrire(cs, bold, 14, 46, 756, "Bon de commande " + bon.reference());
                    cs.setLineWidth(0.6f);
                    cs.moveTo(46, 738); cs.lineTo(549, 738); cs.stroke();
                    float y = 719;
                    for (String ligne : wraps.subList(start, Math.min(start + 36, wraps.size()))) {
                        ecrire(cs, regular, 11, 46, y, ligne); y -= 18;
                    }
                    ecrire(cs, regular, 10, 46, 38, "Page " + (start / 36 + 1));
                }
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
    private static List<String> wrap(PDType1Font font, String raw) throws IOException {
        List<String> lines = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (int cp : raw.codePoints().toArray()) {
            String c = cp < 32 ? " " : new String(Character.toChars(cp));
            try { font.encode(c); } catch (IllegalArgumentException e) { c = "?"; }
            if (font.getStringWidth(current + c) * 11 / 1000 > 503) {
                lines.add(current.toString()); current.setLength(0);
            }
            current.append(c);
        }
        lines.add(current.toString());
        return lines;
    }
    private static void ecrire(PDPageContentStream cs, PDType1Font font, float size, float x, float y, String text) throws IOException {
        cs.beginText(); cs.setFont(font, size); cs.newLineAtOffset(x, y); cs.showText(text); cs.endText();
    }
}
