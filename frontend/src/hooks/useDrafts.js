import { useCallback, useEffect, useState } from "react";
import {
  createDraft as apiCreateDraft,
  deleteDraft as apiDeleteDraft,
  getDraft as apiGetDraft,
  listDrafts as apiListDrafts,
  updateDraft as apiUpdateDraft,
} from "../api/emailApi";

export function useDrafts({ limit = 10 } = {}) {
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [skip, setSkip] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const fetchDrafts = useCallback(
    async (targetSkip = 0) => {
      setIsLoading(true);
      setError("");
      try {
        const res = await apiListDrafts({ skip: targetSkip, limit });
        setItems(res.items || []);
        setTotalCount(res.count || 0);
        setSkip(targetSkip);
      } catch (err) {
        setError(err.message || "Failed to load drafts.");
      } finally {
        setIsLoading(false);
      }
    },
    [limit]
  );

  useEffect(() => {
    fetchDrafts(0);
  }, [fetchDrafts]);

  const fetchDraftById = async (draftId) => {
    setError("");
    return apiGetDraft(draftId);
  };

  const createDraft = async (payload) => {
    if (isSubmitting) return null;
    setIsSubmitting(true);
    setError("");
    setFeedback("");
    try {
      const created = await apiCreateDraft(payload);
      setFeedback("Draft created successfully.");
      await fetchDrafts(0);
      return created;
    } catch (err) {
      setError(err.message || "Failed to create draft.");
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateDraft = async (draftId, payload) => {
    if (isSubmitting) return null;
    setIsSubmitting(true);
    setError("");
    setFeedback("");
    try {
      const updated = await apiUpdateDraft(draftId, payload);
      setFeedback("Draft updated successfully.");
      await fetchDrafts(skip);
      return updated;
    } catch (err) {
      setError(err.message || "Failed to update draft.");
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteDraft = async (draftId) => {
    if (isSubmitting) return false;
    setIsSubmitting(true);
    setError("");
    setFeedback("");
    try {
      await apiDeleteDraft(draftId);
      setFeedback("Draft deleted.");
      const nextSkip =
        items.length === 1 && skip > 0 ? Math.max(0, skip - limit) : skip;
      await fetchDrafts(nextSkip);
      return true;
    } catch (err) {
      setError(err.message || "Failed to delete draft.");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    items,
    totalCount,
    skip,
    limit,
    isLoading,
    isSubmitting,
    error,
    feedback,
    setError,
    setFeedback,
    fetchDrafts,
    fetchDraftById,
    createDraft,
    updateDraft,
    deleteDraft,
  };
}
