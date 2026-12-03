package com.exaltedhouse.donations;

public final class GivingEnums {

    private GivingEnums() {}

    public enum Category {
        TITHE("Tithe"), OFFERING("Offering"), MISSIONS("Missions"), BUILDING_FUND("Building Fund"),
        BENEVOLENCE("Benevolence"), YOUTH_MINISTRY("Youth Ministry"), SPECIAL_SEED("Special Seed / Thanksgiving");

        public final String label;

        Category(String label) { this.label = label; }
    }

    public enum Method {
        MOBILE_MONEY("mobile_money"), CARD("card"), BANK_TRANSFER("bank_transfer");

        /** Paystack channel name. */
        public final String channel;

        Method(String channel) { this.channel = channel; }

        public static Method fromChannel(String channel) {
            for (Method m : values()) if (m.channel.equals(channel)) return m;
            return null;
        }
    }

    public enum Status { PENDING, SUCCESSFUL, FAILED, REFUNDED }
}
