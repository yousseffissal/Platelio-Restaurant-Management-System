package com.restaurant.personnel;

import com.restaurant.core.AppContext;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.core.PasswordHasher;
import com.restaurant.core.Router;
import com.restaurant.personnel.dao.AffectationDao;
import com.restaurant.personnel.dao.EmployeDao;
import com.restaurant.personnel.dao.JournalDao;
import com.restaurant.personnel.dto.EmployeRequest;
import com.restaurant.personnel.handler.AuthHandler;
import com.restaurant.personnel.handler.EmployeHandler;
import com.restaurant.personnel.handler.JournalHandler;
import com.restaurant.personnel.handler.PlanningHandler;
import com.restaurant.personnel.model.RoleEmploye;
import com.restaurant.personnel.service.AuthService;
import com.restaurant.personnel.service.EmployeService;
import com.restaurant.personnel.service.JournalService;
import com.restaurant.personnel.service.PlanningService;

import com.restaurant.core.AuthUserResolver;

public class PersonnelModule implements Module {
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        EmployeDao employes = new EmployeDao(db);
        JournalService journal = new JournalService(new JournalDao(db));
        ctx.register(JournalService.class, journal);
        ctx.register(EmployeService.class, new EmployeService(employes, db, journal));
        AuthService auth = new AuthService(
                employes,
                ctx.jwtService());

        ctx.register(AuthService.class, auth);
        ctx.register(AuthUserResolver.class, auth);
        ctx.register(PlanningService.class, new PlanningService(new AffectationDao(db), employes, db));
        creerPremierResponsable(employes);
    }

    /** Seulement si la table est vide et que ADMIN_PASSWORD est défini. */
    private void creerPremierResponsable(EmployeDao dao) {
        String mdp = System.getenv("ADMIN_PASSWORD");
        if (mdp == null || dao.compter(null) > 0)
            return;
        var r = new EmployeRequest("ADMIN", "Admin", "Admin", null, "admin@restaurant.local", mdp,
                RoleEmploye.RESPONSABLE, false);
        r.validate(true);
        dao.creer(r, PasswordHasher.hash(mdp));
    }

    public void registerRoutes(AppContext ctx) {
        Router r = ctx.router();
        new AuthHandler(r, ctx.get(AuthService.class));
        new EmployeHandler(r, ctx.get(EmployeService.class), ctx.get(JournalService.class));
        new PlanningHandler(r, ctx.get(PlanningService.class));
        new JournalHandler(r, ctx.get(JournalService.class));
    }
}
