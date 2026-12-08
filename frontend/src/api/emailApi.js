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
 * Enhance a rough email prompt into a clearer, structured instruction.
 * @param {{prompt: string, tone?: string, language?: string, length?: string}} payload
 */
export async function enhancePrompt(payload) {
  const { data } = await apiClient.post("/enhance-prompt", payload);
  return data;
}

/**
 * Generate a new email from a prompt.
 * @param {{prompt: string, tone?: string, language?: string, length?: string, draft_id?: number}} payload
 */
export async function generateEmail(payload) {
  const { data } = await apiClient.post("/generate", payload);
  return data;
}

/**
 * Generate a single personalized email from a built-in template and user context.
 * @param {Record<string, unknown>} payload
 */
export async function generateTemplateEmail(payload) {
  const { data } = await apiClient.post("/generate/template", payload);
  return data;
}

/**
 * Persist the user's selected generated email alternative on the existing history entry.
 * @param {{history_id: number, subject: string, body: string}} payload
 */
export async function selectGeneratedEmail(payload) {
  const { data } = await apiClient.post("/generate/select", payload);
  return data;
}

/**
 * Regenerate a selected email alternative with modification instructions.
 * @param {Record<string, unknown>} payload
 */
export async function regenerateEmail(payload) {
  const { data } = await apiClient.post("/generate/regenerate", payload);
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
 * Retrieve paginated AI operation history, optionally filtered by historyId.
 * @param {{historyId?: number, skip?: number, limit?: number}} [params]
 */
export async function listHistory({ historyId, skip = 0, limit = 20 } = {}) {
  const params = { skip, limit };
  if (historyId !== undefined && historyId !== null) {
    params.history_id = historyId;
  }
  const { data } = await apiClient.get("/history", { params });
  return data;
}

/**
 * Delete a single AI operation history entry by ID.
 * @param {number} historyId
 */
export async function deleteHistoryEntry(historyId) {
  await apiClient.delete(`/history/${historyId}`);
}
