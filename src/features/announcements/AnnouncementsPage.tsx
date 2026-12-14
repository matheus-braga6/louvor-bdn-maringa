import { ExternalLink, Megaphone, Pencil, Pin, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorAlert } from '@/components/ui/feedback'
import { Checkbox, Field, Input, Textarea } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/Spinner'
import { useAuth } from '@/features/auth/auth-context'
import { cn } from '@/lib/cn'
import { formatDateShort, todayISO } from '@/lib/dates'
import {
  useAnnouncements,
  useDeleteAnnouncement,
  useSaveAnnouncement,
  type Announcement,
} from './api'

/** "12 de dezembro de 2026" */
function formatPublished(value: string) {
  return new Date(value).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function AnnouncementsPage() {
  const { isAdmin } = useAuth()
  const announcements = useAnnouncements()
  const remove = useDeleteAnnouncement()
  const [modal, setModal] = useState<{ open: boolean; item: Announcement | null }>({
    open: false,
    item: null,
  })
  const today = todayISO()

  function handleDelete(item: Announcement) {
    if (window.confirm(`Excluir o recado “${item.title}”?`)) remove.mutate(item.id)
  }

  return (
    <>
      <PageHeader
        title="Recados"
        description="Avisos da liderança do ministério."
        actions={
          isAdmin && (
            <Button onClick={() => setModal({ open: true, item: null })}>
              <Plus className="size-4" />
              Novo recado
            </Button>
          )
        }
      />

      <ErrorAlert error={announcements.error ?? remove.error} className="mb-4" />

      {announcements.isPending ? (
        <PageLoader />
      ) : announcements.data?.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="Nenhum recado no momento"
          description="Quando a liderança publicar um aviso, ele aparece aqui."
        />
      ) : (
        <div className="space-y-4">
          {announcements.data?.map((item) => {
            const expired = !!item.expires_on && item.expires_on < today
            return (
              <Card
                key={item.id}
                className={cn(
                  'p-5',
                  item.pinned && !expired && 'ring-1 ring-brand-500/40',
                  expired && 'opacity-60',
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.pinned && (
                        <Badge tone="brand">
                          <Pin className="size-3" />
                          Fixado
                        </Badge>
                      )}
                      {expired && <Badge>Expirado</Badge>}
                      <span className="text-xs text-fg-muted">
                        {formatPublished(item.published_at)}
                        {item.author && (
                          <>
                            {' · por '}
                            <span className="font-medium text-fg-soft">{item.author}</span>
                          </>
                        )}
                      </span>
                      {isAdmin && item.expires_on && !expired && (
                        <span className="text-xs text-fg-subtle">
                          · aparece até {formatDateShort(item.expires_on)}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-fg">{item.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-fg-soft">
                      {item.body}
                    </p>
                    {item.link_url && (
                      <a
                        href={item.link_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                      >
                        <ExternalLink className="size-4" />
                        Abrir link
                      </a>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => setModal({ open: true, item })}
                        className="rounded-lg p-1.5 text-fg-subtle hover:bg-muted hover:text-fg"
                        title="Editar recado"
                        aria-label={`Editar ${item.title}`}
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="rounded-lg p-1.5 text-fg-subtle hover:bg-danger/10 hover:text-danger"
                        title="Excluir recado"
                        aria-label={`Excluir ${item.title}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {isAdmin && (
        <AnnouncementModal
          open={modal.open}
          item={modal.item}
          onClose={() => setModal((s) => ({ ...s, open: false }))}
        />
      )}
    </>
  )
}

function AnnouncementModal({
  open,
  item,
  onClose,
}: {
  open: boolean
  item: Announcement | null
  onClose: () => void
}) {
  const save = useSaveAnnouncement()

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={item ? 'Editar recado' : 'Novo recado'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="announcement-form" loading={save.isPending}>
            {item ? 'Salvar' : 'Publicar'}
          </Button>
        </>
      }
    >
      <AnnouncementForm
        item={item}
        error={save.error}
        onSubmit={async (values) => {
          await save.mutateAsync({ id: item?.id, values })
          onClose()
        }}
      />
    </Modal>
  )
}

type AnnouncementValues = {
  title: string
  body: string
  author: string | null
  link_url: string | null
  pinned: boolean
  expires_on: string | null
}

function AnnouncementForm({
  item,
  error,
  onSubmit,
}: {
  item: Announcement | null
  error: unknown
  onSubmit: (values: AnnouncementValues) => Promise<void>
}) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [body, setBody] = useState(item?.body ?? '')
  const [author, setAuthor] = useState(item?.author ?? '')
  const [link, setLink] = useState(item?.link_url ?? '')
  const [pinned, setPinned] = useState(item?.pinned ?? false)
  const [expiresOn, setExpiresOn] = useState(item?.expires_on ?? '')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await onSubmit({
        title: title.trim(),
        body: body.trim(),
        author: author.trim() || null,
        link_url: link.trim() || null,
        pinned,
        expires_on: expiresOn || null,
      })
    } catch {
      // exibido via `error`
    }
  }

  return (
    <form id="announcement-form" onSubmit={handleSubmit} className="space-y-4">
      <Field label="Título" htmlFor="announcement_title" required>
        <Input
          id="announcement_title"
          required
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field label="Mensagem" htmlFor="announcement_body" required>
        <Textarea
          id="announcement_body"
          required
          rows={6}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </Field>
      <Field label="Autor (opcional)" htmlFor="announcement_author" hint="Aparece para todos.">
        <Input
          id="announcement_author"
          maxLength={80}
          placeholder="Ex.: Liderança do louvor"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />
      </Field>
      <Field
        label="Link (opcional)"
        htmlFor="announcement_link"
        hint="Ex.: formulário, vídeo, localização."
      >
        <Input
          id="announcement_link"
          type="url"
          placeholder="https://"
          value={link}
          onChange={(e) => setLink(e.target.value)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Mostrar até (opcional)"
          htmlFor="announcement_expires"
          hint="Depois dessa data o recado some para os membros."
        >
          <Input
            id="announcement_expires"
            type="date"
            value={expiresOn}
            onChange={(e) => setExpiresOn(e.target.value)}
          />
        </Field>
        <div className="flex items-center sm:pt-7">
          <Checkbox
            label="Fixar no topo"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
          />
        </div>
      </div>
      <ErrorAlert error={error} />
    </form>
  )
}
