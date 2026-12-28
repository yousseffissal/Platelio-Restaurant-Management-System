package com.restaurant.core.pdf;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.imageio.ImageIO;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;

/** Logo existant de Platelio, adapté aux imprimantes monochromes. */
final class PrintLogo {
    private PrintLogo() {}

    static PDImageXObject load(PDDocument doc) throws IOException {
        BufferedImage original = find();
        if (original == null) return null;
        int w = original.getWidth(), h = original.getHeight();
        BufferedImage bw = new BufferedImage(w, h, BufferedImage.TYPE_BYTE_BINARY);
        int x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgba = original.getRGB(x, y);
                int a = rgba >>> 24;
                int luma = (299 * ((rgba >>> 16) & 255) + 587 * ((rgba >>> 8) & 255) + 114 * (rgba & 255)) / 1000;
                int onWhite = (luma * a + 255 * (255 - a)) / 255;
                boolean ink = onWhite < 225;
                bw.setRGB(x, y, ink ? 0xff000000 : 0xffffffff);
                if (ink) {
                    x0 = Math.min(x0, x);
                    x1 = Math.max(x1, x);
                    y0 = Math.min(y0, y);
                    y1 = Math.max(y1, y);
                }
            }
        }
        if (x1 < x0 || y1 < y0) return null;
        return LosslessFactory.createFromImage(doc, bw.getSubimage(x0, y0, x1 - x0 + 1, y1 - y0 + 1));
    }

    private static BufferedImage find() {
        // Copie embarquée recommandée pour le déploiement du backend seul.
        try (InputStream in = PrintLogo.class.getResourceAsStream("/print/platelio-dark.png")) {
            if (in != null) {
                BufferedImage img = ImageIO.read(in);
                if (img != null) return img;
            }
        } catch (IOException ignored) { /* Essayer le logo du frontend. */
        }

        // En développement, retrouver la racine du projet depuis le répertoire courant.
        Path dir = Path.of("").toAbsolutePath();
        for (int i = 0; i < 5 && dir != null; i++, dir = dir.getParent()) {
            for (String file : new String[] {
                "platelio-dark.png", "platelio-typo-dark.png"
            }) {
                Path p = dir.resolve("frontend/public/Logos").resolve(file);
                if (Files.isRegularFile(p)) {
                    try (InputStream in = Files.newInputStream(p)) {
                        BufferedImage img = ImageIO.read(in);
                        if (img != null) return img;
                    } catch (IOException ignored) { /* Essayer le prochain fichier. */
                    }
                }
            }
        }
        // Un logo absent ne doit jamais empêcher l'impression ou l'encaissement.
        return null;
    }
}
