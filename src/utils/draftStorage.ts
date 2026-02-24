export interface LearningDraft {
  title: string;
  content: string;
  difficulty: 'easy' | 'medium' | 'hard' | null;
  important: boolean;
}

const STORAGE_KEY_PENDING = "looprecall_pending_auth_draft";

// 1. Save pending draft (Only for Auth/WhatsApp reload survival)
export function savePendingDraft(draft: LearningDraft) {
  sessionStorage.setItem(STORAGE_KEY_PENDING, JSON.stringify(draft));
}

// 2. Get pending draft (After Auth reload)
export function getPendingDraft(): LearningDraft | null {
  const raw = sessionStorage.getItem(STORAGE_KEY_PENDING);
  return raw ? JSON.parse(raw) : null;
}

// 3. Clear pending draft (After saving to DB)
export function clearPendingDraft() {
  sessionStorage.removeItem(STORAGE_KEY_PENDING);
}