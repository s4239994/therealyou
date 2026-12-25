package com.s4239994.therealyou;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.content.ContextCompat;
import java.util.HashSet;
import java.util.Set;

/**
 * Lockdown state shared by the plugin, the foreground service and the call screener.
 * Stored in SharedPreferences so the call screener (a separate service) can read it.
 */
public final class LockdownState {

    private static final String PREFS = "lockdown";

    private LockdownState() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static boolean isActive(Context c) {
        SharedPreferences p = prefs(c);
        return p.getBoolean("active", false) && System.currentTimeMillis() < p.getLong("endsAt", 0);
    }

    public static long endsAt(Context c) {
        return prefs(c).getLong("endsAt", 0);
    }

    public static Set<String> allowedApps(Context c) {
        return new HashSet<>(prefs(c).getStringSet("apps", new HashSet<>()));
    }

    /** Start (or extend) a lockdown. Safe to call repeatedly. */
    public static void start(Context c, long endsAt, Set<String> numbers, Set<String> apps) {
        boolean wasActive = isActive(c);
        prefs(c).edit()
            .putBoolean("active", true)
            .putLong("endsAt", endsAt)
            .putStringSet("numbers", normalizeAll(numbers))
            .putStringSet("apps", apps)
            .putString("lastError", "")
            .apply();
        if (!wasActive) enterDnd(c);
        Intent svc = new Intent(c, LockdownService.class);
        try {
            ContextCompat.startForegroundService(c, svc);
        } catch (RuntimeException e) {
            setError(c, "start service: " + e);
            throw e;
        }
    }

    /** End the lockdown and put the phone back the way it was. */
    public static void stop(Context c) {
        boolean was = prefs(c).getBoolean("active", false);
        prefs(c).edit().putBoolean("active", false).apply();
        if (was) exitDnd(c);
        c.stopService(new Intent(c, LockdownService.class));
    }

    // ───────────── diagnostics (shown on the phone setup page) ─────────────

    static void setError(Context c, String msg) {
        prefs(c).edit().putString("lastError", msg).putLong("lastErrorAt", System.currentTimeMillis()).apply();
    }

    static String lastError(Context c) {
        return prefs(c).getString("lastError", "");
    }

    static void setSeen(Context c, String pkg, boolean blocked) {
        prefs(c).edit().putString("lastSeen", pkg).putBoolean("lastBlocked", blocked).putLong("lastTick", System.currentTimeMillis()).apply();
    }

    static String lastSeen(Context c) {
        return prefs(c).getString("lastSeen", "");
    }

    static boolean lastBlocked(Context c) {
        return prefs(c).getBoolean("lastBlocked", false);
    }

    static long lastTick(Context c) {
        return prefs(c).getLong("lastTick", 0);
    }

    // ───────────── gatekeepers ─────────────

    /** Digits only, compared on the last 9 so "+61 412 345 678" matches "0412345678". */
    static String normalize(String raw) {
        if (raw == null) return "";
        String d = raw.replaceAll("[^0-9]", "");
        return d.length() > 9 ? d.substring(d.length() - 9) : d;
    }

    private static Set<String> normalizeAll(Set<String> in) {
        Set<String> out = new HashSet<>();
        for (String s : in) {
            String n = normalize(s);
            if (n.length() >= 5) out.add(n);
        }
        return out;
    }

    public static boolean isAllowedNumber(Context c, String raw) {
        String n = normalize(raw);
        if (n.isEmpty()) return false; // private / withheld numbers don't get through
        return prefs(c).getStringSet("numbers", new HashSet<>()).contains(n);
    }

    // ───────────── do not disturb ─────────────

    private static void enterDnd(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || !nm.isNotificationPolicyAccessGranted()) return;
        NotificationManager.Policy old = nm.getNotificationPolicy();
        prefs(c).edit()
            .putBoolean("dndSaved", true)
            .putInt("prevFilter", nm.getCurrentInterruptionFilter())
            .putInt("prevCats", old.priorityCategories)
            .putInt("prevCallSenders", old.priorityCallSenders)
            .putInt("prevMsgSenders", old.priorityMessageSenders)
            .apply();
        // Calls pass DND; the call screener decides who actually gets through. Alarms still ring.
        int cats = NotificationManager.Policy.PRIORITY_CATEGORY_CALLS | NotificationManager.Policy.PRIORITY_CATEGORY_ALARMS;
        // Android 9+ mutes media in priority mode unless allowed: keep walk-in songs and hype audio playing.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) cats |= NotificationManager.Policy.PRIORITY_CATEGORY_MEDIA;
        nm.setNotificationPolicy(new NotificationManager.Policy(cats, NotificationManager.Policy.PRIORITY_SENDERS_ANY, NotificationManager.Policy.PRIORITY_SENDERS_STARRED));
        nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY);
    }

    private static void exitDnd(Context c) {
        SharedPreferences p = prefs(c);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || !nm.isNotificationPolicyAccessGranted() || !p.getBoolean("dndSaved", false)) return;
        nm.setNotificationPolicy(new NotificationManager.Policy(p.getInt("prevCats", 0), p.getInt("prevCallSenders", 0), p.getInt("prevMsgSenders", 0)));
        int prev = p.getInt("prevFilter", NotificationManager.INTERRUPTION_FILTER_ALL);
        nm.setInterruptionFilter(prev == NotificationManager.INTERRUPTION_FILTER_UNKNOWN ? NotificationManager.INTERRUPTION_FILTER_ALL : prev);
        p.edit().putBoolean("dndSaved", false).apply();
    }

    static boolean atLeast(int sdk) {
        return Build.VERSION.SDK_INT >= sdk;
    }
}
