const fs = require('node:fs');
const [input, output] = process.argv.slice(2);
if (!input || !output)
  throw new Error('Provide pdftotext -layout input and JSON output.');

const rows = [];
const byCode = new Map();
const districtRow =
  /^\s*160105\s+([1-7])\s+([^\d]+?)\s+(\d{3})\s+([^\d]+?)\s+(\d{5})\s+(.+?)\s+[\d.,]+\s*$/;
for (const line of fs.readFileSync(input, 'utf8').split(/\r?\n/)) {
  const match = districtRow.exec(line);
  if (!match) continue;
  const [, provinceCode, provinceName, cantonCode, cantonName, code, name] =
    match;
  const row = {
    province: { code: provinceCode, name: provinceName },
    canton: { code: cantonCode, name: cantonName },
    district: { code, name },
  };
  if (!byCode.has(code)) {
    rows.push(row);
    byCode.set(code, row);
  } else if (JSON.stringify(byCode.get(code)) !== JSON.stringify(row)) {
    throw new Error('Conflicting district rows for ' + code);
  }
}
if (!byCode.has('70605')) {
  // The DTA 2026 PDF omits Duacarí from the detail tables. DTA 2023, p. 85,
  // and the IGN DTA 20260410001 code system confirm the name and code.
  const guacimo = byCode.get('70604');
  if (!guacimo) throw new Error('Missing Guácimo hierarchy');
  rows.push({
    province: guacimo.province,
    canton: guacimo.canton,
    district: { code: '70605', name: 'Duacarí' },
  });
}
if (
  new Set(rows.map(({ province }) => province.code)).size !== 7 ||
  new Set(rows.map(({ canton }) => canton.code)).size !== 84 ||
  rows.length !== 494
) {
  throw new Error('Unexpected DTA coverage: ' + rows.length + ' districts');
}
rows.sort((a, b) => a.district.code.localeCompare(b.district.code, 'en'));
fs.writeFileSync(output, JSON.stringify(rows, null, 2) + '\n');
