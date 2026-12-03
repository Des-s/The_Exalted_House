package com.exaltedhouse.common;

import jakarta.persistence.criteria.Predicate;
import java.util.Arrays;
import org.springframework.data.jpa.domain.Specification;

public final class Specs {

    private Specs() {}

    /** Case-insensitive "contains" across several text attributes. Null or blank text matches everything. */
    public static <T> Specification<T> search(String text, String... attributes) {
        if (text == null || text.isBlank()) return null;
        String pattern = "%" + text.trim().toLowerCase().replace("%", "\\%").replace("_", "\\_") + "%";
        return (root, query, cb) -> cb.or(Arrays.stream(attributes)
            .map(a -> cb.like(cb.lower(root.get(a)), pattern, '\\'))
            .toArray(Predicate[]::new));
    }

    public static <T> Specification<T> eq(String attribute, Object value) {
        if (value == null || (value instanceof String s && s.isBlank())) return null;
        return (root, query, cb) -> cb.equal(root.get(attribute), value);
    }

    /**
     * Orders by {@code nullableAttribute} descending with nulls last, then by {@code tieBreaker} descending.
     * Hibernate's Criteria API rejects {@code Sort.Order.nullsLast()}, so pair this with an unsorted
     * {@code PageRequest}: Spring Data keeps this ordering for the page query and drops it for the count query.
     */
    public static <T> Specification<T> orderByDescNullsLast(String nullableAttribute, String tieBreaker) {
        return (root, query, cb) -> {
            query.orderBy(
                cb.asc(cb.selectCase().when(cb.isNull(root.get(nullableAttribute)), 1).otherwise(0)),
                cb.desc(root.get(nullableAttribute)),
                cb.desc(root.get(tieBreaker)));
            return null;
        };
    }

    @SafeVarargs
    public static <T> Specification<T> all(Specification<T>... specs) {
        Specification<T> result = (root, query, cb) -> cb.conjunction();
        for (Specification<T> s : specs) {
            if (s != null) result = result.and(s);
        }
        return result;
    }
}
