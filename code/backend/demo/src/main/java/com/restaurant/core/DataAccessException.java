package com.restaurant.core;

public class DataAccessException extends RuntimeException {
    public DataAccessException(Throwable cause) {
        super(cause.getMessage(), cause);
    }
}
