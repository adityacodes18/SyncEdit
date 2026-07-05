import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { documentsApi } from '../api/documents';
import { Sidebar } from '../components/dashboard/Sidebar';
import { TopNav } from '../components/dashboard/TopNav';
import { DocumentCard } from '../components/dashboard/DocumentCard';
import { PaginationBar } from '../components/dashboard/PaginationBar';
import { EmptyState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Feedback';
import { useDebouncedCallback } from '../hooks/useDebouncedCallback';
import type { SortField, SortOrder } from '../types';

const DOCUMENTS_QUERY_KEY = 'documents';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const debouncedSetSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 350);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    debouncedSetSearch(value);
  };

  const queryKey = useMemo(
    () => [DOCUMENTS_QUERY_KEY, { search, page, sortField, sortOrder }],
    [search, page, sortField, sortOrder]
  );

  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: () => documentsApi.list({ search, page, sortField, sortOrder }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });

  const createMutation = useMutation({
    mutationFn: () => documentsApi.create(),
    onSuccess: (doc) => {
      toast.success('Document created');
      invalidate();
      navigate(`/editor/${doc.id}`);
    },
    onError: () => toast.error('Failed to create document'),
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => documentsApi.rename(id, title),
    onSuccess: () => {
      toast.success('Document renamed');
      invalidate();
    },
    onError: () => toast.error('Failed to rename document'),
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => documentsApi.duplicate(id),
    onSuccess: () => {
      toast.success('Document duplicated');
      invalidate();
    },
    onError: () => toast.error('Failed to duplicate document'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => documentsApi.remove(id),
    onSuccess: () => {
      toast.success('Document deleted');
      invalidate();
    },
    onError: () => toast.error('Failed to delete document'),
  });

  return (
    <div className="flex h-screen bg-bg-light dark:bg-bg-dark">
      <Sidebar />

      <div className="flex flex-1 flex-col overflow-hidden">
        <TopNav search={searchInput} onSearchChange={handleSearchChange} />

        <main className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold text-ink-light dark:text-ink-dark">
                Documents
              </h1>
              <p className="text-sm text-muted-light dark:text-muted-dark">
                Create, edit, and collaborate on documents in real time.
              </p>
            </div>
            <Button onClick={() => createMutation.mutate()} isLoading={createMutation.isPending}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              New document
            </Button>
          </div>

          {isLoading && (
            <div className="flex justify-center py-24">
              <Spinner />
            </div>
          )}

          {isError && (
            <EmptyState
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path d="M12 9v4M12 17h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                </svg>
              }
              title="Couldn't load documents"
              description="Something went wrong while fetching your documents. Please try again."
            />
          )}

          {!isLoading && !isError && data && data.items.length === 0 && (
            <EmptyState
              icon={
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
              }
              title={search ? 'No matching documents' : 'No documents yet'}
              description={
                search
                  ? 'Try a different search term.'
                  : 'Create your first document to start collaborating in real time.'
              }
              action={
                !search && (
                  <Button onClick={() => createMutation.mutate()} isLoading={createMutation.isPending}>
                    Create a document
                  </Button>
                )
              }
            />
          )}

          {!isLoading && !isError && data && data.items.length > 0 && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {data.items.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    document={doc}
                    onRename={(id, title) => renameMutation.mutate({ id, title })}
                    onDuplicate={(id) => duplicateMutation.mutate(id)}
                    onDelete={(id) => {
                      if (window.confirm('Delete this document? This cannot be undone.')) {
                        deleteMutation.mutate(id);
                      }
                    }}
                  />
                ))}
              </div>

              <div className="mt-6">
                <PaginationBar
                  page={data.page}
                  totalPages={data.totalPages}
                  total={data.total}
                  onPageChange={setPage}
                  sortField={sortField}
                  sortOrder={sortOrder}
                  onSortChange={(field, order) => {
                    setSortField(field);
                    setSortOrder(order);
                    setPage(1);
                  }}
                />
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};
