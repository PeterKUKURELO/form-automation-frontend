import { useEffect, useMemo, useRef, useState } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

type IconName =
  | 'activity' | 'alert' | 'arrow' | 'check' | 'clock' | 'download'
  | 'excel' | 'file' | 'moon' | 'search' | 'sparkles' | 'sun'
  | 'trash' | 'upload' | 'users' | 'x';

function Icon({ name, size = 18, strokeWidth = 1.8 }: { name: IconName; size?: number; strokeWidth?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    activity: <path d="M4 13h3l2-7 4 12 2-5h5" />,
    alert: <><path d="M12 9v4m0 4h.01" /><path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" /></>,
    arrow: <path d="m9 18 6-6-6-6" />,
    check: <path d="m5 12 4 4L19 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M5 20h14" /></>,
    excel: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 12l4 6m0-6-4 6" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8m-8 4h6" /></>,
    moon: <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    sparkles: <><path d="m12 3-1.2 3.8L7 8l3.8 1.2L12 13l1.2-3.8L17 8l-3.8-1.2L12 3Z" /><path d="m5 14-.7 2.3L2 17l2.3.7L5 20l.7-2.3L8 17l-2.3-.7L5 14Z" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    trash: <><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6" /></>,
    upload: <><path d="M12 16V4m0 0L7 9m5-5 5 5" /><path d="M5 20h14" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
    x: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

type Status = 'Exitoso' | 'Inconsistente' | 'Fallido' | 'Pendiente' | 'Llenando' | 'Validando' | 'Detenido';
type DataMap = Record<string, unknown>;
type BackendError = { campo?: string; mensaje?: string; valor?: unknown };

type RecordItem = {
  row: number;
  name: string;
  phone: string;
  zone: string;
  stage: string;
  status: Status;
  received: DataMap;
  prepared?: DataMap;
  errors?: BackendError[];
  error?: string;
};

type LiveField = { key: string; label: string; value: unknown; completed: boolean };
type Totals = { total: number; valid: number; invalid: number };
type BackendEvent = DataMap & { evento?: string };

const fieldDefinitions = [
  ['codigo', 'Código'], ['nombre', 'Nombre'], ['apellido', 'Apellido'],
  ['esPrimerHijo', 'Es primer hijo'], ['fechaNacimiento', 'Fecha de nacimiento'],
  ['sexo', 'Sexo'], ['correo', 'Correo'], ['numeroCelular', 'Celular'],
  ['departamento', 'Departamento'], ['consentimientos', 'Consentimientos'],
] as const;

const text = (value: unknown) => value === null || value === undefined || value === '' ? '—' : Array.isArray(value) ? value.join(', ') : String(value);
const valueFrom = (data: DataMap, ...keys: string[]) => keys.map((key) => data[key]).find((value) => value !== undefined && value !== null);
const initials = (name: string) => name.split(' ').filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || '—';
const fileSize = (bytes: number) => bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
const duration = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
const finishTime = (remainingSeconds: number) => new Date(Date.now() + remainingSeconds * 1000).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

function StatusBadge({ status }: { status: Status }) {
  return <span className={`status status-${status.toLowerCase()}`}>{status === 'Llenando' && <i />} {status}</span>;
}

function AppHeader({ dark, setDark, availability }: { dark: boolean; setDark: (value: boolean) => void; availability: boolean | null }) {
  const label = availability === null ? 'Comprobando backend' : availability ? 'Sistema disponible' : 'Backend desconectado';
  return <header className="topbar">
    <div className="brand"><div className="logo"><Icon name="excel" size={23} /></div><div><h1>Camila Automation</h1><p>Registros inteligentes, resultados en tiempo real</p></div></div>
    <div className="header-actions"><div className={`availability ${availability === false ? 'unavailable' : availability === null ? 'checking' : ''}`}><span />{label}</div><button className="icon-button" onClick={() => setDark(!dark)} aria-label={dark ? 'Activar modo claro' : 'Activar modo oscuro'}><Icon name={dark ? 'sun' : 'moon'} /></button></div>
  </header>;
}

function UploadCard({ file, processing, stopping, total, onSelect, onRemove, onProcess, onStop }: {
  file: File | null; processing: boolean; stopping: boolean; total: number; onSelect: (file: File) => void; onRemove: () => void; onProcess: (headless: boolean) => void; onStop: () => void;
}) {
  const [headless, setHeadless] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const select = (candidate?: File) => { if (candidate) onSelect(candidate); };
  return <section className="card upload-card">
    <div className="section-heading"><div><span className="eyebrow">NUEVO PROCESO</span><h2>Carga tu archivo de pacientes</h2><p>Validaremos la información antes de iniciar la automatización.</p></div>{file && <span className="ready-pill"><Icon name="check" size={14} /> Archivo listo</span>}</div>
    {!file ? <div className="dropzone" onClick={() => input.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); select(event.dataTransfer.files[0]); }}>
      <div className="upload-icon"><Icon name="upload" size={26} /></div><h3>Arrastra tu archivo Excel aquí</h3><p>Formato .xlsx · Máximo 200 registros</p><button className="button secondary" type="button">Seleccionar archivo</button><input ref={input} type="file" accept=".xlsx" hidden onChange={(event) => { select(event.target.files?.[0]); event.target.value = ''; }} />
    </div> : <div className="selected-file">
      <div className="file-icon"><Icon name="excel" size={24} /></div><div className="file-copy"><strong>{file.name}</strong><span>{fileSize(file.size)}{total > 0 ? ` · ${total} registros detectados` : ''}</span></div><button className="text-button" disabled={processing} onClick={() => input.current?.click()}>Reemplazar</button><button className="icon-button small" disabled={processing} onClick={onRemove} aria-label="Eliminar archivo"><Icon name="trash" size={16} /></button><input ref={input} type="file" accept=".xlsx" hidden onChange={(event) => { select(event.target.files?.[0]); event.target.value = ''; }} />
    </div>}
    <div className="upload-footer"><label className="switch-row"><button type="button" className={`switch ${headless ? 'on' : ''}`} onClick={() => setHeadless(!headless)} role="switch" aria-checked={headless} disabled={processing}><span /></button><span><strong>Ejecutar navegador en segundo plano</strong><small>Puedes seguir trabajando mientras procesamos el archivo.</small></span></label><div className="process-actions">{processing && <button className="button danger" disabled={stopping} onClick={onStop}><Icon name="x" size={16} />{stopping ? 'Deteniendo...' : 'Detener'}</button>}<button className="button primary process-button" disabled={!file || processing} onClick={() => onProcess(headless)}>{processing ? <><span className="spinner" /> Procesando archivo...</> : <><Icon name="sparkles" size={17} /> Procesar archivo</>}</button></div></div>
  </section>;
}

