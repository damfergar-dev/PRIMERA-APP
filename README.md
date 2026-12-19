# Personalidad 360

Aplicación web de autoconocimiento: un cuestionario de 50 preguntas sobre diez dimensiones de la personalidad, con informe visual, plan de desarrollo personal, historial de evolución, comparativas y exportación a PDF y JSON. Incluye **cuentas de usuario** (correo y contraseña o Google) para guardar los resultados en la nube, y un **seguimiento continuo**: check-in diario, reto del día, diario de reflexión, mini-tests por dimensión e hitos.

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
| `npm run emulators` | Arranca los emuladores locales de Firebase (cuentas y base de datos) |
| `npm run dev:cloud` | Servidor de desarrollo conectado a los emuladores |

La carpeta `dist/` es estática y usa rutas relativas y navegación por hash (`#/ruta`), así que puede publicarse en cualquier alojamiento estático sin configuración adicional.

## Publicar la web y activar las cuentas

La app se publica gratis en **GitHub Pages** y usa **Firebase** (de Google, plan gratuito «Spark») para las cuentas y la base de datos. Sin Firebase configurado, la web funciona igualmente en modo invitado (datos en el navegador).

### 1. Crear el proyecto de Firebase (una vez)

1. Entra en <https://console.firebase.google.com> con tu cuenta de Google y pulsa **Crear un proyecto** (puedes desactivar Google Analytics).
2. **Authentication → Comenzar → Método de acceso**: activa **Correo electrónico/contraseña** y **Google**.
3. **Firestore Database → Crear base de datos** → modo producción → ubicación `eur3` (Europa) u otra cercana.
4. En **Firestore → Reglas**, pega el contenido del archivo [`firestore.rules`](firestore.rules) y pulsa **Publicar**. Estas reglas hacen que cada persona solo pueda leer y escribir sus propios datos.
5. **Configuración del proyecto (⚙) → Tus apps → Web (`</>`)**: registra una app (sin Firebase Hosting) y copia los valores de `firebaseConfig`.
6. **Authentication → Configuración → Dominios autorizados**: añade el dominio donde estará la web, por ejemplo `damfergar-dev.github.io`.

### 2. Publicar en GitHub Pages (una vez)

1. En GitHub, abre el repositorio → **Settings → Pages** → en **Source** elige **GitHub Actions**.
2. **Settings → Secrets and variables → Actions → pestaña Variables → New repository variable**, y crea estas seis variables con los valores del paso 1.5:

   | Variable | Valor de `firebaseConfig` |
   | --- | --- |
   | `VITE_FIREBASE_API_KEY` | `apiKey` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `VITE_FIREBASE_PROJECT_ID` | `projectId` |
   | `VITE_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
   | `VITE_FIREBASE_APP_ID` | `appId` |

   Son identificadores públicos de la app web (acaban dentro del código que descarga el navegador); la protección real la dan las reglas de Firestore.
3. **Actions → Publicar la web (GitHub Pages) → Run workflow** (o haz cualquier push). Al terminar, la web estará en `https://damfergar-dev.github.io/PRIMERA-APP/`.

Cada push a la rama principal vuelve a ejecutar las pruebas, compilar y publicar.

### Desarrollo local con cuentas

- Con tu proyecto real: copia `.env.example` como `.env.local`, rellena los valores y ejecuta `npm run dev`.
- Sin proyecto real, con los emuladores de Firebase (requiere Java 21+): en una terminal `npm run emulators` y en otra `npm run dev:cloud`.

## Funcionalidades

- **Inicio**: explicación del test, dimensiones analizadas, número de preguntas, tiempo estimado, resultados que se obtienen y aviso de que es una herramienta orientativa.
- **Cuestionario**: una pregunta por pantalla, barra de progreso, número de pregunta, dimensión evaluada (opcional), botones anterior/siguiente, mapa de preguntas para revisar o cambiar respuestas, atajos de teclado (1–5, ← →), avance automático (opcional), guardado automático y confirmación al salir. No permite finalizar si faltan respuestas.
- **Informe**: fecha, perfil general descriptivo, tendencias, dimensiones más y menos desarrolladas; las diez dimensiones con puntuación, barra, nivel, significado y ejemplo cotidiano; cinco fortalezas; tres áreas de mejora con recomendaciones, ejercicios y acciones de rutina.
- **Gráficos** (Recharts, adaptados a móvil): radar de las diez dimensiones, barras horizontales ordenadas y comparativa entre fortalezas y áreas de desarrollo. Todos tienen leyenda, tooltip y una vista en tabla accesible.
- **Plan de desarrollo**: tres fortalezas, tres áreas, cinco recomendaciones, objetivos sugeridos y un plan de cuatro semanas con acciones que se pueden marcar como hechas.
- **Historial y evolución**: cada test se guarda como una evaluación nueva (nunca sustituye a las anteriores). Gráficos de evolución por dimensión, comparación de dos evaluaciones (radar superpuesto, barras agrupadas y cambios por dimensión).
- **Exportación**: informe PDF profesional generado en el navegador (portada, resumen, radar, puntuaciones, dimensiones, fortalezas, áreas de mejora y plan) y exportación JSON de una evaluación o de todos los datos. También se puede importar una copia JSON.
- **Cuentas**: registro con correo y contraseña o con Google, recuperación de contraseña, verificación de correo, sincronización entre dispositivos (con caché offline), opción de subir a la cuenta los datos usados como invitado, cierre de sesión y eliminación de la cuenta con todos sus datos.
- **Panel diario** (pantalla de inicio cuando ya hay resultados): saludo, semana actual del plan y dimensión de enfoque, racha de check-ins, acciones del plan, cuenta atrás para repetir el test (cada 30 días), reto del día, reflexión semanal, mini-test sugerido, gráfico de ánimo y energía, perfil actual e hitos.
- **Seguimiento continuo**: check-in diario (ánimo, energía, reto cumplido, dimensión trabajada y nota), calendario de constancia, observaciones calculadas sobre tus propios datos, diario de reflexión con preguntas por dimensión, mini-tests de una dimensión (aparecen en los gráficos de evolución) e hitos.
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

- **Modo invitado** (sin cuenta): todo se guarda solo en el `localStorage` del navegador.
- **Con cuenta**: los datos se guardan en Cloud Firestore bajo `users/{uid}` y las reglas de [`firestore.rules`](firestore.rules) impiden que nadie más los lea o modifique. Se puede exportar todo en JSON y eliminar la cuenta con todos sus datos.
- Sin analítica ni publicidad; la tipografía va incluida en el paquete (sin CDN) y el PDF se genera en el navegador con jsPDF.

## Tecnología

React 19 · TypeScript · Vite · Tailwind CSS 4 · Lucide Icons · Recharts · jsPDF · Firebase (Authentication + Firestore) · Vitest · GitHub Actions + GitHub Pages.

## Estructura

```
src/
  data/          preguntas y contenidos de cada dimensión
  lib/           puntuación, plan, seguimiento, almacenamiento, router, PDF
  lib/cloud/     cuentas y sincronización con Firebase
  components/    UI, gráficos, diálogos y avisos
  pages/         Panel, Inicio, Test, Resultados, Historial, Comparar, Progreso,
                 Check-in, Diario, Mini-test, Cuenta, Ajustes, Metodología
```
