package com.restaurant.personnel;

import com.restaurant.core.AppContext;
import com.restaurant.core.AuthSessionValidator;
import com.restaurant.core.AuthUserResolver;
import com.restaurant.core.Database;
import com.restaurant.core.Module;
import com.restaurant.core.PasswordHasher;
import com.restaurant.core.Router;
import com.restaurant.personnel.dao.AffectationDao;
import com.restaurant.personnel.dao.EmployeDao;
import com.restaurant.personnel.dao.JournalDao;
import com.restaurant.personnel.dao.SessionDao;
import com.restaurant.personnel.dto.EmployeRequest;
import com.restaurant.personnel.handler.AuthHandler;
import com.restaurant.personnel.handler.EmployeHandler;
import com.restaurant.personnel.handler.JournalHandler;
import com.restaurant.personnel.handler.PlanningHandler;
import com.restaurant.personnel.handler.SessionHandler;
import com.restaurant.personnel.model.RoleEmploye;
import com.restaurant.personnel.service.AuthService;
import com.restaurant.personnel.service.EmployeService;
import com.restaurant.personnel.service.JournalService;
import com.restaurant.personnel.service.PlanningService;
import com.restaurant.personnel.service.SessionService;
import java.util.concurrent.TimeUnit;

/** Assemble l’authentification, le personnel, le planning et le journal. */
public class PersonnelModule implements Module {
    @Override
    public void createServices(AppContext ctx) {
        Database db = ctx.database();
        EmployeDao employes = new EmployeDao(db);
        JournalService journal = new JournalService(new JournalDao(db));
        SessionService sessions = new SessionService(new SessionDao(db), db, journal);
        AuthService auth = new AuthService(employes, ctx.jwtService(), db, sessions);

        ctx.register(JournalService.class, journal);
        ctx.register(SessionService.class, sessions);
        ctx.register(AuthSessionValidator.class, sessions);
        ctx.register(EmployeService.class, new EmployeService(employes, db, journal, sessions));
        ctx.register(AuthService.class, auth);
        ctx.register(AuthUserResolver.class, auth);
        ctx.register(PlanningService.class, new PlanningService(new AffectationDao(db), employes, db, journal));

        creerPremierResponsable(employes);
        ctx.scheduler().every(1, TimeUnit.HOURS, sessions::purger);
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

    @Override
    public void registerRoutes(AppContext ctx) {
        Router r = ctx.router();
        SessionService sessions = ctx.get(SessionService.class);
        EmployeService employes = ctx.get(EmployeService.class);
        new AuthHandler(r, ctx.get(AuthService.class), sessions);
        new SessionHandler(r, sessions, employes);
        new EmployeHandler(r, employes);
        new PlanningHandler(r, ctx.get(PlanningService.class));
        new JournalHandler(r, ctx.get(JournalService.class));
    }
}
