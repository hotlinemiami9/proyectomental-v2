# Catálogo de localidades

La base local adapta los archivos `cities500.zip`, `admin1CodesASCII.txt` y `admin2Codes.txt` del [volcado de GeoNames](https://download.geonames.org/export/dump/), descargados el 28 de diciembre de 2026. GeoNames distribuye los datos bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

La adaptación conserva localidades pobladas, sus coordenadas y su zona IANA. Añade nombres de países en español e inglés, incorpora las divisiones administrativas para la búsqueda, normaliza términos y ordena por población. El catálogo incluye poblaciones pequeñas y sedes administrativas, con cobertura parcial de aldeas y barrios.

Para actualizarlo, descarga y descomprime el volcado de ciudades, reúne los dos archivos de divisiones administrativas y ejecuta:

```bash
node scripts/import-geonames.mjs cities500.txt admin1CodesASCII.txt admin2Codes.txt
```
