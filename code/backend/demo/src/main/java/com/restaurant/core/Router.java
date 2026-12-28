package com.restaurant.core;

import com.restaurant.core.exception.NotFoundException;
import com.sun.net.httpserver.*;
import java.util.*;
import java.util.regex.*;

/** Associe les routes HTTP à leurs handlers et contrôle les rôles autorisés. */
public class Router implements HttpHandler {
    private record Route(String method, Pattern pattern, List<String> params, Set<Role> roles, Handler handler) {
    }

    private final List<Route> routes = new ArrayList<>();
    private final AuthFilter auth;
    private final CorsFilter cors;

    public Router(AuthFilter auth, CorsFilter cors) {
        this.auth = auth;
        this.cors = cors;
    }

    public void get(String p, Role r, Handler h) {
        add("GET", p, Set.of(r), h);
    }

    public void get(String p, Set<Role> r, Handler h) {
        add("GET", p, r, h);
    }

    public void post(String p, Role r, Handler h) {
        add("POST", p, Set.of(r), h);
    }

    public void post(String p, Set<Role> r, Handler h) {
        add("POST", p, r, h);
    }

    public void put(String p, Role r, Handler h) {
        add("PUT", p, Set.of(r), h);
    }

    public void put(String p, Set<Role> r, Handler h) {
        add("PUT", p, r, h);
    }

    public void patch(String p, Role r, Handler h) {
        add("PATCH", p, Set.of(r), h);
    }

    public void patch(String p, Set<Role> r, Handler h) {
        add("PATCH", p, r, h);
    }

    public void delete(String p, Role r, Handler h) {
        add("DELETE", p, Set.of(r), h);
    }

    public void delete(String p, Set<Role> r, Handler h) {
        add("DELETE", p, r, h);
    }

    private void add(String method, String path,
            Set<Role> roles, Handler handler) {

        if (roles.isEmpty())
            throw new IllegalArgumentException("Route sans rôle : " + path);

        List<String> params = new ArrayList<>();
        StringBuilder regex = new StringBuilder();

        for (String s : path.substring(1).split("/")) {

            if (s.startsWith("{")) {
                params.add(s.substring(1, s.length() - 1));
                regex.append("/([^/]+)");

            } else
                regex.append('/').append(Pattern.quote(s));
        }

        Pattern pattern = Pattern.compile(regex.toString());

        boolean exists = routes.stream().anyMatch(route -> route.method().equals(method)
                && route.pattern().pattern().equals(pattern.pattern()));

        if (exists) {
            throw new IllegalStateException(
                    "Route déjà enregistrée : " + method + " " + path);
        }

        routes.add(new Route(
                method, pattern, params, roles, handler));
    }

    @Override
    public void handle(HttpExchange ex) {
        Context ctx = new Context(ex);
        try (ex) {
            try {
                if (cors.handle(ex))
                    return;
                String path = ex.getRequestURI().getPath();
                // La route la plus précise gagne : /tables/disponibles avant /tables/{id}
                Route route = routes.stream()
                        .filter(r -> r.method().equals(ex.getRequestMethod()) && r.pattern().matcher(path).matches())
                        .min(Comparator.comparingInt(r -> r.params().size()))
                        .orElseThrow(() -> new NotFoundException("Route introuvable"));
                Matcher m = route.pattern().matcher(path);
                m.matches();
                for (int i = 0; i < route.params().size(); i++)
                    ctx.pathParam(route.params().get(i), m.group(i + 1));
                auth.check(ctx, route.roles());
                route.handler().handle(ctx);
                if (!ctx.sent())
                    ctx.noContent();
            } catch (Exception e) {
                ErrorHandler.handle(ctx, e);
            }
        }
    }
}
