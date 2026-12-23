package com.s4239994.therealyou;

import android.os.Build;
import android.telecom.Call;
import android.telecom.CallScreeningService;

/**
 * During a lockdown, only gatekeepers' calls ring. Everyone else is rejected
 * (it still shows as a missed call, so you can call back after the session).
 * Requires the call-screening role; with READ_CONTACTS granted it also sees calls from contacts.
 */
public class GatekeeperScreeningService extends CallScreeningService {

    @Override
    public void onScreenCall(Call.Details details) {
        CallResponse.Builder response = new CallResponse.Builder();

        boolean incoming = Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
            || details.getCallDirection() == Call.Details.DIRECTION_INCOMING;

        if (incoming && LockdownState.isActive(this)) {
            String number = details.getHandle() != null ? details.getHandle().getSchemeSpecificPart() : null;
            if (!LockdownState.isAllowedNumber(this, number)) {
                response.setDisallowCall(true).setRejectCall(true).setSkipCallLog(false).setSkipNotification(false);
            }
        }

        respondToCall(details, response.build());
    }
}
