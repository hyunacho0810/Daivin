package com.daivin.interview.domain;

public enum InterviewType {
    JOB,
    PERSONALITY;

    public static InterviewType fromTinyInt(int value) {
        return value == 1 ? PERSONALITY : JOB;
    }
}


