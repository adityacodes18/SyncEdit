import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Editor from '@monaco-editor/react';
import type { OnMount } from '@monaco-editor/react';
import type { editor as MonacoEditorNS } from 'monaco-editor';
import toast from 'react-hot-toast';
import { documentsApi } from '../api/documents';
import { EditorToolbar } from '../components/editor/EditorToolbar';
import { ShareModal } from '../components/editor/ShareModal';
import { VersionHistoryPanel } from '../components/editor/VersionHistoryPanel';
import { Spinner } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useDocumentSocket } from '../hooks/useDocumentSocket';
import { useDebouncedCallback } from '../hooks/useDebouncedCallback';

const WORDS_PER_MINUTE = 200;

export const EditorPage = () => {
  const { id: documentId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();

  const [content, setContent] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const editorRef = useRef<MonacoEditorNS.IStandaloneCodeEditor | null>(null);
  const decorationsRef = useRef<string[]>([]);
  const isApplyingRemoteChange = useRef(false);
  const hasLoadedInitialContent = useRef(false);

  const documentQuery = useQuery({
    queryKey: ['document', documentId],
    queryFn: () => documentsApi.getById(documentId!),
    enabled: Boolean(documentId),
  });

  const doc = documentQuery.data;
  const canEdit = doc?.permission === 'OWNER' || doc?.permission === 'EDITOR';

  // Seed local editor state once the document has loaded.
  useEffect(() => {
    if (doc && !hasLoadedInitialContent.current) {
      setContent(doc.content);
      hasLoadedInitialContent.current = true;
    }
  }, [doc]);

  const handleReceiveChanges = useCallback((payload: { content: string }) => {
    isApplyingRemoteChange.current = true;
    setContent(payload.content);
  }, []);

  const handleSaved = useCallback(() => {
    setIsSaving(false);
    setLastSavedAt(new Date());
  }, []);

  const { connectionStatus, presenceUsers, typingUsers, sendChanges, sendTyping, sendCursor } =
    useDocumentSocket({
      documentId,
      currentUserId: user?.id,
      onReceiveChanges: handleReceiveChanges,
      onSaved: handleSaved,
    });

  // REST fallback persistence — the socket layer autosaves on the server
  // after a debounce, but we also periodically sync via REST so the
  // document is durable even if the socket briefly drops.
  const updateMutation = useMutation({
    mutationFn: (payload: { title?: string; content?: string }) =>
      documentsApi.update(documentId!, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['document', documentId], updated);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const debouncedRestSave = useDebouncedCallback((value: string) => {
    if (!canEdit) return;
    updateMutation.mutate({ content: value });
  }, 4000);

  const debouncedStopTyping = useDebouncedCallback(() => sendTyping(false), 1200);

  const handleEditorChange = (value: string | undefined) => {
    const nextValue = value ?? '';

    if (isApplyingRemoteChange.current) {
      isApplyingRemoteChange.current = false;
      return;
    }

    setContent(nextValue);
    setIsSaving(true);
    sendChanges(nextValue);
    sendTyping(true);
    debouncedStopTyping();
    debouncedRestSave(nextValue);
  };

  const handleTitleChange = (title: string) => {
    updateMutation.mutate({ title });
  };

  const handleManualSave = () => {
    setIsSaving(true);
    updateMutation.mutate(
      { content },
      {
        onSuccess: () => {
          setIsSaving(false);
          setLastSavedAt(new Date());
          toast.success('Saved');
        },
        onError: () => {
          setIsSaving(false);
          toast.error('Failed to save');
        },
      }
    );
  };

  const handleRestored = (restoredContent: string) => {
    isApplyingRemoteChange.current = true;
    setContent(restoredContent);
    sendChanges(restoredContent);
  };

  const handleEditorMount: OnMount = (editorInstance) => {
    editorRef.current = editorInstance;

    editorInstance.onDidChangeCursorPosition((e) => {
      sendCursor({ lineNumber: e.position.lineNumber, column: e.position.column });
    });

    editorInstance.onDidChangeCursorSelection((e) => {
      const sel = e.selection;
      if (sel.isEmpty()) return;
      sendCursor(
        { lineNumber: sel.positionLineNumber, column: sel.positionColumn },
        {
          startLineNumber: sel.startLineNumber,
          startColumn: sel.startColumn,
          endLineNumber: sel.endLineNumber,
          endColumn: sel.endColumn,
        }
      );
    });
  };

  // Render lightweight colored cursor decorations for remote collaborators.
  useEffect(() => {
    const editorInstance = editorRef.current;
    if (!editorInstance) return;

    const decorations: MonacoEditorNS.IModelDeltaDecoration[] = presenceUsers
      .filter((p) => p.cursor)
      .map((p) => ({
        range: {
          startLineNumber: p.cursor!.lineNumber,
          startColumn: p.cursor!.column,
          endLineNumber: p.cursor!.lineNumber,
          endColumn: p.cursor!.column + 1,
        },
        options: {
          className: 'remote-cursor',
          beforeContentClassName: 'remote-cursor-flag',
          hoverMessage: { value: p.name },
        },
      }));

    decorationsRef.current = editorInstance.deltaDecorations(decorationsRef.current, decorations);
  }, [presenceUsers]);

  const stats = useMemo(() => {
    const trimmed = content.trim();
    const words = trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
    return {
      wordCount: words,
      charCount: content.length,
      readTimeMinutes: Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)),
    };
  }, [content]);

  const typingNames = useMemo(
    () => typingUsers.filter((t) => t.userId !== user?.id).map((t) => t.name),
    [typingUsers, user?.id]
  );

  if (documentQuery.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg-light dark:bg-bg-dark">
        <Spinner className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (documentQuery.isError || !doc) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-bg-light dark:bg-bg-dark text-center px-4">
        <h1 className="font-display text-xl font-semibold text-ink-light dark:text-ink-dark">
          Document not found
        </h1>
        <p className="text-sm text-muted-light dark:text-muted-dark">
          It may have been deleted, or you may not have access to it.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-bg-light dark:bg-bg-dark">
      <EditorToolbar
        title={doc.title}
        onTitleChange={handleTitleChange}
        canEdit={Boolean(canEdit)}
        wordCount={stats.wordCount}
        charCount={stats.charCount}
        readTimeMinutes={stats.readTimeMinutes}
        connectionStatus={connectionStatus}
        isSaving={isSaving || updateMutation.isPending}
        lastSavedAt={lastSavedAt}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
        presenceUsers={presenceUsers}
        typingNames={typingNames}
        onOpenShare={() => setIsShareOpen(true)}
        onOpenHistory={() => setIsHistoryOpen((prev) => !prev)}
        onManualSave={handleManualSave}
      />

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-hidden">
          <Editor
            language="markdown"
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            value={content}
            onChange={handleEditorChange}
            onMount={handleEditorMount}
            options={{
              readOnly: !canEdit,
              minimap: { enabled: false },
              fontSize: 14,
              lineHeight: 22,
              wordWrap: 'on',
              padding: { top: 20 },
              scrollBeyondLastLine: false,
              renderLineHighlight: 'none',
              fontFamily:
                "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
            }}
            loading={
              <div className="flex h-full items-center justify-center">
                <Spinner />
              </div>
            }
          />
        </div>

        {isHistoryOpen && (
          <VersionHistoryPanel
            documentId={doc.id}
            currentContent={content}
            onClose={() => setIsHistoryOpen(false)}
            onRestored={handleRestored}
            canEdit={Boolean(canEdit)}
          />
        )}
      </div>

      <ShareModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} document={doc} />
    </div>
  );
};
