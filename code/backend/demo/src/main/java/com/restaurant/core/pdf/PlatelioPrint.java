package com.restaurant.core.pdf;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAccessor;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.*;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.apache.pdfbox.util.Matrix;

/** Documents monochromes : tickets 80 mm à longueur variable et bons A4. */
public final class PlatelioPrint implements AutoCloseable {
    public static final PDRectangle RECEIPT = new PDRectangle(80 * 72f / 25.4f, 1000);
    private final PDDocument doc;
    private final PDRectangle size;
    private final String title, reference, qr, instruction;
    private final boolean ticket;
    private final PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
    private final PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
    private final PDType1Font mono = new PDType1Font(Standard14Fonts.FontName.COURIER);
    private final PDType1Font monoBold = new PDType1Font(Standard14Fonts.FontName.COURIER_BOLD);
    private final PDImageXObject logo;
    private final float margin, width, contentBottom, qrSize, body, leading;
    private PDPage page;
    private PDPageContentStream cs;
    private float y;

    private int pageNumber;

    public PlatelioPrint(PDDocument doc, PDRectangle size, String title, String reference,
            String qr, String instruction) throws IOException {
        this.doc = doc;
        this.size = size;
        this.title = title;
        this.reference = reference;
        this.qr = qr;
        this.instruction = instruction;
        ticket = size.getWidth() < 300;
        margin = ticket ? 13 : 42;
        width = size.getWidth() - 2 * margin;
        body = ticket ? 9 : 11;
        leading = ticket ? 12 : 15;
        qrSize = ticket ? 85 : 92;
        contentBottom = margin + qrSize + 75;
        logo = PrintLogo.load(doc);
        doc.getDocumentInformation().setTitle("Platelio - " + title + " " + reference);
        doc.getDocumentInformation().setAuthor("Platelio");
        newPage();
    }

    public static String money(BigDecimal value) {
        return (value == null ? BigDecimal.ZERO : value).setScale(2, RoundingMode.HALF_UP).toPlainString() + " MAD";
    }

    public static String date(TemporalAccessor value, boolean time) {
        return value == null ? "-" : DateTimeFormatter.ofPattern(time ? "dd/MM/yyyy  HH:mm" : "dd/MM/yyyy").format(value);
    }

    public static String value(Object v) {
        return v == null ? "-" : v.toString();
    }

    private String clean(String raw, PDType1Font font) {
        if (raw == null) return "-";
        StringBuilder b = new StringBuilder();
        raw.codePoints().forEach(cp -> {
            String s = Character.isISOControl(cp) ? " " : new String(Character.toChars(cp));
            try {
                font.encode(s);
                b.append(s);
            }
            catch (IllegalArgumentException | IOException e) {
                b.append('?');
            }
        });
        return b.toString();
    }

    private float measure(String s, PDType1Font f, float pt) throws IOException {
        return f.getStringWidth(s) * pt / 1000;
    }

    private List<String> wrap(String raw, PDType1Font f, float pt, float max) throws IOException {
        String text = clean(raw, f);
        List<String> lines = new ArrayList<>();
        String line = "";
        for (String word : text.split(" ", -1)) {
            if (measure(word, f, pt) > max) {
                if (!line.isEmpty()) {
                    lines.add(line);
                    line = "";
                }
                for (int cp : word.codePoints().toArray()) {
                    String c = new String(Character.toChars(cp));
                    if (!line.isEmpty() && measure(line + c, f, pt) > max) {
                        lines.add(line);
                        line = "";
                    }
                    line += c;
                }
            } else {
                String next = line.isEmpty() ? word : line + " " + word;
                if (!line.isEmpty() && measure(next, f, pt) > max) {
                    lines.add(line);
                    line = word;
                }
                else line = next;
            }
        }
        lines.add(line);
        return lines;
    }

    private void text(float x, float baseline, String s, PDType1Font f, float pt) throws IOException {
        cs.setNonStrokingColor(0f);
        cs.beginText();
        cs.setFont(f, pt);
        cs.newLineAtOffset(x, baseline);
        cs.showText(clean(s, f));
        cs.endText();
    }

    private void right(float x, float baseline, String s, PDType1Font f, float pt) throws IOException {
        String safe = clean(s, f);
        text(x - measure(safe, f, pt), baseline, safe, f, pt);
    }

    private void center(float baseline, String s, PDType1Font f, float pt) throws IOException {
        String safe = clean(s, f);
        text((size.getWidth() - measure(safe, f, pt)) / 2, baseline, safe, f, pt);
    }

    private void rule(float baseline, float thickness, boolean dashed) throws IOException {
        cs.setStrokingColor(0f);
        cs.setLineWidth(thickness);
        cs.setLineDashPattern(dashed ? new float[] {
            2.5f, 2.5f
        } : new float[] {}, 0);
        cs.moveTo(margin, baseline);
        cs.lineTo(size.getWidth() - margin, baseline);
        cs.stroke();
        cs.setLineDashPattern(new float[] {}, 0);
    }

