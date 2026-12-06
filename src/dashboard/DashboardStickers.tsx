import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageHead } from './DashboardGuild'
import { Ico } from './Icons'
import { Notice, Segmented, Spinner, Toasts, useToasts } from './ui'
import { ApiError, DASHBOARD_CONFIGURED, api } from './api'
import { useSession } from './session'
import { usePageMeta } from '../hooks/usePageMeta'
import type { MediaItem, MediaLibrary, MediaScope, MediaUsage } from './types'

const ACCEPT = 'image/png,image/jpeg,image/gif,image/webp'
const OK_MIME = new Set(ACCEPT.split(','))

const fmtBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`)

/** Same rules as the bot: lowercase, spaces become _, letters/numbers/_/- only. */
const cleanName = (raw: string, max: number) => raw.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_-]/g, '').slice(0, max)
const nameFromFile = (f: File, max: number) => cleanName(f.name.replace(/\.[^.]+$/, ''), max) || 'sticker'

type Queued = { key: number; file: File; name: string; url: string; state: 'ready' | 'uploading' | 'done' | 'err'; msg?: string }
type BatchType = 'sticker' | 'image'

/** Loads a thumbnail only when it scrolls into view (the API needs the login header, so <img src> can't be used directly). */
function Thumb({ id, scope, name }: { id: string; scope: MediaScope; name: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let url: string | null = null
    let dead = false
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      api.mediaBlob(id, scope, true).then((b) => { if (!dead) { url = URL.createObjectURL(b); setSrc(url) } }).catch(() => { if (!dead) setFailed(true) })
    }, { rootMargin: '240px' })
    io.observe(el)
    return () => { dead = true; io.disconnect(); if (url) URL.revokeObjectURL(url) }
  }, [id, scope])
  return (
    <span ref={ref} className="dz-stk-img">
      {src ? <img src={src} alt={name} /> : failed ? <Ico name="alert" size={22} /> : <span className="dz-spinner dz-spinner--sm" aria-hidden="true" />}
    </span>
  )
}

function Preview({ item, scope, onClose }: { item: MediaItem; scope: MediaScope; onClose: () => void }) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let url: string | null = null
    let dead = false
    api.mediaBlob(item.id, scope, false).then((b) => { if (!dead) { url = URL.createObjectURL(b); setSrc(url) } }).catch(() => { if (!dead) setFailed(true) })
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    return () => { dead = true; window.removeEventListener('keydown', key); if (url) URL.revokeObjectURL(url) }
  }, [item.id, scope, onClose])
  return (
    <div className="dz-stk-modal" role="dialog" aria-modal="true" aria-label={`Preview of ${item.name}`} onClick={onClose}>
      <div className="dz-stk-modal__box" onClick={(e) => e.stopPropagation()}>
        <div className="dz-stk-modal__img">{src ? <img src={src} alt={item.name} /> : failed ? <Notice kind="err">Could not load this file.</Notice> : <Spinner />}</div>
        <div className="dz-stk-modal__bar">
          <div>
            <strong>{item.name}</strong>
            <span className="dz-muted">{item.width && item.height ? `${item.width}×${item.height} · ` : ''}{fmtBytes(item.size)}{item.animated ? ' · animated' : ''}</span>
          </div>
          {src && <a className="btn btn-ghost btn-sm dz-btn-ico" href={src} download={`${item.name}.${item.mime.split('/')[1]?.replace('jpeg', 'jpg') ?? 'png'}`}><Ico name="arrowRight" size={15} />Download</a>}
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

function Meter({ label, u }: { label: string; u: MediaUsage }) {
  const pct = Math.min(100, Math.max(u.count / u.maxCount, u.bytes / u.maxBytes) * 100)
  return (
    <div className="dz-stk-meter">
      <div className="dz-stk-meter__txt"><span>{label}</span><span className="dz-muted">{u.count} of {u.maxCount} items · {fmtBytes(u.bytes)} of {fmtBytes(u.maxBytes)}</span></div>
      <div className="dz-stk-meter__bar" role="progressbar" aria-label={`${label} storage used`} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>
    </div>
  )
}

function Body() {
  const toast = useToasts()
  const [scope, setScope] = useState<MediaScope>('personal')
  const [lib, setLib] = useState<MediaLibrary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<'all' | 'sticker' | 'image' | 'gif'>('all')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [preview, setPreview] = useState<MediaItem | null>(null)
  const [queue, setQueue] = useState<Queued[]>([])
  const [batchType, setBatchType] = useState<BatchType>('sticker')
  const [uploading, setUploading] = useState(false)
  const [copying, setCopying] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const keyN = useRef(0)
  const queueRef = useRef<Queued[]>([])
  queueRef.current = queue
  const nameMax = lib?.limits.nameMax ?? 32
  const maxFile = lib?.limits.maxFileBytes ?? 8 * 1048576

  const load = useCallback(async (s: MediaScope) => {
    try { setLib(await api.media(s)); setError(null) }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not load your stickers.') }
  }, [])
  useEffect(() => { setSelected(new Set()); setEditing(null); void load(scope) }, [scope, load])
  useEffect(() => () => queueRef.current.forEach((x) => URL.revokeObjectURL(x.url)), [])

  const items = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (lib?.items ?? []).filter((i) => (kind === 'all' || i.type === kind) && (!t || i.name.includes(t)))
  }, [lib, q, kind])
  // Own items can always be picked; in the shared library everything can (to copy it to your own library).
  const pickable = (i: MediaItem) => scope === 'shared' || i.mine
  const mineIds = useMemo(() => new Set(items.filter((i) => scope === 'shared' || i.mine).map((i) => i.id)), [items, scope])

  /* ---------- adding files ---------- */
  const addFiles = (files: FileList | File[]) => {
    const next: Queued[] = []
    let skipped = 0
    for (const file of Array.from(files)) {
      if (!OK_MIME.has(file.type)) { skipped++; continue }
      const tooBig = file.size > maxFile
      next.push({ key: ++keyN.current, file, name: nameFromFile(file, nameMax), url: URL.createObjectURL(file), state: tooBig ? 'err' : 'ready', msg: tooBig ? `Too large (max ${fmtBytes(maxFile)})` : undefined })
    }
    if (skipped) toast.err(`${skipped} file${skipped > 1 ? 's' : ''} skipped. Only PNG, JPG, GIF and WebP work.`)
    if (next.length) setQueue((c) => [...c, ...next])
  }
  const patch = (key: number, p: Partial<Queued>) => setQueue((c) => c.map((x) => (x.key === key ? { ...x, ...p } : x)))
  const drop = (key: number) => setQueue((c) => { const x = c.find((y) => y.key === key); if (x) URL.revokeObjectURL(x.url); return c.filter((y) => y.key !== key) })
  const clearQueue = () => { queue.forEach((x) => URL.revokeObjectURL(x.url)); setQueue([]) }

  const upload = async () => {
    const todo = queue.filter((x) => x.state === 'ready' || (x.state === 'err' && x.file.size <= maxFile))
    if (!todo.length) return
    setUploading(true)
    let ok = 0
    let i = 0
    const worker = async () => {
      while (i < todo.length) {
        const it = todo[i++]
        patch(it.key, { state: 'uploading', msg: undefined })
        const type = batchType === 'image' && it.file.type === 'image/gif' ? 'gif' : batchType
        try {
          const r = await api.uploadMedia(it.file, { scope, name: it.name, type })
          ok++
          patch(it.key, { state: 'done', msg: r.renamed ? `Saved as ${r.item.name}` : undefined })
        } catch (e) { patch(it.key, { state: 'err', msg: e instanceof ApiError ? e.message : 'Upload failed.' }) }
      }
    }
    await Promise.all([worker(), worker(), worker()])
    setUploading(false)
    if (ok) { toast.ok(`Added ${ok} ${ok === 1 ? 'item' : 'items'}.`); await load(scope) }
    setTimeout(() => setQueue((c) => { c.filter((x) => x.state === 'done').forEach((x) => URL.revokeObjectURL(x.url)); return c.filter((x) => x.state !== 'done') }), 1800)
  }

  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files) }

  /* ---------- item actions ---------- */
  const copyCmd = async (it: MediaItem) => {
    const cmd = `${scope === 'shared' ? '!shared_' : '!sticker_'}${it.name}`
    try { await navigator.clipboard.writeText(cmd); toast.ok(`Copied ${cmd}`) } catch { toast.err(`Copy failed. Type ${cmd} in Discord.`) }
  }
  const saveName = async () => {
    if (!editing) return
    const it = lib?.items.find((x) => x.id === editing.id)
    const name = cleanName(editing.text, nameMax)
    setEditing(null)
    if (!it || !name || name === it.name) return
    try { await api.renameMedia(it.id, scope, name); toast.ok(`Renamed to ${name}.`); await load(scope) }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not rename. Try again.') }
  }
  const share = async (it: MediaItem) => {
    try { await api.shareMedia(it.id); toast.ok(`${it.name} was copied to the shared library.`); await load(scope) }
    catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not share. Try again.') }
  }
  const copyToMine = async (ids: string[] | null) => {
    setCopying(true)
    try {
      const r = await api.copyMedia(ids)
      const renamed = r.added.filter((a) => a.name !== a.from).length
      if (r.added.length) toast.ok(`Added ${r.added.length} ${r.added.length === 1 ? 'item' : 'items'} to your library${renamed ? ` (${renamed} renamed because the name was taken)` : ''}.`)
      else if (!r.stopped && !r.failed.length) toast.err('Nothing to add.')
      if (r.stopped) toast.err(`${r.stopped}${r.remaining ? ` ${r.remaining} not copied.` : ''}`)
      else if (r.failed.length) toast.err(`Could not copy ${r.failed.length}: ${r.failed[0].name} (${r.failed[0].reason})`)
      setSelected(new Set())
      await load(scope)
    } catch (e) { toast.err(e instanceof ApiError ? e.message : 'Could not copy. Try again.') }
    finally { setCopying(false) }
  }
  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    let ok = 0
    let failed = ''
    let i = 0
    const ids = pendingDelete
    const worker = async () => {
      while (i < ids.length) {
        const id = ids[i++]
        try { await api.deleteMedia(id, scope); ok++ } catch (e) { failed = e instanceof ApiError ? e.message : 'Could not delete.' }
      }
    }
    await Promise.all([worker(), worker(), worker()])
    setDeleting(false); setPendingDelete(null); setSelected(new Set())
    if (ok) toast.ok(`Deleted ${ok} ${ok === 1 ? 'item' : 'items'}.`)
    if (failed) toast.err(failed)
    await load(scope)
  }
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const allSelected = mineIds.size > 0 && [...mineIds].every((id) => selected.has(id))

  const readyCount = queue.filter((x) => x.state === 'ready' || (x.state === 'err' && x.file.size <= maxFile)).length
  const cmdPrefix = scope === 'shared' ? '!shared_' : '!sticker_'

  if (error && !lib) return <Notice kind="err">{error}</Notice>
  if (!lib) return <Spinner />

  return (
    <div
      className={`dz-stk ${dragging ? 'is-drag' : ''}`}
      onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true) } }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false) }}
      onDrop={onDrop}
    >
      <div className="dz-stk-top">
        <Segmented<MediaScope> label="Library" value={scope} onChange={setScope} options={[{ value: 'personal', label: 'My library' }, { value: 'shared', label: 'Shared library' }]} />
        <Meter label={scope === 'shared' ? 'Shared library' : 'My library'} u={lib.usage[scope]} />
      </div>

      {queue.length > 0 && (
        <section className="dz-stk-stage" aria-label="Files ready to upload">
          <header>
            <h2>{queue.length} {queue.length === 1 ? 'file' : 'files'} to add to {scope === 'shared' ? 'the shared library' : 'your library'}</h2>
            <Segmented<BatchType> label="Add as" value={batchType} onChange={setBatchType} options={[{ value: 'sticker', label: 'Stickers' }, { value: 'image', label: 'Images' }]} />
          </header>
          <p className="dz-hint dz-hint--top">{batchType === 'sticker' ? 'Stickers are shrunk to fit 320×320 and animation is kept.' : 'Images and GIFs are kept at their original size.'} Names are used as <code>{cmdPrefix}name</code>. A name that is already taken gets a number added.</p>
          <ul className="dz-stk-queue">
            {queue.map((x) => (
              <li key={x.key} className={`is-${x.state}`}>
                <img src={x.url} alt="" width="44" height="44" />
                <div className="dz-input dz-input--prefix">
                  <span className="dz-input__prefix">{cmdPrefix}</span>
                  <input value={x.name} maxLength={nameMax} disabled={x.state === 'uploading' || x.state === 'done'} aria-label={`Name for ${x.file.name}`} onChange={(e) => patch(x.key, { name: cleanName(e.target.value, nameMax) })} />
                </div>
                <span className={`dz-stk-state ${x.state === 'err' ? 'is-err' : ''}`}>
                  {x.state === 'uploading' ? <><span className="dz-spinner dz-spinner--sm" aria-hidden="true" />Uploading</> : x.state === 'done' ? <><Ico name="check" size={16} />{x.msg ?? 'Added'}</> : x.state === 'err' ? x.msg : fmtBytes(x.file.size)}
                </span>
                <button type="button" className="dz-iconbtn" aria-label={`Remove ${x.file.name}`} disabled={x.state === 'uploading'} onClick={() => drop(x.key)}><Ico name="x" size={16} /></button>
              </li>
            ))}
          </ul>
          <div className="dz-stk-stage__actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileInput.current?.click()} disabled={uploading}>Add more</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearQueue} disabled={uploading}>Clear</button>
            <button type="button" className="btn btn-primary btn-sm dz-btn-ico" onClick={upload} disabled={uploading || !readyCount || queue.some((x) => !x.name)}>
              <Ico name="upload" size={16} />{uploading ? 'Uploading…' : `Upload ${readyCount} ${readyCount === 1 ? 'file' : 'files'}`}
            </button>
          </div>
        </section>
      )}

      <div className="dz-stk-tools">
        <div className="dz-searchbox"><Ico name="search" size={16} /><input className="dz-search" type="search" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search stickers" /></div>
        <Segmented<'all' | 'sticker' | 'image' | 'gif'> label="Type" value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, { value: 'sticker', label: 'Stickers' }, { value: 'image', label: 'Images' }, { value: 'gif', label: 'GIFs' }]} />
        {scope === 'shared' && lib.items.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm dz-btn-ico" disabled={copying} onClick={() => copyToMine(null)}><Ico name="copy" size={16} />{copying ? 'Adding…' : 'Add all to my library'}</button>
        )}
        <button type="button" className="btn btn-primary btn-sm dz-btn-ico" onClick={() => fileInput.current?.click()}><Ico name="plus" size={16} />Add stickers</button>
        <input ref={fileInput} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = '' }} />
      </div>

      {selected.size > 0 && (
        <div className="dz-stk-bulk" role="region" aria-label="Selection">
          <span><strong>{selected.size}</strong> selected</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>Clear</button>
          {scope === 'shared' && <button type="button" className="btn btn-primary btn-sm dz-btn-ico" disabled={copying} onClick={() => copyToMine([...selected])}><Ico name="copy" size={15} />{copying ? 'Adding…' : 'Add to my library'}</button>}
          {[...selected].every((id) => lib.items.find((i) => i.id === id)?.mine) && <button type="button" className="btn btn-ghost btn-sm dz-btn-ico dz-stk-del" onClick={() => setPendingDelete([...selected])}><Ico name="trash" size={15} />Delete</button>}
        </div>
      )}

      {!lib.items.length ? (
        <button type="button" className="dz-stk-empty" onClick={() => fileInput.current?.click()}>
          <Ico name="image" size={30} />
          <strong>{scope === 'shared' ? 'The shared library is empty' : 'Your library is empty'}</strong>
          <span>Drop images here or choose files. You can add many at once.</span>
        </button>
      ) : !items.length ? (
        <Notice>No stickers match your search.</Notice>
      ) : (
        <>
          {mineIds.size > 0 && (
            <label className="dz-stk-all"><input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? new Set() : new Set(mineIds))} />Select all {mineIds.size} shown</label>
          )}
          <ul className="dz-stk-grid">
            {items.map((it) => (
              <li key={it.id} className={`dz-stk-card ${selected.has(it.id) ? 'is-on' : ''}`}>
                {pickable(it) && <label className="dz-stk-check"><input type="checkbox" checked={selected.has(it.id)} onChange={() => toggle(it.id)} aria-label={`Select ${it.name}`} /></label>}
                <button type="button" className="dz-stk-thumb" onClick={() => setPreview(it)} aria-label={`Preview ${it.name}`}>
                  <Thumb id={it.id} scope={scope} name={it.name} />
                  {it.animated && <span className="dz-chip dz-stk-badge">Animated</span>}
                </button>
                <div className="dz-stk-meta">
                  {editing?.id === it.id ? (
                    <input className="dz-stk-rename" autoFocus value={editing.text} maxLength={nameMax} aria-label="New name"
                      onChange={(e) => setEditing({ id: it.id, text: cleanName(e.target.value, nameMax) })}
                      onBlur={saveName}
                      onKeyDown={(e) => { if (e.key === 'Enter') void saveName(); if (e.key === 'Escape') setEditing(null) }} />
                  ) : <strong title={it.name}>{it.name}</strong>}
                  <span className="dz-stk-sub">{it.type} · {fmtBytes(it.size)}{scope === 'shared' ? ` · ${it.addedByName}` : ''}</span>
                </div>
                <div className="dz-stk-actions">
                  <button type="button" className="dz-iconbtn" title={`Copy ${cmdPrefix}${it.name}`} aria-label={`Copy command for ${it.name}`} onClick={() => copyCmd(it)}><Ico name="copy" size={16} /></button>
                  {it.mine && <button type="button" className="dz-iconbtn" title="Rename" aria-label={`Rename ${it.name}`} onMouseDown={(e) => e.preventDefault()} onClick={() => setEditing({ id: it.id, text: it.name })}><Ico name="pencil" size={16} /></button>}
                  {scope === 'shared' && <button type="button" className="dz-iconbtn" title="Add to my library" aria-label={`Add ${it.name} to my library`} disabled={copying} onClick={() => copyToMine([it.id])}><Ico name="plus" size={16} /></button>}
                  {scope === 'personal' && <button type="button" className="dz-iconbtn" title="Copy to the shared library" aria-label={`Copy ${it.name} to the shared library`} onClick={() => share(it)}><Ico name="users" size={16} /></button>}
                  {it.mine && <button type="button" className="dz-iconbtn dz-stk-del" title="Delete" aria-label={`Delete ${it.name}`} onClick={() => setPendingDelete([it.id])}><Ico name="trash" size={16} /></button>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {preview && <Preview item={preview} scope={scope} onClose={() => setPreview(null)} />}

      {pendingDelete && (
        <div className="dz-savebar" role="region" aria-label="Confirm delete">
          <div className="dz-savebar__in">
            <span>Delete {pendingDelete.length} {pendingDelete.length === 1 ? 'item' : 'items'}? This can’t be undone.</span>
            <div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPendingDelete(null)} disabled={deleting}>Cancel</button>
              <button type="button" className="btn btn-primary btn-sm dz-btn-ico" onClick={confirmDelete} disabled={deleting}><Ico name="trash" size={16} />{deleting ? 'Deleting…' : 'Delete'}</button>
            </div>
          </div>
        </div>
      )}
      {dragging && <div className="dz-stk-drop" aria-hidden="true"><Ico name="upload" size={28} />Drop to add to {scope === 'shared' ? 'the shared library' : 'your library'}</div>}
      <Toasts toasts={toast.toasts} />
    </div>
  )
}

export function DashboardStickers() {
  usePageMeta('/nook/dashboard')
  const { state } = useSession()
  let content
  if (!DASHBOARD_CONFIGURED) content = <Notice kind="warn">The dashboard isn’t connected to the bot yet.</Notice>
  else if (state.status === 'loading') content = <Spinner />
  else if (state.status === 'out') content = <Notice>Log in to manage your stickers. <a className="text-link" href={api.loginUrl()}>Log in with Discord</a></Notice>
  else if (!state.me.media) content = <Notice>The sticker library isn’t turned on for your account. Ask the Nook owner to add your Discord ID.</Notice>
  else content = <Body />
  return (
    <div className="dz-page">
      <PageHead icon="image" tone="green" title="Stickers" sub="Your private stickers, images and GIFs, plus the library everyone shares. Send them with !sticker_name or /sticker." action={<Link className="btn btn-ghost btn-sm" to="/nook/dashboard">Servers</Link>} />
      {content}
    </div>
  )
}
