package com.restaurant.core;

@FunctionalInterface
public interface Handler {
    void handle(Context ctx) throws Exception;
}
