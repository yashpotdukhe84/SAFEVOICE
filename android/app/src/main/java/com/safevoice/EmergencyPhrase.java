package com.safevoice;
import java.util.Locale;

public final class EmergencyPhrase {
    private EmergencyPhrase() {}
    public static boolean matches(String text) {
        if (text == null) return false;
        String value = text.toLowerCase(Locale.ROOT).replaceAll("[^a-z ]", " ").trim().replaceAll("\\s+", " ");
        return value.equals("safevoice emergency") || value.equals("safe voice emergency");
    }
}
