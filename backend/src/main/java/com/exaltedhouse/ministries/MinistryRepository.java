package com.exaltedhouse.ministries;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MinistryRepository extends JpaRepository<Ministry, UUID> {}
