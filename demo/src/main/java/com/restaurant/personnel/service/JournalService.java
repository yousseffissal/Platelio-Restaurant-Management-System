package com.restaurant.personnel.service;

import com.restaurant.personnel.dao.JournalDao;
import com.restaurant.personnel.model.JournalAction;
import java.time.LocalDate;
import java.util.List;

public class JournalService {
    private final JournalDao dao;
    public JournalService(JournalDao dao) { this.dao = dao; }
    public void enregistrer(long employeId, String type, String details) { dao.creer(employeId, type, details); }
    public List<JournalAction> chercher(Long employeId, LocalDate debut, LocalDate fin) { return dao.chercher(employeId, debut, fin); }
}
