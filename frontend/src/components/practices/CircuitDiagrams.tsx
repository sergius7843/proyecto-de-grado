import { Cable, Info, TriangleAlert } from "lucide-react";
import { diagramKindForPractice, gpioLabel } from "./practicePhysicalConfig";

type GpioDiagramProps = {
  gpio: string;
  compact?: boolean;
};

type PotentiometerDiagramProps = {
  adcPin: string;
  compact?: boolean;
};

const wire = "#334155";
const gpioColor = "#16a34a";
const adcColor = "#f97316";
const pwmColor = "#7c3aed"; // Mantenido por si lo usas en otros componentes

function DiagramShell({
  children,
  caption,
  compact = false
}: {
  children: React.ReactNode;
  caption: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`min-w-0 rounded-xl border border-border-soft bg-app-subtle ${compact ? "p-3" : "p-4"}`}>
      {children}
      <div className="mt-2 text-center text-xs leading-5 text-text-secondary">{caption}</div>
    </div>
  );
}

export function LedCircuitDiagram({ gpio, compact = false }: GpioDiagramProps) {
  return (
    <DiagramShell
      compact={compact}
      caption={<><strong>{gpio}</strong> → resistencia 220 Ω → ánodo (+) LED → cátodo (−) → GND</>}
    >
      <svg viewBox="0 0 760 240" role="img" aria-label={`Circuito LED desde ${gpio} hasta GND`} className="h-auto w-full">
        <title>{`LED conectado a ${gpio} mediante resistencia de 220 ohmios`}</title>
        <rect x="18" y="70" width="142" height="92" rx="14" fill="#ffffff" stroke={gpioColor} strokeWidth="3" />
        <text x="89" y="103" textAnchor="middle" fontSize="20" fontWeight="700" fill="#0f172a">ESP32</text>
        <text x="89" y="136" textAnchor="middle" fontSize="18" fontWeight="700" fill={gpioColor}>{gpio}</text>
        
        <line x1="160" y1="116" x2="218" y2="116" stroke={wire} strokeWidth="4" />
        <polyline points="218,116 232,96 252,136 272,96 292,136 312,96 332,116" fill="none" stroke="#d97706" strokeWidth="4" strokeLinejoin="round" />
        <text x="275" y="72" textAnchor="middle" fontSize="17" fontWeight="700" fill="#92400e">220 Ω</text>
        
        {/* CORRECCIÓN: Conexión perfecta del cable de entrada */}
        <line x1="332" y1="116" x2="450" y2="116" stroke={wire} strokeWidth="4" />
        
        {/* Diodo LED (mejorado para evitar separaciones) */}
        <circle cx="475" cy="116" r="48" fill="#fff7ed" stroke="#ea580c" strokeWidth="3" />
        <polygon points="450,86 450,146 490,116" fill="#f97316" />
        <line x1="490" y1="82" x2="490" y2="150" stroke="#9a3412" strokeWidth="5" />
        
        {/* CORRECCIÓN: El cable de salida ahora empieza exactamente en la barra vertical (x=490) */}
        <line x1="490" y1="116" x2="650" y2="116" stroke={wire} strokeWidth="4" />
        
        <text x="427" y="180" fontSize="15" fontWeight="700" fill="#9a3412">Ánodo (+)</text>
        <text x="500" y="180" fontSize="15" fontWeight="700" fill="#9a3412">Cátodo (−)</text>
        
        {/* Símbolo GND */}
        <line x1="650" y1="116" x2="650" y2="174" stroke={wire} strokeWidth="4" />
        <line x1="620" y1="174" x2="680" y2="174" stroke={wire} strokeWidth="4" />
        <line x1="629" y1="184" x2="671" y2="184" stroke={wire} strokeWidth="4" />
        <line x1="639" y1="194" x2="661" y2="194" stroke={wire} strokeWidth="4" />
        <text x="650" y="222" textAnchor="middle" fontSize="17" fontWeight="700" fill="#0f172a">GND</text>
      </svg>
    </DiagramShell>
  );
}

