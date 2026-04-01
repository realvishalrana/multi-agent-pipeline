import { useState, useCallback, useRef } from 'react';
import {
  applyRunEvent,
  initialAgentRunState,
  type AgentRunState,
} from '../run/applyRunEvent';
import type { RunEvent } from '../types/events';
import { delayBeforeNextEvent } from '../mock/replayFixture';

export function useEventStream() {
  const [state, setState] = useState<AgentRunState>(initialAgentRunState);
  const [isReplaying, setIsReplaying] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearTimers();
    setIsReplaying(false);
    setState(initialAgentRunState);
  }, [clearTimers]);

  const runStream = useCallback(
    (events: RunEvent[]) => {
      clearTimers();
      setState(initialAgentRunState);
      setIsReplaying(true);
      let index = 0;

      const processNext = () => {
        if (index >= events.length) {
          setIsReplaying(false);
          timeoutRef.current = null;
          return;
        }

        const event = events[index];
        setState((prev) => applyRunEvent(prev, event));
        index += 1;

        if (index >= events.length) {
          setIsReplaying(false);
          timeoutRef.current = null;
          return;
        }

        const nextEvent = events[index];
        const delay = delayBeforeNextEvent(event, nextEvent);
        timeoutRef.current = window.setTimeout(processNext, delay);
      };

      timeoutRef.current = window.setTimeout(processNext, 0);
    },
    [clearTimers]
  );

  return {
    state,
    isStreaming: isReplaying,
    runStream,
    reset,
  };
}

export type { AgentRunState };
