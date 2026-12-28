package com.restaurant.salle.dao;

import com.restaurant.core.Database;
import com.restaurant.core.GenericDao;
import com.restaurant.salle.dto.TableRequest;
import com.restaurant.salle.model.StatutTable;
import com.restaurant.salle.model.TypeUtilisationTable;
import com.restaurant.salle.model.TableRestaurant;
import java.util.Optional;

public class TableDao extends GenericDao<TableRestaurant, Long> implements TableRepository {
    public TableDao(Database db) {
        super(db, "table_restaurant", rs -> new TableRestaurant(rs.getLong("id"), rs.getInt("numero"), rs.getInt("capacite"),
                rs.getString("localisation"), StatutTable.valueOf(rs.getString("statut")), rs.getBigDecimal("supplement_reservation"),
                TypeUtilisationTable.valueOf(rs.getString("type_utilisation"))));
    }

    public Optional<TableRestaurant> lockById(long id) {
        return queryOne("SELECT * FROM table_restaurant WHERE id = ? FOR UPDATE", id);
    }

    public long creer(TableRequest r) {
        return insert("INSERT INTO table_restaurant (numero, capacite, localisation, statut, supplement_reservation, type_utilisation) VALUES (?,?,?,'LIBRE',?,?)",
                r.numero(), r.capacite(), r.localisation(), r.supplement(), r.typeUtilisation().name());
    }

    public void changerType(long id, TypeUtilisationTable type) {
        update("UPDATE table_restaurant SET type_utilisation = ? WHERE id = ?", type.name(), id);
    }

    public void changerStatut(long id, StatutTable statut) {
        update("UPDATE table_restaurant SET statut = ? WHERE id = ?", statut.name(), id);
    }
}
