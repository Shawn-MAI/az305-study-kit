import { loadBank } from './content/bank.ts';
import { ContentErrorScreen } from './components/ContentErrorScreen.tsx';
import { QuestionListPage } from './pages/QuestionListPage.tsx';

const bank = loadBank();

export default function App() {
  if (!bank.ok) return <ContentErrorScreen report={bank.report} filesChecked={bank.filesChecked} />;
  return <QuestionListPage sections={bank.sections} total={bank.total} catalogs={bank.catalogs} />;
}
