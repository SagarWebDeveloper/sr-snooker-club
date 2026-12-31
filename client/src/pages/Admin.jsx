import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { owner } from '../data/club.js';

const emptyBranch = {
  name: '', address: '', image: '', phone: '', whatsapp: '', openingHours: '',
  snookerTables: 0, poolTables: 0, latitude: '', longitude: '', description: ''
};
const branchNumericFields = ['snookerTables', 'poolTables', 'latitude', 'longitude'];
const branchLabels = {
  name: 'Branch name *', address: 'Address *', phone: 'Phone',
  whatsapp: 'WhatsApp number', openingHours: 'Opening hours',
  snookerTables: 'Snooker tables', poolTables: 'Pool tables',
  latitude: 'Latitude', longitude: 'Longitude', description: 'Description'
};

const emptyPlayer = {
  name: '', category: 'player', chip: '', badge: '', title: '', rank: '', photo: '',
  trophies: 0, highestBreak: 0, matchesWon: 0, bio: '', quote: '', transparentPortrait: false
};
const playerLabels = {
  name: 'Player name *', chip: 'Card label (optional, e.g. HALL OF FAME)',
  badge: 'Card badge (optional, e.g. 12 Trophies)',
  title: 'Title / Specialty', rank: 'Rank (e.g. A-Grade)',
  trophies: 'Trophies', highestBreak: 'Highest Break', matchesWon: 'Matches Won',
  bio: 'Bio', quote: 'Quote'
};

const tabs = [
  { id: 'dashboard', label: 'Overview' },
  { id: 'enquiries', label: 'Enquiries' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'branches', label: 'Branches' },
  { id: 'players', label: 'Players & Champions' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'motion', label: 'Motion Settings' },
  { id: 'profile', label: 'Profile' }
];
const validTabs = tabs.map((t) => t.id);
const emptyProfile = {
  name: '', email: '', phone: '', avatar: '', address: '', shopNumber: '',
  emergencyContact: '', tagline: '', bio: '', quote: ''
};
const profileLabels = {
  name: 'Full name *',
  phone: 'Mobile number',
  address: 'Club address',
  shopNumber: 'Shop / unit number',
  emergencyContact: 'Emergency contact',
  tagline: 'Owner tagline (shown publicly)',
  bio: 'Owner bio (shown publicly, one paragraph per line)',
  quote: 'Owner quote (shown publicly)'
};
const profilePlaceholders = {
  name: 'Your full name',
  phone: '+91 98765 43210',
  address: 'Street, area, city, state',
  shopNumber: 'e.g. Shop No. 12, Ground Floor',
  emergencyContact: 'Name / phone for emergencies',
  tagline: owner.tagline,
  bio: owner.bio.join('\n'),
  quote: owner.quote
};
const defaultProfile = {
  ...emptyProfile,
  avatar: owner.photo,
  tagline: owner.tagline,
  bio: owner.bio.join('\n'),
  quote: owner.quote
};

function buildProfile(data) {
  let cached = {};
  try { cached = JSON.parse(localStorage.getItem('adminProfile') || '{}'); } catch (_) {}
  const token = readToken();
  const src = data || {};
  return {
    ...defaultProfile,
    name: src.name || cached.name || token.name || 'Club Owner',
    email: src.email || cached.email || token.email || '',
    phone: src.phone || cached.phone || '',
    avatar: src.avatar || cached.avatar || defaultProfile.avatar,
    address: src.address || '',
    shopNumber: src.shopNumber || '',
    emergencyContact: src.emergencyContact || '',
    tagline: src.tagline || defaultProfile.tagline,
    bio: src.bio || defaultProfile.bio,
    quote: src.quote || defaultProfile.quote,
    role: src.role || token.role || 'admin'
  };
}

function readImageFile(file, onData, onError) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    onError('Please choose an image file');
    return;
  }
  if (file.size > 1500000) {
    onError('Please choose an image under 1.5 MB');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => { onError(''); onData(String(reader.result)); };
  reader.readAsDataURL(file);
}

function readToken() {
  try {
    const token = localStorage.getItem('adminToken') || '';
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload;
  } catch (_) {
    return {};
  }
}

