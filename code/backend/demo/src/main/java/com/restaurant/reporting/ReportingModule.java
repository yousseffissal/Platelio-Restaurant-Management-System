package com.restaurant.reporting;

import com.restaurant.core.AppContext;
import com.restaurant.core.Module;
import com.restaurant.reporting.dao.ReportingDao;
import com.restaurant.reporting.handler.ReportingHandler;
import com.restaurant.reporting.service.ServiceReporting;

/** Assemble les services et les routes des rapports. */
public class ReportingModule implements Module {
    public void createServices(AppContext ctx) {
        ctx.register(ServiceReporting.class, new ServiceReporting(new ReportingDao(ctx.database())));
    }

    public void registerRoutes(AppContext ctx) {
        new ReportingHandler(ctx.router(), ctx.get(ServiceReporting.class));
    }
}