export function ButtonCircuitDiagram({ gpio, compact = false }: GpioDiagramProps) {
  return (
    <DiagramShell
      compact={compact}
      caption={<><strong>Pull-down externo:</strong> libre → LOW · presionado → HIGH</>}
    >
      <svg viewBox="0 0 760 280" role="img" aria-label={`Pulsador con resistencia externa conectado a ${gpio}`} className="h-auto w-full">
        <title>{`Pulsador hacia 3.3 V y resistencia pull-down de 10 kiloohmios en ${gpio}`}</title>
        
        <circle cx="72" cy="106" r="37" fill="#dbeafe" stroke="#2563eb" strokeWidth="3" />
        <text x="72" y="112" textAnchor="middle" fontSize="18" fontWeight="700" fill="#1d4ed8">3.3 V</text>
        
        {/* CORRECCIÓN: La línea ahora termina exactamente en x=196 (203 - radio de 7) */}
        <line x1="109" y1="106" x2="196" y2="106" stroke={wire} strokeWidth="4" />
        
        {/* Nodos del pulsador */}
        <circle cx="203" cy="106" r="7" fill={wire} />
        <circle cx="303" cy="106" r="7" fill={wire} />
        
        {/* Palanca del pulsador pivotando exactamente desde el centro del nodo */}
        <line x1="203" y1="106" x2="282" y2="76" stroke={wire} strokeWidth="5" strokeLinecap="round" />
        <text x="253" y="46" textAnchor="middle" fontSize="17" fontWeight="700" fill="#0f172a">Pulsador</text>
        
        <line x1="310" y1="106" x2="440" y2="106" stroke={wire} strokeWidth="4" />
        <circle cx="375" cy="106" r="7" fill={gpioColor} />
        
        <rect x="440" y="61" width="180" height="90" rx="14" fill="#ffffff" stroke={gpioColor} strokeWidth="3" />
        <text x="530" y="96" textAnchor="middle" fontSize="20" fontWeight="700" fill="#0f172a">ESP32</text>
        <text x="530" y="127" textAnchor="middle" fontSize="18" fontWeight="700" fill={gpioColor}>{gpio} · INPUT</text>
        
        {/* Resistencia a tierra */}
        <line x1="375" y1="106" x2="375" y2="145" stroke={wire} strokeWidth="4" />
        <polyline points="375,145 357,158 393,173 357,188 393,203 357,218 375,230" fill="none" stroke="#d97706" strokeWidth="4" strokeLinejoin="round" />
        <text x="424" y="191" fontSize="16" fontWeight="700" fill="#92400e">10 kΩ</text>
        <line x1="375" y1="230" x2="375" y2="244" stroke={wire} strokeWidth="4" />
        
        {/* Símbolo GND */}
        <line x1="344" y1="244" x2="406" y2="244" stroke={wire} strokeWidth="4" />
        <line x1="354" y1="254" x2="396" y2="254" stroke={wire} strokeWidth="4" />
        <line x1="364" y1="264" x2="386" y2="264" stroke={wire} strokeWidth="4" />
        
        <text x="653" y="185" textAnchor="middle" fontSize="15" fontWeight="700" fill="#475569">Resistencia externa</text>
        <text x="653" y="208" textAnchor="middle" fontSize="15" fill="#475569">mantiene LOW en reposo</text>
      </svg>
    </DiagramShell>
  );
}

