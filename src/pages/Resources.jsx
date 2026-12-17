import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ICON, useStore } from '../store.jsx';
import { isAdmin } from '../api.js';
import { Chips, ErrorState, Modal, Pill, Skel, useLoad } from '../components/ui.jsx';

const STATUSES = ['Available', 'Unavailable', 'Maintenance'];
const Thumb = ({ r, h }) => <div className="thumb" style={h ? { height: h } : undefined}>{r.img ? <img src={r.img} alt="" /> : ICON[r.cat]}</div>;

export default function Resources() {
  const { user, resources, setResources, toast } = useStore();
  const nav = useNavigate();
  const admin = isAdmin(user);
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [st, setSt] = useState('');
  const [detail, setDetail] = useState(null);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const [load, retry] = useLoad(
    () => resources.filter((r) => (cat === 'All' || r.cat === cat) && (!st || r.st === st) && r.name.toLowerCase().includes(q.toLowerCase())),
    [resources, cat, q, st]
  );

  const save = (d) => {
    setResources((rs) => (edit.id ? rs.map((r) => (r.id === edit.id ? { ...r, ...d } : r)) : [...rs, { id: Date.now(), ...d }]));
    setEdit(null);
    toast('Resource saved');
  };

  return (
    <>
      <div className="row sb"><h1>Resources</h1>{admin && <button onClick={() => setEdit({})}>Add resource</button>}</div>
      <Chips options={['All', ...Object.keys(ICON)]} value={cat} onChange={setCat} />
      <div className="row filters">
        <input placeholder="Search resources" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search resources" />
        <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Availability">
          <option value="">Any status</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="grid">
        {load.loading ? <Skel h={220} n={4} />
          : load.error ? <ErrorState what="resources" retry={retry} />
          : load.data.length ? load.data.map((r) => (
            <div key={r.id} className="card">
              <Thumb r={r} />
              <div className="row sb"><b>{r.name}</b><Pill s={r.st} /></div>
              <Pill>{r.cat}</Pill>
              <p className="muted">{r.spec}</p>
              <div className="row">
                <button className="ghost" onClick={() => setDetail(r)}>Details</button>
                {admin && <><button className="ghost" onClick={() => setEdit(r)}>Edit</button><button className="ghost" onClick={() => setDel(r)}>Delete</button></>}
              </div>
            </div>))
          : <p className="muted">No resources match your filters.</p>}
      </div>

      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)}>
          <Thumb r={detail} h={200} />
          <div className="row"><Pill>{detail.cat}</Pill><Pill s={detail.st} /></div>
          <p>{detail.desc}</p>
          <p><b>Location / pickup:</b> {detail.loc}<br /><b>Details:</b> {detail.spec}</p>
          <p className="muted">{detail.st === 'Available' ? 'Open for booking, subject to admin approval.' : 'Not bookable right now.'}</p>
          <div className="row">
            <button disabled={detail.st !== 'Available'} onClick={() => nav(`/book?resource=${detail.id}`)}>Book Resource</button>
            <button className="ghost" onClick={() => setDetail(null)}>Close</button>
          </div>
        </Modal>
      )}
      {edit && <ResourceForm initial={edit} onClose={() => setEdit(null)} onSave={save} />}
      {del && (
        <Modal title="Delete resource?" onClose={() => setDel(null)}>
          <p>“{del.name}” will be removed permanently.</p>
          <div className="row">
            <button className="danger" onClick={() => { setResources((rs) => rs.filter((r) => r.id !== del.id)); setDel(null); toast('Resource deleted'); }}>Delete</button>
            <button className="ghost" onClick={() => setDel(null)}>Cancel</button>
          </div>
        </Modal>
      )}
    </>
  );
}

function ResourceForm({ initial, onClose, onSave }) {
  const [f, setF] = useState({ name: '', cat: 'Rooms', desc: '', spec: '', loc: '', st: 'Available', img: '', ...initial });
  const fileRef = useRef(null);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const pick = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const fr = new FileReader();
    fr.onload = () => setF((s) => ({ ...s, img: fr.result }));
    fr.readAsDataURL(file);
  };
  return (
    <Modal title={initial.id ? 'Edit resource' : 'Add resource'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); const { id, ...d } = f; onSave(d); }}>
        <label>Name<input value={f.name} onChange={set('name')} required /></label>
        <label>Category<select value={f.cat} onChange={set('cat')}>{Object.keys(ICON).map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Description<textarea rows={2} value={f.desc} onChange={set('desc')} /></label>
        <label>Capacity / quantity / details<input value={f.spec} onChange={set('spec')} required /></label>
        <label>Location / pickup point<input value={f.loc} onChange={set('loc')} /></label>
        <label>Availability status<select value={f.st} onChange={set('st')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <span className="lbl">Photo</span>
        <div className="drop" role="button" tabIndex={0}
          onClick={() => fileRef.current.click()}
          onKeyDown={(e) => e.key === 'Enter' && fileRef.current.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
          {f.img ? (
            <>
              <img src={f.img} alt="Preview" />
              <div className="row center-row">
                <button type="button" className="ghost sm">Replace</button>
                <button type="button" className="ghost sm" onClick={(e) => { e.stopPropagation(); setF((s) => ({ ...s, img: '' })); }}>Remove</button>
              </div>
            </>
          ) : 'Drop a photo here or click to choose one'}
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0])} />
        <div className="row mt"><button>Save resource</button><button type="button" className="ghost" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}
