import { useState } from 'react';
import { FileSpreadsheet, Download } from 'lucide-react';
import { downloadWithAuth } from '../services/api';

const REPORTS = [
  { key: 'all_bookings', title: 'All Bookings', desc: 'Complete booking register with services, team, and payment summaries.' },
  { key: 'monthly_bookings', title: 'Monthly Bookings', desc: 'Bookings filtered by the selected date range.' },
  { key: 'client_details', title: 'Client Details', desc: 'Directory of all client records and contact information.' },
  { key: 'event_details', title: 'Event Details', desc: 'Event schedules, locations, instructions, and statuses.' },
  { key: 'payment_reports', title: 'Payment Reports', desc: 'Detailed transaction history across Cash, UPI, and Bank Transfer.' },
  { key: 'outstanding_payments', title: 'Outstanding Payments', desc: 'Bookings with remaining balance due.' },
  { key: 'team_assignments', title: 'Team Assignments', desc: 'Event-wise staff allocation and responsibilities.' },
  { key: 'event_calendar', title: 'Event Calendar', desc: 'Chronological schedule export suitable for printing or sharing.' },
  { key: 'album_selections', title: 'Client Album Selection Reports', desc: 'Selected and rejected photo lists submitted by clients.' },
];

export function AdminExports() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const handleExport = async (key: string) => {
    setBusy(key);
    setError('');
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      const q = params.toString() ? `?${params.toString()}` : '';
      await downloadWithAuth(`/admin/exports/${key}${q}`, `vivah_photos_${key}.xlsx`);
    } catch (err: any) {
      setError(err.message || 'Export failed.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-dark">Excel Exports (.xlsx)</h2>
        <p className="text-sm text-charcoal/65">Download live database reports formatted cleanly in Microsoft Excel format.</p>
      </div>

      <div className="card-elegant flex flex-wrap items-end gap-4 p-5">
        <div>
          <label className="label-field">Date From (Optional)</label>
          <input type="date" className="input-field" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="label-field">Date To (Optional)</label>
          <input type="date" className="input-field" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        {(dateFrom || dateTo) && (
          <button type="button" onClick={() => { setDateFrom(''); setDateTo(''); }} className="btn-secondary">
            Clear Dates
          </button>
        )}
      </div>

      {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((r) => (
          <div key={r.key} className="card-elegant flex flex-col justify-between p-6">
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-sm bg-emerald-50 text-emerald-700">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <h3 className="font-serif text-2xl font-medium text-dark">{r.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-charcoal/65">{r.desc}</p>
            </div>
            <button
              type="button"
              disabled={busy === r.key}
              onClick={() => handleExport(r.key)}
              className="btn-secondary mt-5 w-full"
            >
              <Download className="h-3.5 w-3.5" />
              {busy === r.key ? 'Generating...' : 'Download .xlsx'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
