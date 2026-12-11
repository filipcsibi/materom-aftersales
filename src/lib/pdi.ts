import { z } from "zod";

/**
 * The PDI checklist ("Fișă de verificare PDI"), copied from the manufacturer's sheet
 * (assets/pdi/PDI_Checklist_RO.pdf). The item numbers are the ones printed on the sheet;
 * `src/lib/pdi-pdf.ts` holds where each one sits on the page.
 */
export const PDI_TYPES = [
  { key: "port", label: "PDI Port" },
  { key: "intrare", label: "PDI Intrare" },
  { key: "iesire", label: "PDI Ieșire" },
  { key: "livrare", label: "PDI Livrare" },
] as const;
export type PdiTypeKey = (typeof PDI_TYPES)[number]["key"];

export type PdiResult = "pass" | "fail";

export type PdiItem = {
  no: number;
  text: string;
  note?: string;
  /** Values written next to the item on the sheet. */
  measure?: "tires" | "torque";
};

export const PDI_SECTIONS: { title: string; items: PdiItem[] }[] = [
  {
    title: "Documente de bord",
    items: [
      {
        no: 1,
        text: "Confirmați consistența VIN-ului, a numărului de motor și a tuturor plăcuțelor de identificare;",
      },
      {
        no: 2,
        text: "Verificați dacă accesoriile de bord sunt complete (manual de utilizare, extinctor, capac mâner ușă stânga față etc.);",
      },
    ],
  },
  {
    title: "Exterior",
    items: [
      {
        no: 3,
        text: "Verificați ca vopseaua caroseriei, ornamentele exterioare, aspectul lămpilor și toate geamurile (inclusiv trapa) să fie intacte, folia de protecție să fie în stare bună, iar interstițiile să fie uniforme;",
      },
      { no: 4, text: "Verificați funcționarea cheii cu telecomandă;" },
      {
        no: 5,
        text: "Verificați mânerele ușilor exterioare și funcțiile de blocare a ușilor; verificați conectarea și etanșarea capacului portului de încărcare, asigurându-vă că nu există deteriorări la exterior; verificați lipsa anomaliilor la descărcare cu o sursă externă de 220V;",
      },
      {
        no: 6,
        text: "Verificați ca modelul, specificațiile și presiunea anvelopelor, precum și starea jantelor să respecte cerințele;",
        note: "★ Notă: Presiunea în anvelope trebuie ajustată la valoarea standard înainte de livrarea vehiculului către client.",
        measure: "tires",
      },
    ],
  },
  {
    title: "Compartiment motor",
    items: [
      {
        no: 7,
        text: "Verificați ca zăvorul capotei, balamalele, tija de susținere și plăcile de protecție să fie fixate în siguranță;",
      },
      {
        no: 8,
        text: "Verificați nivelurile și calitatea tuturor lichidelor (ulei motor, lichid de frână, ulei servodirecție, antigel, lichid de parbriz);",
      },
      { no: 9, text: "Verificați lipsa scurgerilor de ulei sau lichide în compartimentul motor;" },
      {
        no: 10,
        text: "★ Măsurați tensiunea statică a bateriei, care nu trebuie să fie mai mică de 12,6V. Reîncărcați dacă tensiunea este insuficientă; înlocuiți bateria dacă tensiunea este sub 11,6V;",
        note: "★ Nivel baterie de tracțiune: valoarea SOC trebuie să fie între 30%-70%. Valoarea SOC trebuie să fie ≥80% la livrarea vehiculului către client. Setați gestionarea nivelului bateriei la o rezervă forțată de putere de 30%. Dacă aceste cerințe nu sunt îndeplinite, reîncărcați bateria la timp.\n★ Notă: Fixați borna negativă a bateriei înainte de livrarea vehiculului către client.",
      },
      {
        no: 11,
        text: "Verificați cablajul și conductele din compartimentul frontal, starea și fixarea bateriei, precum și conectarea sigură a conectorilor componentelor de înaltă și joasă tensiune;",
      },
    ],
  },
  {
    title: "Interior",
    items: [
      {
        no: 12,
        text: "Verificați ca elementele de interior (bord, torpedou, cotieră centrală, suport pahare, oglindă parasolar, oglindă retrovizoare interioară etc.) să fie curate și intacte;",
      },
      {
        no: 13,
        text: "Verificați comenzile A/C (temperatură, viteză ventilator, A/C, dezaburire, mod aer), încălzirea oglinzii retrovizoare, încălzirea parbrizului față/spate, încălzirea scaunelor, funcția de parfumare, încălzirea volanului, deschiderea ușiței rezervorului, capotei, capacului portului de încărcare și portbagajului. Volanul: deteriorări de suprafață, zgârieturi;",
      },
      {
        no: 14,
        text: "Verificați dacă ștergătoarele, spălătorul de parbriz, luminile interioare și exterioare, indicatoarele bordului (lămpi) și claxonul funcționează normal;",
      },
      {
        no: 15,
        text: "Verificați dacă sistemul multimedia funcționează normal (inclusiv afișarea semnalului rețelei 4G/5G, afișarea semnalului de comunicație, poziționare GPS, interfața de gestionare a încărcării, recunoașterea vocală, interfața de parcare asistată inteligent, Bluetooth, port USB etc.);",
        note: "★ Notă: Pentru vehiculele setate în modul de transport, acesta trebuie schimbat în modul normal.",
      },
      { no: 16, text: "Test funcție de încărcare / Test funcție de descărcare;" },
      {
        no: 17,
        text: "Verificați dacă geamurile electrice, închiderea centralizată, oglinzile retrovizoare interioare/exterioare și trapa funcționează normal;",
      },
      {
        no: 18,
        text: "Verificați aspectul scaunelor, reglați scaunele (inclusiv tetierele) și confirmați funcționarea centurii de siguranță;",
      },
      {
        no: 19,
        text: "Verificați dacă portbagajul (lampa) este curat și intact, iar roata de rezervă, sculele de bord și triunghiul reflectorizant sunt prezente;",
      },
    ],
  },
  {
    title: "Suport inferior (șasiu)",
    items: [
      {
        no: 20,
        text: "★ Verificați și restrângeți cuplul șuruburilor celor patru roți (Cuplu de restrângere pentru șuruburi M12: 150 Nm; pentru șuruburi M14: 180 Nm);",
        measure: "torque",
      },
      { no: 21, text: "Verificați suportul inferior pentru scurgeri de ulei sau lichide;" },
      {
        no: 22,
        text: "Verificați componentele suportului inferior (suspensie, direcție, bare de conexiune, brațe de comandă, țeavă de eșapament etc.) pentru deteriorări sau rugină;",
      },
      {
        no: 23,
        text: "★ Restrângeți șuruburile și piulițele de pe șasiu și transmisie la cuplul specificat; verificați placa de bază a bateriei de tracțiune pentru urme, zgârieturi sau coroziune;",
      },
      {
        no: 24,
        text: "Verificați starea cablajului de sub caroserie și eventualele fisuri sau slăbiri ale cablajului de încărcare;",
      },
    ],
  },
  {
    title: "Performanța vehiculului",
    items: [
      {
        no: 25,
        text: "Porniți vehiculul și verificați stabilitatea, zgomotele anormale și vibrațiile (la ralanti) în timpul funcționării pur electrice și hibride; verificați funcția de convocare a cheii;",
        note: "★ Notă: La modelele PHEV, aduceți vehiculul în poziția P, selectați modul HEV și apăsați ferm pedala de accelerație timp de 3 secunde pentru a porni motorul.",
      },
      { no: 26, text: "Verificați dacă pedala de ambreiaj/frână și pedala de accelerație nu sunt blocate;" },
      {
        no: 27,
        text: "Verificați schimbarea treptelor de viteză (superioară, inferioară) și performanța direcției;",
      },
      {
        no: 28,
        text: "Verificați apariția zgomotelor anormale, a tragerii într-o parte sau a vibrațiilor în timpul mersului;",
      },
      { no: 29, text: "Verificați funcțiile auto start-stop și auto hold;" },
      {
        no: 30,
        text: "Folosiți un instrument de diagnosticare pentru a scana întregul vehicul, efectuați actualizări, înregistrați eventualele coduri de eroare, apoi ștergeți-le;",
      },
      { no: 31, text: "Spălați vehiculul și curățați habitaclul;" },
    ],
  },
];

