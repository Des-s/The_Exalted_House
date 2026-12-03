package com.exaltedhouse.common;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** The church's local calendar: "today" for the Daily Word follows the church's time zone, not the server's. */
@Component
public class AppTime {

    private final ZoneId zone;

    public AppTime(@Value("${app.timezone}") String zone) {
        this.zone = ZoneId.of(zone);
    }

    public ZoneId zone() { return zone; }
    public LocalDate today() { return LocalDate.now(zone); }
    public ZonedDateTime now() { return ZonedDateTime.now(zone); }
}
