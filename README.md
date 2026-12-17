# 🌍 EcoRadar UNT — Observatorio Ambiental en Tiempo Real

Proyecto web interactivo vinculado mediante **Código QR** al periódico mural del curso de **Ingeniería Ambiental (8vo Ciclo)** — **Escuela Profesional de Ingeniería Industrial**, **Universidad Nacional de Trujillo (UNT)**.

* **Docente:** Dr. Ing. Jorge Enrique Medina Rodríguez
* **Actualización:** Automática cada 4 horas vía GitHub Actions + telemetría en vivo desde el navegador.
* **Hosting:** 100% gratuito en **GitHub Pages** (sin necesidad de Vercel ni tarjetas).

---

## ✨ Funcionalidades Principales

1. **Ciclo Solar en Tiempo Real:** El cielo, las estrellas y la posición del sol/luna cambian automáticamente según la hora real del visitante (también incluye botón de simulación rápida para exposiciones).
2. **Parque Eólico Vivo:** Tres aerogeneradores animados cuya velocidad de giro se sincroniza con la velocidad real del viento en Trujillo (Open-Meteo API).
3. **Ambiente Reactivo al Scroll:** Al bajar por cada sección (*Telemetría → Fenómeno del Niño → Radar NASA → Noticias → Fuentes & QR*), la atmósfera visual se adapta al tema.
4. **Datos Reales y Verificables:**
   * **Clima y Calidad del Aire de Trujillo (UNT):** Open-Meteo Weather & Air Quality API en vivo.
   * **Eventos Naturales Globales Activos:** NASA EONET v3 API en tiempo real.
   * **Noticias Ambientales y Fenómeno del Niño:** Feeds RSS verificados de Mongabay Latam y Google News (ENFEN, SENAMHI, Ingeniería Ambiental, Trujillo / La Libertad).
5. **Generador de Código QR Imprimible:** Integrado en la misma web para descargar el QR en PNG de alta resolución y pegarlo en el periódico mural.

---

## 🚀 Cómo publicarlo GRATIS en GitHub Pages (en 2 minutos)

1. Crea un repositorio público nuevo en tu cuenta de GitHub, por ejemplo: `eco-radar-unt`.
2. Sube todos los archivos de esta carpeta al repositorio (`main`).
3. En GitHub, entra a **Settings → Pages**:
   * En **Source**, selecciona **Deploy from a branch**.
   * Elige la rama **`main`** y la carpeta **`/ (root)`**, luego haz clic en **Save**.
4. En **Settings → Actions → General**:
   * En *Workflow permissions*, selecciona **Read and write permissions** y guarda. Así GitHub Actions actualizará `data/eco-data.json` automáticamente cada 4 horas día tras día.
5. En ~1 minuto tu página estará en vivo en:
   `https://TU-USUARIO.github.io/eco-radar-unt/`
6. Abre ese enlace, haz clic en **QR Mural → Descargar QR para imprimir** y pégalo en el periódico mural.
