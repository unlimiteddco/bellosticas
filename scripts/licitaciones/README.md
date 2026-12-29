# Radar de licitaciones

Busca licitaciones públicas de web, aplicaciones, CRM, migraciones, marca, comunicación y audiovisual en Aragón, Navarra y provincias cercanas (La Rioja, Soria, Lleida, Tarragona, Castellón, Guadalajara, Cuenca, Álava y Gipuzkoa).

## De dónde salen los datos

- **Plataforma de Contratación del Sector Público**, datos abiertos: licitaciones, portales autonómicos que vuelcan en ella, contratos menores (se publican ya adjudicados) y consultas preliminares.
- **BOE**, sección V-A, a través de su API. Un ayuntamiento o una comarca no tiene obligación de anunciar allí, así que por sí solo casi no enseña nada de la zona.

No se necesita ninguna clave. Hace falta `curl` y Python 3.11 o posterior, sin librerías.

## Uso

```bash
python3 -I scripts/licitaciones/buscar.py --salida salida --revision salida/revision.json
```

La primera vez descarga unos 650 MB y puede tardar varios minutos. Después solo baja el mes en curso. Para actualizar, pásale la carpeta de la vez anterior con `--previo`: baja solo lo publicado desde entonces y lo suma. Opciones: `--meses` (3), `--dias-boe` (60), `--cache` (`~/.cache/licitaciones`).

Escribe `datos.json` y `meta.json`, y saca por pantalla un resumen con las que faltan por revisar (`por_revisar`: las nuevas y las que la criba da por buenas sin que nadie las haya mirado). Termina con código 3 si no ha podido leer alguna fuente; `meta.json` dice cuál.

## La página

`pagina/index.html` lee `datos.json` y `meta.json` de su misma carpeta. Para verla en local, copia los tres a una carpeta y sírvela:

```bash
python3 -m http.server --directory salida
```

Publicada como artefacto de Claude, además guarda las marcas («Me interesa», «Preparando»…) en su base de datos, colección `marcas`.

## Cómo se decide si encaja

El programa hace una primera criba por palabras, códigos CPV e importe: `si`, `socio` o `no`. No lee los pliegos. La opinión buena se escribe a mano en `revision.json`, que manda sobre la automática:

```json
{ "21186878": ["si", "Motivo en una o dos frases."] }
```

Los temas se cambian en `TEMAS` y `CPV`, y las provincias en `NUTS`, `CP` y `RX_LUGAR`, al principio de `buscar.py`.
