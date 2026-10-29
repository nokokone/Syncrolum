import { setRequestLocale } from 'next-intl/server';
import { TasksClient } from './TasksClient';

export default async function TasksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <TasksClient />;
}