function SummaryCards({ totals, records }: { totals: Totals; records: RecordItem[] }) {
  const successful = records.filter((record) => record.status === 'Exitoso').length;
  const inconsistent = Math.max(totals.invalid, records.filter((record) => record.status === 'Inconsistente').length);
  const failed = records.filter((record) => record.status === 'Fallido').length;
  const pending = Math.max(totals.total - successful - inconsistent - failed, 0);
  const items = [
    { label: 'Total registros', value: totals.total, icon: 'users' as IconName, tone: 'pink' },
    { label: 'Válidos', value: totals.valid, icon: 'check' as IconName, tone: 'pink' },
    { label: 'Inconsistentes', value: inconsistent, icon: 'alert' as IconName, tone: 'amber' },
    { label: 'Exitosos', value: successful, icon: 'check' as IconName, tone: 'green' },
    { label: 'Fallidos', value: failed, icon: 'x' as IconName, tone: 'red' },
    { label: 'Pendientes', value: pending, icon: 'clock' as IconName, tone: 'gray' },
  ];
  return <section className="summary-grid">{items.map((item) => <article className="summary-card card" key={item.label}><div className={`summary-icon ${item.tone}`}><Icon name={item.icon} size={17} /></div><div><strong>{item.value.toString().padStart(2, '0')}</strong><span>{item.label}</span></div></article>)}</section>;
}

