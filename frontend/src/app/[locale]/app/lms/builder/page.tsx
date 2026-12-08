import { setRequestLocale } from 'next-intl/server';
import { QuizBuilderEditor } from '@/components/part6/lms/QuizBuilderEditor';

export default async function LmsBuilderPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="p-4 sm:p-6 lg:p-8 min-h-screen bg-canvas-bg">
      <QuizBuilderEditor />
    </main>
  );
}
