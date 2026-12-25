package com.s4239994.therealyou;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.telecom.TelecomManager;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.app.NotificationCompat;
import java.text.DateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Foreground service that runs for the length of a study session.
 * Every ~600ms it checks which app is in front. If it's not allowed, it pulls the
 * user back to TheRealYOU and covers the app with a full-screen "locked in" overlay.
 */
public class LockdownService extends Service {

    private static final String CHANNEL = "lockdown";
    private static final int NOTIFICATION_ID = 7;
    private static final long TICK_MS = 600;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Set<String> alwaysAllowed = new HashSet<>();
    private String foreground = null;
    private long lastBounce = 0;
    private View overlay = null;
    static volatile boolean running = false;

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            check();
            handler.postDelayed(this, TICK_MS);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        buildAllowList();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (!LockdownState.isActive(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        try {
            Notification n = notification();
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(NOTIFICATION_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(NOTIFICATION_ID, n);
            }
        } catch (Exception e) {
            LockdownState.setError(this, "startForeground: " + e);
            stopSelf();
            return START_NOT_STICKY;
        }
        running = true;
        handler.removeCallbacks(tick);
        handler.post(tick);
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false;
        handler.removeCallbacks(tick);
        hideOverlay();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // ───────────── the loop ─────────────

    private void check() {
        try {
            if (!LockdownState.isActive(this)) {
                LockdownState.stop(this); // time's up: restores DND and stops this service
                return;
            }
            String pkg = currentForeground();
            if (pkg == null) {
                LockdownState.setSeen(this, "(nothing detected yet)", false);
                return;
            }
            boolean allowed = isAllowed(pkg);
            LockdownState.setSeen(this, pkg, !allowed);
            if (allowed) {
                hideOverlay();
                return;
            }
            showOverlay();
            long now = System.currentTimeMillis();
            if (now - lastBounce > 1500) {
                lastBounce = now;
                bringAppToFront();
            }
        } catch (Exception e) {
            LockdownState.setError(this, "check: " + e);
        }
    }

    /**
     * Which app is on screen. Primary: the latest "moved to foreground" usage event.
     * Fallback for phones that report events late or not at all: the most recently used app.
     */
    private String currentForeground() {
        UsageStatsManager usm = getSystemService(UsageStatsManager.class);
        if (usm == null) return foreground;
        long now = System.currentTimeMillis();
        boolean sawEvent = false;
        UsageEvents events = usm.queryEvents(now - 60_000, now);
        UsageEvents.Event e = new UsageEvents.Event();
        while (events != null && events.hasNextEvent()) {
            events.getNextEvent(e);
            int type = e.getEventType();
            if (type == UsageEvents.Event.MOVE_TO_FOREGROUND) {
                foreground = e.getPackageName();
                sawEvent = true;
            }
        }
        if (!sawEvent && foreground == null) {
            List<UsageStats> stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, now - 60_000, now);
            long best = 0;
            if (stats != null) {
                for (UsageStats st : stats) {
                    if (st.getLastTimeUsed() > best) {
                        best = st.getLastTimeUsed();
                        foreground = st.getPackageName();
                    }
                }
            }
        }
        return foreground;
    }

    private boolean isAllowed(String pkg) {
        return alwaysAllowed.contains(pkg) || LockdownState.allowedApps(this).contains(pkg);
    }

    /** Phone, emergency and permission screens always work. The home screen does not. */
    private void buildAllowList() {
        alwaysAllowed.add(getPackageName());
        String[] fixed = {
            "com.android.systemui", "com.android.phone", "com.android.server.telecom", "com.android.incallui",
            "com.google.android.dialer", "com.samsung.android.incallui", "com.samsung.android.dialer",
            "com.android.emergency", "com.google.android.apps.safetyhub",
            "com.android.permissioncontroller", "com.google.android.permissioncontroller",
        };
        for (String s : fixed) alwaysAllowed.add(s);
        TelecomManager tm = getSystemService(TelecomManager.class);
        if (tm != null && tm.getDefaultDialerPackage() != null) alwaysAllowed.add(tm.getDefaultDialerPackage());
        // Keyboards are their own package; never block typing inside our app.
        String ime = Settings.Secure.getString(getContentResolver(), Settings.Secure.DEFAULT_INPUT_METHOD);
        if (ime != null && ime.contains("/")) alwaysAllowed.add(ime.substring(0, ime.indexOf('/')));
    }

    private void bringAppToFront() {
        Intent i = new Intent(this, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        try {
            startActivity(i);
        } catch (Exception ignored) {
            // Background launch blocked on this device: the overlay still covers the app.
        }
    }

    // ───────────── overlay ─────────────

    private void showOverlay() {
        if (overlay != null) return;
        if (!Settings.canDrawOverlays(this)) {
            LockdownState.setError(this, "Display over other apps is off");
            return;
        }
        WindowManager wm = getSystemService(WindowManager.class);
        if (wm == null) return;

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(Color.parseColor("#F2050507"));
        int pad = dp(32);
        box.setPadding(pad, pad, pad, pad);

        TextView title = new TextView(this);
        title.setText("LOCKED IN");
        title.setTextColor(Color.parseColor("#FF2E63"));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 44);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);

        TextView line = new TextView(this);
        line.setText("The real you doesn't scroll.\nYour session ends at " + DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(LockdownState.endsAt(this))) + ".");
        line.setTextColor(Color.WHITE);
        line.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        line.setGravity(Gravity.CENTER);
        line.setPadding(0, dp(12), 0, dp(28));

        Button back = new Button(this);
        back.setText("Back to my session");
        back.setAllCaps(false);
        back.setTextColor(Color.WHITE);
        back.setBackgroundColor(Color.parseColor("#FF2E63"));
        back.setOnClickListener(v -> {
            hideOverlay();
            bringAppToFront();
        });

        box.addView(title);
        box.addView(line);
        box.addView(back);

        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        );
        try {
            wm.addView(box, lp);
            overlay = box;
        } catch (Exception e) {
            overlay = null;
            LockdownState.setError(this, "overlay: " + e);
        }
    }

    private void hideOverlay() {
        if (overlay == null) return;
        WindowManager wm = getSystemService(WindowManager.class);
        try {
            if (wm != null) wm.removeView(overlay);
        } catch (Exception ignored) {
        }
        overlay = null;
    }

    // ───────────── notification ─────────────

    private Notification notification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Study session", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Shown while TheRealYOU is keeping you locked in");
            nm.createNotificationChannel(ch);
        }
        PendingIntent open = PendingIntent.getActivity(
            this, 0, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE
        );
        String until = DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(LockdownState.endsAt(this)));
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setContentTitle("Locked in until " + until)
            .setContentText("Only your gatekeepers can call. Everything else waits.")
            .setOngoing(true)
            .setContentIntent(open)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .build();
    }

    private int dp(int v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }
}
