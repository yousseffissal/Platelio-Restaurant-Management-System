package com.restaurant.core;

import com.zaxxer.hikari.*;
import java.sql.*;
import java.util.function.Supplier;

/** Centralise le pool de connexions et les frontières transactionnelles. */
public class Database implements AutoCloseable {
    @FunctionalInterface
    public interface SqlFunction<T> {
        T apply(Connection c) throws SQLException;
    }

    private final HikariDataSource pool;
    private final ThreadLocal<Connection> current = new ThreadLocal<>();

    public Database(Config config) {
        HikariConfig h = new HikariConfig();
        h.setJdbcUrl(config.get("db.url"));
        h.setUsername(config.get("db.user"));
        h.setPassword(config.get("db.password"));
        pool = new HikariDataSource(h);
    }

    /** Utilise la connexion de la transaction en cours, sinon une connexion du pool. */
    public <T> T withConnection(SqlFunction<T> action) {
        try {
            Connection tx = current.get();
            if (tx != null) return action.apply(tx);
            try (Connection c = pool.getConnection()) {
                return action.apply(c);
            }
        } catch (SQLException e) {
            throw new DataAccessException(e);
        }
    }

    /** Commit si succès, rollback sinon. Un appel imbriqué rejoint la transaction en cours. */
    public <T> T inTransaction(Supplier<T> action) {
        if (current.get() != null) return action.get();
        try (Connection c = pool.getConnection()) {
            c.setAutoCommit(false);
            current.set(c);
            try {
                T result = action.get();
                c.commit();
                return result;
            } catch (RuntimeException | Error e) {
                c.rollback();
                throw e;
            } finally {
                current.remove();
            }
        } catch (SQLException e) {
            throw new DataAccessException(e);
        }
    }

    public void runInTransaction(Runnable action) {
        inTransaction(() -> {
            action.run();
            return null;
        });
    }

    @Override public void close() {
        pool.close();
    }
}
