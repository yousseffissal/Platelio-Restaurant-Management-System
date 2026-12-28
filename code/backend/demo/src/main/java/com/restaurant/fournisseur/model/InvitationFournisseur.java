package com.restaurant.fournisseur.model;

import java.time.LocalDateTime;

public record InvitationFournisseur(long commandeId, String empreinte, String destinataire, String bonJson,
        LocalDateTime creeLe, LocalDateTime expireLe, EtatEnvoi etatEnvoi,
        Decision decision, LocalDateTime reponduLe) {
    public enum EtatEnvoi {
        EN_COURS, SMTP_ACCEPTE, ECHEC, LIEN_MANUEL
    }

    public enum Decision {
        EN_ATTENTE, ACCEPTEE, REFUSEE
    }
}
