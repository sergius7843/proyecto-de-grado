# Documentación de Ampliación: Reportes, Presentaciones y Contenido Didáctico

## Objetivo

Esta ampliación incorpora:

1. reporte detallado de desempeño para estudiantes;
2. carga y presentación de archivos para docentes;
3. mayor profundidad conceptual en los niveles existentes de GPIO, ADC y PWM.

No se agregaron niveles nuevos. Cada periférico conserva sus niveles I, II y III.

## Reporte del Estudiante

Se agregó la vista:

```text
Mi reporte
```

Accesos:

- menú lateral del modo estudiante;
- botón `Ver mi reporte` en el inicio.

El reporte combina:

- progreso curricular de la sesión;
- evidencias de prácticas;
- validaciones correctas;
- validaciones con advertencias;
- errores de configuración;
- generaciones de código;
- consultas al tutor;
- evaluaciones aprobadas;
- evaluaciones que requieren repaso;
- dificultades recurrentes.

### Detalle por práctica

Se muestran las cuatro prácticas disponibles:

```text
LED como salida GPIO
Pulsador como entrada GPIO
Lectura de potenciómetro con ADC
Control de brillo con PWM
```

Estados:

```text
No iniciada
Iniciada
En progreso
Completada
```

Cada práctica muestra:

- validaciones correctas;
- advertencias;
- errores;
- código generado;
- porcentaje de validaciones sin bloqueo;
- consultas al tutor;
- última actividad;
- recomendación de siguiente paso.

### Acciones del reporte

- actualizar;
- copiar resumen;
- imprimir.

La impresión oculta:

- barra superior;
- navegación lateral;
- tutor;
- indicador inferior de pasos.

## Presentaciones Docentes

Se agregó la vista:

```text
Presentaciones
```

Accesos:

- menú lateral del modo docente;
- botón `Preparar presentación` en el inicio docente.

Formatos compatibles:

```text
PDF
Imágenes
Video
```

Funciones:

- selección múltiple de archivos;
- arrastrar y soltar;
- listado de material;
- selección de archivo activo;
- eliminación de archivos;
- navegación anterior y siguiente;
- visor PDF nativo;
- visor de imágenes;
- reproductor de video;
- presentación en pantalla completa.

Durante esta vista se oculta el tutor lateral para ampliar el área de presentación.

### Privacidad

Los archivos:

- no se envían al backend;
- no se cargan a internet;
- se abren mediante URLs temporales del navegador;
- se eliminan de memoria al cerrar o desmontar la vista.

Actualmente no se conservan al recargar la página o salir de la vista.

## Contenido Didáctico Ampliado

Se extendió el modelo de cada nivel con:

```text
conceptBlocks
keyPoints
commonMistakes
application
```

Cada uno de los nueve niveles incluye:

- tres bloques de desarrollo conceptual;
- tres ideas clave;
- errores frecuentes;
- aplicación técnica.

### GPIO

#### Nivel I

- niveles eléctricos HIGH y LOW;
- dirección de entrada y salida;
- límites de corriente y protección;
- entradas flotantes;
- resistencias para LED;
- etapas de potencia.

#### Nivel II

- pull-up y pull-down;
- lógica directa e inversa;
- INPUT_PULLUP;
- rebote mecánico;
- antirrebote;
- estados seguros.

#### Nivel III

- entrada, proceso y salida;
- decisiones lógicas;
- estado inicial;
- respuesta estable;
- diagnóstico de entrada;
- aplicaciones de alarma y control.

### ADC

#### Nivel I

- señal analógica continua;
- muestreo;
- conversión;
- rango seguro;
- ruido;
- sensores analógicos.

#### Nivel II

- resolución en bits;
- cuantización;
- rango digital;
- atenuación;
- calibración;
- conversión a voltaje.

#### Nivel III

- umbrales;
- histéresis;
- escalado;
- filtrado;
- decisiones;
- aplicaciones de alarma.

### PWM

#### Nivel I

- conmutación digital;
- duty cycle;
- efecto promedio;
- percepción del brillo;
- protección del LED;
- control de potencia.

#### Nivel II

- frecuencia;
- periodo;
- resolución;
- temporizadores;
- compromiso frecuencia-resolución;
- selección según la carga.

#### Nivel III

- cadena ADC-proceso-PWM;
- mapeo de rangos;
- saturación;
- filtrado;
- estabilidad;
- control gradual.

## Archivos Nuevos

```text
frontend/src/components/reports/StudentReportScreen.tsx
frontend/src/components/presentations/PresentationScreen.tsx
documentacion_ampliacion_reportes_presentaciones_contenido.md
```

## Archivos Modificados

```text
frontend/src/types/session.ts
frontend/src/types/learning.ts
frontend/src/app/navigation.ts
frontend/src/app/App.tsx
frontend/src/content/modules.ts
frontend/src/components/layout/AppShell.tsx
frontend/src/components/layout/TopBar.tsx
frontend/src/components/layout/BottomStepper.tsx
frontend/src/components/lessons/LessonPage.tsx
frontend/src/components/screens/StudentHome.tsx
frontend/src/components/screens/TeacherHome.tsx
frontend/src/components/screens/PlaceholderScreen.tsx
frontend/src/styles/globals.css
```

## Verificación

Build:

```bash
cd frontend
npm run build
```

Resultado:

```text
TypeScript: OK
Vite: OK
1620 módulos transformados
```

Backend:

```bash
python3 -m compileall backend/app
```

Resultado:

```text
OK
```

Pruebas visuales:

```text
Reporte estudiantil en 1440 x 1000: OK
Reporte estudiantil en 390 x 844: OK
Lección ampliada: OK
Carga y visualización de PDF: OK
Presentación sin tutor lateral: OK
```

Mediciones:

```text
Presentación docente: 1368 px de área principal
Reporte móvil: 390 px de ancho, sin desbordamiento
```

## Limitaciones Actuales

- el reporte utiliza las evidencias almacenadas localmente;
- todavía no existen perfiles separados para varios estudiantes;
- los archivos de presentación no persisten después de recargar;
- PowerPoint y documentos de oficina no se renderizan directamente;
- la presentación PDF depende del visor integrado del navegador.

## Ejecución

Backend:

```bash
.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

Frontend:

```bash
cd frontend
npm run dev
```

Aplicación:

```text
http://localhost:5173/
```
