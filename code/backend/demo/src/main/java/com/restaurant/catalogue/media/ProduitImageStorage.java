package com.restaurant.catalogue.media;

import com.restaurant.core.exception.NotFoundException;
import com.restaurant.core.exception.PayloadTooLargeException;
import com.restaurant.core.exception.UnsupportedMediaTypeException;
import com.restaurant.core.exception.ValidationException;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.*;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

/** Stockage local de fichiers normalisés. Ne télécharge jamais d'URL externe. */
public final class ProduitImageStorage {
    public static final String URL_PREFIX = "/uploads/produits/";
    private static final Pattern NOM = Pattern.compile(
            "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png)");
    private static final int MAX_SORTIE = 6 * 1024 * 1024;
    private static final int MAX_DIMENSION = 4000;
    private static final long MAX_PIXELS = 12_000_000L;
    private static final int TAILLE_SORTIE = 1200;
    private final Path dossier;

    public record Image(String contentType, byte[] bytes) {}

    private record Encodage(String extension, byte[] bytes) {}

    public ProduitImageStorage(Path dossier) {
        try {
            Files.createDirectories(dossier);
            this.dossier = dossier.toRealPath();
            if (!Files.isDirectory(this.dossier))
                throw new IOException("Le chemin n'est pas un dossier");
        } catch (IOException e) {
            throw new IllegalStateException("Impossible d'initialiser le stockage des images", e);
        }
    }

    public static boolean estUrlGeree(String imageUrl) {
        return imageUrl != null && imageUrl.startsWith(URL_PREFIX)
                && NOM.matcher(imageUrl.substring(URL_PREFIX.length())).matches();
    }

    public String enregistrer(byte[] fichier) {
        Encodage image = normaliser(fichier);
        String nom = UUID.randomUUID() + "." + image.extension();
        Path destination = dossier.resolve(nom);
        Path temporaire = null;
        try {
            temporaire = Files.createTempFile(dossier, ".image-", ".tmp");
            Files.write(temporaire, image.bytes());
            // Même dossier, sans REPLACE_EXISTING : un fichier déjà présent n'est jamais écrasé.
            Files.move(temporaire, destination);
            return URL_PREFIX + nom;
        } catch (IOException e) {
            if (temporaire != null) {
                try {
                    Files.deleteIfExists(temporaire);
                } catch (IOException ignored) {}
            }
            throw new IllegalStateException("Impossible d'enregistrer l'image", e);
        }
    }

    public Image lire(String nom) {
        if (nom == null || !NOM.matcher(nom).matches())
            throw new NotFoundException("Image introuvable");
        Path chemin = dossier.resolve(nom);
        if (!Files.isRegularFile(chemin, LinkOption.NOFOLLOW_LINKS))
            throw new NotFoundException("Image introuvable");
        try (var in = Files.newInputStream(chemin, StandardOpenOption.READ, LinkOption.NOFOLLOW_LINKS)) {
            byte[] data = in.readNBytes(MAX_SORTIE + 1);
            if (data.length == 0 || data.length > MAX_SORTIE)
                throw new NotFoundException("Image introuvable");
            return new Image(nom.endsWith(".png") ? "image/png" : "image/jpeg", data);
        } catch (NoSuchFileException e) {
            throw new NotFoundException("Image introuvable");
        } catch (IOException e) {
            throw new IllegalStateException("Impossible de lire l'image", e);
        }
    }

    /** Ne supprime que les noms générés dans le dossier de stockage, jamais des fichiers frontend ou URL HTTPS. */
    public void supprimerSiGeree(String imageUrl) {
        if (!estUrlGeree(imageUrl)) return;
        Path chemin = dossier.resolve(imageUrl.substring(URL_PREFIX.length()));
        try {
            Files.deleteIfExists(chemin);
        } catch (IOException e) {
            // Le changement DB est déjà validé : une erreur de nettoyage n'invalide pas l'opération.
            System.err.println("Nettoyage de l'image impossible : " + chemin.getFileName());
        }
    }

    private static Encodage normaliser(byte[] fichier) {
        if (fichier == null || fichier.length == 0) throw new ValidationException("Image vide");
        if (fichier.length > MultipartImage.MAX_FILE_BYTES)
            throw new PayloadTooLargeException("Image : 5 Mio maximum");

        BufferedImage source;
        String extension;
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(fichier))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw new UnsupportedMediaTypeException("Image JPG ou PNG attendue");
            ImageReader reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                extension = switch (format) {
                    case "jpg", "jpeg" -> "jpg";
                    case "png" -> "png";
                    default -> throw new UnsupportedMediaTypeException("Image JPG ou PNG attendue");
                };
                reader.setInput(input, true, true);
                int w = reader.getWidth(0);
                int h = reader.getHeight(0);
                if (w <= 0 || h <= 0 || w > MAX_DIMENSION || h > MAX_DIMENSION || (long) w * h > MAX_PIXELS)
                    throw new ValidationException("Image : dimensions maximales 4000 x 4000 et 12 mégapixels");
                source = reader.read(0);
                if (source == null) throw new ValidationException("Image illisible");
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException e) {
            throw new ValidationException("Image illisible ou endommagée");
        }

        double ratio = Math.min(1.0, (double) TAILLE_SORTIE / Math.max(source.getWidth(), source.getHeight()));
        int w = Math.max(1, (int) Math.round(source.getWidth() * ratio));
        int h = Math.max(1, (int) Math.round(source.getHeight() * ratio));
        // Nouveau raster : ne conserve ni métadonnées ni données ajoutées au fichier d'origine.
        BufferedImage propre = new BufferedImage(w, h, extension.equals("png")
                ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = propre.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.drawImage(source, 0, 0, w, h, null);
        } finally {
            graphics.dispose();
            source.flush();
        }
        try (var out = new ByteArrayOutputStream()) {
            if (!ImageIO.write(propre, extension, out))
                throw new IllegalStateException("Encodeur image indisponible");
            byte[] data = out.toByteArray();
            if (data.length > MAX_SORTIE) throw new PayloadTooLargeException("Image générée trop volumineuse");
            return new Encodage(extension, data);
        } catch (IOException e) {
            throw new IllegalStateException("Impossible d'encoder l'image", e);
        } finally {
            propre.flush();
        }
    }
}
