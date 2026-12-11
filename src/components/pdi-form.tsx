"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  PDI_GENERAL_NOTES,
  PDI_ITEM_COUNT,
  PDI_SECTIONS,
  PDI_TYPES,
  WHEELS,
  normalizeVin,
  type MeasureKey,
  type PdiFieldName,
  type PdiItem,
  type PdiResult,
  type PdiStatus,
  type PdiTypeKey,
  type PdiValues,
} from "@/lib/pdi";
import { deletePdiDraft, savePdi } from "@/app/(app)/pdi/actions";

const MEASURE = {
  tires: { prefix: "tire", title: "Presiune anvelope", unit: "bar", placeholder: "2.5" },
  torque: { prefix: "torque", title: "Cuplu șuruburi roți", unit: "N·m", placeholder: "150" },
} as const;

export function PdiForm({
  id,
  status,
  dealerName,
  initial,
  editable,
}: {
  id: string | null;
  status: PdiStatus;
  dealerName: string;
  initial: PdiValues;
  editable: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<PdiFieldName, string>>>({});
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<"save" | "submit" | "delete" | null>(null);

  const set = <K extends keyof PdiValues>(key: K, value: PdiValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const marked = Object.keys(values.results).length;
  const failed = Object.values(values.results).filter((r) => r === "fail").length;

  function setResult(no: number, result: PdiResult) {
    setValues((v) => {
      const results = { ...v.results };
      // Clicking the chosen answer again clears it.
      if (results[no] === result) delete results[no];
      else results[no] = result;
      return { ...v, results };
    });
  }

  function markRestPassed() {
    setValues((v) => {
      const results = { ...v.results };
      for (const s of PDI_SECTIONS) for (const i of s.items) results[i.no] ??= "pass";
      return { ...v, results };
    });
  }

  function run(submit: boolean) {
    if (
      submit &&
      marked < PDI_ITEM_COUNT &&
      !window.confirm(`${PDI_ITEM_COUNT - marked} puncte nu sunt marcate. Finalizezi fișa așa?`)
    ) {
      return;
    }
    setMode(submit ? "submit" : "save");
    setMessage(null);
    startTransition(async () => {
      const res = await savePdi(id, values, submit);
      if (res.ok) {
        setErrors({});
        if (id === null) router.replace(`/pdi/${res.id}`);
        else if (submit) router.refresh();
        else setMessage({ kind: "ok", text: "Fișa a fost salvată." });
      } else {
        setErrors(res.fieldErrors ?? {});
        setMessage({ kind: "error", text: res.error });
      }
    });
  }

  function remove() {
    if (!id || !window.confirm("Ștergi definitiv această ciornă?")) return;
    setMode("delete");
    startTransition(() => deletePdiDraft(id));
  }

  const input = (name: PdiFieldName | "production_date" | "mileage", props: React.ComponentProps<"input">) => (
    <input
      id={`pdi-${name}`}
      className={`input ${errors[name as PdiFieldName] ? "input-error" : ""}`}
      aria-invalid={Boolean(errors[name as PdiFieldName])}
      {...props}
    />
  );
  const fieldError = (name: PdiFieldName) =>
    errors[name] && <p className="mt-1 text-xs text-danger">{errors[name]}</p>;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(true);
      }}
      noValidate
    >
      <fieldset disabled={!editable || pending} className="min-w-0 space-y-4">
        <section className="card">
          <h2 className="card-title">Vehicul</h2>
          <div className="grid gap-x-6 gap-y-4 px-6 py-5 sm:grid-cols-2 lg:grid-cols-3">
            <Labeled label="Dealer">
              <input className="input" value={dealerName} disabled readOnly />
            </Labeled>
            <Labeled label="Model" htmlFor="pdi-model" required>
              {input("model", {
                value: values.model,
                maxLength: 80,
                placeholder: "ex. LEPAS L8",
                onChange: (e) => set("model", e.target.value),
              })}
              {fieldError("model")}
            </Labeled>
            <Labeled label="VIN" htmlFor="pdi-vin" required>
              {input("vin", {
                value: values.vin,
                maxLength: 17,
                autoCapitalize: "characters",
                spellCheck: false,
                className: `input font-mono ${errors.vin ? "input-error" : ""}`,
                onChange: (e) => set("vin", normalizeVin(e.target.value)),
              })}
              {fieldError("vin") || <p className="mt-1 text-xs text-gray-500">{values.vin.length}/17 caractere</p>}
            </Labeled>
            <Labeled label="Data producției" htmlFor="pdi-production_date">
              {input("production_date", {
                type: "date",
                value: values.production_date,
                onChange: (e) => set("production_date", e.target.value),
              })}
            </Labeled>
            <Labeled label="Kilometraj" htmlFor="pdi-mileage">
              {input("mileage", {
                inputMode: "numeric",
                value: values.mileage,
                maxLength: 7,
                placeholder: "km",
                onChange: (e) => set("mileage", e.target.value.replace(/\D/g, "")),
              })}
            </Labeled>
            <Labeled label="Data inspecției" htmlFor="pdi-inspection_date" required>
              {input("inspection_date", {
                type: "date",
                value: values.inspection_date,
                onChange: (e) => set("inspection_date", e.target.value),
              })}
              {fieldError("inspection_date")}
            </Labeled>
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="mb-1.5 text-sm font-medium">
                <span className="mr-1 text-danger">*</span>Tip inspecție
              </p>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {PDI_TYPES.map((t) => (
                  <label key={t.key} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-navy"
                      checked={values.inspection_types.includes(t.key)}
                      onChange={(e) =>
                        set(
                          "inspection_types",
                          e.target.checked
                            ? [...values.inspection_types, t.key]
                            : values.inspection_types.filter((k: PdiTypeKey) => k !== t.key),
                        )
                      }
                    />
                    {t.label}
                  </label>
                ))}
              </div>
              {fieldError("inspection_types")}
            </div>
          </div>
        </section>

        <div className="card flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 text-sm">
          <span>
            Marcați rezultatul fiecărui punct: <b>✓ Trecut</b> sau <b>× Respins</b>.
          </span>
          <span className="text-gray-600">
            {marked}/{PDI_ITEM_COUNT} marcate{failed > 0 ? ` · ${failed} respinse` : ""}
          </span>
          {editable && marked < PDI_ITEM_COUNT && (
            <button type="button" onClick={markRestPassed} className="btn ml-auto">
              Marchează restul ca Trecut
            </button>
          )}
        </div>

        {PDI_SECTIONS.map((section) => (
          <section key={section.title} className="card">
            <h2 className="card-title">{section.title}</h2>
            <ul className="divide-y divide-line">
              {section.items.map((item) => (
                <li key={item.no} className="flex flex-wrap items-start gap-x-6 gap-y-3 px-6 py-4">
                  <div className="min-w-0 flex-1 basis-80 text-sm">
                    <p>
                      <span className="mr-1.5 font-medium text-gray-500">({item.no})</span>
                      {item.text}
                    </p>
                    {item.measure && <Measures item={item} values={values} setValues={setValues} />}
                    {item.note && <p className="mt-2 whitespace-pre-line text-xs text-gray-500">{item.note}</p>}
                  </div>
                  <ResultToggle no={item.no} value={values.results[item.no]} onChange={setResult} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="card">
          <h2 className="card-title">Statistica problemelor de calitate</h2>
          <div className="space-y-4 px-6 py-5">
            {values.defects.length === 0 && <p className="text-sm text-gray-500">Nicio problemă înregistrată.</p>}
            {values.defects.map((d, i) => (
              <div key={i} className="grid gap-3 sm:grid-cols-[1.5rem_1fr_1fr_auto]">
                <span className="py-1.5 text-sm font-medium text-gray-500">{i + 1}.</span>
                {(["description", "result"] as const).map((k) => (
                  <textarea
                    key={k}
                    rows={2}
                    maxLength={500}
                    className="input"
                    aria-label={k === "description" ? "Descrierea defecțiunii" : "Proces și rezultat"}
                    placeholder={k === "description" ? "Descrierea defecțiunii" : "Proces și rezultat"}
                    value={d[k]}
                    onChange={(e) =>
                      set(
                        "defects",
                        values.defects.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)),
                      )
                    }
                  />
                ))}
                {editable && (
                  <button
                    type="button"
                    className="btn btn-danger self-start"
                    onClick={() => set("defects", values.defects.filter((_, j) => j !== i))}
                  >
                    Șterge
                  </button>
                )}
              </div>
            ))}
            {editable && values.defects.length < 20 && (
              <button
                type="button"
                className="btn"
                onClick={() => set("defects", [...values.defects, { description: "", result: "" }])}
              >
                + Adaugă problemă
              </button>
            )}
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Confirmare specialist PDI</h2>
          <div className="grid gap-6 px-6 py-5 md:grid-cols-2">
            {(
              [
                ["receipt", "La recepție", "Inspecție de recepție finalizată"],
                ["delivery", "La livrare", "Inspecție de livrare finalizată"],
              ] as const
            ).map(([key, title, hint]) => (
              <div key={key} className="space-y-3">
                <div>
                  <h3 className="text-sm font-bold">{title}</h3>
                  <p className="text-xs text-gray-500">
                    Instalarea, reglarea și funcționarea corectă a articolelor de mai sus au fost verificate. {hint}.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
                  <Labeled label="Specialist PDI" htmlFor={`pdi-${key}-name`}>
                    <input
                      id={`pdi-${key}-name`}
                      className="input"
                      maxLength={80}
                      placeholder="Nume și prenume"
                      value={values[`${key}_inspector`]}
                      onChange={(e) => set(`${key}_inspector`, e.target.value)}
                    />
                  </Labeled>
                  <Labeled label="Data" htmlFor={`pdi-${key}-date`}>
                    <input
                      id={`pdi-${key}-date`}
                      type="date"
                      className="input"
                      value={values[`${key}_date`]}
                      onChange={(e) => set(`${key}_date`, e.target.value)}
                    />
                  </Labeled>
                </div>
              </div>
            ))}
          </div>
        </section>
      </fieldset>

      <section className="card space-y-2 px-6 py-5 text-xs text-gray-600">
        <p className="font-bold text-danger">Note</p>
        <ol className="list-decimal space-y-1.5 pl-4 text-danger">
          {PDI_GENERAL_NOTES.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ol>
        <p>
          Unele articole enumerate în această „Fișă PDI” pot să nu fie prezente pe modelul specific pe care îl
          inspectați. Vă rugăm să efectuați inspecția în funcție de modelul real al vehiculului. Formularul trebuie
          păstrat 3 ani.
        </p>
      </section>

      {editable && (
        <div className="card sticky bottom-0 flex flex-wrap items-center gap-3 px-5 py-3">
          <button type="button" disabled={pending} onClick={() => run(false)} className="btn">
            {pending && mode === "save" ? "Se salvează…" : status === "draft" ? "Salvează ciorna" : "Salvează"}
          </button>
          <button disabled={pending} className="btn btn-primary">
            {pending && mode === "submit" ? "Se finalizează…" : "Finalizează fișa"}
          </button>
          {message && (
            <p role="status" className={`text-sm ${message.kind === "ok" ? "text-green-700" : "text-danger"}`}>
              {message.text}
            </p>
          )}
          {id && status === "draft" && (
            <button type="button" disabled={pending} onClick={remove} className="btn btn-danger ml-auto">
              {pending && mode === "delete" ? "Se șterge…" : "Șterge ciorna"}
            </button>
          )}
        </div>
      )}
    </form>
  );
}

function Labeled({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium">
        {required && <span className="mr-1 text-danger">*</span>}
        {label}
      </label>
      {children}
    </div>
  );
}

function ResultToggle({
  no,
  value,
  onChange,
}: {
  no: number;
  value: PdiResult | undefined;
  onChange: (no: number, result: PdiResult) => void;
}) {
  const option = (result: PdiResult, label: string, on: string) => (
    <button
      type="button"
      aria-pressed={value === result}
      aria-label={`Punctul ${no}: ${label}`}
      onClick={() => onChange(no, result)}
      className={`px-3 py-1.5 text-sm font-medium transition first:rounded-l-md last:rounded-r-md disabled:cursor-not-allowed ${
        value === result ? on : "bg-white text-gray-600 enabled:hover:bg-gray-50"
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="flex shrink-0 divide-x divide-mist rounded-md border border-mist">
      {option("pass", "✓ Trecut", "bg-green/15 text-[#00684f]")}
      {option("fail", "× Respins", "bg-red-50 text-red-700")}
    </div>
  );
}

function Measures({
  item,
  values,
  setValues,
}: {
  item: PdiItem;
  values: PdiValues;
  setValues: React.Dispatch<React.SetStateAction<PdiValues>>;
}) {
  const m = MEASURE[item.measure!];
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-xs font-medium text-gray-600">
        {m.title} ({m.unit})
      </p>
      <div className="grid max-w-md grid-cols-2 gap-x-4 gap-y-2">
        {WHEELS.map((w) => {
          const key = `${m.prefix}_${w.key}` as MeasureKey;
          return (
            <label key={key} className="flex items-center gap-2 text-xs text-gray-600">
              <span className="w-24 shrink-0">{w.label}</span>
              <input
                className="input"
                inputMode="decimal"
                maxLength={6}
                placeholder={m.placeholder}
                value={values.measurements[key] ?? ""}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^\d.,]/g, "");
                  setValues((v) => ({ ...v, measurements: { ...v.measurements, [key]: value } }));
                }}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}
