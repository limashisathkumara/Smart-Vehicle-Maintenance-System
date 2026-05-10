// frontend/src/pages/Vehicles.jsx  (Vehicle Owner Frontend)
// Replace your existing Vehicles.jsx with this file.
// Shows approved vehicles and a form to register new ones.

import { useState, useEffect } from 'react';
import { vehicleAPI } from '../services/api';

const FUEL_TYPES    = ['petrol', 'diesel', 'hybrid', 'electric', 'other'];
const TRANSMISSIONS = ['Automatic', 'Manual', 'CVT'];

export default function Vehicles() {
  const [vehicles, setVehicles]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]       = useState('');
  const [error, setError]           = useState('');

  const [form, setForm] = useState({
    make: '', model: '', year: new Date().getFullYear(),
    licensePlate: '', vin: '', color: '', fuelType: 'petrol',
    engineType: '', transmission: 'Automatic', mileage: 0,
  });

  const load = () => {
    setLoading(true);
    vehicleAPI.getAll()
      .then(res => setVehicles(res.data.vehicles))
      .catch(() => setError('Failed to load vehicles.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await vehicleAPI.register(form);
      setSuccess('Vehicle submitted! Awaiting admin approval. It will appear here once approved.');
      setShowForm(false);
      setForm({ make: '', model: '', year: new Date().getFullYear(), licensePlate: '', vin: '', color: '', fuelType: 'petrol', engineType: '', transmission: 'Automatic', mileage: 0 });
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Vehicles</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
        >
          {showForm ? '✕ Cancel' : '+ Register Vehicle'}
        </button>
      </div>

      {success && (
        <div className="bg-green-50 border border-green-300 text-green-700 rounded-lg p-4">
          {success}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg p-4">
          {error}
        </div>
      )}

      {/* ── Registration Form ── */}
      {showForm && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6 border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Register New Vehicle</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
            Your vehicle will be reviewed by the system admin before it appears in your list.
          </p>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'Make *',          name: 'make',         type: 'text',   required: true, placeholder: 'e.g. Toyota' },
              { label: 'Model *',         name: 'model',        type: 'text',   required: true, placeholder: 'e.g. Prius' },
              { label: 'Year *',          name: 'year',         type: 'number', required: true, placeholder: '2020' },
              { label: 'License Plate *', name: 'licensePlate', type: 'text',   required: true, placeholder: 'e.g. CAB-1234' },
              { label: 'VIN',             name: 'vin',          type: 'text',   required: false, placeholder: 'Optional' },
              { label: 'Color',           name: 'color',        type: 'text',   required: false, placeholder: 'e.g. Silver' },
              { label: 'Engine Type',     name: 'engineType',   type: 'text',   required: false, placeholder: 'e.g. 1.8L 4-cyl' },
              { label: 'Mileage (km)',    name: 'mileage',      type: 'number', required: false, placeholder: '0' },
            ].map(field => (
              <div key={field.name}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{field.label}</label>
                <input
                  type={field.type}
                  name={field.name}
                  value={form[field.name]}
                  onChange={handleChange}
                  required={field.required}
                  placeholder={field.placeholder}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ))}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fuel Type</label>
              <select
                name="fuelType"
                value={form.fuelType}
                onChange={handleChange}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none"
              >
                {FUEL_TYPES.map(f => <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Transmission</label>
              <select
                name="transmission"
                value={form.transmission}
                onChange={handleChange}
                className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none"
              >
                {TRANSMISSIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Submit for Approval'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Vehicle List ── */}
      {loading ? (
        <div className="text-gray-500 text-center py-10">Loading your vehicles…</div>
      ) : vehicles.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <p className="text-gray-400 text-lg">No approved vehicles yet.</p>
          <p className="text-gray-400 text-sm mt-2">Register a vehicle and wait for admin approval.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {vehicles.map(v => (
            <div key={v.id} className="bg-white dark:bg-gray-800 rounded-xl shadow p-5 border border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {v.year} {v.make} {v.model}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{v.color}</p>
                </div>
                <span className="px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-full text-xs font-medium">
                  Active
                </span>
              </div>
              <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                <p>🪪 <span className="font-mono font-medium text-blue-600 dark:text-blue-400">{v.license_plate}</span></p>
                <p>⛽ {v.fuel_type} · ⚙️ {v.transmission}</p>
                <p>🛣️ {v.mileage?.toLocaleString()} km</p>
                {v.vin && <p className="text-xs text-gray-400">VIN: {v.vin}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