    private void newPage() throws IOException {
        if (cs != null) finishPage();
        // Copie de la taille : ne jamais modifier le rectangle statique A4/RECEIPT.
        page = new PDPage(new PDRectangle(size.getWidth(), size.getHeight()));
        doc.addPage(page);
        cs = new PDPageContentStream(doc, page);
        pageNumber++;
        y = size.getHeight() - margin - 4;
        if (logo != null) {
            float w = Math.min(width *.9f, ticket ? 148 : 176);
            float h = w * logo.getHeight() / logo.getWidth();
            float maxHeight = ticket ? 50 : 60;
            if (h > maxHeight) {
                w *= maxHeight / h;
                h = maxHeight;
            }
            cs.drawImage(logo, (size.getWidth() - w) / 2, y - h, w, h);
            y -= h + 9;
        } else {
            center(y - 22, "PLATELIO", bold, ticket ? 22 : 28);
            y -= 30;
        }
        center(y - 7, "R E S T A U R A N T", regular, 8);
        y -= 20;
        rule(y,.8f, false);
        y -= 19;
        for (String line : wrap(title, bold, ticket ? 13 : 20, width)) {
            center(y, line, bold, ticket ? 13 : 20);
            y -= ticket ? 16 : 24;
        }
        for (String line : wrap(reference, mono, ticket ? 8 : 10, width)) {
            center(y, line, mono, ticket ? 8 : 10);
            y -= 12;
        }
        if (pageNumber > 1) {
            center(y, "Suite - page " + pageNumber, regular, 8);
            y -= 12;
        }
        y -= 4;
    }

    private void finishPage() throws IOException {
        // Le QR suit le contenu sur le ticket ; sur A4 il reste au pied de page.
        float foot = ticket ? y - 10 : margin + qrSize + 46;
        rule(foot,.65f, true);
        float yy = foot - 15;
        String message = ticket ? "Merci de votre visite !" : "PLATELIO - RESTAURANT";
        center(yy, message, bold, ticket ? 10 : 11);
        yy -= 13;
        for (String line : wrap(instruction, regular, 8, width)) {
            center(yy, line, regular, 8);
            yy -= 11;
        }
        float qrY = yy - qrSize + 2;
        QrCode.draw(cs, qr, (size.getWidth() - qrSize) / 2, qrY, qrSize);
        center(qrY - 9, "Page " + pageNumber, regular, 7.5f);
        cs.close();
        cs = null;
        if (ticket) {
            float bottom = Math.max(0, qrY - 9 - margin);
            // Origine de page standard (0,0) et hauteur exacte du contenu.
            try (PDPageContentStream prefix = new PDPageContentStream(doc, page,
                    PDPageContentStream.AppendMode.PREPEND, true, false)) {
                prefix.transform(Matrix.getTranslateInstance(0, -bottom));
            }
            page.setMediaBox(new PDRectangle(size.getWidth(), size.getHeight() - bottom));
        }
    }

    private void ensure(float h) throws IOException {
        if (y - h < contentBottom) newPage();
    }

    public void section(String name) throws IOException {
        ensure(leading * 4 + 9);
        y -= 7;
        rule(y,.65f, true);
        y -= leading;
        for (String line : wrap(name, bold, body, width)) {
            text(margin, y, line, bold, body);
            y -= leading;
        }
        rule(y + 4,.4f, false);
    }

    public void row(String label, String value) throws IOException {
        row(label, value, false);
    }

    public void row(String label, String value, boolean emphasis) throws IOException {
        float numericFont = body;
        String cleaned = value == null ? "" : clean(value, monoBold);
        // Colonnes souples selon la longueur du montant ; jamais de chevauchement.
        float rightWidth = Math.min(width *.51f, Math.max(width *.37f, measure(cleaned, monoBold, numericFont)));
        float leftWidth = value == null ? width : width - rightWidth - 7;
        PDType1Font lf = emphasis ? bold : regular;
        PDType1Font rf = emphasis ? monoBold : mono;
        List<String> left = wrap(label, lf, body, leftWidth);
        List<String> right = value == null ? List.of() : wrap(value, rf, numericFont, rightWidth);
        int count = Math.max(left.size(), right.size());
        // Garder les lignes d’un article ensemble lorsqu’il tient sur une page.
        if (count * leading + 3 < size.getHeight() - contentBottom - 170) ensure(count * leading + 3);
        for (int i = 0; i < count; i++) {
            ensure(leading + 2);
            y -= leading;
            if (i < left.size()) text(margin, y, left.get(i), lf, body);
            if (i < right.size()) right(size.getWidth() - margin, y, right.get(i), rf, numericFont);
        }
        y -= 3;
    }

    public void total(String label, BigDecimal value) throws IOException {
        float big = ticket ? 15 : 22;
        String amount = money(value);
        while (measure(amount, monoBold, big) > width && big > 8) big--;
        ensure(leading * 3 + big + 12);
        y -= 4;
        rule(y, 1.2f, false);
        y -= leading + 1;
        for (String line : wrap(label, bold, body + 1, width)) {
            center(y, line, bold, body + 1);
            y -= leading;
        }
        y -= big - 5;
        center(y, amount, monoBold, big);
        y -= 9;
        rule(y, 1.2f, false);
        y -= 3;
    }

    public void gap() {
        y -= 4;
    }

    @Override public void close() throws IOException {
        if (cs != null) finishPage();
    }
}
