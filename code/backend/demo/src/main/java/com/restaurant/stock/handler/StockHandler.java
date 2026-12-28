package com.restaurant.stock.handler;

import com.restaurant.core.Role;
import com.restaurant.core.Router;
import com.restaurant.stock.dto.AjustementRequest;
import com.restaurant.stock.dto.IngredientDto;
import com.restaurant.stock.dto.IngredientRequest;
import com.restaurant.stock.dto.LotDto;
import com.restaurant.stock.dto.MouvementDto;
import com.restaurant.stock.dto.PerteRequest;
import com.restaurant.stock.service.StockService;
import java.time.LocalDate;
import java.util.Set;

public class StockHandler {
    public StockHandler(Router r, StockService s) {
        Set<Role> acces = Set.of(Role.CUISINIER, Role.RESPONSABLE);
        r.get("/api/ingredients", acces, c -> c.json(s.listerIngredients().stream().map(IngredientDto::from).toList()));
        r.post("/api/ingredients", acces, c -> {
            IngredientRequest q = c.body(IngredientRequest.class);
            q.validate();
            c.status(201).json(IngredientDto.from(s.creerIngredient(q)));
        });
        r.get("/api/ingredients/alertes", acces, c -> c.json(s.alertes().stream().map(IngredientDto::from).toList()));
        r.get("/api/ingredients/{id}", acces, c -> c.json(IngredientDto.from(s.getIngredient(c.pathLong("id")))));
        r.put("/api/ingredients/{id}", Role.RESPONSABLE, c -> {
            IngredientRequest q = c.body(IngredientRequest.class);
            q.validate();
            c.json(IngredientDto.from(s.modifierIngredient(c.pathLong("id"), q)));
        });
        r.get("/api/lots", acces, c -> c.json(s.lots(StockParams.longOuNull(c, "ingredientId")).stream().map(LotDto::from).toList()));
        r.get("/api/lots/peremption", acces, c -> c.json(s.lotsProchePeremption(StockParams.entier(c, "jours",
                7)).stream().map(LotDto::from).toList()));
        r.get("/api/stock/mouvements", acces, c -> {
            LocalDate fin = StockParams.date(c, "fin", LocalDate.now());
            c.json(s.mouvements(StockParams.longOuNull(c, "ingredientId"), StockParams.type(c),
                    StockParams.date(c, "debut", fin.minusDays(30)), fin).stream().map(MouvementDto::from).toList());
        });
        r.post("/api/stock/pertes", acces, c -> {
            PerteRequest q = c.body(PerteRequest.class);
            q.validate();
            c.status(201).json(IngredientDto.from(s.declarerPerte(q, c.currentUser().id())));
        });
        r.post("/api/stock/ajustements", Role.RESPONSABLE, c -> {
            AjustementRequest q = c.body(AjustementRequest.class);
            q.validate();
            c.json(IngredientDto.from(s.ajuster(q, c.currentUser().id())));
        });
    }
}
