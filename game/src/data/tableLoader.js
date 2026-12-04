// Content tables live as tab-separated files in game/data/ (one row per world class, anomaly or
// module). This reads one at module load: numbers become numbers, a|b|c becomes a list, empty
// cells become null.

function cell(raw) {
  if (raw === '') return null;
  if (raw.includes('|')) return raw.split('|').map(cell);
  const n = Number(raw);
  return raw.trim() !== '' && Number.isFinite(n) && !raw.startsWith('#') ? n : raw;
}

export async function loadTable(name) {
  const response = await fetch(new URL(`../../data/${name}`, import.meta.url));
  const lines = (await response.text()).split('\n').filter((line) => line.trim() !== '');
  const header = lines[0].split('\t');
  return lines.slice(1).map((line) => {
    const cells = line.split('\t');
    return Object.fromEntries(header.map((key, i) => [key, cell(cells[i] ?? '')]));
  });
}
