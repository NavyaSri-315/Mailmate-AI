import { useCallback, useEffect, useMemo, useState } from "react";
import {
  deleteHistoryEntry as apiDeleteHistoryEntry,
  listHistory as apiListHistory,
} from "../api/emailApi";
import {
  DEFAULT_HISTORY_FILTERS,
  filterHistoryEntries,
  removeHistoryEntry,
} from "../utils/historyFilters";

const API_BATCH_LIMIT = 100;

export function useHistory({ pageSize = 10 } = {}) {
  const [allItems, setAllItems] = useState([]);
  const [skip, setSkip] = useState(0);
  const [draftIdFilter, setDraftIdFilter] = useState(undefined);
  const [filters, setFilters] = useState(DEFAULT_HISTORY_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const fetchHistory = useCallback(
    async (targetDraftId = draftIdFilter) => {
      setIsLoading(true);
      setError("");
      try {
        const collected = [];
        let currentSkip = 0;
        let total = 0;

        do {
          const res = await apiListHistory({
            draftId: targetDraftId,
            skip: currentSkip,
            limit: API_BATCH_LIMIT,
          });
          const batch = res.items || [];
          total = res.count || 0;
          collected.push(...batch);
          currentSkip += batch.length;
          if (batch.length < API_BATCH_LIMIT) break;
        } while (collected.length < total);

        setAllItems(collected);
        setSkip(0);
      } catch (err) {
        setError(err.message || "Failed to load operation history.");
      } finally {
        setIsLoading(false);
      }
    },
    [draftIdFilter]
  );

  useEffect(() => {
    fetchHistory(draftIdFilter);
  }, [fetchHistory, draftIdFilter]);

  const filteredItems = useMemo(
    () => filterHistoryEntries(allItems, filters),
    [allItems, filters]
  );

  const pagedItems = useMemo(
    () => filteredItems.slice(skip, skip + pageSize),
    [filteredItems, skip, pageSize]
  );

  const updateFilter = (field, value) => {
    setFilters((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "dateRange" && value !== "custom") {
        next.customStartDate = "";
        next.customEndDate = "";
      }
      return next;
    });
    setSkip(0);
  };

  const applyDraftFilter = (nextDraftId) => {
    setDraftIdFilter(nextDraftId);
    setSkip(0);
  };

  const clearDraftFilter = () => {
    setDraftIdFilter(undefined);
    setSkip(0);
  };

  const resetAllFilters = () => {
    setFilters(DEFAULT_HISTORY_FILTERS);
    setDraftIdFilter(undefined);
    setSkip(0);
  };

  const deleteHistory = async (historyId) => {
    if (isDeleting) return false;
    setIsDeleting(true);
    setError("");
    setFeedback("");
    try {
      await apiDeleteHistoryEntry(historyId);
      setAllItems((prev) => removeHistoryEntry(prev, historyId));
      if (pagedItems.length === 1 && skip > 0) {
        setSkip((prev) => Math.max(0, prev - pageSize));
      }
      setFeedback("History entry deleted.");
      return true;
    } catch (err) {
      setError(err.message || "Failed to delete history entry.");
      return false;
    } finally {
      setIsDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(
    filters.searchQuery.trim() ||
      filters.operation !== "all" ||
      filters.dateRange !== "all" ||
      draftIdFilter !== undefined
  );

  return {
    items: pagedItems,
    totalCount: filteredItems.length,
    rawCount: allItems.length,
    skip,
    limit: pageSize,
    draftIdFilter,
    filters,
    hasActiveFilters,
    isLoading,
    isDeleting,
    error,
    feedback,
    setError,
    setFeedback,
    setSkip,
    updateFilter,
    applyDraftFilter,
    clearDraftFilter,
    resetAllFilters,
    deleteHistory,
  };
}
