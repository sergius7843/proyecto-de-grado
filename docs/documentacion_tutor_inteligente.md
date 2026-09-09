# Documentación Técnica: Tutor Inteligente Híbrido (ESP32 Lab Tutor)

El Tutor Inteligente del proyecto está diseñado como un **sistema experto híbrido**. No depende únicamente de un LLM (Modelo de Lenguaje Grande), sino que combina reglas deterministas, estructuras de datos semánticas y la capacidad generativa de un modelo local para garantizar precisión pedagógica y técnica.

## 1. Arquitectura del Tutor

El tutor opera bajo una arquitectura de capas que garantiza que la respuesta sea siempre válida, incluso si el LLM falla o no está disponible.

### Capas de Procesamiento:
1.  **Clasificación de Intención:** Identifica qué busca el estudiante (explicación de concepto, ayuda con un error, pista, etc.).
2.  **Motor de Reglas y Árboles de Decisión:** Busca una "Respuesta Base" predefinida y controlada.
3.  **Grafos de Conocimiento:** Extrae conceptos relacionados para enriquecer el contexto.
4.  **Aumentación y Refinado (LLM):** Si el LLM está activo, toma la "Respuesta Base" y el contexto completo para generar una respuesta más natural y conversacional.

---

## 2. Componentes Clave

### A. Clasificador de Intenciones (`intent_classifier.py`)
Utiliza procesamiento de lenguaje natural basado en palabras clave y estado del contexto para categorizar el mensaje.
*   **Intenciones soportadas:** `code_explanation`, `validation_error_explanation`, `practice_hint`, `concept_explanation`, etc.
*   **Filtro de Alcance:** Si el mensaje no contiene términos relacionados con electrónica o ESP32, se marca como `out_of_scope` para evitar alucinaciones sobre temas ajenos.

### B. Motor de Reglas (`rule_engine.py`)
Es el corazón determinista. Utiliza el archivo `tutor_rules.json` para disparar respuestas exactas ante situaciones críticas.
*   **Triggers por Código de Error:** Si la validación falla con `PIN_NOT_ADC_COMPATIBLE`, el motor entrega inmediatamente una explicación técnica precisa.
*   **Triggers por Frases:** Detecta confusiones comunes (ej: "PWM es analógica") y aplica una corrección pedagógica inmediata.

### C. Árbol de Decisión dinámico (`decision_tree_engine.py`)
Maneja explicaciones que dependen de parámetros seleccionados por el usuario.
*   **Ejemplo:** Si el usuario pregunta por la resolución del ADC, el motor calcula dinámicamente el rango de valores (ej: 0 a 4095 para 12 bits) basándose en la configuración actual del usuario.

### D. Grafo de Conocimiento (`knowledge_graph_service.py`)
Estructura las relaciones entre conceptos en `tutor_knowledge_graph.json`.
*   Permite al tutor sugerir "Temas Relacionados" (ej: si hablas de PWM, sugiere "Ciclo de Trabajo" o "Señal Digital").
*   Ayuda a "aterrizar" al LLM proporcionándole los conceptos semánticos correctos.

---

## 3. Integración con el LLM (Ollama)

El sistema utiliza **Ollama** con el modelo **Gemma-2-2b** (o similar) de forma local. La clave de su funcionamiento es el **Prompting con Grounding (Anclaje)**.

### El Proceso de "Reescritura":
No se le pide al LLM que "invente" una respuesta. Se le envía:
1.  **Contexto Completo:** Modo actual, módulo, pin seleccionado, parámetros configurados y errores de validación.
2.  **Respuesta Base:** La respuesta técnica generada por las reglas o el árbol de decisión.
3.  **Restricciones Pedagógicas:** Instrucciones de no generar código libre y mantener un nivel de secundaria técnica.

**Resultado:** El LLM actúa como una "interfaz de lenguaje natural" que suaviza y personaliza la respuesta técnica, asegurando que no haya errores de concepto (alucinaciones).

---

## 4. Trazabilidad de Código

Una característica avanzada es la integración con el **Motor de Trazabilidad** (`code_trace_service.py`).
Cuando el alumno pregunta: "¿Por qué aparece `ledc_timer_config`?", el tutor:
1.  Busca en el historial de trazabilidad de la práctica actual.
2.  Identifica qué parámetro (ej: Frecuencia PWM) generó esa línea.
3.  Responde: "Esa línea aparece porque configuraste la Frecuencia en 5000Hz. Sirve para inicializar el temporizador del periférico PWM."

---

## 5. Flujo de Evidencia y Analítica

Cada interacción del tutor se registra en el sistema de evidencias:
*   **Difficulty Tags:** El sistema detecta si el alumno "confunde frecuencia con duty cycle" o si "intenta usar un pin no compatible".
*   Estos tags permiten generar reportes para el docente sobre los obstáculos conceptuales más frecuentes del grupo.

---

## 6. Configuración y Health Check

El tutor tiene un endpoint de salud (`/api/tutor/health`) que verifica:
*   Si Ollama está corriendo.
*   Si el modelo está cargado.
*   Si debe operar en **Modo Degradado** (solo reglas fijas) o **Modo Completo** (híbrido con LLM).