function ProgressCard({ total, completed, elapsed, batch, processing }: { total: number; completed: number; elapsed: number; batch: string; processing: boolean }) {
  const progress = total ? Math.min(100, Math.round((completed / total) * 100)) : 0;
  const processLabel = batch.includes('detenido') ? 'Detenido' : processing ? 'Procesando' : 'Finalizado';
  const remainingSeconds = processing && completed > 0 && elapsed > 0
    ? Math.max(0, Math.ceil((elapsed / completed) * (total - completed)))
    : null;
  const estimate = remainingSeconds === null
    ? 'Calculando tiempo estimado...'
    : `Aprox. ${duration(remainingSeconds)} restantes · termina ${finishTime(remainingSeconds)}`;
  return <section className="card progress-card">
    <div className="progress-main"><div className="progress-title"><div className="pulse-icon"><Icon name="activity" size={18} /></div><div><h2>Progreso del procesamiento</h2><p>Los registros se actualizan en tiempo real</p></div></div><div className="progress-value">{progress}<span>%</span></div></div><div className="bar"><span style={{ width: `${progress}%` }} /></div>
    <div className="progress-meta"><span><strong>{completed} de {total}</strong> registros completados</span><div className="meta-group"><span title="Tiempo transcurrido"><Icon name="clock" size={15} /> {duration(elapsed)}</span>{processing && <span className="time-estimate">{estimate}</span>}{batch && <span className="batch-label">{batch}</span>}<span className={`process-state ${processing ? '' : 'is-paused'}`}><i />{processLabel}</span></div></div>
  </section>;
}

function CurrentRecord({ record, fields, processing }: { record: RecordItem; fields: LiveField[]; processing: boolean }) {
  return <section className="card current-card">
    <div className="patient-panel"><div><span className="eyebrow">REGISTRO EN PROCESO</span><div className="patient-identity"><div className="avatar">{initials(record.name)}</div><div><h2>{record.name}</h2><p>Fila {record.row} del archivo Excel</p></div></div><div className="stage-label"><span>Etapa actual</span><StatusBadge status={record.status} /></div></div><dl className="patient-data"><div><dt>Celular</dt><dd>{record.phone || '—'}</dd></div><div><dt>Zona</dt><dd>{record.zone || '—'}</dd></div><div><dt>Departamento</dt><dd>{text(record.prepared?.departamento)}</dd></div></dl><div className="skip-note"><Icon name="sparkles" size={16} /><span>Las filas inconsistentes se omiten automáticamente sin detener el proceso.</span></div></div>
    <div className="live-form"><div className="form-header"><div><h3>Formulario en vivo</h3><p>Datos recibidos desde el backend</p></div><span className="live-pill"><i /> {processing ? 'EN VIVO' : 'FINALIZADO'}</span></div><div className="fields">{fields.length ? fields.map((field, index) => {
      const filling = processing && !field.completed && fields.slice(0, index).every((item) => item.completed);
      const state = field.completed ? 'done' : filling ? 'filling' : 'pending';
      return <div className={`field-row ${state}`} key={field.key}><div className="step-marker">{field.completed ? <Icon name="check" size={13} strokeWidth={2.5} /> : <span>{index + 1}</span>}</div><div><label>{field.label}</label><strong>{state === 'pending' ? 'Pendiente' : text(field.value)}</strong></div>{filling && <span className="typing">Completando...</span>}</div>;
    }) : <div className="empty-state"><Icon name="clock" size={24} /><strong>Preparando datos</strong><p>Los campos aparecerán al iniciar el llenado.</p></div>}</div></div>
  </section>;
}

const tabs = ['Todos', 'Exitosos', 'Inconsistentes', 'Fallidos', 'Pendientes'] as const;

