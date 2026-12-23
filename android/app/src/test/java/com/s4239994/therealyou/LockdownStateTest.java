package com.s4239994.therealyou;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;

import org.junit.Test;

public class LockdownStateTest {

    @Test
    public void internationalAndLocalFormatsMatch() {
        assertEquals(LockdownState.normalize("+61 412 345 678"), LockdownState.normalize("0412 345 678"));
        assertEquals(LockdownState.normalize("(0412) 345-678"), LockdownState.normalize("+61412345678"));
    }

    @Test
    public void differentNumbersDoNotMatch() {
        assertNotEquals(LockdownState.normalize("0412 345 678"), LockdownState.normalize("0412 345 679"));
    }

    @Test
    public void withheldNumbersNormalizeToEmpty() {
        assertEquals("", LockdownState.normalize(null));
        assertEquals("", LockdownState.normalize("Private"));
    }
}
