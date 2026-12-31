/** Keeps your place while the tab is open. Some browsers don't allow it, and then nothing is kept. */
export const placeOf = (name: string) => ({
  read: () => { try { return sessionStorage.getItem(name); } catch { return null; } },
  keep: (state: unknown) => { try { sessionStorage.setItem(name, JSON.stringify(state)); } catch { /* Nothing is kept. */ } },
});