export const PDI_ITEM_COUNT = PDI_SECTIONS.reduce((n, s) => n + s.items.length, 0);

/** The red notes printed at the end of the sheet. */
export const PDI_GENERAL_NOTES = [
  "La restrângerea șuruburilor de roată, dacă cheia dinamometrică se rotește mai mult de 45° din poziția inițială și vreun șurub încă nu a atins cuplul specificat, se consideră un eșec. Roata trebuie demontată, șuruburile de fixare a jantei și discului de frână inspectate și remediate, iar toate șuruburile roții înlocuite.",
  "Modelele hibride implică înaltă tensiune (PHEV și EV), astfel că trebuie purtat echipament de protecție izolant și folosite scule izolate în timpul inspecției, conform cerințelor. Nu conectați și nu deconectați cablajele de înaltă tensiune (portocalii) în timpul inspecției.",
  "Pentru modelele hibride (PHEV și EV), se recomandă ca valoarea SOC să fie ≥80% la livrarea către client, cu gestionarea nivelului bateriei setată la o rezervă forțată de putere de 30%.",
];

export const WHEELS = [
  { key: "fl", label: "Față stânga" },
  { key: "fr", label: "Față dreapta" },
  { key: "rl", label: "Spate stânga" },
  { key: "rr", label: "Spate dreapta" },
] as const;
export type WheelKey = (typeof WHEELS)[number]["key"];
export type MeasureKey = `tire_${WheelKey}` | `torque_${WheelKey}`;

