package com.daivin.shared.time;

import java.time.Instant;
import java.util.Date;

public final class DateUtil {
    private DateUtil() {}
    public static Date toDate(Instant instant) {
        return Date.from(instant);
    }
}


