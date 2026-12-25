package com.s4239994.therealyou;

import android.Manifest;
import android.app.AppOpsManager;
import android.app.NotificationManager;
import android.app.role.RoleManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Process;
import android.provider.ContactsContract;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONException;

/** JS bridge: permissions, contact picking, and starting/stopping the phone lockdown. */
@CapacitorPlugin(
    name = "Lockdown",
    permissions = {
        @Permission(alias = "contacts", strings = { Manifest.permission.READ_CONTACTS }),
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }),
    }
)
public class LockdownPlugin extends Plugin {

    // ───────────── status ─────────────

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(buildStatus());
    }

    private JSObject buildStatus() {
        Context c = getContext();
        JSObject s = new JSObject();
        s.put("usage", hasUsageAccess(c));
        s.put("overlay", Settings.canDrawOverlays(c));
        s.put("callScreening", holdsScreeningRole(c));
        s.put("contacts", getPermissionState("contacts") == PermissionState.GRANTED);
        s.put("notifications", Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        s.put("dnd", nm != null && nm.isNotificationPolicyAccessGranted());
        s.put("active", LockdownState.isActive(c));
        s.put("endsAt", LockdownState.endsAt(c));
        s.put("sdk", Build.VERSION.SDK_INT);
        s.put("device", Build.MANUFACTURER + " " + Build.MODEL);
        s.put("running", LockdownService.running);
        s.put("lastSeen", LockdownState.lastSeen(c));
        s.put("lastBlocked", LockdownState.lastBlocked(c));
        s.put("lastTick", LockdownState.lastTick(c));
        s.put("lastError", LockdownState.lastError(c));
        return s;
    }

    private static boolean hasUsageAccess(Context c) {
        AppOpsManager ops = c.getSystemService(AppOpsManager.class);
        if (ops == null) return false;
        int mode = Build.VERSION.SDK_INT >= 29
            ? ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName())
            : ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName());
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    private static boolean holdsScreeningRole(Context c) {
        if (Build.VERSION.SDK_INT < 29) return false;
        RoleManager rm = c.getSystemService(RoleManager.class);
        return rm != null && rm.isRoleHeld(RoleManager.ROLE_CALL_SCREENING);
    }

    // ───────────── permission requests ─────────────

    @PluginMethod
    public void request(PluginCall call) {
        String what = call.getString("what", "");
        String pkg = getContext().getPackageName();
        switch (what) {
            case "contacts":
                requestPermissionForAlias("contacts", call, "permissionDone");
                return;
            case "notifications":
                if (Build.VERSION.SDK_INT >= 33) {
                    requestPermissionForAlias("notifications", call, "permissionDone");
                } else {
                    call.resolve(buildStatus());
                }
                return;
            case "usage":
                openSettings(call, new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, Uri.parse("package:" + pkg)), new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
                return;
            case "overlay":
                openSettings(call, new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + pkg)), null);
                return;
            case "appInfo":
                // Where "Allow restricted settings" lives (Android 13+, apps installed outside the Play Store).
                openSettings(call, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)), null);
                return;
            case "dnd":
                openSettings(call, new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS), null);
                return;
            case "callScreening":
                if (Build.VERSION.SDK_INT < 29) {
                    call.reject("Call screening needs Android 10 or newer");
                    return;
                }
                RoleManager rm = getContext().getSystemService(RoleManager.class);
                if (rm == null || !rm.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING)) {
                    call.reject("This phone doesn't support call screening apps");
                    return;
                }
                startActivityForResult(call, rm.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING), "returnedFromSettings");
                return;
            default:
                call.reject("Unknown permission: " + what);
        }
    }

    /** Settings screens don't report back; JS re-checks status when the app resumes. */
    private void openSettings(PluginCall call, Intent primary, Intent fallback) {
        try {
            startActivityForResult(call, primary, "returnedFromSettings");
        } catch (ActivityNotFoundException e) {
            if (fallback != null) {
                startActivityForResult(call, fallback, "returnedFromSettings");
            } else {
                call.reject("Couldn't open that settings screen on this phone");
            }
        }
    }

    @PermissionCallback
    private void permissionDone(PluginCall call) {
        call.resolve(buildStatus());
    }

    @ActivityCallback
    private void returnedFromSettings(PluginCall call, ActivityResult result) {
        if (call != null) call.resolve(buildStatus());
    }

    // ───────────── contacts ─────────────

    /** System contact picker: no READ_CONTACTS needed, returns just the one chosen number. */
    @PluginMethod
    public void pickContact(PluginCall call) {
        Intent pick = new Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI);
        startActivityForResult(call, pick, "contactPicked");
    }

    @ActivityCallback
    private void contactPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (data == null || data.getData() == null) {
            call.reject("cancelled");
            return;
        }
        String[] cols = { ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER };
        try (Cursor c = getContext().getContentResolver().query(data.getData(), cols, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                JSObject out = new JSObject();
                out.put("name", c.getString(0));
                out.put("number", c.getString(1));
                call.resolve(out);
                return;
            }
        } catch (Exception e) {
            call.reject("Couldn't read that contact", e);
            return;
        }
        call.reject("cancelled");
    }

    // ───────────── lockdown ─────────────

    @PluginMethod
    public void start(PluginCall call) {
        // JS numbers can arrive as Long or Double depending on the value; accept both.
        Double raw = call.getDouble("endsAt");
        Long endsAt = raw != null ? Long.valueOf(Math.round(raw)) : call.getLong("endsAt");
        if (endsAt == null || endsAt <= System.currentTimeMillis()) {
            call.reject("endsAt must be in the future");
            return;
        }
        try {
            LockdownState.start(getContext(), endsAt, toSet(call.getArray("numbers", new JSArray())), toSet(call.getArray("apps", new JSArray())));
            call.resolve(buildStatus());
        } catch (Exception e) {
            call.reject("Couldn't start lockdown: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        LockdownState.stop(getContext());
        if (getActivity() != null) getActivity().runOnUiThread(() -> {
            try {
                getActivity().stopLockTask();
            } catch (Exception ignored) {
            }
        });
        call.resolve(buildStatus());
    }

    /** Hard mode: Android screen pinning. The user sees a one-time system prompt. */
    @PluginMethod
    public void pin(PluginCall call) {
        if (getActivity() == null) {
            call.reject("No activity");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                getActivity().startLockTask();
                call.resolve();
            } catch (Exception e) {
                call.reject("Screen pinning isn't available", e);
            }
        });
    }

    private static Set<String> toSet(JSArray arr) {
        Set<String> out = new HashSet<>();
        if (arr == null) return out;
        for (int i = 0; i < arr.length(); i++) {
            try {
                out.add(arr.getString(i));
            } catch (JSONException ignored) {
            }
        }
        return out;
    }
}
