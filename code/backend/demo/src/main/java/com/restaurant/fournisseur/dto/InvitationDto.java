package com.restaurant.fournisseur.dto;

import com.restaurant.fournisseur.model.InvitationFournisseur;
import java.time.LocalDateTime;

/** Ne jamais exposer l'empreinte du jeton. Toutes les dates sont en UTC. */
public record InvitationDto(String destinataire, LocalDateTime creeLe, LocalDateTime expireLe,
        InvitationFournisseur.EtatEnvoi etatEnvoi, InvitationFournisseur.Decision decision,
        LocalDateTime reponduLe) {
    public static InvitationDto from(InvitationFournisseur i) {
        return new InvitationDto(i.destinataire(), i.creeLe(), i.expireLe(), i.etatEnvoi(), i.decision(),
                i.reponduLe());
    }
}
