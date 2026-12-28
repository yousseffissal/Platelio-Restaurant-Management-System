package com.restaurant.client.dao;

import com.restaurant.client.dto.ClientRequest;
import com.restaurant.client.model.Client;
import java.util.List;
import java.util.Optional;

public interface ClientRepository {
    Optional<Client> findById(Long id);
    Optional<Client> findByEmail(String email);
    List<Client> rechercher(String q);
    long creer(ClientRequest r);
    void modifier(long id, ClientRequest r);
}
