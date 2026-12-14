# CLAUDE.md

Sistema do ministério de louvor (Bola de Neve Maringá). React 19 + TS + Vite, Tailwind v4,
React Router (data router), TanStack Query, Supabase. Deploy na Vercel. Interface e textos em pt-BR.

## Comandos

- `npm run dev` / `npm run build` / `npm run lint` / `npm run typecheck` / `npm run format`
- Antes de concluir uma mudança: `npm run lint` e `npm run build` devem passar.

## Convenções

- Código por domínio em `src/features/<domínio>/`: `api.ts` concentra as consultas e mutações
  (hooks do TanStack Query que chamam o Supabase); as telas não chamam `supabase` diretamente.
- Mutações invalidam as query keys do domínio (`scheduleKeys`, `memberKeys`, `ministryKeys`).
- Import com alias `@/` → `src/`. Componentes de UI reutilizáveis em `src/components/ui/`.
- Erros exibidos via `<ErrorAlert error={...} />`, que traduz códigos do Postgres (`lib/errors.ts`).
- Datas do banco (`date`) são strings `YYYY-MM-DD`; use `lib/dates.ts` (nunca `new Date('YYYY-MM-DD')`, que muda o dia por causa do fuso).
- Tema escuro (padrão) e claro via classe `dark` no `<html>` (`lib/theme.ts`). Nas telas use só as
  cores semânticas de `index.css` (`bg-canvas`, `bg-surface`, `bg-muted`, `border-line`, `text-fg`,
  `text-fg-muted`, `text-accent`, `text-danger`...) e a escala `brand-*` (base `#3f6593`);
  nunca `slate-*`/`white` fixos, que quebram um dos temas.
- Botões (e itens de menu/seletores) não têm `shadow-*`: o destaque vem de fundo, degradê e `ring`.
- Layout com painel lateral em `components/layout/AppShell.tsx`, usado pela área pública e pela admin;
  novos itens de menu entram em `PublicLayout.tsx` / `AdminLayout.tsx`.
- PWA via `vite-plugin-pwa` (config em `vite.config.ts`, ícones em `public/pwa/`). `registerType:
  'prompt'`: versão nova só entra quando a pessoa clica em "Atualizar" (`components/UpdatePrompt.tsx`),
  para não recarregar no meio do culto. Botão "Instalar app" em `components/InstallAppButton.tsx`.
  O service worker só funciona no build (`npm run build && npm run preview`), não no `npm run dev`.
- Arquivos `.tsx` exportam só componentes (regra react-refresh); hooks/contextos ficam em `.ts`.

## Banco

- Esquema em `supabase/migrations/*.sql` (fonte da verdade). Mudança de esquema = nova migration
  com timestamp; atualizar `src/types/database.ts` junto (ou `npm run db:types`).
- RLS: admins (`public.is_admin()`) têm acesso total; `anon` lê só escalas publicadas, frentes,
  funções e `members(id, full_name, nickname)` via grant por coluna. Não exponha outras colunas de
  `members` ao público.
- Escalas: cada evento (`schedules`) tem banda/frente responsável (`front_id`). A equipe é a formação
  atual da banda (`member_roles`); com `custom_roster = true` vem de `schedule_assignments` só naquele
  evento (`features/schedules/roster.ts`). O rodízio semanal das bandas principais usa
  `ministry_fronts.rotation_order` + âncora em `features/schedules/rotation.ts`.
- Eventos padrão são gerados por `node scripts/generate-schedules.mjs AAAA-MM-DD AAAA-MM-DD`, que
  escreve um SQL em `supabase/schedules/` para rodar no SQL Editor. Repositório é PÚBLICO: nomes reais
  de membros só em arquivos fora do Git (`supabase/schedules/`, `scripts/schedule-teams.local.mjs`;
  modelo fictício em `scripts/schedule-teams.example.mjs`). O SQL SUBSTITUI o período (apaga
  tudo entre as datas, inclusive edições manuais). Regras, datas especiais e rodízios de equipes
  (Oração dos Homens, Paranavaí, Ministério Infantil) ficam no script; o rodízio das bandas precisa
  bater com `rotation.ts`.
- Ensaios e estúdio (`features/studio`): `studio_defaults` guarda os horários fixos da semana; uma
  semana só é gravada (`studio_weeks` + `studio_bookings`) quando um admin edita e clica em "Salvar"
  (a edição fica só na tela até lá). Mostra apenas a semana atual, sem navegação; semana sem
  registro mostra o padrão. O momento do reset (dia + horário) fica em `studio_settings` e é
  editado em Admin → Estúdio, junto com os horários fixos; a regra está em `features/studio/week.ts`
  (depois do reset, a agenda mostra a semana da segunda-feira seguinte).
- Recados (`features/announcements`, tabela `announcements`): mural público; o público só lê os
  vigentes (`expires_on` vazio ou >= hoje, via RLS). Admin publica/edita na própria página.
- Não há cadastro de usuários no app; admins são criados no painel do Supabase + `insert into public.admins`.
