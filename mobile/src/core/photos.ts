/**
 * Simulated photo URL (plan B, see PLAN.md).
 * Real uploads are replaced by a deterministic placeholder image while there is
 * no Supabase Storage. The local picker preview is still shown to the user.
 */
export function simulatedPhotoUrl(seed?: string): string {
  const value = seed ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `https://picsum.photos/seed/${value}/800/600`;
}
