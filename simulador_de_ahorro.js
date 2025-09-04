import React, { useMemo, useState } from "react";

// Simulador de ahorro para paquete: Drive + Reactor + Guardamotor
// Autor: ChatGPT x Roberto
// Notas:
// - Usa Tailwind para estilos.
// - Incluye presets por tipo de aplicación.
// - Cálculos en MXN/USD indiferente: usa la misma moneda en todos los campos.
// - Descarga CSV con los resultados.

export default function SimuladorAhorroDRG() {
  const [inputs, setInputs] = useState({
    motores: 4,
    hpPorMotor: 20, // HP
    factorCarga: 70, // %
    horasAnuales: 6000, // h/año
    tarifaKWh: 2.8, // $/kWh (puede ser MXN)

    ahorroEnergeticoPct: 30, // % típico con VFD en bombas/ventiladores
    horasParoEvitadas: 40, // h/año
    costoHoraParo: 25000, // $/h

    gastoMantenimientoAnual: 300000, // $/año
    reduccionMantenimientoPct: 30, // %

    costoPaquetePorMotor: 120000, // $ por motor (Drive + Reactor + Guardamotor)
    vidaProyecto: 5, // años (para métricas a 5 años)
  });

  const [moneda, setMoneda] = useState("$");

  const update = (key, value) => {
    setInputs((s) => ({ ...s, [key]: value }));
  };

  const hpToKW = (hp) => hp * 0.746;

  const resultado = useMemo(() => {
    const motores = Number(inputs.motores) || 0;
    const hpPorMotor = Number(inputs.hpPorMotor) || 0;
    const factorCarga = (Number(inputs.factorCarga) || 0) / 100; // 0-1
    const horasAnuales = Number(inputs.horasAnuales) || 0;
    const tarifaKWh = Number(inputs.tarifaKWh) || 0;

    const ahorroEnergeticoPct = (Number(inputs.ahorroEnergeticoPct) || 0) / 100;
    const horasParoEvitadas = Number(inputs.horasParoEvitadas) || 0;
    const costoHoraParo = Number(inputs.costoHoraParo) || 0;

    const gastoMantenimientoAnual = Number(inputs.gastoMantenimientoAnual) || 0;
    const reduccionMantenimientoPct = (Number(inputs.reduccionMantenimientoPct) || 0) / 100;

    const costoPaquetePorMotor = Number(inputs.costoPaquetePorMotor) || 0;
    const vidaProyecto = Number(inputs.vidaProyecto) || 1;

    const kW = hpToKW(hpPorMotor);
    const consumoKWhAnual = motores * kW * factorCarga * horasAnuales;
    const costoEnergiaActual = consumoKWhAnual * tarifaKWh;

    // Ahorros
    const ahorroEnergia = costoEnergiaActual * ahorroEnergeticoPct;
    const ahorroParos = horasParoEvitadas * costoHoraParo;
    const ahorroMantenimiento = gastoMantenimientoAnual * reduccionMantenimientoPct;

    const ahorroAnualTotal = ahorroEnergia + ahorroParos + ahorroMantenimiento;

    const inversion = motores * costoPaquetePorMotor;
    const paybackAnios = ahorroAnualTotal > 0 ? inversion / ahorroAnualTotal : Infinity;
    const roiAnual = inversion > 0 ? (ahorroAnualTotal / inversion) * 100 : 0;

    // Horizonte de proyecto
    const ahorro5Anios = ahorroAnualTotal * vidaProyecto;

    return {
      kW,
      consumoKWhAnual,
      costoEnergiaActual,
      ahorroEnergia,
      ahorroParos,
      ahorroMantenimiento,
      ahorroAnualTotal,
      inversion,
      paybackAnios,
      roiAnual,
      ahorro5Anios,
    };
  }, [inputs]);

  const number = (n, decimals = 0) => {
    if (!isFinite(n)) return "-";
    return n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };

  const preset = (tipo) => {
    // Ajusta supuestos típicos por aplicación
    if (tipo === "bombas") {
      setInputs((s) => ({
        ...s,
        ahorroEnergeticoPct: 30,
        factorCarga: 65,
        horasParoEvitadas: 50,
        reduccionMantenimientoPct: 35,
      }));
    } else if (tipo === "transportadores") {
      setInputs((s) => ({
        ...s,
        ahorroEnergeticoPct: 15,
        factorCarga: 70,
        horasParoEvitadas: 30,
        reduccionMantenimientoPct: 25,
      }));
    } else if (tipo === "cargaFija") {
      setInputs((s) => ({
        ...s,
        ahorroEnergeticoPct: 10,
        factorCarga: 80,
        horasParoEvitadas: 20,
        reduccionMantenimientoPct: 20,
      }));
    }
  };

  const descargarCSV = () => {
    const rows = [
      ["Campo", "Valor"],
      ["Motores", inputs.motores],
      ["HP por motor", inputs.hpPorMotor],
      ["kW por motor", resultado.kW],
      ["Factor de carga (%)", inputs.factorCarga],
      ["Horas anuales", inputs.horasAnuales],
      ["Tarifa $/kWh", inputs.tarifaKWh],
      ["Consumo kWh/año", Math.round(resultado.consumoKWhAnual)],
      ["Costo energía actual", resultado.costoEnergiaActual],
      ["Ahorro energético (%)", inputs.ahorroEnergeticoPct],
      ["Ahorro energético $/año", resultado.ahorroEnergia],
      ["Horas de paro evitadas/año", inputs.horasParoEvitadas],
      ["Costo por hora de paro", inputs.costoHoraParo],
      ["Ahorro por paros $/año", resultado.ahorroParos],
      ["Gasto mantenimiento actual $/año", inputs.gastoMantenimientoAnual],
      ["Reducción mantenimiento (%)", inputs.reduccionMantenimientoPct],
      ["Ahorro mantenimiento $/año", resultado.ahorroMantenimiento],
      ["Ahorro anual total", resultado.ahorroAnualTotal],
      ["Inversión total", resultado.inversion],
      ["Payback (años)", resultado.paybackAnios],
      ["ROI anual (%)", resultado.roiAnual],
      ["Ahorro en " + inputs.vidaProyecto + " años", resultado.ahorro5Anios],
    ];

    const csv = rows
      .map((r) => r.map((c) => (typeof c === "number" ? c : `"${String(c).replaceAll('"', '""')}"`)).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "simulador_ahorro_DRG.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 text-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Simulador de Ahorro — Drive + Reactor + Guardamotor</h1>
            <p className="text-sm md:text-base text-gray-600">Convierte dolores de manufactura en dinero ahorrado. Ajusta los supuestos y muestra el impacto en energía, paros y mantenimiento.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => preset("bombas")} className="px-3 py-2 rounded-2xl bg-white shadow hover:shadow-md">Preset Bombas/Ventiladores</button>
            <button onClick={() => preset("transportadores")} className="px-3 py-2 rounded-2xl bg-white shadow hover:shadow-md">Preset Transportadores</button>
            <button onClick={() => preset("cargaFija")} className="px-3 py-2 rounded-2xl bg-white shadow hover:shadow-md">Preset Carga Fija</button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Panel de entradas */}
          <section className="bg-white rounded-2xl shadow p-4 md:p-6">
            <h2 className="text-lg font-semibold mb-3">Entradas</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Motores (cantidad)">
                <input type="number" className="w-full input" value={inputs.motores} onChange={(e) => update("motores", Number(e.target.value))} />
              </Field>

              <Field label="HP por motor">
                <input type="number" className="w-full input" value={inputs.hpPorMotor} onChange={(e) => update("hpPorMotor", Number(e.target.value))} />
                <p className="text-xs text-gray-500">= {number(hpToKW(inputs.hpPorMotor), 2)} kW por motor</p>
              </Field>

              <Field label="Factor de carga (%)">
                <input type="number" className="w-full input" value={inputs.factorCarga} onChange={(e) => update("factorCarga", Number(e.target.value))} />
              </Field>

              <Field label="Horas de operación al año">
                <input type="number" className="w-full input" value={inputs.horasAnuales} onChange={(e) => update("horasAnuales", Number(e.target.value))} />
              </Field>

              <Field label={`Tarifa eléctrica (${moneda}/kWh)`}>
                <div className="flex gap-2">
                  <input type="number" className="w-full input" value={inputs.tarifaKWh} onChange={(e) => update("tarifaKWh", Number(e.target.value))} />
                  <select className="input" value={moneda} onChange={(e) => setMoneda(e.target.value)}>
                    <option value="$">$</option>
                    <option value="MXN">MXN</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </Field>

              <Field label="Ahorro energético por Drive (%)">
                <input type="range" min={0} max={60} step={1} value={inputs.ahorroEnergeticoPct} onChange={(e) => update("ahorroEnergeticoPct", Number(e.target.value))} />
                <div className="text-xs text-gray-500">{inputs.ahorroEnergeticoPct}%</div>
              </Field>

              <Field label="Horas de paro evitadas/año (por paquete)">
                <input type="number" className="w-full input" value={inputs.horasParoEvitadas} onChange={(e) => update("horasParoEvitadas", Number(e.target.value))} />
              </Field>

              <Field label={`Costo por hora de paro (${moneda}/h)`}>
                <input type="number" className="w-full input" value={inputs.costoHoraParo} onChange={(e) => update("costoHoraParo", Number(e.target.value))} />
              </Field>

              <Field label={`Gasto mantenimiento actual (${moneda}/año)`}>
                <input type="number" className="w-full input" value={inputs.gastoMantenimientoAnual} onChange={(e) => update("gastoMantenimientoAnual", Number(e.target.value))} />
              </Field>

              <Field label="Reducción de mantenimiento (%)">
                <input type="range" min={0} max={80} step={1} value={inputs.reduccionMantenimientoPct} onChange={(e) => update("reduccionMantenimientoPct", Number(e.target.value))} />
                <div className="text-xs text-gray-500">{inputs.reduccionMantenimientoPct}%</div>
              </Field>

              <Field label={`Costo del paquete por motor (${moneda})`}>
                <input type="number" className="w-full input" value={inputs.costoPaquetePorMotor} onChange={(e) => update("costoPaquetePorMotor", Number(e.target.value))} />
              </Field>

              <Field label="Horizonte de proyecto (años)">
                <input type="number" className="w-full input" value={inputs.vidaProyecto} onChange={(e) => update("vidaProyecto", Number(e.target.value))} />
              </Field>
            </div>
          </section>

          {/* Panel de resultados */}
          <section className="bg-white rounded-2xl shadow p-4 md:p-6">
            <h2 className="text-lg font-semibold mb-3">Resultados</h2>
            <div className="space-y-3">
              <KPI label="Consumo actual (kWh/año)" value={number(resultado.consumoKWhAnual, 0)} />
              <KPI label={`Costo de energía actual (${moneda}/año)`} value={`${moneda} ${number(resultado.costoEnergiaActual, 0)}`} />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card title="Ahorro energético (anual)">
                  <p className="text-2xl font-bold">{moneda} {number(resultado.ahorroEnergia, 0)}</p>
                  <p className="text-sm text-gray-500">Con {inputs.ahorroEnergeticoPct}% por Drive</p>
                </Card>
                <Card title="Ahorro por paros evitados (anual)">
                  <p className="text-2xl font-bold">{moneda} {number(resultado.ahorroParos, 0)}</p>
                  <p className="text-sm text-gray-500">{inputs.horasParoEvitadas} h/año evitadas</p>
                </Card>
                <Card title="Ahorro en mantenimiento (anual)">
                  <p className="text-2xl font-bold">{moneda} {number(resultado.ahorroMantenimiento, 0)}</p>
                  <p className="text-sm text-gray-500">Reducción {inputs.reduccionMantenimientoPct}%</p>
                </Card>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card title="Ahorro total anual">
                  <p className="text-3xl font-extrabold">{moneda} {number(resultado.ahorroAnualTotal, 0)}</p>
                </Card>
                <Card title="Inversión total (paquete)">
                  <p className="text-2xl font-bold">{moneda} {number(resultado.inversion, 0)}</p>
                </Card>
                <Card title="Payback estimado">
                  <p className="text-2xl font-bold">{!isFinite(resultado.paybackAnios) ? "-" : `${number(resultado.paybackAnios, 2)} años`}</p>
                  <p className="text-sm text-gray-500">ROI anual {number(resultado.roiAnual, 0)}%</p>
                </Card>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 border">
                <p className="text-sm text-gray-600">Ahorro acumulado en {inputs.vidaProyecto} años: <span className="font-semibold">{moneda} {number(resultado.ahorro5Anios, 0)}</span></p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button onClick={descargarCSV} className="px-4 py-2 rounded-2xl bg-black text-white shadow hover:opacity-90">Descargar CSV</button>
                <button onClick={() => window.print()} className="px-4 py-2 rounded-2xl bg-white border shadow hover:shadow-md">Imprimir/Guardar PDF</button>
              </div>
            </div>
          </section>
        </div>

        {/* Explicación */}
        <section className="mt-6 bg-white rounded-2xl shadow p-4 md:p-6">
          <h3 className="text-lg font-semibold mb-2">Supuestos y guía rápida</h3>
          <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
            <li><b>HP → kW</b>: 1 HP = 0.746 kW.</li>
            <li><b>Consumo anual</b> = Motores × kW × Factor de carga × Horas/año.</li>
            <li><b>Ahorro energético</b> se calcula como % sobre el costo actual de energía.</li>
            <li><b>Paros evitados</b>: usa datos históricos (OEE/CMMS) para horas y costo por hora.</li>
            <li><b>Reducción de mantenimiento</b> por mejor protección (reactor + guardamotor) y menos estrés térmico/eléctrico.</li>
            <li><b>Payback</b> = Inversión / Ahorro anual total. <b>ROI anual</b> = Ahorro anual / Inversión.</li>
          </ul>
        </section>

        <footer className="py-6 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} — Simulador DRG. Hecho para acelerar decisiones con datos.
        </footer>
      </div>

      <style jsx global>{`
        .input { @apply px-3 py-2 rounded-xl border bg-white shadow-sm w-full; }
      `}</style>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <div className="text-sm font-medium mb-1">{label}</div>
      {children}
    </label>
  );
}

function KPI({ label, value }) {
  return (
    <div className="flex items-center justify-between bg-gray-50 rounded-xl p-3 border">
      <span className="text-sm text-gray-600">{label}</span>
      <span className="text-base font-semibold">{value}</span>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="rounded-2xl border shadow-sm p-4">
      <div className="text-sm text-gray-600 mb-1">{title}</div>
      {children}
    </div>
  );
}
