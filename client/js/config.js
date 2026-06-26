export async function loadConfig() {
  const response = await fetch("/api/config");
  if (!response.ok) {
    throw new Error("Unable to load app config");
  }
  return response.json();
}
