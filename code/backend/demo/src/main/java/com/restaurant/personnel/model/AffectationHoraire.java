package com.restaurant.personnel.model;

import java.time.LocalDate;
import java.time.LocalTime;

public record AffectationHoraire(long id, long employeId, LocalDate date, LocalTime heureDebut, LocalTime heureFin,
        String poste) {
    public boolean chevauche(AffectationHoraire a) {
        return id != a.id && employeId == a.employeId && date.equals(a.date)
                && heureDebut.isBefore(a.heureFin) && a.heureDebut.isBefore(heureFin);
    }
}