export function PullupButtonCircuitDiagram({ gpio, compact = false }: GpioDiagramProps) {
  return (
    <DiagramShell
      compact={compact}
      caption={<><strong>INPUT_PULLUP:</strong> libre → HIGH · presionado → LOW</>}
    >
      <svg viewBox="0 0 760 250" role="img" aria-label={`Pulsador INPUT_PULLUP entre ${gpio} y GND`} className="h-auto w-full">
        <title>{`Pulsador desde ${gpio} hasta GND con pull-up interna`}</title>
        
        <rect x="24" y="48" width="245" height="140" rx="16" fill="#ffffff" stroke={gpioColor} strokeWidth="3" />
        <text x="146" y="79" textAnchor="middle" fontSize="20" fontWeight="700" fill="#0f172a">ESP32</text>
        <text x="146" y="99" textAnchor="middle" fontSize="14" fontWeight="700" fill={gpioColor}>INPUT_PULLUP interna</text>
        
        {/* CORRECCIÓN: Representación esquemática natural de la pull-up interna */}
        <text x="85" y="117" textAnchor="end" fontSize="12" fontWeight="700" fill="#2563eb">VCC</text>
        <line x1="95" y1="113" x2="105" y2="113" stroke="#2563eb" strokeWidth="2" /> {/* Símbolo VCC */}
        <line x1="100" y1="113" x2="100" y2="125" stroke="#2563eb" strokeWidth="2.5" />
        <polyline points="100,125 93,130 107,140 93,150 107,160 100,165 100,170" fill="none" stroke="#2563eb" strokeWidth="2.5" />
        <circle cx="100" cy="170" r="4" fill={gpioColor} />
        
        {/* Cable interno al pin */}
        <line x1="100" y1="170" x2="269" y2="170" stroke={gpioColor} strokeWidth="3" />
        <text x="180" y="162" textAnchor="middle" fontSize="18" fontWeight="700" fill={gpioColor}>{gpio}</text>
        
        {/* CORRECCIÓN: Conexión perfecta de la línea de salida (269 a 371) */}
        <line x1="269" y1="170" x2="371" y2="170" stroke={wire} strokeWidth="4" />
        
        <circle cx="378" cy="170" r="7" fill={wire} />
        <circle cx="478" cy="170" r="7" fill={wire} />
        <line x1="378" y1="170" x2="457" y2="140" stroke={wire} strokeWidth="5" strokeLinecap="round" />
        <text x="428" y="115" textAnchor="middle" fontSize="17" fontWeight="700" fill="#0f172a">Pulsador</text>
        
        <line x1="485" y1="170" x2="625" y2="170" stroke={wire} strokeWidth="4" />
        
        <line x1="625" y1="170" x2="625" y2="198" stroke={wire} strokeWidth="4" />
        <line x1="594" y1="198" x2="656" y2="198" stroke={wire} strokeWidth="4" />
        <line x1="604" y1="208" x2="646" y2="208" stroke={wire} strokeWidth="4" />
        <line x1="614" y1="218" x2="636" y2="218" stroke={wire} strokeWidth="4" />
        <text x="625" y="244" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">GND</text>
      </svg>
    </DiagramShell>
  );
}

export function PotentiometerCircuitDiagram({ adcPin, compact = false }: PotentiometerDiagramProps) {
  return (
    <DiagramShell
      compact={compact}
      caption={<><strong>Pin 1:</strong> 3.3 V · <strong>cursor central:</strong> {adcPin} (ADC1) · <strong>pin 3:</strong> GND</>}
    >
      <svg viewBox="0 0 760 280" role="img" aria-label={`Potenciómetro conectado a ${adcPin} de ADC1`} className="h-auto w-full">
        <title>{`Potenciómetro alimentado a 3.3 V con cursor conectado a ${adcPin}`}</title>
        
        <circle cx="76" cy="73" r="38" fill="#dbeafe" stroke="#2563eb" strokeWidth="3" />
        <text x="76" y="79" textAnchor="middle" fontSize="18" fontWeight="700" fill="#1d4ed8">3.3 V</text>
        
        {/* CORRECCIÓN: Nuevo diseño esquemático elegante del potenciómetro */}
        {/* Cable de 3.3V hasta el potenciómetro */}
        <line x1="114" y1="73" x2="250" y2="73" stroke={wire} strokeWidth="4" />
        <line x1="250" y1="73" x2="250" y2="90" stroke={wire} strokeWidth="4" />
        <text x="185" y="62" textAnchor="middle" fontSize="15" fontWeight="700" fill="#475569">Pin 1</text>
        
        {/* Resistencia central (Zig-zag) */}
        <polyline points="250,90 225,105 275,125 225,145 275,165 250,180" fill="none" stroke="#c2410c" strokeWidth="4" strokeLinejoin="round" />
        
        {/* Cable hacia GND */}
        <line x1="250" y1="180" x2="250" y2="236" stroke={wire} strokeWidth="4" />
        <text x="235" y="231" textAnchor="end" fontSize="15" fontWeight="700" fill="#475569">Pin 3</text>
        
        {/* Símbolo GND */}
        <line x1="220" y1="236" x2="280" y2="236" stroke={wire} strokeWidth="4" />
        <line x1="230" y1="246" x2="270" y2="246" stroke={wire} strokeWidth="4" />
        <line x1="240" y1="256" x2="260" y2="256" stroke={wire} strokeWidth="4" />
        
        {/* Cursor central (Wiper) tocando la resistencia */}
        <line x1="290" y1="135" x2="475" y2="135" stroke={adcColor} strokeWidth="4" />
        <polygon points="273,135 290,127 290,143" fill={adcColor} />
        <text x="382" y="125" textAnchor="middle" fontSize="16" fontWeight="700" fill="#c2410c">Cursor central</text>
        
        {/* ESP32 */}
        <rect x="475" y="85" width="225" height="100" rx="14" fill="#ffffff" stroke={adcColor} strokeWidth="3" />
        <text x="587" y="125" textAnchor="middle" fontSize="20" fontWeight="700" fill="#0f172a">ESP32 · ADC1</text>
        <text x="587" y="158" textAnchor="middle" fontSize="19" fontWeight="700" fill={adcColor}>{adcPin}</text>
      </svg>
      
      <p className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-lab-warningSoft bg-lab-warningSoft px-3 py-2 text-xs font-semibold text-text-secondary">
        <TriangleAlert size={15} className="shrink-0 text-lab-warning" aria-hidden="true" />
        Alimenta el potenciómetro con 3.3 V. No uses 5 V en la entrada ADC.
      </p>
    </DiagramShell>
  );
}

