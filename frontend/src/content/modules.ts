import type { LearningModule } from "../types/learning";

export const learningModules: LearningModule[] = [
  {
    id: "gpio",
    title: "GPIO",
    subtitle: "Entrada y salida digital",
    description: "Aprende a leer y enviar estados HIGH y LOW con pines del ESP32.",
    color: "gpio",
    levels: [
      {
        id: "I",
        title: "GPIO I: entrada y salida digital",
        shortTitle: "Entrada y salida digital",
        objective: "Reconocer que un GPIO puede leer o enviar estados HIGH y LOW.",
        attention: "Un LED no entiende palabras: solo cambia cuando el pin entrega un nivel eléctrico.",
        prerequisite: "Antes de empezar, recuerda que GND es la referencia de 0 V del circuito.",
        keyIdea: "Un pin configurado como salida puede enviar HIGH o LOW. Un pin configurado como entrada puede leer si llega HIGH o LOW.",
        example: "Si conectas un LED con resistencia hacia GND, un HIGH en el pin lo enciende.",
        conceptBlocks: [
          {
            title: "Niveles eléctricos",
            explanation: "LOW representa un nivel cercano a 0 V y HIGH uno cercano a 3.3 V. El programa usa esos niveles para representar dos estados lógicos, pero el pin sigue trabajando con voltajes reales."
          },
          {
            title: "Dirección del pin",
            explanation: "Antes de usar un GPIO se define si será entrada o salida. Una entrada observa el circuito y una salida impone un nivel; confundir estas funciones puede producir lecturas erróneas o exigir corriente indebidamente."
          },
          {
            title: "Carga y protección",
            explanation: "El GPIO entrega corriente limitada. Un LED necesita resistencia y cargas como motores o relés requieren una etapa de potencia, porque no deben alimentarse directamente desde el pin."
          }
        ],
        keyPoints: [
          "HIGH y LOW son representaciones lógicas de niveles eléctricos.",
          "La dirección de un GPIO debe coincidir con su función en el circuito.",
          "El pin controla señales; no sustituye una fuente de potencia."
        ],
        commonMistakes: [
          "Conectar un LED sin resistencia limitadora.",
          "Intentar usar como salida un pin que solo admite entrada.",
          "Leer una entrada desconectada y asumir que conservará un estado estable."
        ],
        application: "Este principio se usa para leer finales de carrera, detectar estados de sensores digitales y controlar indicadores. En automatización, el GPIO suele comunicarse con una etapa de aislamiento o potencia antes de accionar una carga real.",
        visualType: "digital",
        practiceTitle: "Encender y apagar un LED",
        practiceDescription: "Selecciona un pin de salida y observa cómo cambia la señal digital entre LOW y HIGH.",
        evaluationId: "gpio-I",
        tutorQuestions: [
          "¿Qué ocurre con un LED hacia GND cuando el pin está en HIGH?",
          "¿Por qué un GPIO debe configurarse como entrada o salida?",
          "¿Qué diferencia hay entre leer un botón y encender un LED?"
        ]
      },
      {
        id: "II",
        title: "GPIO II: lógica directa e inversa",
        shortTitle: "Lógica directa e inversa",
        objective: "Diferenciar conexiones donde HIGH enciende y conexiones donde LOW enciende.",
        attention: "HIGH no siempre significa encendido. Depende de cómo esté conectado el componente.",
        prerequisite: "Ya debes reconocer los estados HIGH y LOW en una señal digital.",
        keyIdea: "En lógica directa, HIGH activa la salida. En lógica inversa, LOW puede activar el componente porque la corriente toma otro camino.",
        example: "Con INPUT_PULLUP, un botón sin presionar suele leerse como HIGH y al presionarlo puede leerse como LOW.",
        conceptBlocks: [
          {
            title: "Entradas definidas",
            explanation: "Una resistencia pull-up conecta débilmente la entrada a 3.3 V y una pull-down la conecta a GND. Así se evita que el pin quede flotante cuando el botón está abierto."
          },
          {
            title: "Lógica inversa",
            explanation: "Con INPUT_PULLUP, el estado de reposo es HIGH. Al presionar el botón se crea un camino hacia GND y la lectura pasa a LOW; por eso el valor lógico parece contrario a la acción física."
          },
          {
            title: "Rebote mecánico",
            explanation: "Los contactos de un pulsador no cambian limpiamente una sola vez: vibran durante algunos milisegundos. El programa puede interpretar varias pulsaciones si no aplica antirrebote."
          }
        ],
        keyPoints: [
          "Una entrada digital necesita un estado definido incluso cuando no hay acción.",
          "La conexión física determina si la lógica es directa o inversa.",
          "El antirrebote evita contar múltiples cambios por una sola pulsación."
        ],
        commonMistakes: [
          "Interpretar LOW como fallo sin revisar cómo está conectado el botón.",
          "Usar INPUT_PULLUP y además esperar una lectura LOW en reposo.",
          "Cambiar una salida varias veces por el rebote de un pulsador."
        ],
        application: "INPUT_PULLUP es común en botones de usuario, finales de carrera y contactos de seguridad. Reduce componentes externos y permite detectar también cables abiertos si el circuito se diseña con una lógica de estado seguro.",
        visualType: "digital",
        practiceTitle: "Leer botón con INPUT_PULLUP",
        practiceDescription: "Compara el estado leído cuando el botón está suelto y cuando está presionado.",
        evaluationId: "gpio-II",
        tutorQuestions: [
          "¿Por qué INPUT_PULLUP puede leer HIGH cuando el botón no está presionado?",
          "¿Qué significa lógica inversa en una conexión con LED?",
          "¿Cómo decides si HIGH enciende o apaga?"
        ]
      },
      {
        id: "III",
        title: "GPIO III: práctica combinada",
        shortTitle: "Práctica combinada",
        objective: "Relacionar una entrada digital con una salida física.",
        attention: "Un botón puede convertirse en una decisión: si se presiona, el programa cambia la salida.",
        prerequisite: "Ya debes distinguir entrada, salida y lógica directa o inversa.",
        keyIdea: "Una práctica combinada lee una condición y usa esa lectura para activar una respuesta.",
        example: "Si el botón está presionado, el LED se enciende; si no, permanece apagado.",
        conceptBlocks: [
          {
            title: "Entrada, proceso y salida",
            explanation: "El sistema primero obtiene un dato del entorno, luego evalúa una condición y finalmente modifica una salida. Esta secuencia es la base de casi todos los sistemas de control embebido."
          },
          {
            title: "Decisión lógica",
            explanation: "La lectura del botón se convierte en una expresión verdadera o falsa. El programa debe considerar si la entrada usa lógica directa o inversa antes de decidir el estado del LED."
          },
          {
            title: "Respuesta estable",
            explanation: "Además de leer el estado, conviene tratar rebotes, definir el estado inicial de la salida y decidir qué debe ocurrir ante una entrada desconectada o inválida."
          }
        ],
        keyPoints: [
          "La salida debe depender de una condición claramente definida.",
          "El estado inicial evita respuestas impredecibles al arrancar.",
          "Una entrada real puede necesitar filtrado antes de controlar una salida."
        ],
        commonMistakes: [
          "Encender el LED con la condición inversa a la esperada.",
          "No configurar por separado el pin de entrada y el de salida.",
          "Confundir una lectura momentánea con un cambio de estado permanente."
        ],
        application: "La misma estructura permite crear alarmas de puerta, indicadores de presencia y sistemas de habilitación. En una instalación real se agregan temporizaciones, estados de falla y acciones seguras ante pérdida de señal.",
        visualType: "digital",
        practiceTitle: "Botón que controla LED",
        practiceDescription: "Observa cómo una entrada digital puede producir una salida digital.",
        evaluationId: "gpio-III",
        tutorQuestions: [
          "¿Qué parte del circuito actúa como entrada?",
          "¿Qué parte del circuito actúa como salida?",
          "¿Qué condición debería cumplir el programa para encender el LED?"
        ]
      }
    ]
  },
  {
    id: "adc",
    title: "ADC",
    subtitle: "Lectura analógica",
    description: "Relaciona una señal variable con el valor digital que lee el ESP32.",
    color: "adc",
    levels: [
      {
        id: "I",
        title: "ADC I: señal analógica",
        shortTitle: "Señal analógica",
        objective: "Reconocer que una señal analógica puede variar dentro de un rango.",
        attention: "Un potenciómetro no solo está apagado o encendido: puede entregar valores intermedios.",
        prerequisite: "Recuerda que una señal digital usa estados definidos como HIGH y LOW.",
        keyIdea: "El ADC convierte un voltaje analógico en un número que el programa puede leer.",
        example: "Al girar un potenciómetro, el valor leído puede ir de bajo a alto de forma gradual.",
        conceptBlocks: [
          {
            title: "Señal continua",
            explanation: "Una señal analógica puede tomar muchos valores dentro de un intervalo. El voltaje de un potenciómetro cambia de forma gradual, a diferencia de una entrada digital que clasifica el nivel como LOW o HIGH."
          },
          {
            title: "Muestreo y conversión",
            explanation: "El ADC toma una muestra del voltaje en un instante y la aproxima a uno de sus valores digitales disponibles. Repetir este proceso permite observar cómo evoluciona la señal."
          },
          {
            title: "Rango seguro",
            explanation: "El ESP32 solo puede medir dentro del rango configurado y nunca debe recibir un voltaje superior al permitido por el pin. La atenuación modifica el intervalo medible, no protege contra cualquier sobretensión."
          }
        ],
        keyPoints: [
          "El valor ADC es una representación numérica del voltaje medido.",
          "Solo los pines con capacidad ADC pueden realizar esta conversión.",
          "La lectura puede variar ligeramente por ruido eléctrico y tolerancias."
        ],
        commonMistakes: [
          "Aplicar más de 3.3 V a una entrada del ESP32.",
          "Interpretar directamente el número ADC como si estuviera expresado en voltios.",
          "Esperar una lectura perfectamente fija de una señal real."
        ],
        application: "El ADC permite medir potenciómetros, sensores de luz, temperatura y presión con salida analógica. La señal suele acondicionarse y filtrarse antes de entrar al microcontrolador.",
        visualType: "analog",
        practiceTitle: "Leer un potenciómetro",
        practiceDescription: "Selecciona un pin compatible con ADC y observa cómo cambia el valor digital.",
        evaluationId: "adc-I",
        tutorQuestions: [
          "¿Por qué un potenciómetro necesita un pin ADC?",
          "¿Qué diferencia hay entre señal digital y analógica?",
          "¿Qué representa el número que devuelve el ADC?"
        ]
      },
      {
        id: "II",
        title: "ADC II: resolución y conversión",
        shortTitle: "Resolución y conversión",
        objective: "Relacionar la resolución con el rango de valores digitales obtenidos.",
        attention: "La misma posición del potenciómetro puede representarse con más o menos detalle.",
        prerequisite: "Ya debes saber que el ADC convierte voltaje en un número.",
        keyIdea: "Una resolución mayor divide el rango de lectura en más pasos.",
        example: "Con 12 bits, el ESP32 puede representar muchos valores entre el mínimo y el máximo.",
        conceptBlocks: [
          {
            title: "Resolución en bits",
            explanation: "Con n bits existen 2ⁿ niveles posibles. Una resolución de 12 bits ofrece 4096 códigos, normalmente numerados de 0 a 4095, para representar el rango configurado."
          },
          {
            title: "Cuantización",
            explanation: "El voltaje continuo debe aproximarse al nivel digital más cercano. Una mayor resolución reduce el tamaño de cada paso, aunque no elimina por sí sola el ruido ni los errores del convertidor."
          },
          {
            title: "Atenuación y calibración",
            explanation: "La atenuación adapta el rango de entrada que puede observar el ADC. Para estimar voltaje con precisión también se consideran la referencia real, la no linealidad y una posible calibración."
          }
        ],
        keyPoints: [
          "El máximo digital depende de la resolución configurada.",
          "Más bits significan pasos más pequeños, no precisión perfecta.",
          "La conversión a voltios necesita conocer el rango efectivo de medición."
        ],
        commonMistakes: [
          "Asumir que toda lectura ADC siempre va de 0 a 4095.",
          "Confundir resolución con exactitud absoluta.",
          "Calcular voltaje sin considerar atenuación, referencia ni ruido."
        ],
        application: "En instrumentación se promedian varias muestras y se calibra el sistema con valores conocidos. Esto permite convertir la lectura cruda en unidades útiles como voltios, grados o porcentaje.",
        visualType: "analog",
        practiceTitle: "Mapear voltaje a valor digital",
        practiceDescription: "Cambia el nivel analógico y observa el valor estimado de lectura.",
        evaluationId: "adc-II",
        tutorQuestions: [
          "¿Qué significa aumentar la resolución del ADC?",
          "¿Por qué una lectura media no es igual a voltaje máximo?",
          "¿Qué valor esperarías cerca de la mitad del recorrido?"
        ]
      },
      {
        id: "III",
        title: "ADC III: umbrales",
        shortTitle: "Umbrales",
        objective: "Usar una lectura analógica para tomar una decisión simple.",
        attention: "Un número leído por ADC puede activar una condición del programa.",
        prerequisite: "Ya debes interpretar lecturas bajas, medias y altas.",
        keyIdea: "Un umbral permite comparar la lectura ADC y decidir si se realiza una acción.",
        example: "Si la lectura supera 2500, el programa puede encender un LED.",
        conceptBlocks: [
          {
            title: "Comparación con umbral",
            explanation: "El programa compara la lectura con un valor de referencia. Por encima del umbral ejecuta una acción y por debajo mantiene otra, convirtiendo una magnitud gradual en una decisión."
          },
          {
            title: "Histéresis",
            explanation: "Si la señal oscila cerca del límite, la salida puede encenderse y apagarse rápidamente. Usar un umbral para activar y otro para desactivar crea una zona estable llamada histéresis."
          },
          {
            title: "Escalado y filtrado",
            explanation: "Antes de decidir, la lectura puede promediarse, convertirse a porcentaje o limitarse a un rango. Esto hace que la condición represente mejor el fenómeno físico."
          }
        ],
        keyPoints: [
          "El umbral transforma una medición continua en una condición lógica.",
          "La histéresis evita cambios repetidos cerca del punto de decisión.",
          "El valor del umbral debe elegirse a partir del comportamiento real del sensor."
        ],
        commonMistakes: [
          "Usar un único límite con una señal ruidosa y obtener parpadeo.",
          "Elegir un umbral sin observar primero el rango real del sensor.",
          "Comparar lecturas crudas de configuraciones ADC diferentes."
        ],
        application: "Los umbrales se usan en alarmas de temperatura, encendido automático por luz y detección de nivel. Para aplicaciones críticas se combinan con temporización, histéresis y diagnóstico de sensor.",
        visualType: "analog",
        practiceTitle: "Encender LED por umbral",
        practiceDescription: "Observa cuándo una lectura analógica supera el punto de decisión.",
        evaluationId: "adc-III",
        tutorQuestions: [
          "¿Para qué sirve un umbral?",
          "¿Por qué una lectura analógica puede controlar una salida?",
          "¿Qué pasa si el umbral está demasiado bajo?"
        ]
      }
    ]
  },
  {
    id: "pwm",
    title: "PWM",
    subtitle: "Modulación por ancho de pulso",
    description: "Comprende cómo el tiempo en HIGH modifica el efecto percibido en una salida.",
    color: "pwm",
    levels: [
      {
        id: "I",
        title: "PWM I: concepto de PWM",
        shortTitle: "Concepto de PWM",
        objective: "Reconocer que PWM cambia rápido entre HIGH y LOW para modificar un efecto.",
        attention: "El LED parece tener brillo medio, pero la señal sigue siendo digital.",
        prerequisite: "Ya debes reconocer una señal digital con HIGH y LOW.",
        keyIdea: "PWM no entrega un voltaje analógico continuo. Cambia el tiempo que la señal permanece en HIGH.",
        example: "Con 25% de duty, el LED está encendido menos tiempo que con 75%.",
        conceptBlocks: [
          {
            title: "Conmutación digital",
            explanation: "La salida PWM solo alterna entre LOW y HIGH. La variación aparece porque cambia cuánto dura cada estado dentro de un periodo, no porque el pin genere un voltaje intermedio continuo."
          },
          {
            title: "Ciclo de trabajo",
            explanation: "El duty cycle expresa el porcentaje del periodo que permanece en HIGH. Un 0% mantiene la salida apagada, 50% reparte el tiempo y 100% la mantiene encendida."
          },
          {
            title: "Efecto promedio",
            explanation: "El ojo humano y algunas cargas responden al promedio de energía recibido. Si la conmutación es suficientemente rápida, el LED parece mantener un brillo estable."
          }
        ],
        keyPoints: [
          "PWM sigue siendo una señal digital.",
          "El duty cycle controla la proporción de tiempo en HIGH.",
          "La carga percibe un efecto promedio cuando la frecuencia es adecuada."
        ],
        commonMistakes: [
          "Describir PWM como un voltaje analógico generado directamente.",
          "Confundir duty cycle con frecuencia.",
          "Conectar un LED sin resistencia porque se controla por PWM."
        ],
        application: "PWM se utiliza para regular brillo, velocidad de motores mediante drivers y potencia promedio en cargas compatibles. El GPIO entrega la señal de control; la etapa de potencia maneja la energía.",
        visualType: "pwm",
        practiceTitle: "Control básico de brillo",
        practiceDescription: "Cambia el duty cycle y observa cómo varía el tiempo en HIGH.",
        evaluationId: "pwm-I",
        tutorQuestions: [
          "¿PWM es una señal analógica o digital?",
          "¿Por qué aumenta el brillo cuando sube el duty cycle?",
          "¿Qué significa tiempo en HIGH?"
        ]
      },
      {
        id: "II",
        title: "PWM II: frecuencia, resolución y duty",
        shortTitle: "Frecuencia, resolución y duty",
        objective: "Relacionar duty cycle, frecuencia y resolución con el control de una salida.",
        attention: "Dos señales pueden tener el mismo duty y sentirse diferentes si cambia la frecuencia.",
        prerequisite: "Ya debes comprender que duty cycle indica tiempo relativo en HIGH.",
        keyIdea: "La frecuencia indica cuántas veces se repite la señal por segundo. La resolución indica cuántos pasos de control existen.",
        example: "Un duty de 60% mantiene la señal en HIGH más de la mitad de cada ciclo.",
        conceptBlocks: [
          {
            title: "Frecuencia y periodo",
            explanation: "La frecuencia indica ciclos por segundo y el periodo es la duración de cada ciclo. Una frecuencia baja puede producir parpadeo; una excesiva aumenta exigencias de conmutación."
          },
          {
            title: "Resolución del duty",
            explanation: "La resolución determina cuántos valores de duty están disponibles. Con 8 bits existen 256 pasos; más bits permiten cambios más finos entre un nivel y otro."
          },
          {
            title: "Compromiso del temporizador",
            explanation: "El temporizador dispone de una frecuencia de reloj limitada. Aumentar mucho la resolución requiere más cuentas por periodo y puede reducir la frecuencia máxima alcanzable."
          }
        ],
        keyPoints: [
          "Duty, frecuencia y resolución describen propiedades diferentes.",
          "La frecuencia debe ser adecuada para la carga y la percepción humana.",
          "No siempre es posible maximizar frecuencia y resolución simultáneamente."
        ],
        commonMistakes: [
          "Aumentar la frecuencia esperando que el LED sea más brillante.",
          "Elegir una combinación de frecuencia y resolución que el temporizador no puede producir.",
          "Usar más resolución de la necesaria sin considerar el costo temporal."
        ],
        application: "La selección depende de la carga: un LED necesita evitar parpadeo, un servo requiere una temporización específica y un motor puede necesitar equilibrio entre ruido audible y pérdidas de conmutación.",
        visualType: "pwm",
        practiceTitle: "Modificar duty y frecuencia",
        practiceDescription: "Ajusta duty y frecuencia para comparar el comportamiento de la señal.",
        evaluationId: "pwm-II",
        tutorQuestions: [
          "¿Qué cambia cuando aumenta el duty cycle?",
          "¿Qué indica la frecuencia en una señal PWM?",
          "¿Por qué la resolución afecta el control fino?"
        ]
      },
      {
        id: "III",
        title: "PWM III: control gradual",
        shortTitle: "Control gradual",
        objective: "Aplicar PWM en una práctica donde otro valor modifica la salida.",
        attention: "Una lectura ADC puede convertirse en brillo usando PWM.",
        prerequisite: "Ya debes distinguir ADC como lectura y PWM como salida modulada.",
        keyIdea: "El programa puede tomar una lectura, transformarla y usarla como duty cycle.",
        example: "Al girar un potenciómetro, el valor ADC puede aumentar el brillo del LED.",
        conceptBlocks: [
          {
            title: "Cadena de conversión",
            explanation: "El ADC mide el potenciómetro, el programa interpreta esa lectura y el PWM produce la salida. Cada etapa usa un rango distinto y debe conectarse mediante una transformación."
          },
          {
            title: "Mapeo de rangos",
            explanation: "Una lectura de 0 a 4095 no puede enviarse directamente a un duty de 8 bits, cuyo rango habitual es 0 a 255. El valor debe escalarse y limitarse."
          },
          {
            title: "Suavizado de respuesta",
            explanation: "El ruido del ADC puede hacer variar el duty continuamente. Promediar muestras o limitar la velocidad de cambio produce una transición visual más estable."
          }
        ],
        keyPoints: [
          "ADC actúa como entrada y PWM como salida.",
          "El mapeo debe respetar los rangos de origen y destino.",
          "Filtrar la entrada mejora la estabilidad sin perder control gradual."
        ],
        commonMistakes: [
          "Enviar una lectura ADC de 12 bits directamente a un PWM de 8 bits.",
          "No limitar valores fuera del rango esperado.",
          "Interpretar pequeñas variaciones de ruido como cambios intencionales."
        ],
        application: "Este patrón aparece en reguladores de velocidad, control de iluminación y mandos analógicos. En sistemas reales se añaden curvas de respuesta, zonas muertas y límites de seguridad.",
        visualType: "pwm",
        practiceTitle: "Brillo controlado por potenciómetro",
        practiceDescription: "Relaciona una entrada variable con una salida PWM.",
        evaluationId: "pwm-III",
        tutorQuestions: [
          "¿Qué parte de la práctica lee el potenciómetro?",
          "¿Qué parte modifica el brillo del LED?",
          "¿Cómo se relaciona ADC con PWM en esta práctica?"
        ]
      }
    ]
  }
];

export function getLearningModule(moduleId: string | null | undefined) {
  return learningModules.find((module) => module.id === moduleId);
}

export function getLesson(moduleId: string | null | undefined, levelId: string | null | undefined) {
  return getLearningModule(moduleId)?.levels.find((level) => level.id === levelId);
}
