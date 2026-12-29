import React, { useState } from 'react';
import { FileSpreadsheet, Download } from 'lucide-react';
import { downloadProtectedFile, getApiErrorMessage } from '../services/api';

const REPORTS = [
  { key: 'bookings', title: 'All Bookings', desc: 'Complete booking ledger with balances and statuses.' },
  { key: 'monthly-bookings', title: 'Monthly Bookings', desc: 'Bookings filtered by the selected date range or current month.' },
  { key: 'clients', title: 'Client Details', desc: 'All client contact info, booking counts, and pending balances.' },
  { key: 'events', title: 'Event Details', desc: 'Scheduled events with locations, times, and statuses.' },
  { key: 'payments', title: 'Payment Reports', desc: 'All recorded advance, partial, and final payment transactions.' },
  { key: 'outstanding-payments', title: 'Outstanding Payments', desc: 'Bookings with remaining unpaid balances.' },
  { key: 'team-assignments', title: 'Team Assignments', desc: 'Staff assignments and event responsibilities.' },
  { key: 'calendar', title: 'Event Calendar', desc: 'Chronological event schedule for studio coordination.' },
  { key: 'photo-selections', title: 'Photo Selection Reports', desc: 'Client selected, rejected, and pending image lists.' },
];

export function AdminExportsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async (key: string) => {
    setDownloading(key);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const qs = params.toString() ? `?${params.toString()}` : '';
      await downloadProtectedFile(`/exports/${key}${qs}`, `vivah-photos-${key}.xlsx`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to generate Excel export'));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-charcoal">Excel Report Exports</h1>
        <p className="mt-1 text-sm text-charcoal/60">
          Generate genuine `.xlsx` reports powered by Node.js ExcelJS directly from PostgreSQL.
        </p>
      </div>

      <div className="card-surface flex flex-wrap items-end gap-4 p-5">
        <div>
          <label className="label-field">From Date (Optional)</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-field">To Date (Optional)</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="input-field"
          />
        </div>
        {(from || to) && (
          <button
            type="button"
            onClick={() => {
              setFrom('');
              setTo('');
            }}
            className="btn-outline py-2.5 text-xs"
          >
            Clear Filters
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-sm border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((r) => (
          <div key={r.key} className="card-surface flex flex-col justify-between p-6">
            <div>
              <FileSpreadsheet className="h-6 w-6 text-gold" />
              <h3 className="mt-3 font-serif text-xl text-charcoal">{r.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-charcoal/65">{r.desc}</p>
            </div>
            <button
              type="button"
              disabled={downloading === r.key}
              onClick={() => handleExport(r.key)}
              className="btn-outline mt-5 w-full py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading === r.key ? 'Generating...' : 'Download Excel'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
