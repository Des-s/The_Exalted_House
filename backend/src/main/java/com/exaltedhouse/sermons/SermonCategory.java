package com.exaltedhouse.sermons;

import jakarta.persistence.*;

@Entity
@Table(name = "sermon_categories")
public class SermonCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Short id;

    @Column(nullable = false, unique = true)
    private String name;

    public Short getId() { return id; }
    public String getName() { return name; }
}