export default function Admin() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const fromPath = pathname.replace(/^\/admin\/?/, '').split('/')[0];
  const tab = validTabs.includes(fromPath) ? fromPath : 'dashboard';
  const goTab = (id) => nav(`/admin/${id}`);
  const [savedProfile, setSavedProfile] = useState(() => buildProfile(null));
  const [profileForm, setProfileForm] = useState(() => buildProfile(null));
  const [profileMsg, setProfileMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [stats, setStats] = useState({});
  const [enquiries, setEnquiries] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingFilter, setBookingFilter] = useState('all');
  const [branches, setBranches] = useState([]);
  const [players, setPlayers] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [galleryCaption, setGalleryCaption] = useState('');
  const [galleryMsg, setGalleryMsg] = useState('');
  const [msg, setMsg] = useState('');

  const [enquiryFilter, setEnquiryFilter] = useState('all');
  const [enquiryQuery, setEnquiryQuery] = useState('');
  const [branchQuery, setBranchQuery] = useState('');
  const [branchForm, setBranchForm] = useState(emptyBranch);
  const [editBranchId, setEditBranchId] = useState(null);
  const [playerFilter, setPlayerFilter] = useState('all');
  const [playerQuery, setPlayerQuery] = useState('');
  const [playerForm, setPlayerForm] = useState(emptyPlayer);
  const [editPlayerId, setEditPlayerId] = useState(null);
  const [motionEnabled, setMotionEnabled] = useState(() => localStorage.getItem('smbEnabled') !== '0');

  useEffect(() => {
    if (!msg) return undefined;
    const timer = window.setTimeout(() => setMsg(''), 3500);
    return () => window.clearTimeout(timer);
  }, [msg]);

  async function loadAll() {
    try {
      const [s, e, bk, b, p, g, me] = await Promise.all([
        api('/stats', { auth: true }),
        api('/enquiries', { auth: true }),
        api('/bookings', { auth: true }),
        api('/branches'),
        api('/players'),
        api('/gallery'),
        api('/auth/me', { auth: true }).catch(() => null)
      ]);
      setStats(s);
      setEnquiries(e);
      setBookings(bk || []);
      setBranches(b);
      setPlayers(p);
      setGallery(g || []);
      if (me?.admin) {
        const loaded = buildProfile(me.admin);
        setSavedProfile(loaded);
        setProfileForm(loaded);
        localStorage.setItem('adminProfile', JSON.stringify(me.admin));
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminProfile');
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
    localStorage.removeItem('adminProfile');
    nav('/admin/login');
  }

  function openPlayers() {
    setPlayerForm(emptyPlayer);
    setEditPlayerId(null);
    goTab('players');
  }

  function openBranches() {
    setBranchForm(emptyBranch);
    setEditBranchId(null);
    goTab('branches');
  }

  async function saveBranch(e) {
    e.preventDefault();
    setMsg('');
    try {
      if (editBranchId) await api(`/branches/${editBranchId}`, { method: 'PUT', body: branchForm, auth: true });
      else await api('/branches', { method: 'POST', body: branchForm, auth: true });
      setBranchForm(emptyBranch);
      setEditBranchId(null);
      setMsg('Branch saved');
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  function editBranch(b) {
    setBranchForm({ ...emptyBranch, ...b, latitude: b.latitude ?? '', longitude: b.longitude ?? '' });
    setEditBranchId(b._id);
    goTab('branches');
    setMsg('');
  }

  async function removeBranch(id) {
    if (!window.confirm('Delete this branch?')) return;
    try {
      await api(`/branches/${id}`, { method: 'DELETE', auth: true });
      setMsg('Branch deleted');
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
      setMsg('Player saved');
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  function editPlayer(p) {
    setPlayerForm({ ...emptyPlayer, ...p });
    setEditPlayerId(p._id);
    goTab('players');
    setMsg('');
  }

  function onPlayerPhoto(e) {
    readImageFile(e.target.files?.[0], (data) => {
      setPlayerForm((f) => ({ ...f, photo: data }));
    }, setMsg);
    e.target.value = '';
  }

  function onBranchImage(e) {
    readImageFile(e.target.files?.[0], (data) => {
      setBranchForm((f) => ({ ...f, image: data }));
    }, setMsg);
    e.target.value = '';
  }

  async function removePlayer(id) {
    if (!window.confirm('Delete this player?')) return;
    try {
      await api(`/players/${id}`, { method: 'DELETE', auth: true });
      setMsg('Player deleted');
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

  async function removeEnquiry(id) {
    if (!window.confirm('Delete this enquiry?')) return;
    try {
      await api(`/enquiries/${id}`, { method: 'DELETE', auth: true });
      setMsg('Enquiry deleted');
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  async function setBookingStatus(id, status) {
    try {
      await api(`/bookings/${id}`, { method: 'PATCH', body: { status }, auth: true });
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  async function removeBooking(id) {
    if (!window.confirm('Delete this booking?')) return;
    try {
      await api(`/bookings/${id}`, { method: 'DELETE', auth: true });
      setMsg('Booking deleted');
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  }

  function setMotion(enabled) {
    localStorage.setItem('smbEnabled', enabled ? '1' : '0');
    setMotionEnabled(enabled);
    window.dispatchEvent(new Event('smb:settings'));
    setMsg(enabled ? 'Snooker motion enabled' : 'Snooker motion disabled');
  }

  function onProfileAvatar(e) {
    readImageFile(e.target.files?.[0], (data) => {
      setProfileForm((f) => ({ ...f, avatar: data }));
    }, setProfileMsg);
    e.target.value = '';
  }

  async function saveProfile(e) {
    e.preventDefault();
    setProfileMsg('');
    setSavingProfile(true);
    try {
      const payload = { ...profileForm };
      delete payload.email;
      const res = await api('/auth/profile', { method: 'PUT', body: payload, auth: true });
      const committed = buildProfile(res.admin);
      setSavedProfile(committed);
      setProfileForm(committed);
      localStorage.setItem('adminProfile', JSON.stringify(res.admin));
      window.dispatchEvent(new Event('owner:updated'));
      setProfileMsg(res.message || 'Profile updated.');
    } catch (err) {
      if (err.status === 401 || err.status === 403 || err.status === 404) {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminProfile');
        nav('/admin/login');
        return;
      }
      setProfileMsg(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  function onGalleryFile(e) {
    readImageFile(e.target.files?.[0], async (data) => {
      setGalleryMsg('Uploading...');
      try {
        await api('/gallery', { method: 'POST', body: { image: data, title: galleryCaption }, auth: true });
        setGalleryCaption('');
        setGalleryMsg('Image added to gallery.');
        await loadAll();
      } catch (err) {
        setGalleryMsg(err.message);
      }
    }, setGalleryMsg);
    e.target.value = '';
  }

  async function saveGalleryCaption(item, title) {
    try {
      await api(`/gallery/${item._id}`, { method: 'PUT', body: { title }, auth: true });
      await loadAll();
    } catch (err) {
      setGalleryMsg(err.message);
    }
  }

  async function removeGalleryItem(id) {
    if (!window.confirm('Delete this gallery image?')) return;
    try {
      await api(`/gallery/${id}`, { method: 'DELETE', auth: true });
      setGalleryMsg('Image deleted.');
      await loadAll();
    } catch (err) {
      setGalleryMsg(err.message);
    }
  }

  const editableProfileKeys = Object.keys(emptyProfile).filter((k) => k !== 'email');
  const hasUnsavedProfile = editableProfileKeys.some(
    (k) => (profileForm[k] || '') !== (savedProfile[k] || '')
  );

  function discardProfile() {
    setProfileForm(savedProfile);
    setProfileMsg('');
  }

  const query = (s) => (s || '').toLowerCase();
  const filteredEnquiries = enquiries.filter((en) =>
    (enquiryFilter === 'all' || en.status === enquiryFilter) &&
    (!enquiryQuery || `${en.name} ${en.email} ${en.phone} ${en.branch} ${en.service} ${en.preferredTime} ${en.message}`.toLowerCase().includes(query(enquiryQuery)))
  );
  const filteredBookings = bookings.filter((bk) =>
    (bookingFilter === 'all' || bk.status === bookingFilter)
  );
  const filteredBranches = branches.filter((b) =>
    !branchQuery || `${b.name} ${b.address}`.toLowerCase().includes(query(branchQuery))
  );
  const filteredPlayers = players.filter((p) =>
    (playerFilter === 'all' || p.category === playerFilter) &&
    (!playerQuery || `${p.code} ${p.name} ${p.title} ${p.specialty} ${p.rank}`.toLowerCase().includes(query(playerQuery)))
  );

  return (
    <section className="section admin admin-shell">
      <div className="admin-head">
        <div className="admin-head-identity">
          {savedProfile.avatar ? (
            <img className="admin-avatar" src={savedProfile.avatar} alt={savedProfile.name || 'Owner'} />
          ) : (
            <span className="admin-avatar admin-avatar-fallback">
              {(savedProfile.name || 'A').trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <p className="sub-top">SR SNOOKER CLUB</p>
            <h2>Admin Dashboard</h2>
            {savedProfile.name && <p className="muted small">{savedProfile.name}</p>}
          </div>
        </div>
        <button className="btn" onClick={logout}>Logout</button>
      </div>

      <div className="admin-layout">
        <aside className="admin-side" aria-label="Admin sections">
          {tabs.map((t) => (
            <button
              key={t.id}
              className={`admin-nav-btn${tab === t.id ? ' is-active' : ''}`}
              onClick={() => goTab(t.id)}
            >
              {t.label}
              {t.id === 'enquiries' && stats.newEnquiries > 0 && (
                <span className="admin-count">{stats.newEnquiries}</span>
              )}
              {t.id === 'bookings' && stats.newBookings > 0 && (
                <span className="admin-count">{stats.newBookings}</span>
              )}
            </button>
          ))}
        </aside>

        <div className="admin-main">
          {msg && <p className="notice">{msg}</p>}

          {tab === 'dashboard' && (
            <>
              <div className="admin-stat-grid">
                <div className="card pad admin-stat"><h3>{stats.branches ?? 0}</h3><p className="muted">Branches</p></div>
                <div className="card pad admin-stat"><h3>{stats.champions ?? 0}</h3><p className="muted">Champions</p></div>
                <div className="card pad admin-stat"><h3>{stats.squad ?? 0}</h3><p className="muted">Squad players</p></div>
                <div className="card pad admin-stat"><h3>{stats.snookerTables ?? 0}</h3><p className="muted">Snooker tables</p></div>
                <div className="card pad admin-stat"><h3>{stats.poolTables ?? 0}</h3><p className="muted">Pool tables</p></div>
                <div className="card pad admin-stat"><h3>{stats.newEnquiries ?? 0}</h3><p className="muted">New enquiries</p></div>
              </div>

              <div className="admin-quick">
                <button className="btn solid" onClick={openPlayers}>Add Player / Champion</button>
                <button className="btn" onClick={openBranches}>Add Branch</button>
                <button className="btn" onClick={() => { setEnquiryFilter('new'); goTab('enquiries'); }}>
                  Review New Enquiries
                </button>
                <button className="btn" onClick={() => goTab('motion')}>Motion Settings</button>
              </div>

              <div className="admin-overview-grid">
                <div className="card pad">
                  <div className="admin-panel-head"><h3>Recent Enquiries</h3><span className="muted small">{stats.enquiries ?? 0} total</span></div>
                  {enquiries.length === 0 ? (
                    <p className="muted small">No enquiries yet.</p>
                  ) : (
                    <div className="admin-mini-list">
                      {enquiries.slice(0, 5).map((en) => (
                        <div className="admin-mini-row" key={en._id}>
                          <div>
                            <b>{en.name}</b>
                            <p className="muted small">{en.email} · {en.branch || '—'}</p>
                          </div>
                          <span className={`admin-pill status-${en.status}`}>{en.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card pad">
                  <div className="admin-panel-head"><h3>Roster</h3><span className="muted small">{stats.players ?? 0} profiles</span></div>
                  {players.length === 0 ? (
                    <p className="muted small">No player profiles yet.</p>
                  ) : (
                    <div className="admin-mini-list">
                      {players.slice(0, 6).map((p) => (
                        <div className="admin-mini-row" key={p._id}>
                          <div>
                            <b>{p.name}</b>
                            <p className="muted small">{p.title || p.specialty || p.rank || '—'}</p>
                          </div>
                          <span className={`admin-pill ${p.category === 'champion' ? 'is-gold' : ''}`}>
                            {p.category === 'champion' ? 'Champion' : 'Player'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'enquiries' && (
            <>
              <div className="admin-toolbar">
                <select aria-label="Filter by status" value={enquiryFilter} onChange={(e) => setEnquiryFilter(e.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="new">New</option>
                  <option value="read">Read</option>
                  <option value="closed">Closed</option>
                </select>
                <input
                  aria-label="Search enquiries"
                  placeholder="Search enquiries..."
                  value={enquiryQuery}
                  onChange={(e) => setEnquiryQuery(e.target.value)}
                />
                <span className="muted small">{filteredEnquiries.length} shown</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Name</th><th>Contact</th><th>Branch</th><th>Service / Time</th><th>Message</th><th>Date</th><th>Status</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {filteredEnquiries.length === 0 && (
                      <tr><td colSpan="8" className="muted">No enquiries found.</td></tr>
                    )}
                    {filteredEnquiries.map((en) => (
                      <tr key={en._id}>
                        <td>{en.name}</td>
                        <td>{en.email}<br /><span className="muted small">{en.phone || '—'}</span></td>
                        <td>{en.branch || '—'}</td>
                        <td className="small">{en.service || '—'}<br /><span className="muted">{en.preferredTime || '—'}</span></td>
                        <td className="msg">{en.message}</td>
                        <td className="small">{new Date(en.createdAt).toLocaleString()}</td>
                        <td>
                          <select value={en.status} onChange={(e) => setStatus(en._id, e.target.value)}>
                            <option value="new">new</option>
                            <option value="read">read</option>
                            <option value="closed">closed</option>
                          </select>
                        </td>
                        <td><button className="btn danger" onClick={() => removeEnquiry(en._id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'bookings' && (
            <>
              <div className="admin-toolbar">
                <select aria-label="Filter bookings by status" value={bookingFilter} onChange={(e) => setBookingFilter(e.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="new">new</option>
                  <option value="read">read</option>
                  <option value="closed">closed</option>
                </select>
                <span className="muted small">{filteredBookings.length} shown</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Name</th><th>Contact</th><th>Table</th><th>Branch / Players</th><th>Preferred Time</th><th>Message</th><th>Date</th><th>Status</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {filteredBookings.length === 0 && (
                      <tr><td colSpan="9" className="muted">No table bookings yet.</td></tr>
                    )}
                    {filteredBookings.map((bk) => (
                      <tr key={bk._id}>
                        <td>{bk.name}</td>
                        <td>{bk.phone}<br /><span className="muted small">{bk.email || '—'}</span></td>
                        <td className="small">{bk.tableType || '—'}</td>
                        <td className="small">{bk.branch || '—'}<br /><span className="muted">{bk.players || ''}</span></td>
                        <td className="small">{bk.preferredTime || '—'}</td>
                        <td className="msg">{bk.message || '—'}</td>
                        <td className="small">{new Date(bk.createdAt).toLocaleString()}</td>
                        <td>
                          <select value={bk.status} onChange={(e) => setBookingStatus(bk._id, e.target.value)}>
                            <option value="new">new</option>
                            <option value="read">read</option>
                            <option value="closed">closed</option>
                          </select>
                        </td>
                        <td><button className="btn danger" onClick={() => removeBooking(bk._id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'branches' && (
            <>
              <form className="card pad form-grid" onSubmit={saveBranch}>
                <div className="admin-form-head">
                  <h3>{editBranchId ? 'Edit branch' : 'Add branch'}</h3>
                  {editBranchId && (
                    <button className="btn" type="button" onClick={() => { setBranchForm(emptyBranch); setEditBranchId(null); }}>
                      Cancel
                    </button>
                  )}
                </div>
                <div className="admin-image-picker">
                  <span className="muted small">Branch photo</span>
                  <div className="btn-row">
                    <label className="btn" htmlFor="branch-image-upload">Choose Photo</label>
                    <input id="branch-image-upload" type="file" accept="image/*" onChange={onBranchImage} className="hidden-file" />
                    {branchForm.image && (
                      <button type="button" className="btn" onClick={() => setBranchForm({ ...branchForm, image: '' })}>
                        Remove Photo
                      </button>
                    )}
                  </div>
                  {branchForm.image && <img className="admin-preview" src={branchForm.image} alt="Branch preview" />}
                </div>
                {Object.keys(emptyBranch).filter((k) => k !== 'image').map((k) =>
                  k === 'description' ? (
                    <textarea
                      key={k}
                      placeholder={branchLabels[k]}
                      value={branchForm[k]}
                      onChange={(e) => setBranchForm({ ...branchForm, [k]: e.target.value })}
                    />
                  ) : (
                    <input
                      key={k}
                      placeholder={branchLabels[k]}
                      type={branchNumericFields.includes(k) ? 'number' : 'text'}
                      step="any"
                      min={k === 'snookerTables' || k === 'poolTables' ? 0 : undefined}
                      required={k === 'name' || k === 'address'}
                      value={branchForm[k]}
                      onChange={(e) => setBranchForm({ ...branchForm, [k]: e.target.value })}
                    />
                  )
                )}
                <div className="btn-row">
                  <button className="btn solid" type="submit">{editBranchId ? 'Update Branch' : 'Save Branch'}</button>
                </div>
              </form>

              <div className="admin-panel-head"><h3>Existing Branches</h3><span className="muted small">{branches.length} total</span></div>
              <div className="admin-toolbar">
                <select
                  aria-label="Select existing branch"
                  value={editBranchId || ''}
                  onChange={(e) => {
                    const found = branches.find((b) => b._id === e.target.value);
                    if (found) editBranch(found);
                  }}
                >
                  <option value="">Select an existing branch to edit...</option>
                  {branches.map((b) => (
                    <option key={b._id} value={b._id}>{b.name}</option>
                  ))}
                </select>
                <input
                  aria-label="Search branches"
                  placeholder="Search branches..."
                  value={branchQuery}
                  onChange={(e) => setBranchQuery(e.target.value)}
                />
                <span className="muted small">{filteredBranches.length} branches</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Branch</th><th>Address</th><th>Tables</th><th>Hours</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredBranches.length === 0 && (
                      <tr><td colSpan="5" className="muted">No existing branches found.</td></tr>
                    )}
                    {filteredBranches.map((b) => (
                      <tr key={b._id}>
                        <td>
                          <div className="admin-cell-person">
                            {b.image && <img src={b.image} alt="" />}
                            <span>{b.name}</span>
                          </div>
                        </td>
                        <td className="msg">{b.address}</td>
                        <td>{b.snookerTables} snooker · {b.poolTables} pool</td>
                        <td className="small">{b.openingHours || '—'}</td>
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
                <div className="admin-form-head">
                  <h3>
                    {editPlayerId
                      ? `Edit player · ${players.find((p) => p._id === editPlayerId)?.code || ''}`
                      : 'Add player / champion'}
                  </h3>
                  {editPlayerId && (
                    <button className="btn" type="button" onClick={() => { setPlayerForm(emptyPlayer); setEditPlayerId(null); }}>
                      Cancel
                    </button>
                  )}
                </div>

                <h4 className="admin-form-title">Card Identity</h4>
                <select
                  aria-label="Category"
                  value={playerForm.category}
                  onChange={(e) => setPlayerForm({ ...playerForm, category: e.target.value })}
                >
                  <option value="player">Player (The Squad)</option>
                  <option value="champion">Champion (Hall of Fame)</option>
                </select>
                <input placeholder={playerLabels.name} required value={playerForm.name} onChange={(e) => setPlayerForm({ ...playerForm, name: e.target.value })} />
                <input placeholder={playerLabels.chip} value={playerForm.chip} onChange={(e) => setPlayerForm({ ...playerForm, chip: e.target.value })} />
                <input placeholder={playerLabels.badge} value={playerForm.badge} onChange={(e) => setPlayerForm({ ...playerForm, badge: e.target.value })} />
                <input placeholder={playerLabels.title} value={playerForm.title} onChange={(e) => setPlayerForm({ ...playerForm, title: e.target.value })} />
                <input placeholder={playerLabels.rank} value={playerForm.rank} onChange={(e) => setPlayerForm({ ...playerForm, rank: e.target.value })} />

                <h4 className="admin-form-title">Portrait</h4>
                <div className="admin-image-picker">
                  <div className="btn-row">
                    <label className="btn admin-upload-btn" htmlFor="player-photo-upload">Choose Photo</label>
                    <input id="player-photo-upload" type="file" accept="image/*" className="hidden-file" onChange={onPlayerPhoto} />
                    {playerForm.photo && (
                      <button type="button" className="btn" onClick={() => setPlayerForm({ ...playerForm, photo: '' })}>
                        Remove Photo
                      </button>
                    )}
                  </div>
                  {playerForm.photo && <img className="admin-preview" src={playerForm.photo} alt="Portrait preview" />}
                </div>
                <label className="small muted admin-checkbox">
                  <input
                    type="checkbox"
                    checked={!!playerForm.transparentPortrait}
                    onChange={(e) => setPlayerForm({ ...playerForm, transparentPortrait: e.target.checked })}
                  />
                  Transparent PNG portrait (no feathered mask)
                </label>

                <h4 className="admin-form-title">Card Stats</h4>
                {['highestBreak', 'matchesWon', 'trophies'].map((k) => (
                  <input
                    key={k}
                    placeholder={playerLabels[k]}
                    type="number"
                    min="0"
                    value={playerForm[k]}
                    onChange={(e) => setPlayerForm({ ...playerForm, [k]: e.target.value })}
                  />
                ))}

                <h4 className="admin-form-title">Card Details</h4>
                <textarea placeholder={playerLabels.bio} value={playerForm.bio} onChange={(e) => setPlayerForm({ ...playerForm, bio: e.target.value })} />
                <input placeholder={playerLabels.quote} value={playerForm.quote} onChange={(e) => setPlayerForm({ ...playerForm, quote: e.target.value })} />

                <div className="btn-row">
                  <button className="btn solid" type="submit">{editPlayerId ? 'Update Player' : 'Save Player'}</button>
                </div>
              </form>

              <div className="admin-toolbar">
                <select aria-label="Filter players" value={playerFilter} onChange={(e) => setPlayerFilter(e.target.value)}>
                  <option value="all">All categories</option>
                  <option value="champion">Champions</option>
                  <option value="player">Squad players</option>
                </select>
                <input
                  aria-label="Search players"
                  placeholder="Search players..."
                  value={playerQuery}
                  onChange={(e) => setPlayerQuery(e.target.value)}
                />
                <span className="muted small">{filteredPlayers.length} shown</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>ID</th><th>Name</th><th>Category</th><th>Title / Specialty</th><th>Rank</th><th>Break</th><th>Wins</th><th>Trophies</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredPlayers.length === 0 && (
                      <tr><td colSpan="9" className="muted">No players found.</td></tr>
                    )}
                    {filteredPlayers.map((p) => (
                      <tr key={p._id}>
                        <td className="small muted">{p.code || p._id.slice(-6)}</td>
                        <td>
                          <div className="admin-cell-person">
                            {p.photo && <img src={p.photo} alt="" />}
                            <span>{p.name}</span>
                          </div>
                        </td>
                        <td><span className={`admin-pill ${p.category === 'champion' ? 'is-gold' : ''}`}>
                          {p.category === 'champion' ? 'Champion' : 'Player'}
                        </span></td>
                        <td className="msg">{p.title || p.specialty || '—'}</td>
                        <td>{p.rank || '—'}</td>
                        <td>{p.highestBreak || 0}</td>
                        <td>{p.matchesWon || 0}</td>
                        <td>{p.trophies || 0}</td>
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

          {tab === 'gallery' && (
            <>
              <form className="card pad admin-image-picker" onSubmit={(e) => { e.preventDefault(); }}>
                <div className="admin-panel-head"><h3>Add Gallery Image</h3></div>
                <p className="muted">Upload a photo to show in the website gallery instantly. No links needed.</p>
                <div className="admin-toolbar">
                  <input
                    placeholder="Caption (optional)"
                    value={galleryCaption}
                    onChange={(e) => setGalleryCaption(e.target.value)}
                  />
                  <label className="btn solid" htmlFor="gallery-file-upload">Choose &amp; Upload Photo</label>
                  <input id="gallery-file-upload" type="file" accept="image/*" className="hidden-file" onChange={onGalleryFile} />
                </div>
                {galleryMsg && <p className="small muted">{galleryMsg}</p>}
              </form>

              <div className="admin-panel-head">
                <h3>Gallery Images</h3>
                <span className="muted small">{gallery.length} images</span>
              </div>
              {gallery.length === 0 ? (
                <div className="card pad"><p className="muted small">No gallery images yet. Upload one above.</p></div>
              ) : (
                <div className="admin-gallery-grid">
                  {gallery.map((item) => (
                    <div key={item._id} className="card pad admin-gallery-item">
                      <img src={item.image} alt={item.title || 'Gallery image'} />
                      <input
                        placeholder="Caption"
                        defaultValue={item.title || ''}
                        onBlur={(e) => {
                          if (e.target.value !== (item.title || '')) saveGalleryCaption(item, e.target.value);
                        }}
                      />
                      <button type="button" className="btn danger" onClick={() => removeGalleryItem(item._id)}>Delete</button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'motion' && (
            <div className="card pad admin-motion">
              <h3>Snooker Motion Background</h3>
              <p className="muted">
                Controls the floating snooker balls, cue sticks and ambient green lighting behind the website.
                Content always stays in front and fully interactive.
              </p>
              <div className="btn-row">
                <button className={`btn ${motionEnabled ? 'solid' : ''}`} onClick={() => setMotion(true)}>
                  Enabled
                </button>
                <button className={`btn ${!motionEnabled ? 'solid' : ''}`} onClick={() => setMotion(false)}>
                  Disabled
                </button>
              </div>
              <ul className="admin-info-list muted small">
                <li>Desktop: full ball &amp; cue layers with scroll parallax and subtle mouse-follow.</li>
                <li>Tablet / mobile: reduced object count and sizes, mouse-follow disabled on mobile.</li>
                <li>Respects prefers-reduced-motion and pauses when the tab is hidden.</li>
              </ul>
            </div>
          )}

          {tab === 'profile' && (
            <form className="card pad admin-profile form-grid" onSubmit={saveProfile}>
              <div className="admin-panel-head"><h3>Administrator Profile</h3></div>
              <p className="muted">Default details are prefilled for you. Edit and click Save Profile to publish — nothing changes on the website or dashboard until you save. Login email cannot be changed.</p>

              <div className="admin-avatar-editor">
                {profileForm.avatar ? (
                  <img className="admin-avatar admin-avatar-lg" src={profileForm.avatar} alt={profileForm.name || 'Owner'} />
                ) : (
                  <span className="admin-avatar admin-avatar-lg admin-avatar-fallback">
                    {(profileForm.name || 'A').trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="admin-avatar-actions">
                  <label className="btn" htmlFor="admin-avatar-upload">Upload Avatar</label>
                  <input id="admin-avatar-upload" type="file" accept="image/*" onChange={onProfileAvatar} className="hidden-file" />
                  {profileForm.avatar && profileForm.avatar !== defaultProfile.avatar && (
                    <button type="button" className="btn" onClick={() => setProfileForm({ ...profileForm, avatar: defaultProfile.avatar })}>
                      Reset to Default Avatar
                    </button>
                  )}
                </div>
              </div>

              {Object.keys(profileLabels).map((key) => (
                <label key={key} className={`admin-field${key === 'bio' ? ' admin-field-wide' : ''}`}>
                  <span className="muted small">{profileLabels[key]}</span>
                  {key === 'bio' ? (
                    <textarea
                      rows="4"
                      value={profileForm[key] || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, [key]: e.target.value })}
                    />
                  ) : (
                    <input
                      type={key === 'phone' ? 'tel' : 'text'}
                      placeholder={profilePlaceholders[key]}
                      value={profileForm[key] || ''}
                      onChange={(e) => setProfileForm({ ...profileForm, [key]: e.target.value })}
                      required={key === 'name'}
                    />
                  )}
                </label>
              ))}

              <label className="admin-field">
                <span className="muted small">Email (login ID — cannot be changed)</span>
                <input
                  type="email"
                  value={savedProfile.email}
                  readOnly
                  disabled
                />
              </label>

              <p className={`small ${hasUnsavedProfile ? 'admin-unsaved' : 'muted'}`}>
                {hasUnsavedProfile ? 'Unsaved changes — click Save Profile to apply.' : 'All changes saved.'}
              </p>
              {profileMsg && <p className={profileMsg === 'Profile updated.' ? 'success' : 'error'}>{profileMsg}</p>}
              <div className="btn-row">
                <button className="btn solid" type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
                {hasUnsavedProfile && (
                  <button className="btn" type="button" onClick={discardProfile}>Discard Changes</button>
                )}
                <button className="btn danger" type="button" onClick={logout}>Logout</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