function downloadReport(records: RecordItem[]) {
  const escape = (value: unknown) => `"${text(value).replace(/"/g, '""')}"`;
  const rows = [['Fila', 'Paciente', 'Celular', 'Zona', 'Etapa', 'Estado', 'Error'], ...records.map((record) => [record.row, record.name, record.phone, record.zone, record.stage, record.status, record.error || record.errors?.map((item) => `${item.campo}: ${item.mensaje}`).join('; ') || ''])];
  const blob = new Blob([`\uFEFF${rows.map((row) => row.map(escape).join(',')).join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `reporte-procesamiento-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function RecordsTable({ records, onDetail }: { records: RecordItem[]; onDetail: (record: RecordItem) => void }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Todos');
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => records.filter((record) => {
    const statusByTab: Partial<Record<(typeof tabs)[number], Status>> = { Exitosos: 'Exitoso', Inconsistentes: 'Inconsistente', Fallidos: 'Fallido', Pendientes: 'Pendiente' };
    return (tab === 'Todos' || record.status === statusByTab[tab]) && `${record.name} ${record.phone} ${record.row}`.toLowerCase().includes(query.toLowerCase());
  }), [records, tab, query]);
  const counts = { Todos: records.length, Exitosos: records.filter((record) => record.status === 'Exitoso').length, Inconsistentes: records.filter((record) => record.status === 'Inconsistente').length, Fallidos: records.filter((record) => record.status === 'Fallido').length, Pendientes: records.filter((record) => record.status === 'Pendiente').length };
  return <section className="card records-card"><div className="records-heading"><div><h2>Registros del archivo</h2><p>Consulta el estado individual de cada paciente.</p></div><button className="button outline" disabled={!records.length} onClick={() => downloadReport(records)}><Icon name="download" size={16} /> Descargar reporte</button></div><div className="records-tools"><div className="search"><Icon name="search" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, fila o celular..." /></div><div className="tabs">{tabs.map((item) => <button key={item} onClick={() => setTab(item)} className={tab === item ? 'active' : ''}>{item}<span>{counts[item]}</span></button>)}</div></div>
    <div className="desktop-table"><table><thead><tr><th>Fila</th><th>Paciente</th><th>Celular</th><th>Zona</th><th>Etapa</th><th>Estado</th><th></th></tr></thead><tbody>{filtered.map((record) => <tr key={record.row}><td><span className="row-number">{record.row}</span></td><td><div className="table-patient"><span>{initials(record.name)}</span><strong>{record.name}</strong></div></td><td>{record.phone || '—'}</td><td>{record.zone || '—'}</td><td className="muted">{record.stage}</td><td><StatusBadge status={record.status} /></td><td><button className="detail-button" onClick={() => onDetail(record)}>Ver detalle <Icon name="arrow" size={14} /></button></td></tr>)}</tbody></table></div>
    <div className="mobile-records">{filtered.map((record) => <article key={record.row}><div className="mobile-record-top"><div className="table-patient"><span>{initials(record.name)}</span><div><strong>{record.name}</strong><small>Fila {record.row}</small></div></div><StatusBadge status={record.status} /></div><div className="mobile-record-data"><span>{record.phone || '—'}</span><span>{record.zone || '—'}</span><span>{record.stage}</span></div><button className="detail-button" onClick={() => onDetail(record)}>Ver detalle <Icon name="arrow" size={14} /></button></article>)}</div>
    {!filtered.length && <div className="empty-state"><Icon name="search" size={26} /><strong>No encontramos registros</strong><p>Los registros aparecerán aquí a medida que el backend los procese.</p></div>}<div className="pagination"><span>Mostrando {filtered.length} de {records.length} registros recibidos</span></div>
  </section>;
}

function DataSection({ title, data }: { title: string; data?: DataMap }) {
  if (!data || !Object.keys(data).length) return null;
  return <div className="detail-section"><h3>{title}</h3><dl>{Object.entries(data).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{text(value)}</dd></div>)}</dl></div>;
}

function DetailPanel({ record, onClose }: { record: RecordItem; onClose: () => void }) {
  const issues: BackendError[] = record.errors?.length ? record.errors : record.error ? [{ mensaje: record.error }] : [];
  return <div className="overlay" onMouseDown={onClose}><aside className="detail-panel" onMouseDown={(event) => event.stopPropagation()}><div className="drawer-header"><div><span className="eyebrow">DETALLE DEL REGISTRO</span><h2>{record.name}</h2><p>Fila {record.row} del archivo Excel</p></div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><Icon name="x" /></button></div><div className="drawer-status"><span>Estado general</span><StatusBadge status={record.status} /></div><DataSection title="Datos recibidos desde Excel" data={record.received} /><DataSection title="Datos preparados para el formulario" data={record.prepared} />{!!issues.length && <div className="issue-box"><div><Icon name="alert" size={17} /><strong>Detalle del error</strong></div>{issues.map((issue, index) => <p key={`${issue.campo}-${index}`}>{issue.campo ? `${issue.campo}: ` : ''}{issue.mensaje || record.error}{issue.valor !== undefined ? ` (valor: ${text(issue.valor)})` : ''}</p>)}</div>}<div className="detail-section timeline"><h3>Proceso</h3><div><i /><span><strong>Validación inicial</strong><small>Datos recibidos</small></span></div>{record.prepared && <div><i /><span><strong>Preparación de datos</strong><small>Valores calculados</small></span></div>}<div className="current"><i /><span><strong>{record.stage}</strong><small>Estado actual</small></span></div></div></aside></div>;
}

function CompletionModal({ totals, records, elapsed, onClose, onReset }: { totals: Totals; records: RecordItem[]; elapsed: number; onClose: () => void; onReset: () => void }) {
  const successful = records.filter((record) => record.status === 'Exitoso').length;
  const inconsistent = records.filter((record) => record.status === 'Inconsistente').length;
  const failed = records.filter((record) => record.status === 'Fallido').length;
  return <div className="overlay completion-overlay" onMouseDown={onClose}><div className="completion-modal card" onMouseDown={(event) => event.stopPropagation()}><button className="icon-button close-modal" onClick={onClose}><Icon name="x" /></button><div className="success-mark"><Icon name="check" size={30} strokeWidth={2.3} /></div><span className="eyebrow">PROCESO FINALIZADO</span><h2>Procesamiento completado</h2><p>Todos los registros fueron revisados. Tu reporte ya está disponible.</p><div className="completion-stats"><div><strong>{totals.total}</strong><span>Total procesado</span></div><div><strong className="green-text">{successful}</strong><span>Exitosos</span></div><div><strong className="red-text">{failed}</strong><span>Fallidos</span></div><div><strong className="amber-text">{inconsistent}</strong><span>Inconsistentes</span></div></div><div className="duration"><Icon name="clock" size={16} /> Duración total: <strong>{duration(elapsed)}</strong></div><div className="modal-actions"><button className="button outline" onClick={() => downloadReport(records)}><Icon name="download" size={16} /> Descargar reporte</button><button className="button primary" onClick={onReset}>Procesar otro archivo</button></div></div></div>;
}

async function readEventStream(response: Response, onEvent: (event: BackendEvent) => void) {
  if (!response.body) throw new Error('El navegador no pudo abrir el stream de resultados.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const blocks = buffer.split(/\r?\n\r?\n/);
    buffer = blocks.pop() || '';
    for (const block of blocks) {
      const payload = block.split(/\r?\n/).filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n');
      if (payload) onEvent(JSON.parse(payload) as BackendEvent);
    }
    if (done) break;
  }
}

export default function App() {
  const [dark, setDark] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [totals, setTotals] = useState<Totals>({ total: 0, valid: 0, invalid: 0 });
  const [currentRow, setCurrentRow] = useState<number | null>(null);
  const [fields, setFields] = useState<LiveField[]>([]);
  const [batch, setBatch] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [detail, setDetail] = useState<RecordItem | null>(null);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const check = async () => {
      try { const response = await fetch(`${API_URL}/health`); if (active) setAvailable(response.ok); }
      catch { if (active) setAvailable(false); }
    };
    check();
    const timer = window.setInterval(check, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!processing || startedAt === null) return;
    const update = () => setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [processing, startedAt]);

  const upsertRecord = (row: number, patch: Partial<RecordItem>) => setRecords((previous) => {
    const existing = previous.find((record) => record.row === row);
    const created: RecordItem = { row, name: `Fila ${row}`, phone: '', zone: '', stage: 'En espera', status: 'Pendiente', received: {}, ...patch };
    const next = existing ? previous.map((record) => record.row === row ? { ...record, ...patch } : record) : [...previous, created];
    return next.sort((a, b) => a.row - b.row);
  });

  const handleEvent = (event: BackendEvent) => {
    const eventName = String(event.evento || '');
    const row = Number(event.fila || 0);
    const data = (event.datos && typeof event.datos === 'object' ? event.datos : {}) as DataMap;
    if (eventName === 'inicio') setTotals({ total: Number(event.total || 0), valid: Number(event.validos || 0), invalid: Number(event.invalidos || 0) });
    if (eventName === 'batch_inicio') setBatch(`Lote ${text(event.lote)}`);
    if (eventName === 'batch_pausa') setBatch(text(event.mensaje));
    if (eventName === 'procesando' && row) {
      const status: Status = event.etapa === 'validacion' ? 'Validando' : 'Llenando';
      upsertRecord(row, { name: text(event.nombre), phone: text(valueFrom(data, 'Numero', 'Número Celular')), zone: text(valueFrom(data, 'Zona')), stage: event.etapa === 'validacion' ? 'Validación' : 'Llenado de formulario', status, received: data });
      setCurrentRow(row);
      setFields([]);
    }
    if (eventName === 'registro_preparado' && row) {
      upsertRecord(row, { prepared: data, stage: 'Formulario', status: 'Llenando' });
      setFields(fieldDefinitions.map(([key, label]) => ({ key, label, value: data[key], completed: false })));
    }
    if (eventName === 'campo') {
      const key = String(event.campo || '');
      setFields((previous) => previous.map((field) => field.key === key ? { ...field, value: event.valor, completed: true } : field));
    }
    if (eventName === 'resultado' && row) {
      const success = Boolean(event.success);
      const inconsistent = event.etapa === 'validacion';
      upsertRecord(row, { stage: success ? 'Completado' : inconsistent ? 'Validación' : text(event.etapa || 'Error'), status: success ? 'Exitoso' : inconsistent ? 'Inconsistente' : 'Fallido', error: event.error ? text(event.error) : undefined, errors: Array.isArray(event.errores) ? event.errores as BackendError[] : undefined, prepared: inconsistent ? undefined : data });
    }
    if (eventName === 'error') { setError(text(event.mensaje)); setProcessing(false); }
    if (eventName === 'error_batch') setError(text(event.mensaje));
    if (eventName === 'deteniendo') { setStopping(true); setBatch(text(event.mensaje)); }
    if (eventName === 'detenido') {
      setStopping(false);
      setProcessing(false);
      setBatch(text(event.mensaje));
      setRecords((previous) => previous.map((record) => ['Llenando', 'Validando'].includes(record.status) ? { ...record, status: 'Detenido', stage: 'Detenido por el usuario' } : record));
    }
    if (eventName === 'fin') { setProcessing(false); setComplete(true); setBatch('Procesamiento finalizado'); }
  };

  const start = async (headless: boolean) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) { setError('Selecciona un archivo con formato .xlsx.'); return; }
    setProcessing(true); setStopping(false); setComplete(false); setError(''); setRecords([]); setTotals({ total: 0, valid: 0, invalid: 0 }); setCurrentRow(null); setFields([]); setBatch('Iniciando'); setElapsed(0); setStartedAt(Date.now());
    const form = new FormData();
    form.append('file', file);
    form.append('headless', String(headless));
    try {
      const response = await fetch(`${API_URL}/upload/`, { method: 'POST', body: form });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({})) as { detail?: string };
        throw new Error(payload.detail || `El backend respondió con estado ${response.status}.`);
      }
      await readEventStream(response, handleEvent);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'No se pudo conectar con el backend.');
    } finally { setProcessing(false); setStopping(false); }
  };

  const stop = async () => {
    if (!processing || stopping) return;
    setStopping(true);
    setBatch('Solicitando detención...');
    try {
      const response = await fetch(`${API_URL}/stop`, { method: 'POST' });
      if (!response.ok) throw new Error(`El backend respondió con estado ${response.status}.`);
    } catch (stopError) {
      setStopping(false);
      setError(stopError instanceof Error ? stopError.message : 'No se pudo detener el proceso.');
    }
  };

  const reset = () => { setComplete(false); setStopping(false); setFile(null); setRecords([]); setTotals({ total: 0, valid: 0, invalid: 0 }); setCurrentRow(null); setFields([]); setBatch(''); setElapsed(0); setStartedAt(null); setError(''); };
  const completed = records.filter((record) => ['Exitoso', 'Inconsistente', 'Fallido'].includes(record.status)).length;
  const current = records.find((record) => record.row === currentRow) || null;

  return <div className={dark ? 'app dark' : 'app'}><AppHeader dark={dark} setDark={setDark} availability={available} /><main><UploadCard file={file} processing={processing} stopping={stopping} total={totals.total} onSelect={(selected) => { setFile(selected); setError(''); }} onRemove={reset} onProcess={start} onStop={stop} />{error && <div className="connection-error"><Icon name="alert" size={18} /><div><strong>No se pudo completar la operación</strong><span>{error}</span><small>Backend configurado: {API_URL}</small></div></div>}{(processing || records.length > 0 || totals.total > 0) ? <><SummaryCards totals={totals} records={records} /><ProgressCard total={totals.total} completed={completed} elapsed={elapsed} batch={batch} processing={processing} />{current && <CurrentRecord record={current} fields={fields} processing={processing} />}<RecordsTable records={records} onDetail={setDetail} /></> : <section className="welcome-hint"><div><Icon name="file" size={23} /></div><p><strong>Tu espacio de monitoreo aparecerá aquí</strong><span>Selecciona un archivo Excel para comenzar.</span></p></section>}</main><footer><span>Camila Automation</span><span>Backend: {API_URL} · Actualización en tiempo real</span></footer>{detail && <DetailPanel record={records.find((record) => record.row === detail.row) || detail} onClose={() => setDetail(null)} />}{complete && <CompletionModal totals={totals} records={records} elapsed={elapsed} onClose={() => setComplete(false)} onReset={reset} />}</div>;
}
