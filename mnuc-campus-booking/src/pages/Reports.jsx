import { useState } from 'react';
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LineElement, LinearScale, PointElement, Tooltip } from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { TODAY, iso, useStore } from '../store.jsx';
import { ErrorState, Skel, useLoad } from '../components/ui.jsx';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Filler, Tooltip, Legend);
const CAT = { Rooms: 'Rooms', Equipment: 'Equipments', Sports: 'Sports' };
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

export default function Reports() {
  const { bookings, resources, resName } = useStore();
  const [range, setRange] = useState('30');
  const [from, setFrom] = useState(iso(-30));
  const [to, setTo] = useState(TODAY);
  const [cat, setCat] = useState('All');
  const [a, b] = range === 'c' ? [from, to] : [iso(-range), TODAY];
  const catOf = (x) => resources.find((r) => r.id === x.rid)?.cat;
  const [load, retry] = useLoad(() => bookings.filter((x) => x.date >= a && x.date <= b && x.date <= TODAY), [bookings, a, b]);

  return (
    <>
      <h1>Reports</h1>
      <div className="card row filters">
        <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range">
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="c">Custom</option>
        </select>
        {range === 'c' && <>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" />
        </>}
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Resource category">
          {['All', 'Rooms', 'Equipment', 'Sports'].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {load.loading ? <div className="grid mt"><Skel h={96} /></div>
        : load.error ? <ErrorState what="report data" retry={retry} />
        : <ReportBody all={load.data} list={load.data.filter((x) => cat === 'All' || catOf(x) === CAT[cat])} a={a} b={b} catOf={catOf} resName={resName} />}
    </>
  );
}

function ReportBody({ all, list, a, b, catOf, resName }) {
  const count = (s) => list.filter((x) => x.status === s).length;
  const approved = count('Approved') + count('Completed'), rejected = count('Rejected');
  const perRes = {};
  list.forEach((x) => { perRes[x.rid] = (perRes[x.rid] || 0) + 1; });
  const top = Object.entries(perRes).sort((p, q) => q[1] - p[1])[0];
  const days = [];
  for (let d = new Date(a); d <= new Date(b); d.setDate(d.getDate() + 1)) days.push(d.toISOString().slice(0, 10));

  const brand = css('--brand'), gold = css('--gold');
  ChartJS.defaults.color = css('--muted');
  ChartJS.defaults.borderColor = css('--line');
  const opts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } };
  const statuses = ['Approved', 'Pending', 'Rejected', 'Cancelled'];
  const kpis = [
    ['Total bookings', list.length, ''],
    ['Approval rate', `${approved + rejected ? Math.round((approved / (approved + rejected)) * 100) : 0}%`, `${count('Pending')} pending approvals`],
    ['Most booked resource', top ? resName(+top[0]) : 'None', top ? `${top[1]} bookings` : ''],
  ];

  return (
    <>
      <div className="grid mt">
        {kpis.map(([t, v, s]) => <div key={t} className="card kpi"><span className="muted">{t}</span><b>{v}</b><span className="muted">{s}</span></div>)}
      </div>
      <div className="charts">
        <div className="card wide"><b>Bookings over time</b><div className="chart">
          <Line options={opts} data={{ labels: days.map((d) => d.slice(5)), datasets: [{ data: days.map((d) => list.filter((x) => x.date === d).length), borderColor: brand, backgroundColor: `${brand}33`, fill: true, tension: 0.3 }] }} />
        </div></div>
        <div className="card"><b>Utilization by resource category</b><div className="chart">
          <Bar options={opts} data={{ labels: ['Rooms', 'Equipment', 'Sports'], datasets: [{ data: ['Rooms', 'Equipments', 'Sports'].map((k) => all.filter((x) => catOf(x) === k).length), backgroundColor: [brand, gold, '#2e7d5b'] }] }} />
        </div></div>
        <div className="card"><b>Booking status distribution</b><div className="chart">
          <Doughnut options={{ ...opts, plugins: { legend: { display: true, position: 'bottom' } } }}
            data={{ labels: statuses, datasets: [{ data: statuses.map((s) => count(s) + (s === 'Approved' ? count('Completed') : 0)), backgroundColor: ['#2e7d5b', gold, '#b3261e', '#8a94a6'] }] }} />
        </div></div>
      </div>
    </>
  );
}
