# Table Presets

[![CI](https://github.com/peopleworks/TablePresets/actions/workflows/ci.yml/badge.svg)](https://github.com/peopleworks/TablePresets/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue)](LICENSE)
[![Dependencias](https://img.shields.io/badge/dependencias-cero-1e8a4c)](#estructura-del-repositorio)
[![Sin IA, sin subir datos](https://img.shields.io/badge/sin_IA-sin_subir_datos-0e7490)](#privacidad)

**[Read in English](README.md)** · **[Qué es, en una página](https://peopleworks.github.io/TablePresets/about.html)**

**Mira una tabla desde varios ángulos con un clic.** Pega celdas de Excel o abre un CSV, elige un preset
(duplicados, vacíos, datos sucios, totales por grupo, comparar dos versiones...) y copia el resultado de vuelta a
Excel. Una sola página HTML, nada que instalar, sin IA, y nada sale de la computadora.

Guarda como **receta** las revisiones que haces cada semana, y envía la receta en lugar de pedir el archivo: quien
tiene los datos la corre y te devuelve solo el resultado.

**Creado por Pedro Hernández**, [PeopleWorks Services](https://peopleworksservices.com)

<img alt="Table Presets con las secciones inventadas cargadas: Table A y las recetas a la izquierda, los presets a la derecha, y Totals by group con una barra pequeña junto a cada suma de Enrolled por Campus." src="assets/readme/tool.png" width="100%">

La página está en inglés; esta guía explica cada botón por su nombre en pantalla.

---

## Contenido

- [Por qué existe](#por-qué-existe)
- [Inicio rápido](#inicio-rápido)
- [Presets](#presets)
- [Recetas: envía el análisis, no los datos](#recetas-envía-el-análisis-no-los-datos)
- [Privacidad](#privacidad)
- [Reglas que el código respeta](#reglas-que-el-código-respeta)
- [Desarrollo](#desarrollo)
- [Próximos pasos](#próximos-pasos)
- [Estructura del repositorio](#estructura-del-repositorio)

## Por qué existe

Quien trabaja con exportaciones conoce la rutina. Llega un archivo y, antes de usarlo, revisas lo mismo de
siempre: si una clave se repite, qué columnas tienen huecos, si "Norte" también aparece como "norte ", si los
totales cuadran, qué cambió desde la copia de la semana pasada. Excel responde cada pregunta, con una tabla
dinámica aquí y una fórmula allá, pero son muchos pasos y los pasos no quedan guardados.

Las herramientas de chat con IA también responden, pero hay que subirles los datos. Y muchas veces los datos son
justo lo que no se debe subir: personas, notas, salarios, clientes.

Table Presets es la herramienta pequeña que queda en medio. Las preguntas comunes vienen hechas, a un clic cada
una; la página corre solo en tu navegador; y un conjunto de revisiones se puede guardar y compartir sin los datos.

| Quieres saber... | A mano en Excel | Con Table Presets |
|---|---|---|
| Qué claves aparecen más de una vez | Columna con CONTAR.SI, filtrar, ordenar | **Duplicates**, con números de fila de la hoja |
| Qué valores son lo mismo escrito de dos formas | A ojo y con suerte | **Dirty data** encuentra espacios, mayúsculas, caracteres ocultos, ceros a la izquierda perdidos |
| Qué cambió entre dos versiones de un archivo | BUSCARV en ambos sentidos | **Compare A and B**: solo en A, solo en B, columnas cambiadas |
| Qué filas tienen más inscritos que cupos | Una columna auxiliar con SI, y filtrar | **Compare two columns**: Enrolled > Capacity, con números de fila |
| Si un join va a perder filas | Correrlo y contar | **Join preview**: coincidencias, filas perdidas, multiplicación, casi coincidencias |
| Conteos que puedes enviar sin las filas | Tabla dinámica y borrar el detalle | **Counts only, to share**: nombres e IDs fuera, conteos pequeños agrupados |

## Inicio rápido

**Pruébalo en línea: [peopleworks.github.io/TablePresets](https://peopleworks.github.io/TablePresets/).** Es la
misma página, servida por GitHub Pages; corre en tu navegador y tampoco envía nada a ningún lado. Para usarla sin
internet:

1. Descarga el repositorio (**Code > Download ZIP**) y descomprímelo, o clónalo.
2. Abre `index.html` en Edge, Chrome o Firefox. Funciona desde el disco; no necesita servidor.
3. Pulsa uno de los botones de **Try it with invented data** (datos inventados), elige un preset y pulsa
   **Run preset**.
4. Pega tus propias celdas de Excel en Table A (o pulsa **Open CSV...**). **Clear** vacía una tabla para el
   siguiente pegado.
5. **Copy result** deja el resultado en el portapapeles, listo para pegar en Excel. **Download CSV** lo guarda
   como archivo.

## Presets

Los conteos y sumas (Counts, Totals by group, los totales de Cross-tab, Blanks, Dates por mes, Value shapes, Rules
check, Log digest, Counts only) muestran una barra pequeña junto a cada número, para ver de un vistazo los grupos
más grandes. El número sigue en la celda, y Copy y Download llevan solo los números.

Todas las imágenes de esta guía salen de las tablas inventadas de la página (el botón **Course sections**).

| Totals by group: cada CRN una vez por campus | Compare two columns: Enrolled > Capacity |
|---|---|
| <img alt="Totales de Enrolled por Campus: cinco campus con una barra junto a cada suma, una línea Total of the groups y otra Each CRN once." src="assets/result-bars.png"> | <img alt="Filas donde Enrolled es mayor que Capacity: 32 de 419 filas, cada una con su fila de la hoja, los dos valores y la diferencia." src="assets/readme/compare-two-columns.png"> |
| **Dirty data: el mismo valor escrito de dos formas** | **Dates: formato, rango y filas por mes** |
| <img alt="Revisión de datos sucios: dobles espacios, espacios alrededor de un valor, un carácter oculto, un campus escrito de dos formas y texto en una columna numérica, cada uno con sus filas." src="assets/readme/dirty-data.png"> | <img alt="Fechas en Start Date: formato M/D/A, un vacío, una fecha inválida, la primera y la última, y filas por mes con una barra cada una." src="assets/readme/dates.png"> |

| Preset | Qué responde |
|---|---|
| Profile | Cada columna: cómo se ve, vacíos, valores distintos, mínimo y máximo, ceros a la izquierda |
| Blanks | Qué columnas están incompletas y cuántas filas tienen un hueco |
| Counts | Filas por cada valor de una columna |
| Duplicates | Claves (una o más columnas) que aparecen más de una vez, con números de fila |
| Cross-tab | Conteos de una columna contra otra, con totales |
| Totals by group | Un número sumado por grupo (hasta 3 columnas de grupo), con una clave contada una vez por grupo: un registro impreso en dos filas del mismo grupo suma una vez. Una última línea cuenta cada clave una vez en toda la tabla, para cuadrar |
| Compare two columns | Filas donde una columna es mayor, menor, igual o distinta de otra en la misma fila (Enrolled > Capacity, una fecha de fin antes de la de inicio), como números, fechas o texto. Muestra la fila de la hoja y los dos valores |
| Dirty data | Espacios, caracteres ocultos, el mismo valor escrito de dos formas, texto en una columna numérica, ceros a la izquierda perdidos |
| Dates | Formato (ISO, M/D/A, D/M/A, Oracle DD-MON-YY), rango, fechas inválidas, filas por mes |
| Value shapes | Cada valor reducido a su forma (9 = dígito, A = letra; `007` es `999`, `--` queda `--`), contado por columna: largos, ceros a la izquierda, espacios y marcadores sin mostrar los valores |
| Rules check | Reglas escritas por columna (`required`, `number`, `between 1 36`, `length 1-30`, `pattern`, `in A, B`, `unique`, `ignore --`...) y las filas que rompen cada una. "Draft rules from this data" escribe un primer borrador para editar |
| Compare A and B | Claves que están en una sola tabla, y qué columnas cambiaron |
| Join preview | Antes de escribir un join: coincidencias, filas que un inner join pierde sin error, multiplicación, casi coincidencias |
| Values against a list | Valores de una columna que no están en una lista de valores válidos (una tabla de códigos), y entradas de la lista que nadie usa |
| List to SQL | Una columna como listas IN de Oracle de 1,000 (ORA-01795), con comillas cuando hacen falta, o un valor por línea |
| Log digest | Un log de un proceso o un reporte de texto: correos, fechas, horas, IDs y números enmascarados, líneas repetidas agrupadas y contadas. Los nombres no se enmascaran |
| Counts only, to share | Columnas elegidas como conteos; las que parecen nombres o IDs quedan fuera; conteos pequeños agrupados |

## Recetas: envía el análisis, no los datos

Una receta es una lista de presets con sus opciones, guardada con un nombre para correrla otra vez con el próximo
archivo, por ejemplo la misma exportación cada lunes. Configura un preset, pulsa **Add to recipe**, repite,
agrega una nota si quieres, ponle nombre y guarda (**Save recipe**). Cada paso se muestra en inglés sencillo.

Una receta se puede exportar a un archivo `.recipe.json` pequeño e importar en otra computadora. Eso permite otra
forma de trabajar:

1. Escribes la receta una vez, con una nota como "Corre esto sobre la exportación de secciones y envíame solo el
   resultado".
2. Envías el archivo de la receta, no una petición de datos.
3. Quien tiene los datos abre la página, importa la receta (**Import...**), abre su archivo y pulsa
   **Run recipe**.
4. Te devuelve el resultado, no el archivo.

<img alt="Una receta corrida sobre las secciones inventadas: arriba la nota de la receta, luego seis pasos en inglés sencillo, cada uno con su hallazgo en una línea." src="assets/recipe-run.png" width="100%">

Una receta guarda nombres de columnas, opciones, texto de reglas y la nota; nunca las filas de la tabla. Pero un
resultado sale de las filas, y muchos presets muestran valores (claves repetidas, nombres de grupos, mínimo y
máximo). Para un resultado sin filas ni identidades, usa **Counts only, to share** (columnas elegidas como
conteos), **Value shapes** y **Rules check** (formas en vez de valores), y léelo antes de enviarlo.

**[RECIPES.es.md](RECIPES.es.md)** explica el formato del archivo, cada opción de cada preset, la sintaxis de las
reglas, qué muestra cada resultado y cómo pedirle a un asistente de IA que ya usas que te escriba una receta solo
con los nombres de las columnas. La carpeta [`examples/`](examples) tiene cinco recetas que corren sobre las
tablas inventadas de la página.

## Privacidad

- **Nada sale de la computadora.** La política de seguridad de contenido (CSP) de la página bloquea toda conexión
  de red (`connect-src 'none'`), y no carga fuentes, librerías ni scripts de la web. Puedes comprobarlo leyendo la
  línea `<meta>` al inicio de `index.html`, o abriéndola sin red.
- **Sin IA por dentro.** Cada resultado sale de JavaScript simple que puedes leer en `presets.js`.
- **Las recetas se guardan en este navegador** (localStorage) hasta que las exportas. Nunca guardan filas.
- **"Counts only" no es anonimizar.** Es una lista de lo permitido con los conteos pequeños agrupados, y dice
  "counts only", no "seguro". Léelo antes de compartirlo.
- Los botones de ejemplo cargan tablas **inventadas**, generadas con una semilla fija. Ninguna institución,
  persona ni registro real.

## Reglas que el código respeta

- Los valores nunca se convierten. `007` sigue siendo `007`; los tipos se informan, no se aplican.
- El orden día/mes se decide por los datos, o se informa como ambiguo. Los años de dos dígitos siguen la regla de
  Oracle (00-49 = 2000s).
- "Counts only" es una lista de lo permitido: nada se usa si no se elige, una columna cuyo nombre sugiere datos
  personales queda fuera salvo que el usuario marque la excepción, una columna con más valores distintos que la
  mitad de las filas nunca se lista, y los valores vistos menos de N veces (10 por defecto) se agrupan. La
  excepción nunca se guarda en una receta.
- Una receta con una opción que su preset no lee se rechaza, nombrando la opción, en vez de correr sin ella.
- Las celdas pegadas traen solo el texto visible, así que "número guardado como texto" no se puede ver en un
  pegado.

## Desarrollo

Sin paso de compilación y sin dependencias. Toda la lógica está en `presets.js`, sin DOM y sin red; corre en el
navegador (`window.TablePresets`) y en Node (`require('./presets.js')`).

```
node --test tests/presets.test.js
```

Las pruebas (46, una de ellas con 50,000 filas) cubren cada preset, las recetas, sus revisiones y cada receta de
ejemplo contra su tabla inventada. CI las corre en cada push.

Para agregar un preset: una función en `presets.js`, su id en `PRESET_IDS`, sus opciones en `STEP_OPTIONS`, un
caso en `runStep` y `describeStep`, su formulario en `index.html` (`renderOpts` y `readStep`), una línea en
RECIPES.md y una prueba.

## Próximos pasos

- **Complemento de Excel**: el mismo `presets.js` en un panel que lee el rango seleccionado y escribe los
  resultados en una hoja nueva. Además ve lo que un pegado no ve: números guardados como texto, fórmulas, filas
  ocultas, celdas combinadas. Los complementos de Office deben servirse por HTTPS, así que este paso necesita un
  hosting.
- **Valores atípicos** (lejos del resto, por cuartiles).
- Reportes de texto de ancho fijo a columnas; filas con fecha efectiva (traslapes, huecos, fila vigente); listas de
  correos.

Value shapes, el chequeo de reglas y las recetas se inspiraron en
[Squirrel](https://github.com/sudipto80/Squirrel), una librería de datos para .NET.

## Estructura del repositorio

```
index.html                 La página
about.html                 Presentación de una página, en inglés y español (assets/: sus dos capturas)
presets.js                 Toda la lógica: presets, recetas, revisiones (sin DOM, sin red)
sample-data.js             Tablas inventadas para los botones de ejemplo
examples/                  Cinco recetas que corren sobre las tablas inventadas
RECIPES.md                 Cómo escribir recetas (en español: RECIPES.es.md)
tests/presets.test.js      Pruebas unitarias (node --test)
.github/workflows/ci.yml   Integración continua
```

## Licencia

[MIT](LICENSE): libre para usar, modificar y distribuir.

## Autor

**Pedro Hernández**, [PeopleWorks Services](https://peopleworksservices.com)

Si Table Presets te ahorra una tabla dinámica, una estrella en el repositorio ayuda a que otros lo encuentren.
