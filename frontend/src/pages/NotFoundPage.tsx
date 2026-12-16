import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Button } from '../components/ui/Button';

export default function NotFoundPage() {
  useDocumentTitle('Not found');
  return (
    <section className="flex min-h-[80vh] items-center">
      <div className="container-x text-center">
        <p className="mono text-sm uppercase text-accent">Error 404</p>
        <h1 className="mt-3 text-display-sm text-on-surface lg:text-display-md">No reps here</h1>
        <p className="mt-3 text-sm text-on-surface-variant">The page you're looking for doesn't exist.</p>
        <Button className="mt-8" to="/">Back home</Button>
      </div>
    </section>
  );
}
