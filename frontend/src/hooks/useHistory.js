import { useCallback, useEffect, useState } from "react";
import { listHistory as apiListHistory } from "../api/emailApi";

export function useHistory({ limit = 10 } = {}) {
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [skip, setSkip] = useState(0);
  const [draftIdFilter, setDraftIdFilter] = useState(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = useCallback(
    async (targetSkip = 0, targetDraftId = draftIdFilter) => {
      setIsLoading(true);
      setError("");
      try {
        const res = await apiListHistory({
          draftId: targetDraftId,
          skip: targetSkip,
          limit,
        });
        setItems(res.items || []);
        setTotalCount(res.count || 0);
        setSkip(targetSkip);
      } catch (err) {
        setError(err.message || "Failed to load operation history.");
      } finally {
        setIsLoading(false);
      }
    },
    [draftIdFilter, limit]
  );

  useEffect(() => {
    fetchHistory(0, draftIdFilter);
  }, [fetchHistory, draftIdFilter]);

  const applyDraftFilter = (nextDraftId) => {
    setDraftIdFilter(nextDraftId);
  };

  const clearFilter = () => {
    setDraftIdFilter(undefined);
  };

  return {
    items,
    totalCount,
    skip,
    limit,
    draftIdFilter,
    isLoading,
    error,
    setError,
    fetchHistory,
    applyDraftFilter,
    clearFilter,
  };
}
