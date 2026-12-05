import apiClient from "./client";

/**
 * Check backend health status.
 * @returns {Promise<{status: string, app_name: string, environment: string, version: string}>}
 */
export async function checkHealth() {
  const { data } = await apiClient.get("/health");
  return data;
}

/**
 * Generate a new email from a prompt.
 * @param {{prompt: string, tone?: string, context?: string, recipient?: string, draft_id?: number}} payload
 */
export async function generateEmail(payload) {
  const { data } = await apiClient.post("/generate", payload);
  return data;
}

/**
 * Rewrite an existing email in a target tone.
 * @param {{email_text: string, tone?: string, instructions?: string, draft_id?: number}} payload
 */
export async function rewriteEmail(payload) {
  const { data } = await apiClient.post("/rewrite", payload);
  return data;
}

/**
 * Summarize an email into an overview, key points, and action items.
 * @param {{email_text: string, draft_id?: number}} payload
 */
export async function summarizeEmail(payload) {
  const { data } = await apiClient.post("/summarize", payload);
  return data;
}

/**
 * Correct grammar and improve clarity of an email.
 * @param {{email_text: string, draft_id?: number}} payload
 */
export async function improveEmail(payload) {
  const { data } = await apiClient.post("/improve", payload);
  return data;
}

/**
 * Create a new saved email draft.
 * @param {{body: string, title?: string, subject?: string, recipient?: string, tone?: string, category?: string, status?: string}} payload
 */
export async function createDraft(payload) {
  const { data } = await apiClient.post("/drafts", payload);
  return data;
}

/**
 * List saved email drafts with pagination.
 * @param {{skip?: number, limit?: number}} [params]
 */
export async function listDrafts({ skip = 0, limit = 20 } = {}) {
  const { data } = await apiClient.get("/drafts", { params: { skip, limit } });
  return data;
}

/**
 * Retrieve a single draft by ID.
 * @param {number} draftId
 */
export async function getDraft(draftId) {
  const { data } = await apiClient.get(`/drafts/${draftId}`);
  return data;
}

/**
 * Partially update an existing draft.
 * @param {number} draftId
 * @param {Record<string, unknown>} payload
 */
export async function updateDraft(draftId, payload) {
  const { data } = await apiClient.patch(`/drafts/${draftId}`, payload);
  return data;
}

/**
 * Delete a draft by ID.
 * @param {number} draftId
 */
export async function deleteDraft(draftId) {
  await apiClient.delete(`/drafts/${draftId}`);
}

/**
 * Retrieve paginated AI operation history, optionally filtered by draftId.
 * @param {{draftId?: number, skip?: number, limit?: number}} [params]
 */
export async function listHistory({ draftId, skip = 0, limit = 20 } = {}) {
  const params = { skip, limit };
  if (draftId !== undefined && draftId !== null) {
    params.draft_id = draftId;
  }
  const { data } = await apiClient.get("/history", { params });
  return data;
}
