# Personalidad 360

Aplicación web de autoconocimiento: un cuestionario de 50 preguntas sobre diez dimensiones de la personalidad, con un informe visual, un plan de desarrollo personal, historial de evolución, comparativas y exportación a PDF y JSON.

> **Herramienta orientativa.** Personalidad 360 no es una prueba clínica ni un diagnóstico psicológico. Los resultados reflejan cómo se describe la persona en un momento concreto.

## Requisitos

- Node.js 20 o superior
- npm 10 o superior

## Instalación y ejecución

```bash
npm install
```

```bash
npm run dev
```

Abre la dirección que muestra la terminal (normalmente `http://localhost:5173`).

### Otros comandos

| Comando | Qué hace |
| --- | --- |
| `npm run build` | Comprueba los tipos (TypeScript) y genera la versión de producción en `dist/` |
| `npm run preview` | Sirve localmente la versión de producción generada |
| `npm test` | Ejecuta las pruebas unitarias del sistema de puntuación (Vitest) |
| `npm run typecheck` | Solo comprobación de tipos |

La carpeta `dist/` es estática y usa rutas relativas y navegación por hash (`#/ruta`), así que puede publicarse en cualquier alojamiento estático sin configuración adicional.

## Funcionalidades

- **Inicio**: explicación del test, dimensiones analizadas, número de preguntas, tiempo estimado, resultados que se obtienen y aviso de que es una herramienta orientativa.
- **Cuestionario**: una pregunta por pantalla, barra de progreso, número de pregunta, dimensión evaluada (opcional), botones anterior/siguiente, mapa de preguntas para revisar o cambiar respuestas, atajos de teclado (1–5, ← →), avance automático (opcional), guardado automático y confirmación al salir. No permite finalizar si faltan respuestas.
- **Informe**: fecha, perfil general descriptivo, tendencias, dimensiones más y menos desarrolladas; las diez dimensiones con puntuación, barra, nivel, significado y ejemplo cotidiano; cinco fortalezas; tres áreas de mejora con recomendaciones, ejercicios y acciones de rutina.
- **Gráficos** (Recharts, adaptados a móvil): radar de las diez dimensiones, barras horizontales ordenadas y comparativa entre fortalezas y áreas de desarrollo. Todos tienen leyenda, tooltip y una vista en tabla accesible.
- **Plan de desarrollo**: tres fortalezas, tres áreas, cinco recomendaciones, objetivos sugeridos y un plan de cuatro semanas con acciones que se pueden marcar como hechas.
- **Historial y evolución**: cada test se guarda como una evaluación nueva (nunca sustituye a las anteriores). Gráficos de evolución por dimensión, comparación de dos evaluaciones (radar superpuesto, barras agrupadas y cambios por dimensión).
- **Exportación**: informe PDF profesional generado en el navegador (portada, resumen, radar, puntuaciones, dimensiones, fortalezas, áreas de mejora y plan) y exportación JSON de una evaluación o de todos los datos. También se puede importar una copia JSON.
- **Ajustes**: nombre, tema claro/oscuro/sistema, reducir animaciones, mostrar u ocultar puntuaciones numéricas, avance automático, mostrar la dimensión durante el test, exportar/importar datos, eliminar el historial y restablecer la aplicación (con confirmación).

## Sistema de puntuación

Implementado en [`src/lib/scoring.ts`](src/lib/scoring.ts) y cubierto por pruebas en [`src/lib/__tests__/scoring.test.ts`](src/lib/__tests__/scoring.test.ts).

Para cada dimensión, con sus cinco preguntas:

1. Cada respuesta se convierte en un valor de 1 a 5 (1 = Totalmente en desacuerdo … 5 = Totalmente de acuerdo).
2. Las preguntas de puntuación inversa se invierten: `valor = 6 − respuesta`.
3. Se calcula la media de los cinco valores: `media ∈ [1, 5]`.
4. Se normaliza a 0–100: `puntuación = (media − 1) / 4 × 100`, redondeada al entero.

Cada dimensión se calcula solo con sus propias preguntas: no se combinan puntuaciones de dimensiones distintas ni se calcula una nota global.

Niveles descriptivos: Bajo (0–19), Medio-bajo (20–39), Medio (40–59), Medio-alto (60–79), Alto (80–100).

Fortalezas = las cinco dimensiones con mayor puntuación; áreas de mejora = las tres con menor puntuación (los empates se resuelven por el orden del cuestionario). Todos los textos del informe y del plan se eligen a partir de estas puntuaciones; no hay contenido aleatorio.

## Las diez dimensiones

Disciplina · Constancia · Inteligencia emocional · Sociabilidad · Confianza personal · Ambición · Creatividad · Resiliencia · Organización · Apertura a nuevas experiencias.

Las preguntas están en [`src/data/questions.ts`](src/data/questions.ts) (20 de las 50, dos por dimensión, son de puntuación inversa) y los textos de interpretación, fortalezas, áreas de mejora y plan en [`src/data/dimensions.ts`](src/data/dimensions.ts).

## Privacidad

- Sin cuentas ni registro.
- Respuestas, resultados y ajustes se guardan solo en el `localStorage` del navegador.
- No se envía información a ningún servidor, no hay analítica y la tipografía va incluida en el paquete (sin CDN).
- El PDF se genera localmente con jsPDF.

## Tecnología

React 19 · TypeScript · Vite · Tailwind CSS 4 · Lucide Icons · Recharts · jsPDF · Vitest.

## Estructura

```
src/
  data/          preguntas y contenidos de cada dimensión
  lib/           puntuación, plan, almacenamiento, router, PDF
  components/    UI, gráficos, diálogos y avisos
  pages/         Inicio, Test, Resultados, Historial, Comparar, Ajustes, Metodología
```
