import { useCallback, useEffect, useRef, useState } from "react";

import {
  limitSearchInput,
  normalizeSearchQuery,
  SEARCH_DEBOUNCE_MS,
} from "@/lib/search";

interface UseDebouncedSearchOptions {
  initialValue?: string;
  onDebouncedChange?: (query: string) => void;
}

interface UseDebouncedSearchResult {
  value: string;
  debouncedValue: string;
  isDebouncing: boolean;
  onChange: (value: string) => void;
  commit: (value?: string) => string;
  clear: () => string;
}

export function useDebouncedSearch({
  initialValue = "",
  onDebouncedChange,
}: UseDebouncedSearchOptions = {}): UseDebouncedSearchResult {
  const normalizedInitialValue = limitSearchInput(initialValue);
  const [value, setValue] = useState(normalizedInitialValue);
  const [debouncedValue, setDebouncedValue] = useState(() =>
    normalizeSearchQuery(normalizedInitialValue),
  );
  const callbackRef = useRef(onDebouncedChange);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    callbackRef.current = onDebouncedChange;
  }, [onDebouncedChange]);

  useEffect(() => {
    const nextValue = limitSearchInput(initialValue);
    const nextQuery = normalizeSearchQuery(nextValue);

    setValue((currentValue) =>
      currentValue === nextValue ? currentValue : nextValue,
    );
    setDebouncedValue((currentQuery) =>
      currentQuery === nextQuery ? currentQuery : nextQuery,
    );
  }, [initialValue]);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    const nextQuery = normalizeSearchQuery(value);
    if (nextQuery === debouncedValue) {
      return;
    }

    timerRef.current = setTimeout(() => {
      setDebouncedValue(nextQuery);
      callbackRef.current?.(nextQuery);
      timerRef.current = null;
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [debouncedValue, value]);

  const onChange = useCallback(
    (nextValue: string) => {
      setValue(limitSearchInput(nextValue));
    },
    [],
  );

  const commit = useCallback(
    (nextValue = value) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      const limitedValue = limitSearchInput(nextValue);
      const nextQuery = normalizeSearchQuery(limitedValue);
      setValue(limitedValue);
      setDebouncedValue(nextQuery);
      callbackRef.current?.(nextQuery);
      return nextQuery;
    },
    [value],
  );

  const clear = useCallback(() => commit(""), [commit]);

  return {
    value,
    debouncedValue,
    isDebouncing: normalizeSearchQuery(value) !== debouncedValue,
    onChange,
    commit,
    clear,
  };
}
