import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin';
import Spinner from '../../components/common/Spinner';

export default function ManageDoctors() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [leaveModal, setLeaveModal] = useState<string | null>(null);
  const [leaveDate, setLeaveDate]   = useState('');
  const [leaveReason, setLeaveReason] = useState('');

  const [form, setForm] = useState({
    name: '', email: '', phone: '', specialisation: '',
    slot_duration: 30, work_start: '09:00', work_end: '17:00', bio: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-doctors'],
    queryFn:  () => adminApi.getDoctors().then((r) => r.data.data),
  });

  const createDoctor = useMutation({
    mutationFn: () => adminApi.createDoctor(form),
    onSuccess:  () => {
      toast.success('Doctor created');
      setShowCreate(false);
      qc.invalidateQueries({ queryKey: ['admin-doctors'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const markLeave = useMutation({
    mutationFn: () => adminApi.markLeave(leaveModal!, { leave_date: leaveDate, reason: leaveReason }),
    onSuccess:  () => {
      toast.success('Leave marked. Affected patients notified.');
      setLeaveModal(null); setLeaveDate(''); setLeaveReason('');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });

  if (isLoading) return <Spinner size="lg" />;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Manage Doctors</h1>
        <button onClick={() => setShowCreate(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          + Add Doctor
        </button>
      </div>

      <div className="space-y-3">
        {data?.map((doc: any) => (
          <div key={doc.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <h2 className="font-medium">Dr. {doc.name}</h2>
              <p className="text-sm text-blue-600">{doc.specialisation}</p>
              <p className="text-xs text-gray-400">{doc.email} · {doc.slot_duration}min slots</p>
            </div>
            <button onClick={() => setLeaveModal(doc.id)}
              className="text-sm border border-orange-300 text-orange-600 px-3 py-1.5 rounded-lg hover:bg-orange-50">
              Mark Leave
            </button>
          </div>
        ))}
      </div>

      {/* Create Doctor Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="font-semibold text-lg mb-4">Add New Doctor</h2>
            <div className="space-y-3">
              {[
                { label: 'Full Name',       key: 'name',           type: 'text' },
                { label: 'Email',           key: 'email',          type: 'email' },
                { label: 'Phone',           key: 'phone',          type: 'tel' },
                { label: 'Specialisation',  key: 'specialisation', type: 'text' },
              ].map(({ label, key, type }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input type={type} value={(form as any)[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ))}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Slot (min)</label>
                  <input type="number" value={form.slot_duration}
                    onChange={(e) => setForm({ ...form, slot_duration: Number(e.target.value) })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Work Start</label>
                  <input type="time" value={form.work_start}
                    onChange={(e) => setForm({ ...form, work_start: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Work End</label>
                  <input type="time" value={form.work_end}
                    onChange={(e) => setForm({ ...form, work_end: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bio (optional)</label>
                <textarea value={form.bio} rows={2}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setShowCreate(false)}
                className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={() => createDoctor.mutate()}
                disabled={createDoctor.isPending}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                {createDoctor.isPending ? 'Creating...' : 'Create Doctor'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mark Leave Modal */}
      {leaveModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm">
            <h2 className="font-semibold text-lg mb-4">Mark Doctor Leave</h2>
            <p className="text-sm text-gray-500 mb-4">
              All confirmed appointments on this date will be cancelled and patients notified automatically.
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Leave Date</label>
                <input type="date" value={leaveDate} min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason (optional)</label>
                <input type="text" value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="e.g. Medical conference"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setLeaveModal(null)}
                className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={() => markLeave.mutate()}
                disabled={markLeave.isPending || !leaveDate}
                className="flex-1 bg-orange-500 text-white py-2 rounded-lg text-sm font-medium hover:bg-orange-600 disabled:opacity-50">
                {markLeave.isPending ? 'Saving...' : 'Mark Leave'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
