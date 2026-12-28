package com.restaurant.personnel.model;

import com.restaurant.core.Role;
import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;
import static com.restaurant.personnel.model.Permission.*;

public enum RoleEmploye {
    RESPONSABLE(EnumSet.allOf(Permission.class)),
    SERVEUR(EnumSet.of(GERER_CLIENTS, GERER_SALLE, PRENDRE_COMMANDE)),
    CUISINIER(EnumSet.of(CUISINER, GERER_STOCK)),
    CAISSIER(EnumSet.of(GERER_CLIENTS, PRENDRE_COMMANDE, ENCAISSER)),
    LIVREUR(EnumSet.of(LIVRER));
    private final Set<Permission> permissions;
    RoleEmploye(Set<Permission> p) {
        permissions = p;
    }

    public Set<Permission> permissions() {
        return Collections.unmodifiableSet(permissions);
    }

    public Role toRole() {
        return Role.valueOf(name());
    }
}
