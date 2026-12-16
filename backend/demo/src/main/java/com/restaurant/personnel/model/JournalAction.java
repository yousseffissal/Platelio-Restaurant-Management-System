package com.restaurant.personnel.model;

import java.time.LocalDateTime;

public record JournalAction(long id, long employeId, LocalDateTime dateAction, String typeAction, String details) {}
