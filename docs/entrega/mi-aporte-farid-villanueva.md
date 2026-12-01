---
title: "Mi aporte — PC04 · Alcancía Viva"
subtitle: "CC451 Interacción Humano-Computador · UNI"
---

**Integrante:** Farid Alonzo Villanueva Alzamora (20234010G)
**Repositorio:** https://github.com/Faalvial/Alcancia-Viva-Proyecto
**Aplicación publicada:** https://alcancia-viva-pc04.netlify.app

> Borrador: revisa, ajusta a tu experiencia y elimina lo que no corresponda antes de entregarlo.

# Rol en la entrega

Responsable del rediseño PC04 de la aplicación: interfaz adaptable, voz, diseño emocional, colaboración, personalización y verificación. Todos los cambios están en la rama `rediseno-pc04` y fusionados en `main` (PR #1 y PR #3).

# Aportes

## 1. Interfaz y diseño adaptable (NFR-11, NFR-04)
- Navegación tipo app: barra inferior en celular, barra lateral en tablet y escritorio, botón flotante para registrar y registro como panel inferior.
- Sistema de diseño (tokens, tipografías Fraunces e Inter), modo oscuro «jardín de noche» y estados vacíos ilustrados.
- Sin desbordes en 20 anchos de pantalla (320–1440 px) con texto normal y al 200 %.

## 2. Interfaz de voz (FR-11, FR-14, FR-23, HU-14, NFR-13)
- Botón «Hablar» con conversación: navegación («ir a metas»), consultas («¿cuánto gasté?»), preguntas al asistente y registro con repreguntas y confirmación.
- Voz en Firefox e iPhone: grabación y transcripción en el servidor.
- Síntesis en español de Perú, velocidad configurable y resaltado de la palabra leída; siempre con alternativa escrita.

## 3. LLM con capa de abstracción
- Interfaz `LlmProvider` en la función del asistente: Groq por defecto y cambio de proveedor (OpenAI, OpenRouter, Ollama) con una variable de entorno.

## 4. Diseño emocional (Norman) y personalización continua
- **Visceral:** jardín con cinco especies (cosmos, árbol frutal, girasol, cactus, bambú).
- **Conductual:** microinteracciones, respuesta inmediata, «Deshacer» durante 10 s y transiciones entre vistas.
- **Reflexivo:** plantas que crecen por etapas, celebración al cumplir una meta y registro emocional diario («¿Cómo te sientes hoy con tu dinero?») que adapta el tono del jardín y del asistente.
- Perfil persistente: preferencias, especie por meta, categorías aprendidas y emociones declaradas o inferidas.

## 5. Multiusuario y control del usuario
- Gestión de metas (editar, archivar, restaurar, eliminar) y de grupos (renombrar, roles, quitar integrantes, salir, cerrar), con una migración aditiva en Supabase.

## 6. Calidad, despliegue y evidencias
- Backend propio en Supabase, despliegue en Netlify y robustez (errores en español, pantalla de rescate).
- 85 pruebas unitarias, 12 scripts de pruebas en navegador (68 comprobaciones) y un recorrido real contra Supabase, auditoría de accesibilidad axe sin violaciones y Lighthouse 91/100/100/100.
- Evidencias EV-17 a EV-39 y matriz de trazabilidad en `docs/trazabilidad-pc04.md`.

# Guion para mi parte del video (3 min)

1. **0:00–0:30** — Presentación y vista del celular: navegación, botón «+», modo oscuro.
2. **0:30–1:15** — Voz: «Hablar» → «gasté 8 soles en pasaje» → confirmar; «ir a metas».
3. **1:15–2:00** — Diseño emocional: crear una meta como árbol, aportar hasta el 100 % (pétalos) y elegir «Preocupado» para mostrar el cambio de tono.
4. **2:00–2:40** — Colaboración y control: grupo, opciones de una meta (archivar con «Deshacer»).
5. **2:40–3:00** — Mi aporte en GitHub: commits de la rama `rediseno-pc04`, PR #3, pruebas y evidencias.