export function AdcPwmCircuitDiagram({ adcPin, pwmPin }: { adcPin: string; pwmPin: string }) {
  return (
    <div className="rounded-xl border border-border-soft bg-app-subtle p-3">
      <div className="grid min-w-0 gap-3 xl:grid-cols-2">
        <div>
          <p className="mb-2 text-center text-xs font-bold uppercase tracking-wide text-lab-adc">Entrada ADC</p>
          <PotentiometerCircuitDiagram adcPin={adcPin} compact />
        </div>
        <div>
          <p className="mb-2 text-center text-xs font-bold uppercase tracking-wide text-lab-pwm">Salida PWM</p>
          <LedCircuitDiagram gpio={pwmPin} compact />
        </div>
      </div>
      <p className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-lab-infoSoft bg-lab-infoSoft px-3 py-2 text-center text-xs leading-5 text-text-secondary">
        <Info size={15} className="shrink-0 text-lab-info" aria-hidden="true" />
        ADC y PWM se relacionan en el software; no conectes un cable entre ambos GPIO.
      </p>
    </div>
  );
}

export function PracticeCircuitDiagram({
  practiceId,
  parameters
}: {
  practiceId: string;
  parameters: Record<string, unknown>;
}) {
  const kind = diagramKindForPractice(practiceId);
  if (!kind) return null;
  const gpio = gpioLabel(parameters.pin);
  const adcPin = gpioLabel(practiceId === "pwm_adc_led_control" ? parameters.adc_pin : parameters.pin);
  const pwmPin = gpioLabel(practiceId === "pwm_adc_led_control" ? parameters.pwm_pin : parameters.pin);

  return (
    <section className="rounded-lg border border-border-soft bg-white p-5 shadow-soft" aria-labelledby="practice-circuit-title">
      <div className="mb-4 flex items-start gap-3">
        <Cable size={21} className="mt-0.5 shrink-0 text-lab-primary" aria-hidden="true" />
        <div>
          <h3 id="practice-circuit-title" className="font-semibold text-text-primary">Esquema eléctrico y conexiones</h3>
          <p className="mt-1 text-sm leading-6 text-text-secondary">Monta estas conexiones con la placa desconectada y comprueba cada punto antes de alimentar.</p>
        </div>
      </div>
      {kind === "led" ? <LedCircuitDiagram gpio={gpio} /> : null}
      {kind === "button" ? <ButtonCircuitDiagram gpio={gpio} /> : null}
      {kind === "pullup-button" ? <PullupButtonCircuitDiagram gpio={gpio} /> : null}
      {kind === "potentiometer" ? <PotentiometerCircuitDiagram adcPin={adcPin} /> : null}
      {kind === "adc-pwm" ? <AdcPwmCircuitDiagram adcPin={adcPin} pwmPin={pwmPin} /> : null}
    </section>
  );
}