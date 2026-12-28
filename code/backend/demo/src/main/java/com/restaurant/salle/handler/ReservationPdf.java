package com.restaurant.salle.handler;

import com.restaurant.salle.model.Reservation;
import com.restaurant.core.pdf.PlatelioPrint;
import java.io.*;
import org.apache.pdfbox.pdmodel.PDDocument;

public final class ReservationPdf {
    private ReservationPdf() {}

    public static byte[] creer(Reservation r, int table) throws IOException {
        return creer(r, table, null);
    }

    public static byte[] creer(Reservation r, int table, String nomClient) throws IOException {
        try (var doc = new PDDocument();var out = new ByteArrayOutputStream()) {
            try (var print = new PlatelioPrint(doc, PlatelioPrint.RECEIPT, "Bon de réservation", r.reference(),
                    r.reference(), "Remettez ce bon au serveur pour être installé.")) {
                print.section("VOTRE RÉSERVATION");
                print.row("Statut", switch (r.statut()) {
                    case EN_ATTENTE -> "En attente";
                    case CONFIRMEE -> "Confirmée";
                    case ANNULEE -> "Annulée";
                    case ARRIVEE -> "Arrivée validée";
                    case HONOREE -> "Client installé";
                    case NON_HONOREE -> "Non honorée";
                    case TERMINEE -> "Terminée";
                });
                if (nomClient != null) print.row("Client", nomClient);
                print.row("Table", table>0 ? String.valueOf(table) : "À attribuer");
                print.row("Nombre de personnes", String.valueOf(r.nombrePersonnes()));
                print.row("Début", PlatelioPrint.date(r.dateHeure(), true));
                print.row("Fin", PlatelioPrint.date(r.fin(), true));
                print.gap();
                print.total("FRAIS DE RÉSERVATION", r.fraisReservation());
                print.row("À régler avec votre addition. Retard maximum : 15 minutes.", null);
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