export type PdiStatus = "draft" | "submitted" | "reopened";
export const PDI_STATUS_LABEL: Record<PdiStatus, string> = {
  draft: "Ciornă",
  submitted: "Finalizat",
  reopened: "Redeschis",
};

export type PdiDefect = { description: string; result: string };

/** Form state: every scalar is a string, empty when not filled in. */
export type PdiValues = {
  vin: string;
  model: string;
  production_date: string;
  mileage: string;
  inspection_date: string;
  inspection_types: PdiTypeKey[];
  /** Item number → result; an item that is not marked has no key. */
  results: Record<string, PdiResult>;
  measurements: Partial<Record<MeasureKey, string>>;
  defects: PdiDefect[];
  receipt_inspector: string;
  receipt_date: string;
  delivery_inspector: string;
  delivery_date: string;
};

export const emptyPdi = (): PdiValues => ({
  vin: "",
  model: "",
  production_date: "",
  mileage: "",
  inspection_date: "",
  inspection_types: [],
  results: {},
  measurements: {},
  defects: [],
  receipt_inspector: "",
  receipt_date: "",
  delivery_inspector: "",
  delivery_date: "",
});

/** 17 characters, without I, O and Q. */
export const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;
export const normalizeVin = (v: string) => v.toUpperCase().replace(/\s+/g, "");

const line = (max: number) =>
  z
    .string()
    .max(max)
    .transform((s) => s.replace(/\s+/g, " ").trim());
const date = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/);
const measure = z
  .string()
  .trim()
  .regex(/^(\d{1,3}([.,]\d{1,2})?)?$/);
const MEASURE_KEYS = WHEELS.flatMap((w) => [`tire_${w.key}`, `torque_${w.key}`]) as MeasureKey[];
const ITEM_NUMBERS = PDI_SECTIONS.flatMap((s) => s.items.map((i) => String(i.no)));

