const KEY = import.meta.env.VITE_RAPIDAPI_KEY
const BASE = 'https://exercisedb.p.rapidapi.com'
const cache = new Map()

const HEADERS = {
  'X-RapidAPI-Key': KEY,
  'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com',
}

export async function fetchExerciseByName(name) {
  const key = name.toLowerCase().trim()
  if (cache.has(key)) return cache.get(key)

  const res = await fetch(
    `${BASE}/exercises/name/${encodeURIComponent(key)}?limit=1&offset=0`,
    { headers: HEADERS }
  )
  if (!res.ok) return null

  let data
  try { data = await res.json() } catch { return null }
  const exercise = Array.isArray(data) ? data[0] ?? null : null
  cache.set(key, exercise)
  return exercise
}
