package com.restaurant.personnel.dao;

import com.restaurant.personnel.model.SessionEmploye;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SessionRepository {
    long creer(SessionEmploye session);
    Optional<SessionEmploye> findByJti(String jti);
    List<SessionEmploye> listerActives(long employeId, LocalDateTime maintenant);
    boolean revoquer(long id, long employeId, LocalDateTime maintenant);
    int revoquerToutes(long employeId, LocalDateTime maintenant);
    int purger(LocalDateTime avant);
}
