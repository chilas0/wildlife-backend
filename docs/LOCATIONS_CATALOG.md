# Catálogo de Costa Rica

Fuente primaria consultada el 8 de diciembre de 2026. El Instituto Geográfico Nacional y el Registro Nacional publican [División Territorial Administrativa 2026](https://www.snitcr.go.cr/pdfs/ign_repositorio/DTA-TABLA%20POR%20PROVINCIA-CANT%C3%93N-DISTRITO%202026.pdf#page=1). El PDF consultado tiene SHA-256 `85d417f117cf7c040cba8cafb6c4875768267f30e8d4bbb56317e7a84b111132`. La portada da 7 provincias, 84 cantones y 494 distritos. La tabla de códigos y áreas contiene 493 distritos. Se completa Duacarí, código 70605, con la [DTA oficial de 2023, página 85](https://www.snitcr.go.cr/fe/http/Home/public/pdfs/leyes/DE%2043883-MGP%20Divisi%C3%B3n%20Territorial%20Administrativa%20%28Alcance%2015%20Gaceta%2016%20del%2030%20ene%202023%29.pdf#page=85). La [terminología de HL7 Costa Rica basada en la versión IGN 20260410001](https://hl7.or.cr/fhir/terminology/es/CodeSystem-cr-division-territorial.html) también confirma el distrito y la cobertura.

El JSON versionado contiene solo los nombres oficiales y códigos territoriales como texto, con su jerarquía. La fuente consultada carecía de una licencia explícita en el propio PDF. Se conserva la extracción de datos administrativos y la referencia con checksum para reproducirla, sin redistribuir el PDF, las áreas ni otras tablas.

```powershell
pdftotext -enc UTF-8 -layout dta2026.pdf dta2026.txt
node scripts/extract-dta-2026.cjs dta2026.txt prisma/data/cr-dta-2026.json
node --env-file=.env -r ts-node/register prisma/seed-locations.ts prisma/data/cr-dta-2026.json
```

El extractor conserva los códigos y grafías, aplica la corrección documentada y comprueba cobertura. El importador valida prefijos, nombres consistentes, unicidad de distritos y totales en memoria. En una transacción, serializa importaciones y actualiza por código oficial. Conserva IDs, estado de actividad y filas históricas. El API filtra ubicaciones inactivas en toda la jerarquía y ordena por código. Las direcciones guardan solo districtId y devuelven la jerarquía relacionada. El código postal es independiente.
