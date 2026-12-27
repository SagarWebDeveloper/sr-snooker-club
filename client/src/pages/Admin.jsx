import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const emptyBranch = {
  name: '', address: '', image: '', phone: '', whatsapp: '', openingHours: '',
  snookerTables: 0, poolTables: 0, latitude: '', longitude: '', description: ''
};
const numericFields = ['snookerTables', 'poolTables', 'latitude', 'longitude'];
const requiredFields = ['name', 'address'];

const emptyPlayer = {
  name: '', category: 'player', title: '', rank: '', photo: '',
  trophies: 0, highestBreak: 0, matchesWon: 0, bio: '', quote: '', transparentPortrait: false
};
const playerNumericFields = ['trophies', 'highestBreak', 'matchesWon'];
const playerLabels = {
  name: 'Name', title: 'Title / Specialty', rank: 'Rank (e.g. A-Grade)', photo: 'Photo URL',
  trophies: 'Trophies', highestBreak: 'Highest Break', matchesWon: 'Matches Won',
  bio: 'Bio', quote: 'Quote'
};

export default function Admin() {
  const nav = useNavigate();
  const [tab, setTab] = useState('dashboard');
  const [stats, setStats] = useState({ branches: 0, enquiries: 0, newEnquiries: 0 });
  const [enquiries, setEnquiries] = useState([]);
  const [branches, setBranches] = useState([]);
  const [players, setPlayers] = useState([]);
  const [form, setForm] = useState(emptyBranch);
  const [editId, setEditId] = useState(null);
  const [playerForm, setPlayerForm] = useState(emptyPlayer);
  const [editPlayerId, setEditPlayerId] = useState(null);
  const [msg, setMsg] = useState('');

  async function loadAll() {
    try {
      const [s, e, b, p] = await Promise.all([
        api('/stats', { auth: true }),
        api('/enquiries', { auth: true }),
        api('/branches'),
        api('/players')
      ]);
      setStats(s);
      setEnquiries(e);
      setBranches(b);
      setPlayers(p);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        localStorage.removeItem('adminToken');
        nav('/admin/login');
      } else {
        setMsg(err.message);
      }
    }
  }

  useEffect(() => {
    if (!localStorage.getItem('adminToken')) {
      nav('/admin/login');
      return;
    }
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function logout() {
    localStorage.removeItem('adminToken');
    nav('/admin/login');
  }

  async function saveBranch(e) {
    e.preventDefault();
    setMsg('');
    try {
      if (editId) await api(`/branches/${editId}`, { method: 'PUT', body: form, auth: true });
      else await api('/branches', { method: 'POST', body: form, auth: true });
      setForm(emptyBranch);
      setEditId(null);
      setMsg('Branch saved ✔');
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  function editBranch(b) {
    setForm({
      ...emptyBranch,
      ...b,
      latitude: b.latitude ?? '',
      longitude: b.longitude ?? ''
    });
    setEditId(b._id);
    setTab('branches');
    setMsg('');
  }

  async function removeBranch(id) {
    if (!window.confirm('Delete this branch?')) return;
    try {
      await api(`/branches/${id}`, { method: 'DELETE', auth: true });
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  async function savePlayer(e) {
    e.preventDefault();
    setMsg('');
    try {
      if (editPlayerId) await api(`/players/${editPlayerId}`, { method: 'PUT', body: playerForm, auth: true });
      else await api('/players', { method: 'POST', body: playerForm, auth: true });
      setPlayerForm(emptyPlayer);
      setEditPlayerId(null);
      setMsg('Player saved ✔');
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  function editPlayer(p) {
    setPlayerForm({ ...emptyPlayer, ...p });
    setEditPlayerId(p._id);
    setTab('players');
    setMsg('');
  }

  async function removePlayer(id) {
    if (!window.confirm('Delete this player?')) return;
    try {
      await api(`/players/${id}`, { method: 'DELETE', auth: true });
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  async function setStatus(id, status) {
    try {
      await api(`/enquiries/${id}`, { method: 'PATCH', body: { status }, auth: true });
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  return (
    <section className="section admin">
      <div className="admin-head">
        <h2>Admin Dashboard</h2>
        <button className="btn" onClick={logout}>Logout</button>
      </div>

      <div className="tabs">
        {['dashboard', 'enquiries', 'branches', 'players'].map((t) => (
          <button
            key={t}
            className={`btn ${tab === t ? 'solid' : ''}`}
            onClick={() => setTab(t)}
          >
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {msg && <p className="notice">{msg}</p>}

      {tab === 'dashboard' && (
        <div className="grid stats-grid">
          <div className="card pad"><h3>{stats.branches}</h3><p className="muted">Total branches</p></div>
          <div className="card pad"><h3>{stats.players}</h3><p className="muted">Total players</p></div>
          <div className="card pad"><h3>{stats.enquiries}</h3><p className="muted">Total enquiries</p></div>
          <div className="card pad"><h3>{stats.newEnquiries}</h3><p className="muted">New enquiries</p></div>
        </div>
      )}

      {tab === 'enquiries' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th><th>Contact</th><th>Branch</th><th>Message</th><th>Date</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.length === 0 && (
                <tr><td colSpan="6" className="muted">No enquiries yet.</td></tr>
              )}
              {enquiries.map((en) => (
                <tr key={en._id}>
                  <td>{en.name}</td>
                  <td>{en.email}<br /><span className="muted small">{en.phone}</span></td>
                  <td>{en.branch || '—'}</td>
                  <td className="msg">{en.message}</td>
                  <td className="small">{new Date(en.createdAt).toLocaleString()}</td>
                  <td>
                    <select value={en.status} onChange={(e) => setStatus(en._id, e.target.value)}>
                      <option value="new">new</option>
                      <option value="read">read</option>
                      <option value="closed">closed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'branches' && (
        <>
          <form className="card pad form-grid" onSubmit={saveBranch}>
            <h3>{editId ? 'Edit branch' : 'Add branch'}</h3>
            {Object.keys(emptyBranch).map((k) =>
              k === 'description' ? (
                <textarea
                  key={k}
                  placeholder="Description"
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              ) : (
                <input
                  key={k}
                  placeholder={k}
                  type={numericFields.includes(k) ? 'number' : 'text'}
                  step="any"
                  required={requiredFields.includes(k)}
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              )
            )}
            <div className="btn-row">
              <button className="btn solid" type="submit">{editId ? 'Update' : 'Save'}</button>
              {editId && (
                <button
                  className="btn"
                  type="button"
                  onClick={() => { setForm(emptyBranch); setEditId(null); }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Address</th><th>Tables</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {branches.length === 0 && (
                  <tr><td colSpan="4" className="muted">No branches yet.</td></tr>
                )}
                {branches.map((b) => (
                  <tr key={b._id}>
                    <td>{b.name}</td>
                    <td className="msg">{b.address}</td>
                    <td>🎱 {b.snookerTables} · 🎯 {b.poolTables}</td>
                    <td>
                      <div className="btn-row">
                        <button className="btn" onClick={() => editBranch(b)}>Edit</button>
                        <button className="btn danger" onClick={() => removeBranch(b._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'players' && (
        <>
          <form className="card pad form-grid" onSubmit={savePlayer}>
            <h3>{editPlayerId ? 'Edit player' : 'Add player'}</h3>
            <select
              aria-label="Category"
              value={playerForm.category}
              onChange={(e) => setPlayerForm({ ...playerForm, category: e.target.value })}
            >
              <option value="player">Player (The Squad)</option>
              <option value="champion">Champion (Hall of Fame)</option>
            </select>
            {Object.keys(emptyPlayer).filter((k) => k !== 'category' && k !== 'transparentPortrait').map((k) =>
              k === 'bio' ? (
                <textarea
                  key={k}
                  placeholder={playerLabels[k]}
                  value={playerForm[k]}
                  onChange={(e) => setPlayerForm({ ...playerForm, [k]: e.target.value })}
                />
              ) : (
                <input
                  key={k}
                  placeholder={playerLabels[k]}
                  type={playerNumericFields.includes(k) ? 'number' : 'text'}
                  min={playerNumericFields.includes(k) ? 0 : undefined}
                  required={k === 'name'}
                  value={playerForm[k]}
                  onChange={(e) => setPlayerForm({ ...playerForm, [k]: e.target.value })}
                />
              )
            )}
            <label className="small muted">
              <input
                type="checkbox"
                checked={!!playerForm.transparentPortrait}
                onChange={(e) => setPlayerForm({ ...playerForm, transparentPortrait: e.target.checked })}
              />{' '}
              Transparent PNG portrait
            </label>
            <div className="btn-row">
              <button className="btn solid" type="submit">{editPlayerId ? 'Update' : 'Save'}</button>
              {editPlayerId && (
                <button
                  className="btn"
                  type="button"
                  onClick={() => { setPlayerForm(emptyPlayer); setEditPlayerId(null); }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Category</th><th>Title / Specialty</th><th>Break</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {players.length === 0 && (
                  <tr><td colSpan="5" className="muted">No players yet. Add one above.</td></tr>
                )}
                {players.map((p) => (
                  <tr key={p._id}>
                    <td>{p.name}</td>
                    <td>{p.category === 'champion' ? 'Champion' : 'Player'}</td>
                    <td className="msg">{p.title || p.specialty || '—'}</td>
                    <td>{p.highestBreak || 0}</td>
                    <td>
                      <div className="btn-row">
                        <button className="btn" onClick={() => editPlayer(p)}>Edit</button>
                        <button className="btn danger" onClick={() => removePlayer(p._id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
