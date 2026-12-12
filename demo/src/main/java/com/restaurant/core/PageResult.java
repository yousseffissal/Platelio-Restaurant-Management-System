package com.restaurant.core;

import java.util.List;

public record PageResult<T>(List<T> elements, int page, int taille, long total) {}