const schema = z.object({
  vin: z.string().max(40).transform(normalizeVin),
  model: line(80),
  production_date: date,
  mileage: z
    .string()
    .trim()
    .regex(/^\d{0,7}$/),
  inspection_date: date,
  inspection_types: z.array(z.enum(PDI_TYPES.map((t) => t.key))).max(PDI_TYPES.length),
  results: z.record(z.string(), z.enum(["pass", "fail"])),
  measurements: z.record(z.string(), measure),
  defects: z.array(z.object({ description: line(500), result: line(500) })).max(20),
  receipt_inspector: line(80),
  receipt_date: date,
  delivery_inspector: line(80),
  delivery_date: date,
});

/** Validates the shape coming from the browser and drops anything the sheet does not have. */
export function parsePdi(input: unknown): PdiValues | null {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return null;
  const v = parsed.data;
  return {
    ...v,
    inspection_types: PDI_TYPES.map((t) => t.key).filter((k) => v.inspection_types.includes(k)),
    results: Object.fromEntries(ITEM_NUMBERS.filter((n) => v.results[n]).map((n) => [n, v.results[n]])),
    measurements: Object.fromEntries(
      MEASURE_KEYS.filter((k) => v.measurements[k]).map((k) => [k, v.measurements[k].replace(",", ".")]),
    ),
    defects: v.defects.filter((d) => d.description || d.result),
  };
}

export type PdiFieldName = "vin" | "model" | "inspection_date" | "inspection_types";

/** The VIN is needed even for a draft: it is what identifies the sheet. */
export function validatePdi(v: PdiValues, submit: boolean): Partial<Record<PdiFieldName, string>> {
  const errors: Partial<Record<PdiFieldName, string>> = {};
  if (!VIN_PATTERN.test(v.vin)) errors.vin = "VIN-ul are 17 caractere (litere și cifre, fără I, O, Q).";
  if (submit) {
    if (!v.model) errors.model = "Completează modelul.";
    if (!v.inspection_date) errors.inspection_date = "Completează data inspecției.";
    if (v.inspection_types.length === 0) errors.inspection_types = "Alege tipul inspecției.";
  }
  return errors;
}

export function pdiToRow(v: PdiValues) {
  return {
    vin: v.vin,
    model: v.model || null,
    production_date: v.production_date || null,
    mileage: v.mileage ? Number(v.mileage) : null,
    inspection_date: v.inspection_date || null,
    inspection_types: v.inspection_types,
    results: v.results,
    measurements: v.measurements,
    defects: v.defects,
    receipt_inspector: v.receipt_inspector || null,
    receipt_date: v.receipt_date || null,
    delivery_inspector: v.delivery_inspector || null,
    delivery_date: v.delivery_date || null,
  };
}

export type PdiRow = { [K in keyof ReturnType<typeof pdiToRow>]: ReturnType<typeof pdiToRow>[K] };

export const PDI_COLUMNS =
  "vin, model, production_date, mileage, inspection_date, inspection_types, results, measurements, defects, receipt_inspector, receipt_date, delivery_inspector, delivery_date";

export function rowToPdi(r: PdiRow): PdiValues {
  return {
    vin: r.vin,
    model: r.model ?? "",
    production_date: r.production_date ?? "",
    mileage: r.mileage == null ? "" : String(r.mileage),
    inspection_date: r.inspection_date ?? "",
    inspection_types: r.inspection_types ?? [],
    results: r.results ?? {},
    measurements: r.measurements ?? {},
    defects: r.defects ?? [],
    receipt_inspector: r.receipt_inspector ?? "",
    receipt_date: r.receipt_date ?? "",
    delivery_inspector: r.delivery_inspector ?? "",
    delivery_date: r.delivery_date ?? "",
  };
}

/** "2026-12-11" → "11.12.2026" */
export const formatDay = (day: string | null | undefined) => (day ? day.split("-").reverse().join(".") : "");
