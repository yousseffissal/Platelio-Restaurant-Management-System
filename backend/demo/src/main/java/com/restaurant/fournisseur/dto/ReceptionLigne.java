package com.restaurant.fournisseur.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ReceptionLigne(long ligneId, BigDecimal quantiteRecue, String numeroLot, LocalDate datePeremption) {}
