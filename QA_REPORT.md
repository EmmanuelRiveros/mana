# QA Report — content/hechos-lote-1

- **Fecha:** 2026-12-30
- **Estado:** PENDIENTE DE REVISIÓN (el veredicto lo pone el revisor)
- **Tests unitarios:** PASS (159/159)
- **Tests E2E:** PASS (859 de 860; 1 omitida). La prueba del mapa con la letra más grande daba por hecho que cada mapa tenía 3 lugares; ahora los cuenta de los datos, y se repitió en los 4 tamaños de pantalla
- **Build y `check:data`:** PASS

## Qué se agrega

4 lecciones de Hechos (de 6 a 10), en ES, EN y PT-BR, en orden cronológico. No cambia ninguna lección publicada ni ningún `id`.

| `id`    | Lección                 | Va después de | Ejercicios                                                    |
| ------- | ----------------------- | ------------- | ------------------------------------------------------------- |
| `h1-l4` | Felipe y el etíope      | `h1-l3`       | opción múltiple, mito o realidad, ordenar sucesos, completar  |
| `h2-l4` | Pedro sale de la cárcel | `h2-l2`       | mito o realidad, completar, ordenar sucesos, `match_pairs`    |
| `h2-l5` | Pablo en Atenas         | `h2-l3`       | mito o realidad, opción múltiple, ordenar palabras, completar |
| `h2-l6` | El naufragio de Pablo   | `h2-l5`       | opción múltiple, completar, ordenar sucesos, mito o realidad  |

- **Explorar:** Gaza y Atenas (con mapa), Eunuco, Etiopía y Herodes. «Herodes» también se subraya ahora en `e1-l1`. Jerusalén y Pascua suman una lección relacionada.
- **Destacados nuevos:** Hechos 8:26-36, 12:3-16, 12:8-16 y 27:14-39.
- **Código:** solo se añade el libro de Jueces a `src/lib/reference.ts`, para citar a Sansón en Gaza.

## Para revisar con especial cuidado

Son frases que no salen directamente del pasaje citado:

- **Isaías, unos 700 años antes** (`h1-l4-e1`): dato histórico aproximado.
- **El bautismo como señal de empezar a seguir a Jesús** (`h1-l4-e3`): explicación propia, redactada sin entrar en diferencias entre iglesias.
- **Eunuco y Etiopía** (glosario): Hechos usa «eunuco», que a veces solo significaba alto funcionario; la ficha lo aclara. La Etiopía bíblica es el reino de Cus, hoy sobre todo Sudán.
- **Herodes Agripa I, nieto de Herodes el Grande** (`h2-l4`): Hechos solo dice «el rey Herodes».
- **El Areópago** (`h2-l5`): el contexto lo presenta como el consejo de la ciudad. Otros piensan que Pablo habló solo en la colina; lo dice la ficha de Atenas.
- **El viaje en barco** (`h2-l6`): el arresto y la apelación están en Hechos 21–25; Malta y la llegada a Roma, en Hechos 28.
- **`match_pairs`** (`h2-l4-e4`): se probó cada ficha con todas las de la otra columna en los 3 idiomas. Es la primera lección que usa este tipo.

## Detalles de las traducciones

- **Hechos 8:37** no está en la VBL ni en la BSB, pero sí en la Bíblia Livre. Ninguna cita lo incluye, para que los 3 idiomas muestren los mismos versículos.
- **Erratas de las fuentes que no se corrigieron:** la VBL escribe «Aerópago» en Hechos 17, y se ve al abrir Hechos 17:22-23 y 17:32-34. En nuestros textos se usa «Areópago». La Bíblia Livre dice «tempos» por «templos» en 17:24 y «foram de levando-o» en 27:40; esos versículos no se citan.

## Pendiente

- **Audios:** faltan 132 (`h1-l4`, `h2-l4`, `h2-l5` y `h2-l6`; 11 por lección e idioma). La voz solo se genera en el PC del autor. Conviene hacerlo después del visto bueno, con `npm run make:audio -- --units h1,h2`. Hasta entonces los lee la voz del dispositivo.
- **Cuadros candidatos, sin descargar.** Wikimedia Commons los marca en dominio público:
  - `h1-l4`: [_El bautismo del eunuco_, Rembrandt, 1626](https://commons.wikimedia.org/wiki/File:Rembrandt,_The_Baptism_of_the_Eunuch,_1626,_Museum_Catharijneconvent,_Utrecht.jpg)
  - `h2-l4`: [_La liberación de san Pedro_, Rafael, 1514](https://commons.wikimedia.org/wiki/File:Raphael_-_Deliverance_of_Saint_Peter.jpg)
  - `h2-l5`: [_San Pablo predicando en Atenas_, Rafael, 1515](<https://commons.wikimedia.org/wiki/File:V%26A_-_Raphael,_St_Paul_Preaching_in_Athens_(1515).jpg>)
  - `h2-l6`: [_San Pablo en Malta_, Adam Elsheimer, c. 1600](https://commons.wikimedia.org/wiki/File:Adam_Elsheimer_-_St._Paulus_auf_Malta.jpg)
- **Mapa:** Malta y Roma quedan al oeste del mapa actual. Para mostrarlas habría que ampliarlo.

## Hallazgos (solo si hay CAMBIOS REQUERIDOS)

_Los completa el revisor._
