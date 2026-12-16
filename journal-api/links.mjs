// Used in the editor and the Worker. A partial draft is text, never a preview link.
export function linkIssue(value, publishing = true) {
  const text = value?.trim();
  if (!text) return "";
  const scheme = text.match(/^([a-z][\w+.-]*):/i)?.[1];
  if (scheme && !/^https?$/i.test(scheme)) return "scheme";
  let parsed;
  try { parsed = new URL(text); } catch {}
  if (parsed?.username || parsed?.password) return "credentials";
  if (!publishing) return "";
  if (!/^https:\/\//i.test(text) || parsed?.protocol !== "https:" ||
      !parsed.hostname || /^\.+$/.test(parsed.hostname)) return "incomplete";
  return "";
}
