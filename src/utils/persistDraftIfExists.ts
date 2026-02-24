import { supabase } from "../AuthContext";
import { getPendingDraft, clearPendingDraft } from "./draftStorage";

let isPersisting = false;

export async function persistDraftIfExists() {
  if (isPersisting) return;

  const draft = getPendingDraft();
  if (!draft) return;

  isPersisting = true;

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;

    if (!userId) return;

    const { error } = await supabase.from("learnings").insert({
      user_id: userId,
      title: draft.title.trim() || null,
      content: draft.content.trim(),
      difficulty: draft.difficulty,
      important: draft.important,
      interval_index: 0,
      // Removed last_reviewed_at to trigger the 5-star fresh logic
    });

    if (!error) {
      clearPendingDraft();
    }
  } catch (err) {
    console.error("Persist error:", err);
  } finally {
    isPersisting = false;
  }
}