import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export const NotFoundPage = () => (
  <div className="flex h-screen flex-col items-center justify-center gap-4 bg-bg-light dark:bg-bg-dark text-center px-4">
    <h1 className="font-display text-5xl font-bold text-brand-600">404</h1>
    <p className="text-muted-light dark:text-muted-dark">This page doesn't exist.</p>
    <Link to="/dashboard">
      <Button>Back to dashboard</Button>
    </Link>
  </div>
);
