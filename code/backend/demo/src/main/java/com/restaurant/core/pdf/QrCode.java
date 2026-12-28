package com.restaurant.core.pdf;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.apache.pdfbox.pdmodel.PDPageContentStream;

/** QR Model 2, version 3-L, byte mode, mask 0, one Reed-Solomon block. */
public final class QrCode {
    private static final int N = 29, DATA = 55, ECC = 15;
    private final boolean[][] modules = new boolean[N][N], reserved = new boolean[N][N];

    private void set(int x, int y, boolean b) {
        if (x >= 0 && x<N && y >= 0 && y<N) {
            modules[y][x] = b;
            reserved[y][x] = true;
        }
    }

    private void finder(int cx, int cy) {
        for (int y = -4;y <= 4;y++) for (int x = -4;x <= 4;x++) {
            int d = Math.max(Math.abs(x), Math.abs(y));
            set(cx+x, cy+y, d != 2 && d != 4);
        }
    }

    private void alignment() {
        for (int y = -2;y <= 2;y++) for (int x = -2;x <= 2;x++) set(22+x, 22+y, Math.max(Math.abs(x), Math.abs(y)) != 1);
    }

    private void format() {
        int bits = 0x77C4;
        for (int i = 0;i<6;i++) set(8, i, bit(bits, i));
        set(8, 7, bit(bits, 6));
        set(8, 8, bit(bits, 7));
        set(7, 8, bit(bits, 8));
        for (int i = 9;i<15;i++) set(14-i, 8, bit(bits, i));
        for (int i = 0;i<8;i++) set(N-1-i, 8, bit(bits, i));
        for (int i = 8;i<15;i++) set(8, N-15+i, bit(bits, i));
        set(8, N-8, true);
    }

    private static boolean bit(int value, int pos) {
        return ((value>>>pos)&1) != 0;
    }

    private static void append(List<Integer> bits, int value, int count) {
        for (int i = count-1;i >= 0;i--) bits.add((value>>>i)&1);
    }

    private static int mul(int a, int b) {
        int r = 0;
        while (b != 0) {
            if ((b&1) != 0) r ^= a;
            b>>>=1;
            a<<=1;
            if ((a&256) != 0) a ^= 0x11D;
        }
        return r;
    }

    private static int[] words(String value) {
        byte[] bytes = value.getBytes(StandardCharsets.US_ASCII);
        if (bytes.length>53 || !StandardCharsets.US_ASCII.newEncoder().canEncode(value)) throw new IllegalArgumentException("Référence QR non valide");
        List<Integer> bits = new ArrayList<>();
        append(bits, 4, 4);
        append(bits, bytes.length, 8);
        for (byte b: bytes) append(bits, b&255, 8);
        append(bits, 0, Math.min(4, DATA*8-bits.size()));
        while (bits.size()%8 != 0) bits.add(0);
        int[] data = new int[DATA+ECC];
        int count = bits.size()/8;
        for (int i = 0;i<count;i++) for (int j = 0;j<8;j++) data[i] = (data[i]<<1)|bits.get(i*8+j);
        for (int i = count;i<DATA;i++) data[i] = (i-count)%2 == 0 ? 0xEC : 0x11;
        int[] gen = {
            1
        };
        int root = 1;
        for (int i = 0;i<ECC;i++) {
            int[] next = new int[gen.length+1];
            for (int j = 0;j<gen.length;j++) {
                next[j] ^= gen[j];
                next[j+1] ^= mul(gen[j], root);
            }
            gen = next;
            root = mul(root, 2);
        }
        int[] rem = data.clone();
        for (int i = 0;i<DATA;i++) {
            int coeff = rem[i];
            for (int j = 0;j<gen.length;j++) rem[i+j] ^= mul(gen[j], coeff);
        }
        System.arraycopy(rem, DATA, data, DATA, ECC);
        return data;
    }

    public static boolean[][] encode(String value) {
        QrCode q = new QrCode();
        for (int i = 0;i<N;i++) {
            q.set(6, i, i%2 == 0);
            q.set(i, 6, i%2 == 0);
        }
        q.finder(3, 3);
        q.finder(N-4, 3);
        q.finder(3, N-4);
        q.alignment();
        q.format();
        int[] data = words(value);
        int k = 0;
        boolean up = true;
        for (int right = N-1;right >= 1;right -= 2) {
            if (right == 6) right--;
            for (int v = 0;v<N;v++) {
                int y = up ? N-1-v : v;
                for (int x = right;x >= right-1;x--) {
                    if (!q.reserved[y][x]) {
                        boolean b = k<data.length*8 && bit(data[k/8], 7-k%8);
                        q.modules[y][x] = b^((x+y)%2 == 0);
                        k++;
                    }
                }
            }
            up = !up;
        }
        return q.modules;
    }

    public static void draw(PDPageContentStream cs, String value, float x, float y, float width) throws IOException {
        boolean[][] a = encode(value);
        float u = width/(N+8);
        cs.setNonStrokingColor(1f, 1f, 1f);
        cs.addRect(x, y, width, width);
        cs.fill();
        cs.setNonStrokingColor(0f, 0f, 0f);
        for (int r = 0;r<N;r++) for (int c = 0;c<N;c++) if (a[r][c]) cs.addRect(x+(c+4)*u, y+(N+3-r)*u, u,
                u);
        cs.fill();
    }
}
