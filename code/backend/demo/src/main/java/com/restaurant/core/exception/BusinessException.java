package com.restaurant.core.exception;

public class BusinessException extends AppException {
    public BusinessException(String message) {
        super(409, message);
    }
}
