package com.restaurant.core;

/** Contrat d'authentification du domaine client, indépendant de Personnel. */
public interface ClientAuthResolver extends AuthUserResolver, AuthSessionValidator {}
