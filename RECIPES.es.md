# Cómo escribir recetas

**[Read in English](RECIPES.md)**

Un **preset** es una forma de mirar una tabla: Profile, Duplicates, Totals by group, etc. Los presets vienen
dentro de la página. Un preset nuevo implica cambiar `presets.js`.

Una **receta** es una lista de presets con sus opciones, guardada con un nombre para correrla otra vez con el
próximo archivo. Cualquiera puede escribir una; es un archivo JSON pequeño. Una receta nunca guarda las filas de la
tabla. Guarda nombres de columnas, opciones, texto de reglas y una nota opcional para quien la corra.

Esta guía cubre:

- [Envía el análisis, no los datos](#envía-el-análisis-no-los-datos)
- [Crear una receta en la página](#crear-una-receta-en-la-página)
- [El formato del archivo](#el-formato-del-archivo)
- [Opciones de cada preset](#opciones-de-cada-preset)
- [Sintaxis de Rules check](#sintaxis-de-rules-check)
- [Qué revisa la página al leer una receta](#qué-revisa-la-página-al-leer-una-receta)
- [Pedirle un borrador a un asistente de IA](#pedirle-un-borrador-a-un-asistente-de-ia)
- [Qué muestra un resultado](#qué-muestra-un-resultado)
- [Ejemplos](#ejemplos)

## Envía el análisis, no los datos

La forma habitual de revisar el archivo de otra persona es pedirle el archivo. Con una receta, el archivo se queda
donde está:

1. Haces la receta con datos inventados o con tu propia copia, escribes una nota y pulsas **Export**. Obtienes un
   archivo `.recipe.json`.
2. Envías ese archivo a la persona que tiene los datos.
3. Ella abre `index.html`, pulsa **Import...**, abre su CSV o pega desde Excel, y pulsa **Run recipe**.
4. Lee el resultado y te devuelve solo el resultado (**Copy result** o **Download CSV**), no el archivo.

La nota viaja dentro de la receta. Aparece en cuanto se elige la receta, antes de correr nada, y otra vez al
inicio del resultado. Úsala para decir qué archivo abrir y qué devolver.

Quien la corre no necesita instalar nada ni tener cuenta; la página funciona sin internet.

## Crear una receta en la página

Es la forma más fácil, y la página revisa cada paso al agregarlo.

1. Pega o abre una tabla (los botones de ejemplo cargan tablas inventadas).
2. Elige un preset, ajusta sus opciones y pulsa **Add to recipe**. El paso aparece en inglés sencillo bajo
   "New recipe". Repite para cada paso.
3. Escribe una nota (opcional) y un nombre, y pulsa **Save recipe**. Queda guardada en este navegador.
4. Pulsa **Export** para obtener el archivo.

Un paso solo se agrega si corre sobre la tabla que tienes delante, así que una receta hecha así no tiene nombres
de columna mal escritos.

## El formato del archivo

```json
{
  "kind": "TablePresets recipes",
  "recipes": [
    {
      "name": "Weekly sections check",
      "note": "Corre esto sobre la exportación semanal de secciones. Envíame solo el resultado.",
      "columns": ["Term", "CRN", "Campus", "Status", "Enrolled"],
      "steps": [
        { "preset": "duplicates", "keys": ["Term", "CRN"] },
        { "preset": "totals", "groups": ["Campus"], "value": "Enrolled", "key": "CRN" },
        { "preset": "crosstab", "row": "Campus", "col": "Status" }
      ],
      "version": 1
    }
  ]
}
```

| Campo | Obligatorio | Qué es |
|---|---|---|
| `kind` | no | `"TablePresets recipes"` en los archivos exportados |
| `recipes` | sí, en un archivo con varias | Una lista de recetas. Un archivo también puede tener una sola receta, o una lista simple |
| `name` | sí | Se ve en la lista de recetas. Importar una receta con el mismo nombre reemplaza la anterior |
| `note` | no | Texto para quien la corra, hasta 2,000 caracteres. Respeta los saltos de línea |
| `columns` | no | Las columnas de la tabla con la que se hizo la receta. Si el archivo que se corre es distinto (columnas que faltan, sobran o cambiaron de lugar), el resultado lo dice |
| `steps` | sí, al menos uno | Cada paso es `{ "preset": "<id>", ...opciones }` |
| `version` | no | Siempre `1` por ahora |

Los nombres de columna deben coincidir exactamente, con mayúsculas y espacios. Un paso cuyas columnas no están en
el archivo se salta, con la razón, y los demás pasos corren igual.

## Opciones de cada preset

Las opciones que no se escriben toman el valor por defecto indicado. Tres presets necesitan una segunda tabla
(Table B); si falta, la corrida salta ese paso y lo dice.

| Preset (id) | Opciones | Por defecto |
|---|---|---|
| Profile (`profile`) | ninguna | |
| Blanks (`blanks`) | ninguna | |
| Dirty data (`dirty`) | ninguna | |
| Counts (`counts`) | `column` (texto, obligatorio); `top` (número, 0 = todos); `ignoreCase` (true/false) | `top` 0, `ignoreCase` false |
| Duplicates (`duplicates`) | `keys` (lista de columnas, obligatorio); `ignoreCase` | `ignoreCase` false |
| Cross-tab (`crosstab`) | `row` (columna, obligatorio); `col` (columna, obligatorio) | |
| Totals by group (`totals`) | `groups` (lista de hasta 3 columnas); `value` (columna numérica, obligatorio); `key` (columna que cuenta una vez por grupo; no puede ser uno de los grupos) | sin grupos = una línea para toda la tabla; sin clave = cada fila suma |
| Compare two columns (`rowcompare`) | `left` (columna, obligatorio); `op` (`>`, `>=`, `<`, `<=`, `=`, `<>`; `!=` y `==` se leen como `<>` y `=`); `right` (columna, obligatorio); `as` (`auto`, `number`, `date`, `text`; el texto solo acepta `=` y `<>`) | `as` auto |
| Dates (`dates`) | `column` (obligatorio) | |
| Value shapes (`shapes`) | `columns` (lista; vacía = todas); `top` (formas por columna); `keepCase` (`a` para minúscula); `collapseLetters` (una serie de letras como `A+`) | `top` 8, lo demás false |
| Rules check (`rules`) | `rules` (texto, ver abajo); `showValues` (true para mostrar los valores que rompen en vez de su forma) | `showValues` false |
| Compare A and B (`compare`) | `keys` (lista de columnas presentes en ambas tablas). Necesita Table B | |
| Join preview (`join`) | `keysA` (lista, Table A); `keysB` (lista, Table B, mismo largo y orden). Necesita Table B | |
| Values against a list (`vslist`) | `column` (Table A); `listColumn` (Table B); `ignoreCase`. Necesita Table B | `ignoreCase` false |
| List to SQL (`listsql`) | `column` (obligatorio); `sqlColumn` (nombre a escribir en el SQL); `quote` (`always`, `never`, `auto`); `form` (`in` para listas IN de 1,000, `lines` para un valor por línea) | `quote` always, `form` in |
| Log digest (`digest`) | `minCount` (mostrar patrones vistos al menos estas veces); `keywords` (separadas por comas; solo líneas con alguna); `sort` (`count` u `order`); `keepNumbers` (true para no enmascarar números) | `minCount` 1, `sort` count |
| Counts only, to share (`share`) | `columns` (lista, obligatorio); `minCount` (los valores vistos menos veces se agrupan) | `minCount` 10 |

La excepción "puede identificar a una persona" de **Counts only, to share** nunca se guarda en una receta. Quien la
corre tiene que marcarla en su propia pantalla.

## Sintaxis de Rules check

Una línea por columna: el nombre de la columna, dos puntos, y las reglas separadas por punto y coma. Las líneas
que empiezan con `#` son comentarios. Las reglas se escriben en inglés.

```
# Reglas del archivo de puntajes
Ref: required; unique; pattern ^T\d{4}$
English: required; digits; length 1-2; between 1 36
Science: ignore --; digits; between 1 36
Test Loc: in ST, DT, I, R, RP
```

| Regla | Significado |
|---|---|
| `required` | No vacío |
| `number` | Un número (`1,200` y `-3.5` cuentan) |
| `integer` | Un número entero |
| `digits` | Solo dígitos del 0 al 9 |
| `between 1 36` | Un número de 1 a 36 |
| `length 2` o `length 1-30` | Largo exacto o un rango |
| `max 30` | Como máximo 30 caracteres |
| `pattern ^T\d{4}$` | Cumple una expresión regular |
| `in A, B, C` | Uno de los valores listados |
| `unique` | Aparece una sola vez en la columna |
| `ignore --, ---` | Valores que cuentan como "sin valor" (marcadores) |

Dentro del JSON, la barra invertida se escribe doble: `"Ref: pattern ^T\\d{4}$"`, y los saltos de línea son
`\n`. Esa es la razón principal para escribir las reglas en la página y exportarlas, en vez de a mano. **Draft
rules from this data** escribe una primera versión a partir de la tabla que tienes delante.

## Qué revisa la página al leer una receta

Al importar una receta (o leerla del navegador), la página la rechaza, y dice por qué, si:

- el JSON no se puede leer;
- una receta no tiene nombre o no tiene pasos;
- un paso nombra un preset que no existe;
- un paso pone sus opciones dentro de un objeto `"options"` en vez de junto a `"preset"`;
- un paso de Totals by group usa su columna clave como uno de los grupos;
- un paso tiene una opción que ese preset no lee. Un error como `"group"` en lugar de `"groups"` aparece nombrado
  en el mensaje, junto con las opciones que el preset sí lee. Sin esta revisión, el paso correría sin la opción y
  daría otra respuesta sin avisar;
- la nota no es texto o pasa de 2,000 caracteres.

Lo que no puede revisar es si los pasos son las preguntas correctas. Después de importar, lee los pasos en inglés
sencillo (la corrida muestra una línea por paso) y compáralos con lo que querías.

## Pedirle un borrador a un asistente de IA

Un asistente de IA que ya uses puede escribir un borrador de receta. Dale los nombres de las columnas y lo que
quieres saber. **No pegues filas.** La receta solo necesita la línea de encabezados, y las filas son justo lo que
debe quedarse contigo.

Un mensaje para empezar:

```
Escribe una receta de Table Presets (JSON) para una tabla con estas columnas:
<pega solo la línea de encabezados, sin filas>

Lo que quiero saber:
- <por ejemplo: qué Term + CRN se repiten>
- <por ejemplo: estudiantes por campus, contando cada CRN una vez>
- <por ejemplo: qué códigos de campus no están en mi lista>

Usa solo estos presets y opciones:
<pega la tabla "Opciones de cada preset" de RECIPES.es.md, y la sección "Sintaxis de Rules check" si
quieres chequeo de reglas>

Escríbela como {"kind": "TablePresets recipes", "recipes": [ ... ]} con name, note, columns y steps.
Cada paso es un objeto con "preset" y sus opciones al mismo nivel, por ejemplo:
{"preset": "totals", "groups": ["Campus"], "value": "Enrolled", "key": "CRN"}
Usa los nombres de columna exactamente como están arriba. Si una pregunta no se puede responder con estos
presets, dilo en la nota en vez de forzar un paso. Pon una nota corta diciendo qué archivo abrir y qué devolver.
```

Guarda la respuesta como `algo.recipe.json`, impórtala y lee los pasos. Si la página la rechaza, devuélvele el
mensaje al asistente; el mensaje nombra el paso y la opción.

## Qué muestra un resultado

Una receta no guarda filas, pero un resultado sale de las filas, y muchos presets muestran valores del archivo:

- **Duplicates** muestra las claves repetidas y sus números de fila.
- **Counts**, **Cross-tab** y **Totals by group** muestran los valores de las columnas por las que agrupan.
- **Profile** muestra el mínimo, el máximo y los valores más comunes de cada columna.
- **Compare A and B** muestra claves, y el valor viejo y el nuevo de cada columna cambiada.
- **Values against a list** muestra los valores que no están en la lista.
- **Join preview** muestra hasta 10 claves de ejemplo sin coincidencia.
- **Compare two columns** muestra la fila de la hoja y los dos valores comparados de cada fila que cumple.
- **Dates** muestra la fecha más antigua y la más reciente.
- **Dirty data** muestra números de fila, no valores.
- **Log digest** enmascara correos, fechas, horas, IDs y números, pero no nombres.

Tres presets están hechos para dejar fuera las filas y las identidades. **Counts only, to share** muestra solo
las columnas que eliges, como valores con su conteo; las columnas que parecen nombres o IDs quedan fuera y los
conteos pequeños se agrupan. **Value shapes** y **Rules check** (sin "show values") muestran formas como `999` en
vez de valores. Aun así, dicen "counts only", no "seguro".

Así que "devuelve solo el resultado" es más seguro que enviar el archivo, y aun así no es anónimo por sí solo. Si
el resultado va a alguien que no debe ver las filas, arma la receta con esos tres presets y lee el resultado
antes de enviarlo.

## Ejemplos

La carpeta `examples/` tiene cinco recetas hechas sobre las tablas inventadas de la página. Carga la tabla con el
botón de ejemplo, importa la receta y córrela.

| Archivo | Botón de ejemplo | Qué hace |
|---|---|---|
| `weekly-sections-check.recipe.json` | Course sections | Term + CRN repetidos, datos sucios, fechas de inicio, estudiantes por campus (cada CRN una vez), campus por estado, secciones con Enrolled mayor que Capacity |
| `score-file-before-load.recipe.json` | Invented test scores | Chequeo de reglas antes de una carga, formas de tres columnas, Ref repetidos |
| `counts-to-share.recipe.json` | Invented roster | Solo conteos de Program, Status y Campus, conteos pequeños agrupados |
| `before-and-after.recipe.json` | Sections, before and after | Claves que están en una sola copia, y qué columnas cambiaron |
| `codes-against-a-list.recipe.json` | Campus against a list | Valores de campus que no están en la lista, casi coincidencias, entradas de la lista sin usar |

Las pruebas corren cada ejemplo sobre su tabla, así que un cambio que rompa uno aparece en CI.

Las notas de los ejemplos están en inglés, como la página.
