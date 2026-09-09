# Corrección del Tutor LLM

## Problema Detectado

El tutor respondía con textos basados en reglas aunque Ollama estuviera activo.

El registro de evidencias confirmó que las consultas afectadas tenían:

```text
tutor_used_llm: false
```

## Causas

### 1. La pregunta real no llegaba al modelo

El prompt enviado a Ollama contenía:

- contexto;
- intención clasificada;
- conceptos relacionados;
- respuesta base.

No contenía la pregunta exacta escrita por el estudiante. Por eso el modelo solo podía reformular una respuesta genérica y no responder el detalle de una consulta compleja.

### 2. Resolución del nombre del modelo

La configuración usa:

```text
gemma4b:e4b
```

Ollama publica el modelo local como:

```text
gemma4:e4b
```

El alias se resolvía únicamente al consultar `/api/tutor/health`. Al retirar el indicador técnico de la interfaz, esa consulta dejó de realizarse automáticamente. Una ejecución nueva podía intentar usar el nombre incorrecto y activar el fallback por reglas.

### 3. Timeout insuficiente

El timeout era:

```text
45 segundos
```

La primera carga del modelo local puede superar ese tiempo. Cuando ocurría, el backend descartaba la llamada y entregaba la respuesta de reglas.

## Correcciones Aplicadas

- la pregunta exacta ahora forma parte del prompt;
- Ollama resuelve el alias del modelo antes de la primera conversación;
- la conversación ya no depende de haber llamado antes al endpoint de salud;
- el timeout predeterminado aumentó a 120 segundos;
- se agregó `keep_alive=15m` para mantener el modelo cargado;
- se agregaron logs del backend cuando Ollama falla;
- se ampliaron los términos reconocidos como parte del dominio educativo;
- el LLM puede ampliar una respuesta dentro de GPIO, ADC y PWM;
- se mantienen las restricciones contra generación libre de código y datos inventados de pines.

## Configuración

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma4b:e4b
OLLAMA_TIMEOUT_SECONDS=120
OLLAMA_TEMPERATURE=0.2
OLLAMA_NUM_CTX=4096
OLLAMA_KEEP_ALIVE=15m
TUTOR_USE_LLM=true
TUTOR_MAX_RESPONSE_WORDS=180
```

## Funcionamiento Actual

El tutor sigue siendo híbrido:

```text
pregunta exacta
-> contexto de la actividad
-> intención
-> reglas, árbol y grafo
-> respuesta base segura
-> LLM para responder y ampliar
-> fallback si Ollama falla
```

Las reglas no desaparecen. Funcionan como base y límite pedagógico. Cuando Ollama responde correctamente, la API indica:

```json
{
  "source": "hybrid_rule_graph_llm",
  "used_llm": true
}
```

## Pruebas

Se probó directamente una consulta compleja sobre:

- frecuencia PWM;
- duty cycle;
- pérdidas de conmutación;
- percepción del LED.

Resultado:

```text
source: hybrid_rule_graph_llm
used_llm: true
```

También se probó la relación entre resolución y frecuencia del periférico LEDC.

Resultado:

```text
source: hybrid_rule_graph_llm
used_llm: true
tiempo aproximado con el modelo cargado: 45.47 segundos
```

## Consideración de Rendimiento

`gemma4:e4b` es un modelo local de aproximadamente 8B parámetros. Puede tardar bastante según CPU, GPU, memoria disponible y longitud de respuesta.

Opciones futuras:

- implementar respuestas por streaming;
- usar `gemma4:e2b` para menor latencia;
- reducir el límite de respuesta;
- mantener el modelo precargado durante la sesión.

La corrección actual prioriza que la consulta llegue realmente al LLM y no sea sustituida prematuramente por el fallback.

## Reinicio Requerido

Después de modificar el backend se debe reiniciar Uvicorn:

```bash
.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```
