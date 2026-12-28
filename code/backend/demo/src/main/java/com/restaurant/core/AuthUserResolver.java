package com.restaurant.core;

@FunctionalInterface
public interface AuthUserResolver {

    AuthUser resolve(long id);
}
