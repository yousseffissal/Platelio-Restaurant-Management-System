package com.restaurant.core.exception;

public class PayloadTooLargeException extends AppException {
    public PayloadTooLargeException(String message) {
        super(413, message);
    }
}
