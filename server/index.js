import express from 'express';
import cors from 'cors';

export const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '32kb' }));

const number = (value, label) => {
  if (value === '' || value === null || value === undefined) throw new Error(`${label} is required.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a valid finite number.`);
  return parsed;
};
const nonnegative = (value, label) => {
  const parsed = number(value, label);
  if (parsed < 0) throw new Error(`${label} cannot be negative.`);
  return parsed;
};
const unit = (data) => (typeof data.unit === 'string' && data.unit.trim() ? data.unit.trim() : 'kg/h');
const closeToZero = (value, scale = 1) => Math.abs(value) <= 1e-9 * Math.max(1, scale);

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'BalanceLab API' }));
app.post('/api/solve', (req, res) => {
  try {
    const { type, data = {} } = req.body ?? {};
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Calculation data must be an object.');
    let result;
    const u = unit(data);

    if (type === 'overall' || type === 'component') {
      const isComponent = type === 'component';
      const inlet = nonnegative(isComponent ? data.inlet : data.input, isComponent ? 'Component inlet' : 'Total input');
      const outlet = nonnegative(isComponent ? data.outlet : data.output, isComponent ? 'Component outlet' : 'Total output');
      const generation = nonnegative(data.generation ?? 0, 'Generation');
      const consumption = nonnegative(data.consumption ?? 0, 'Consumption');
      const accumulation = inlet - outlet + generation - consumption;
      const scale = inlet + outlet + generation + consumption;
      result = {
        title: isComponent ? 'Component material balance' : 'Overall material balance',
        values: [{ label: isComponent ? 'Component accumulation' : 'Total accumulation', value: accumulation, unit: u }],
        steps: [
          `${isComponent ? 'Component' : 'Overall'} balance: Accumulation = In − Out + Generation − Consumption`,
          `= ${inlet} − ${outlet} + ${generation} − ${consumption}`,
          `= ${accumulation} ${u}`
        ],
        note: closeToZero(accumulation, scale) ? 'The calculated accumulation is approximately zero; the balance is consistent with steady state.' : 'A non-zero accumulation is indicated. Confirm that the system boundary and sign convention are correct.'
      };
    } else if (type === 'mixer') {
      const f1 = nonnegative(data.flow1, 'Stream 1 flow rate');
      const f2 = nonnegative(data.flow2, 'Stream 2 flow rate');
      const x1 = number(data.fraction1, 'Stream 1 component fraction');
      const x2 = number(data.fraction2, 'Stream 2 component fraction');
      if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) throw new Error('Component fractions must be between 0 and 1.');
      const total = f1 + f2;
      if (total <= 0) throw new Error('At least one inlet flow rate must be greater than zero.');
      const componentFlow1 = f1 * x1;
      const componentFlow2 = f2 * x2;
      const componentFlow = componentFlow1 + componentFlow2;
      const fraction = componentFlow / total;
      const name = typeof data.component === 'string' && data.component.trim() ? data.component.trim() : 'A';
      result = {
        title: 'Two-stream mixer',
        values: [
          { label: 'Outlet flow rate', value: total, unit: u },
          { label: `Outlet ${name} component flow`, value: componentFlow, unit: u },
          { label: `Outlet ${name} fraction`, value: fraction, unit: 'fraction' },
          { label: `Outlet ${name} percentage`, value: fraction * 100, unit: '%' }
        ],
        steps: [
          `Total balance: F₃ = F₁ + F₂ = ${f1} + ${f2} = ${total} ${u}`,
          `Component flow from stream 1 = F₁x₁ = ${f1} × ${x1} = ${componentFlow1} ${u}`,
          `Component flow from stream 2 = F₂x₂ = ${f2} × ${x2} = ${componentFlow2} ${u}`,
          `Component balance: F₃x₃ = F₁x₁ + F₂x₂`,
          `x₃ = (${componentFlow1} + ${componentFlow2}) / ${total} = ${fraction}`
        ],
        note: 'Assumes no reaction, accumulation or material loss. The fractions refer to the same component in both inlet streams.'
      };
    } else if (type === 'splitter') {
      const feed = nonnegative(data.feed, 'Feed flow rate');
      const ratio = number(data.ratio, 'Outlet 1 split fraction');
      if (ratio < 0 || ratio > 1) throw new Error('Split fraction must be between 0 and 1.');
      const outlet1 = feed * ratio;
      const outlet2 = feed - outlet1;
      result = {
        title: 'Stream splitter',
        values: [
          { label: 'Outlet 1 flow', value: outlet1, unit: u },
          { label: 'Outlet 2 flow', value: outlet2, unit: u },
          { label: 'Total outlet flow', value: outlet1 + outlet2, unit: u }
        ],
        steps: [
          `Overall balance: Feed = Outlet 1 + Outlet 2`,
          `Outlet 1 = Feed × split fraction = ${feed} × ${ratio} = ${outlet1} ${u}`,
          `Outlet 2 = Feed − Outlet 1 = ${feed} − ${outlet1} = ${outlet2} ${u}`,
          `Check: ${outlet1} + ${outlet2} = ${outlet1 + outlet2} ${u}`
        ],
        note: 'Assumes a non-reactive splitter with no accumulation or losses. Both outlets have the same composition as the feed.'
      };
    } else {
      throw new Error('Choose one of the supported calculation types: overall, component, mixer or splitter.');
    }
    res.json({ ok: true, result });
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message || 'Unable to solve this problem.' });
  }
});

if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => console.log(`BalanceLab API running on http://localhost:${PORT}`));
}
