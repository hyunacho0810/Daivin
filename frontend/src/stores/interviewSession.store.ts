// src/stores/interviewSession.store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type InterviewSessionState = {
  sid?: string;
  sessionToken?: string;
  wsUrl?: string;
};

type InterviewSessionActions = {
  setInterviewSession: (session: {
    sid: string;
    sessionToken: string;
    wsUrl: string;
  }) => void;
  resetInterviewSession: () => void;
};

const initialState: InterviewSessionState = {
  sid: undefined,
  sessionToken: undefined,
  wsUrl: undefined,
};

const useInterviewSessionStore = create<
  InterviewSessionState & InterviewSessionActions
>()(
  persist(
    (set) => ({
      ...initialState,
      setInterviewSession: (session) =>
        set({
          sid: session.sid,
          sessionToken: session.sessionToken,
          wsUrl: session.wsUrl,
        }),
      resetInterviewSession: () => set(initialState),
    }),
    {
      name: 'interview-session', // LocalStorage 키
    },
  ),
);

export { useInterviewSessionStore };
