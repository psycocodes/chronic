import { useEffect, useRef, useState } from 'react';
import { ReferenceDialog } from './reference-player.jsx';
import { recapCsv, recapManual } from './lib/reference-import.js';
import { go } from './ui.jsx';

const csvExample = 'date,app,minutes,hour\n2026-12-08,WhatsApp,44,18\n2026-12-09,YouTube,63,14\n';

export function Manual({ onImport }) {
  const [method, setMethod] = useState('manual');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => { open.current = false; };
  }, []);
  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    try {
      if (method === 'manual') onImport(recapManual(form));
      else {
        const file = form.get('file');
        if (!file?.size || file.size > 6_000_000) throw new Error('Choose a CSV file up to 6 MB.');
        setLoading(true);
        const text = await file.text();
        if (open.current) onImport(recapCsv(text));
      }
    } catch (err) { if (open.current) setError(err.message); }
    finally { if (open.current) setLoading(false); }
  };
  return <ReferenceDialog title="Make your wrap" className="ref-form-dialog" onClose={() => go('/#setup', true)} onClosing={() => { open.current = false; }}>
      {({ requestClose }) => <>
        <div className="ref-form-head"><h1>Make your wrap</h1><button className="ref-x" type="button" onClick={requestClose} aria-label="Close setup">×</button></div>
        <p>Use the numbers shown on your phone. Your data stays in this browser.</p>
        <div className="ref-form-tabs" role="group" aria-label="Input method">
          {[['manual', 'Type it in'], ['csv', 'Import CSV']].map(([key, label]) => <button type="button" key={key} disabled={loading} aria-pressed={method === key} onClick={() => { setMethod(key); setError(''); }}>{label}</button>)}
        </div>
        <form key={method} onSubmit={submit} className="ref-import-form">
          {method === 'manual' ? <>
            <div className="ref-fields"><label>Days covered<input name="days" type="number" min="1" max="366" defaultValue="7" required /></label>
              <label>Screen time<select name="basis"><option value="daily">Average per day</option><option value="total">Total across period</option></select></label></div>
            <div className="ref-fields"><label>Hours<input name="hours" type="number" min="0" max="8784" step="1" defaultValue="0" required /></label>
              <label>Minutes<input name="minutes" type="number" min="0" max="59" step="1" defaultValue="0" required /></label></div>
            <label>Top apps (optional)<textarea name="apps" rows="3" placeholder="One per line: app name, total minutes across the period" /></label>
            <div className="ref-fields"><label>Unlocks (optional)<input name="unlocks" type="number" min="0" max="1000000" step="1" /></label>
              <label>Notifications (optional)<input name="notifs" type="number" min="0" max="10000000" step="1" /></label></div>
          </> : <>
            <label>Pick a CSV file<input type="file" name="file" accept=".csv,text/csv" disabled={loading} required /></label>
            <p>Required columns are <code>date,app,minutes</code>. Use YYYY-MM-DD and consecutive dates. Add a zero-minute row for any day without use.</p>
            <details><summary>Optional columns</summary><p><code>category,unlocks,notifications,cellular_mb,wifi_mb,download_mb,upload_mb,hour,short_checks,shares,installed_on</code>. Counts and data usage add up across rows. Enter each total once.</p></details>
            <a download="chronic-example.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(csvExample)}`}>Download example CSV</a>
          </>}
          <div><button type="submit" className="ref-form-submit" disabled={loading}>{loading ? 'Reading CSV…' : method === 'manual' ? 'Build my wrap' : 'Import and build'}</button></div>
          {error && <p role="alert" className="ref-form-error">{error}</p>}
        </form>
      </>}
    </ReferenceDialog>;
}
