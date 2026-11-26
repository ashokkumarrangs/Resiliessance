import { redirect } from 'next/navigation';

export default function DailyEntryRedirectPage() {
  redirect('/finance/transactions/expense');
}
