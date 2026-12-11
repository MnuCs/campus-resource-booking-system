
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL, apiRequest, ICON, useStore } from '../store.jsx';
import { Chips, ErrorState, Modal, Pill, Skel, useLoad } from '../components/ui.jsx';

const STATUSES = ['Available', 'Unavailable', 'Maintenance'];

// Convert database resource records into the format already used by
// the group's Resources page. This preserves the existing UI components.
function mapResource(resource) {
  const categoryMap = {
    room: 'Rooms',
    sports: 'Sports',
    equipment: 'Equipments',
    equipments: 'Equipments',
    vehicle: 'Vehicles',
  };

  // The database uses "Under Maintenance", while the existing UI
  // displays the shorter label "Maintenance".
  const status =
    resource.resource_status === 'Under Maintenance'
      ? 'Maintenance'
      : resource.resource_status;

  // Database specifications are stored as JSONB. Convert them into
  // readable text for the existing resource cards and detail modal.
  const specifications =
    resource.specs && typeof resource.specs === 'object'
      ? Object.entries(resource.specs)
          .map(([key, value]) => `${key}: ${value}`)
          .join(', ')
      : '';

  const spec = [
    resource.resource_capacity
      ? `Capacity: ${resource.resource_capacity}`
      : '',
    specifications,
  ]
    .filter(Boolean)
    .join(' | ');

  // Resource images are served by the backend's /uploads directory.
  // Support both relative image paths and complete image URLs.
  const imagePath = resource.resource_image || '';
  const backendOrigin = API_BASE_URL.replace(/\/api\/?$/, '');

  const image = imagePath
    ? /^https?:\/\//i.test(imagePath)
      ? imagePath
      : `${backendOrigin}/${imagePath.replace(/^\/+/, '')}`
    : '';

  return {
    id: resource.id_no,
    name: resource.resource_name,
    cat: categoryMap[resource.resource_type] || resource.resource_type,
    st: status,
    spec,
    loc: resource.resource_location,
    desc: resource.resource_description,
    img: image,
  };
}

const Thumb = ({ r, h }) => (
  <div className="thumb" style={h ? { height: h } : undefined}>
    {r.img ? <img src={r.img} alt="" /> : ICON[r.cat]}
  </div>
);

export default function Resources() {
  const { user, token } = useStore();
  const nav = useNavigate();

  const admin = user?.role === 'admin';

  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [st, setSt] = useState('');
  const [detail, setDetail] = useState(null);

  // Replaced the old mock-resource filter with a real authenticated
  // GET request to the backend's protected resources endpoint.
  // Passing failRate=0 disables the mock API's artificial random failures.
  const [load, retry] = useLoad(
    async () => {
      if (!token) {
        throw new Error('Your login session has expired. Please log in again.');
      }

      const response = await apiRequest('/resources', { token });

      // Support either a direct array response or an object containing
      // a resources array, depending on the controller response format.
      const records = Array.isArray(response)
        ? response
        : response?.resources || [];

      // Map database records to the existing frontend structure,
      // then apply the existing category, status, and search filters.
      return records
        .map(mapResource)
        .filter(
          (r) =>
            (cat === 'All' || r.cat === cat) &&
            (!st || r.st === st) &&
            r.name.toLowerCase().includes(q.toLowerCase())
        );
    },
    [token, cat, q, st],
    0
  );

  return (
    <>
      <div className="row sb">
        <h1>Resources</h1>

        {admin && (
          // Resource creation will be connected in the next stage.
          // Keep the existing admin control visible but disabled for now.
          <button
            disabled
            title="Resource management integration is planned for the next stage."
          >
            Add resource
          </button>
        )}
      </div>

      <Chips
        options={['All', ...Object.keys(ICON)]}
        value={cat}
        onChange={setCat}
      />

      <div className="row filters">
        <input
          placeholder="Search resources"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search resources"
        />

        <select
          value={st}
          onChange={(e) => setSt(e.target.value)}
          aria-label="Availability"
        >
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="grid">
        {load.loading ? (
          <Skel h={220} n={4} />
        ) : load.error ? (
          <ErrorState what="resources" retry={retry} />
        ) : load.data.length ? (
          load.data.map((r) => (
            <div key={r.id} className="card">
              <Thumb r={r} />

              <div className="row sb">
                <b>{r.name}</b>
                <Pill s={r.st} />
              </div>

              <Pill>{r.cat}</Pill>

              <p className="muted">{r.spec}</p>

              <div className="row">
                <button
                  className="ghost"
                  onClick={() => setDetail(r)}
                >
                  Details
                </button>

                {admin && (
                  <>
                    {/* These controls are reserved for the resource
                        management integration stage. */}
                    <button
                      className="ghost"
                      disabled
                      title="Resource editing is not connected yet."
                    >
                      Edit
                    </button>

                    <button
                      className="ghost"
                      disabled
                      title="Resource deletion is not connected yet."
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        ) : (
          <p className="muted">No resources match your filters.</p>
        )}
      </div>

      {detail && (
        <Modal
          title={detail.name}
          onClose={() => setDetail(null)}
        >
          <Thumb r={detail} h={200} />

          <div className="row">
            <Pill>{detail.cat}</Pill>
            <Pill s={detail.st} />
          </div>

          <p>{detail.desc}</p>

          <p>
            <b>Location / pickup:</b> {detail.loc}
            <br />
            <b>Details:</b> {detail.spec}
          </p>

          <p className="muted">
            {detail.st === 'Available'
              ? 'Open for booking, subject to admin approval.'
              : 'Not bookable right now.'}
          </p>

          <div className="row">
            <button
              disabled={detail.st !== 'Available'}
              onClick={() => nav(`/book?resource=${detail.id}`)}
            >
              Book Resource
            </button>

            <button
              className="ghost"
              onClick={() => setDetail(null)}
            >
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}