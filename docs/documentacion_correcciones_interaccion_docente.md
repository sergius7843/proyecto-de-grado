# Correcciones de interacción y modo docente

## Resultado

Se corrigieron los cuatro comportamientos solicitados sin modificar la secuencia ni las reglas de progreso del modo estudiante.

### Pinout ESP32

- El hover ya no escala la circunferencia interactiva, por lo que el objetivo no se desplaza bajo el cursor.
- Cada pin dispone ahora de un área invisible de interacción de `48 × 36` unidades SVG, separada del anillo visual de radio `16`.
- El área se amplió horizontalmente y se limitó verticalmente para facilitar el clic también en selectores compactos sin solaparla con el pin contiguo.
- El anillo mantiene una respuesta visual mediante borde y sombra, sin alterar su posición ni su tamaño.
- Se conserva el control por teclado con `Enter` y barra espaciadora.

La corrección se aplicó al pinout general y a los selectores guiados GPIO, ADC y PWM.

### Opciones de selección múltiple

- Las opciones de actividades formativas, correcciones controladas, emparejamientos y mini evaluaciones se mezclan mediante Fisher–Yates.
- Una permutación idéntica al orden original se evita de forma explícita.
- El orden permanece estable mientras se responde o se reintenta la pregunta para no desorientar al estudiante.
- La comprobación continúa usando el `id` de la opción, no su posición; por tanto, ninguna posición revela cuál es la respuesta correcta.

### Navegación docente

- `Señales · S1` y `Señales · S2` aparecen en la sección **Presentar módulo** de la barra lateral.
- Un acceso lateral con nivel abre directamente el módulo y nivel correspondiente.
- Los selectores internos de Señales, GPIO, ADC y PWM consideran todos los niveles disponibles para el modo docente.
- El modo estudiante conserva sus bloqueos y desbloqueos progresivos originales.

### Comparación de señales

La señal digital permanece con su interacción anterior. Se ampliaron las otras dos:

- **Analógica:** animación continua, nivel ADC/voltaje, amplitud visual, velocidad y pausa/reanudación.
- **PWM:** animación continua, duty de `0–100 %`, frecuencia de `100–5000 Hz`, densidad de ciclos, velocidad, brillo percibido y pausa/reanudación.
- Los cambios de los controles actualizan inmediatamente la geometría, los valores accesibles y la duración de las animaciones SVG.
- La representación de frecuencia usa una escala visual adaptada para que tanto valores bajos como altos puedan distinguirse en el espacio disponible.

## Archivos principales

- `frontend/src/styles/globals.css`
- `frontend/src/components/pinout/Esp32Pinout.tsx`
- `frontend/src/components/gpio/GpioPinSelector.tsx`
- `frontend/src/components/adc/AdcPinSelector.tsx`
- `frontend/src/components/pwm/PwmPinSelector.tsx`
- `frontend/src/app/shuffleOptions.ts`
- `frontend/src/components/signals/FormativeActivityPanel.tsx`
- `frontend/src/components/evaluations/MiniEvaluation.tsx`
- `frontend/src/app/navigation.ts`
- `frontend/src/components/layout/LeftSidebar.tsx`
- `frontend/src/components/layout/AppShell.tsx`
- `frontend/src/app/App.tsx`
- `frontend/src/components/signals/SignalsLearningScreen.tsx`
- `frontend/src/components/gpio/GpioLearningScreen.tsx`
- `frontend/src/components/adc/AdcLearningScreen.tsx`
- `frontend/src/components/pwm/PwmLearningScreen.tsx`
- `frontend/src/components/visuals/AnalogSignal.tsx`
- `frontend/src/components/visuals/PwmSignal.tsx`
- `frontend/src/components/visuals/SignalComparisonScreen.tsx`

## Verificación

```text
npm run build                                                   OK
PYTHONPATH=backend .venv/bin/python -m unittest discover ...    31/31 OK
```

En Chrome, a `1440 × 1000`, se comprobó:

- presencia y navegación directa de S1 y S2 en la barra docente;
- acceso docente a G3, A3 y P3 con un historial que solo tenía desbloqueados G1, A1 y P1;
- dos animaciones SVG activas, cero al pausar y dos al reanudar;
- modificación efectiva de la curva analógica al cambiar lectura y amplitud;
- modificación efectiva de pulsos y duración PWM al cambiar duty y frecuencia;
- treinta objetivos de pin, hover sin transformación geométrica y selección con un solo clic en GPIO, ADC, PWM y Cuidados;
- cuatro órdenes distintos de opciones en cinco cargas consecutivas de una pregunta P1;
- ausencia de desbordamiento horizontal (`scrollWidth 1425`, `innerWidth 1440`).

Vite conserva únicamente la advertencia informativa existente sobre un bundle superior a 500 kB.
