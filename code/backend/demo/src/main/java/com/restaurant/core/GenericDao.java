package com.restaurant.core;

import java.sql.*;
import java.util.*;

/** Regroupe les opérations JDBC communes et le mapping des résultats. */
public abstract class GenericDao<T, ID> {
    protected final Database db;
    private final String table;
    private final RowMapper<T> mapper;

    protected GenericDao(Database db, String table, RowMapper<T> mapper) {
        this.db = db;
        this.table = table;
        this.mapper = mapper;
    }

    public Optional<T> findById(ID id) {
        return queryOne("SELECT * FROM " + table + " WHERE id = ?", id);
    }

    public List<T> findAll() {
        return query("SELECT * FROM " + table);
    }

    public boolean deleteById(ID id) {
        return update("DELETE FROM " + table + " WHERE id = ?", id) > 0;
    }

    protected List<T> query(String sql, Object... params) {
        return db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                bind(ps, params);
                try (ResultSet rs = ps.executeQuery()) {
                    List<T> list = new ArrayList<>();
                    while (rs.next()) list.add(mapper.map(rs));
                    return list;
                }
            }
        });
    }

    protected Optional<T> queryOne(String sql, Object... params) {
        return query(sql, params).stream().findFirst();
    }

    protected int update(String sql, Object... params) {
        return db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                bind(ps, params);
                return ps.executeUpdate();
            }
        });
    }

    /** Renvoie la clé générée. */
    protected long insert(String sql, Object... params) {
        return db.withConnection(c -> {
            try (PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                bind(ps, params);
                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (!keys.next()) throw new SQLException("Aucune clé générée");
                    return keys.getLong(1);
                }
            }
        });
    }

    // Associe les paramètres à la requête préparée.
    private static void bind(PreparedStatement ps, Object... params) throws SQLException {
        for (int i = 0; i < params.length; i++) ps.setObject(i + 1, params[i]);
    }
}
