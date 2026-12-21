// Administradores de FullClear: los SteamID de la variable ADMIN_STEAMIDS (separados por comas) en Vercel.

export function isAdmin(steamid: string | null): boolean {
  if (!steamid) return false;
  const list = (process.env.ADMIN_STEAMIDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return list.includes(steamid);
}
