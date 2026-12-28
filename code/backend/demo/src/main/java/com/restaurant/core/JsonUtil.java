package com.restaurant.core;

import com.google.gson.*;
import com.google.gson.stream.*;
import java.io.IOException;
import java.time.*;
import java.util.function.Function;

public final class JsonUtil {
    private JsonUtil() {}

    public static final Gson GSON = new GsonBuilder()
            .registerTypeAdapter(LocalDate.class, iso(LocalDate::parse))
            .registerTypeAdapter(LocalTime.class, iso(LocalTime::parse))
            .registerTypeAdapter(LocalDateTime.class, iso(LocalDateTime::parse))
            .create();

    private static <T> TypeAdapter<T> iso(Function<String, T> parser) {
        return new TypeAdapter<T>() {
            @Override public void write(JsonWriter out, T v) throws IOException {
                out.value(v.toString());
            }
            @Override public T read(JsonReader in) throws IOException {
                return parser.apply(in.nextString());
            }
        }.nullSafe();
    }
}
