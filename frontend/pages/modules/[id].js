import { useRouter } from 'next/router';
import ModuleRunner from '../../components/ModuleRunner';

const CONFIG = {
  '1': {
    title: 'GST Compliance - Invoice Matching',
    description: 'Upload Sales Register and GSTR-2A. We match by Invoice No + Amount.',
    fields: [
      { name: 'sales', label: 'Sales Register (Excel)' },
      { name: 'gstr2a', label: 'GSTR-2A (Excel)' },
    ],
    processPath: '/process/gst-match',
  },
  '2': {
    title: 'GST Reconciliation',
    description: 'Compare tax liability (GSTR-2B) vs payments register.',
    fields: [
      { name: 'payments', label: 'Payment Register (Excel)' },
      { name: 'gstr2b', label: 'GSTR-2B (Excel)' },
    ],
    processPath: '/process/gst-recon',
  },
  '3': {
    title: 'Bank Reconciliation',
    description: 'Match bank statement entries against the ledger by amount + date proximity.',
    fields: [
      { name: 'bank', label: 'Bank Statement (Excel)' },
      { name: 'ledger', label: 'Ledger (Excel)' },
    ],
    processPath: '/process/bank-recon',
  },
  '4': {
    title: 'Tax Computation - Old vs New',
    description: 'Generates a sample dataset and compares both regimes.',
    fields: [],
    processPath: '/process/tax-compare',
    autoRun: true,
  },
  '5': {
    title: 'GST Reminders',
    description: 'Generates reminder PDFs for sample clients. Toggle email send via SMTP env vars.',
    fields: [],
    processPath: '/process/send-reminders',
    autoRun: true,
  },
  '6': {
    title: 'Year-End Tax Computation',
    description: 'Generates a sample dataset and a final tax report PDF.',
    fields: [],
    processPath: '/process/year-end',
    autoRun: true,
  },
};

export default function ModulePage() {
  const { query } = useRouter();
  const cfg = CONFIG[query.id];
  if (!cfg) return null;
  return (
    <div className="min-h-screen py-10 px-6">
      <ModuleRunner {...cfg} />
    </div>
  );
}
