package com.restaurant.catalogue.media;

import com.restaurant.core.exception.PayloadTooLargeException;
import com.restaurant.core.exception.UnsupportedMediaTypeException;
import com.restaurant.core.exception.ValidationException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/** Parse uniquement un formulaire multipart contenant un fichier nommé "image". */
public final class MultipartImage {
    public static final int MAX_FILE_BYTES = 5 * 1024 * 1024;
    private static final int MAX_HEADERS = 8192;
    public static final int MAX_REQUEST_BYTES = MAX_FILE_BYTES + MAX_HEADERS + 512;
    private static final Pattern BOUNDARY = Pattern.compile("[A-Za-z0-9'()+_,./:=?-]{1,70}");
    private static final Pattern DISPOSITION = Pattern.compile(
            "(?i:form-data)\\s*;\\s*name\\s*=\\s*\"image\"\\s*;\\s*filename\\s*=\\s*\"[^\"\\r\\n]+\"");
    private static final byte[] END_HEADERS = ascii("\r\n\r\n");
    private static final byte[] CRLF = ascii("\r\n");
    private static final byte[] DASHES = ascii("--");

    private MultipartImage() {}

    public static byte[] extraire(String contentType, byte[] body) {
        if (body == null || body.length == 0)
            throw new ValidationException("Formulaire vide");
        if (body.length > MAX_REQUEST_BYTES)
            throw new PayloadTooLargeException("Image : 5 Mio maximum");

        String boundary = boundary(contentType);
        byte[] opening = ascii("--" + boundary + "\r\n");
        if (!startsAt(body, opening, 0))
            throw new ValidationException("Formulaire multipart invalide");

        int headersStart = opening.length;
        int headersEnd = indexOf(body, END_HEADERS, headersStart,
                Math.min(body.length, headersStart + MAX_HEADERS + END_HEADERS.length));
        if (headersEnd < 0 || headersEnd - headersStart > MAX_HEADERS)
            throw new ValidationException("En-têtes multipart invalides ou trop volumineux");

        Map<String, String> headers = headers(body, headersStart, headersEnd);
        String disposition = headers.get("content-disposition");
        if (disposition == null || !DISPOSITION.matcher(disposition).matches())
            throw new ValidationException("Un seul fichier, champ image, est attendu");

        int fileStart = headersEnd + END_HEADERS.length;
        byte[] delimiter = ascii("\r\n--" + boundary);
        int end = indexOf(body, delimiter, fileStart, body.length);
        // Ignore les suites semblables à une frontière qui ne sont pas de vraies lignes de frontière.
        while (end >= 0 && !startsAt(body, DASHES, end + delimiter.length)
                && !startsAt(body, CRLF, end + delimiter.length)) {
            end = indexOf(body, delimiter, end + 1, body.length);
        }
        if (end < 0) throw new ValidationException("Fin du formulaire multipart manquante");
        int suffix = end + delimiter.length;
        if (!startsAt(body, DASHES, suffix))
            throw new ValidationException("Un seul fichier image est accepté");
        int finish = suffix + DASHES.length;
        if (finish != body.length && !(finish + CRLF.length == body.length && startsAt(body, CRLF, finish)))
            throw new ValidationException("Fin du formulaire multipart invalide");

        int size = end - fileStart;
        if (size <= 0) throw new ValidationException("Fichier image vide");
        if (size > MAX_FILE_BYTES) throw new PayloadTooLargeException("Image : 5 Mio maximum");
        return Arrays.copyOfRange(body, fileStart, end);
    }

    private static String boundary(String contentType) {
        if (contentType == null)
            throw new UnsupportedMediaTypeException("Content-Type multipart/form-data attendu");
        String[] parts = contentType.split(";", -1);
        if (!parts[0].trim().equalsIgnoreCase("multipart/form-data"))
            throw new UnsupportedMediaTypeException("Content-Type multipart/form-data attendu");

        String value = null;
        for (int i = 1; i < parts.length; i++) {
            String[] pair = parts[i].split("=", 2);
            if (pair.length == 2 && pair[0].trim().equalsIgnoreCase("boundary")) {
                if (value != null) throw new ValidationException("Boundary multipart dupliqué");
                value = pair[1].trim();
                if (value.startsWith("\"") && value.endsWith("\"") && value.length() >= 2)
                    value = value.substring(1, value.length() - 1);
            }
        }
        if (value == null || !BOUNDARY.matcher(value).matches())
            throw new ValidationException("Boundary multipart invalide");
        return value;
    }

    private static Map<String, String> headers(byte[] body, int start, int end) {
        Map<String, String> result = new HashMap<>();
        String text = new String(body, start, end - start, StandardCharsets.ISO_8859_1);
        for (String line : text.split("\r\n", -1)) {
            int colon = line.indexOf(':');
            if (colon <= 0) throw new ValidationException("En-tête multipart invalide");
            String key = line.substring(0, colon).trim().toLowerCase(Locale.ROOT);
            if (result.putIfAbsent(key, line.substring(colon + 1).trim()) != null)
                throw new ValidationException("En-tête multipart dupliqué");
        }
        return result;
    }

    private static int indexOf(byte[] data, byte[] needle, int start, int limit) {
        for (int i = start; i <= limit - needle.length; i++) {
            if (startsAt(data, needle, i)) return i;
        }
        return -1;
    }

    private static boolean startsAt(byte[] data, byte[] needle, int offset) {
        if (offset < 0 || offset > data.length - needle.length) return false;
        for (int i = 0; i < needle.length; i++)
            if (data[offset + i] != needle[i]) return false;
        return true;
    }

    private static byte[] ascii(String s) {
        return s.getBytes(StandardCharsets.US_ASCII);
    }
}
