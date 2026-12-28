package com.restaurant.core.exception;

public class UnsupportedMediaTypeException extends AppException {
    public UnsupportedMediaTypeException(String message) {
        super(415, message);
    }
}
