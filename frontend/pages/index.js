import ModuleCard from '../components/ModuleCard';

const MODULES = [
  { id: 1, title: 'GST Compliance', description: 'Match Sales Register with GSTR-2A and flag mismatches.' },
  { id: 2, title: 'GST Reconciliation', description: 'Compare tax liability vs payments using GSTR-2B.' },
  { id: 3, title: 'Bank Reconciliation', description: 'Match bank statement entries against ledger.' },
  { id: 4, title: 'Tax Computation', description: 'Compare Old vs New tax regime and recommend the best.' },
  { id: 5, title: 'GST Reminders', description: 'Generate client reminder PDFs and send emails.' },
  { id: 6, title: 'Year-End Tax', description: 'Compute final tax liability and generate report.' },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <h1 className="text-2xl font-bold text-slate-900">CA Automation Suite</h1>
          <p className="text-sm text-slate-500 mt-1">Automate routine chartered accountancy workflows</p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {MODULES.map((m) => (
            <ModuleCard key={m.id} {...m} />
          ))}
        </div>
      </main>
    </div>
  );
}
