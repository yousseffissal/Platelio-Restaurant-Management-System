package com.restaurant.cuisine.listener;

import com.restaurant.cuisine.service.PreparationService;
import com.restaurant.events.CommandeConfirmeeEvent;

public class CuisineListener {
    private final PreparationService service;

    public CuisineListener(PreparationService service) {
        this.service = service;
    }

    public void onCommandeConfirmee(CommandeConfirmeeEvent e) {
        service.affecterLignes(e.commandeId());
    }
}
