import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ErrorAlert } from '@/components/ui/feedback'
import { Checkbox, Field, Input, Textarea } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import type { FrontWithRoles } from '@/features/ministry/api'
import type { TablesInsert } from '@/types'
import { useDeleteMember, useSaveMember, type MemberWithRoles } from './api'

type MemberFormModalProps = {
  open: boolean
  onClose: () => void
  /** null = novo membro */
  member: MemberWithRoles | null
  fronts: FrontWithRoles[]
}

const FORM_ID = 'member-form'

export function MemberFormModal({ open, onClose, member, fronts }: MemberFormModalProps) {
  const saveMember = useSaveMember()
  const deleteMember = useDeleteMember()
  const isEditing = Boolean(member)

  async function handleDelete() {
    if (!member) return
    const ok = window.confirm(
      `Excluir ${member.full_name}? Se a pessoa já participou de escalas, prefira marcá-la como inativa.`,
    )
    if (!ok) return
    await deleteMember.mutateAsync(member.id)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEditing ? 'Editar membro' : 'Novo membro'}
      description="Dados de contato e funções que a pessoa pode exercer no ministério."
      footer={
        <>
          {isEditing && (
            <Button
              variant="ghost"
              className="mr-auto text-danger hover:bg-danger/10 hover:text-danger"
              onClick={handleDelete}
              loading={deleteMember.isPending}
            >
              Excluir
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} loading={saveMember.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <MemberForm
        member={member}
        fronts={fronts}
        error={saveMember.error ?? deleteMember.error}
        onSubmit={async (input) => {
          await saveMember.mutateAsync({ id: member?.id, ...input })
          onClose()
        }}
      />
    </Modal>
  )
}

type MemberFormProps = {
  member: MemberWithRoles | null
  fronts: FrontWithRoles[]
  error: unknown
  onSubmit: (input: { values: TablesInsert<'members'>; roleIds: string[] }) => Promise<void>
}

function MemberForm({ member, fronts, error, onSubmit }: MemberFormProps) {
  const [fullName, setFullName] = useState(member?.full_name ?? '')
  const [nickname, setNickname] = useState(member?.nickname ?? '')
  const [email, setEmail] = useState(member?.email ?? '')
  const [phone, setPhone] = useState(member?.phone ?? '')
  const [birthDate, setBirthDate] = useState(member?.birth_date ?? '')
  const [active, setActive] = useState(member?.active ?? true)
  const [notes, setNotes] = useState(member?.notes ?? '')
  const [roleIds, setRoleIds] = useState<Set<string>>(
    () => new Set(member?.member_roles.map((r) => r.role_id)),
  )

  function toggleRole(roleId: string) {
    setRoleIds((current) => {
      const next = new Set(current)
      if (next.has(roleId)) next.delete(roleId)
      else next.add(roleId)
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const orNull = (value: string) => value.trim() || null
    try {
      await onSubmit({
        values: {
          full_name: fullName.trim(),
          nickname: orNull(nickname),
          email: orNull(email),
          phone: orNull(phone),
          birth_date: birthDate || null,
          active,
          notes: orNull(notes),
        },
        roleIds: [...roleIds],
      })
    } catch {
      // o erro já aparece via `error` da mutação
    }
  }

  return (
    <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome completo" htmlFor="full_name" required className="sm:col-span-2">
          <Input
            id="full_name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </Field>
        <Field label="Apelido" htmlFor="nickname" hint="Nome que aparece nas escalas.">
          <Input id="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} />
        </Field>
        <Field label="Data de nascimento" htmlFor="birth_date">
          <Input
            id="birth_date"
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
        </Field>
        <Field label="Telefone / WhatsApp" htmlFor="phone">
          <Input
            id="phone"
            type="tel"
            placeholder="(44) 99999-9999"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <Field label="E-mail" htmlFor="member_email">
          <Input
            id="member_email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Observações" htmlFor="notes" className="sm:col-span-2">
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Checkbox
          label="Membro ativo (aparece para ser escalado)"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          className="sm:col-span-2"
        />
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-fg">Funções</legend>
        <p className="text-xs text-fg-muted">Marque o que a pessoa está apta a fazer.</p>
        {fronts.length === 0 ? (
          <p className="mt-3 text-sm text-fg-muted">
            Nenhuma frente cadastrada ainda. Cadastre em “Frentes e funções”.
          </p>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {fronts.map((front) => (
              <div key={front.id} className="rounded-xl bg-muted p-3 ring-1 ring-line">
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-fg-muted uppercase">
                  <span className="size-2 rounded-full" style={{ backgroundColor: front.color }} />
                  {front.name}
                </p>
                <div className="space-y-1.5">
                  {front.ministry_roles.map((role) => (
                    <Checkbox
                      key={role.id}
                      label={role.name}
                      checked={roleIds.has(role.id)}
                      onChange={() => toggleRole(role.id)}
                    />
                  ))}
                  {front.ministry_roles.length === 0 && (
                    <p className="text-xs text-fg-subtle">Sem funções.</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      <ErrorAlert error={error} />
    </form>
  )
}
