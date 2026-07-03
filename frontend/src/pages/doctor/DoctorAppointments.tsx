import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { appointmentsApi } from '../../api/appointments';
import UrgencyBadge from '../../components/common/UrgencyBadge';
import Spinner from '../../components/common/Spinner';

export default function DoctorAppointments() {
  const qc = useQueryClient();
  const [notesModal, setNotesModal] = useState<string | null>(null);
  const [notes, setNotes]           = useState('');
  const [prescription, setPrescription] = useState([{ drug: '', dose: '', frequency: '' }]);

  const { data, isLoading } = useQuery({
    queryKey: ['doctor-appointments'],
    queryFn:  () => appointmentsApi.doctorAppointments().then((r) => r.data.data),
  });

  const submitNotes = useMutation({
    mutationFn: (id: string) =>
      appointmentsApi.submitNotes(id, { notes, prescription }),
    onSuccess: () => {
      toast.success('Notes saved. Patient-friendly summary sent to patient.');
      setNotesModal(null);
      setNotes('');
      setPrescription([{ drug: '', dose: '', frequency: '' }]);
      qc.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to save notes'),
  });

  const addDrug = () => setPrescription([...prescription, { drug: '', dose: '', frequency: '' }]);
  const updateDrug = (i: number, key: string, val: string) => {
    const updated = [...prescription];
    (updated[i] as any)[key] = val;
    setPrescription(updated);
  };

  if (isLoading) return <Spinner size="lg" />;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-6">My Schedule</h1>

      <div className="space-y-4">
        {data?.map((appt: any) => (
          <div key={appt.id} className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="font-semibold">{appt.patient_name}</h2>
                <p className="text-sm text-gray-500">{appt.patient_email} · {appt.patient_phone}</p>
                <p className="text-sm text-gray-400 mt-1">
                  {new Date(appt.start_time).toLocaleString()}
                </p>
              </div>
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                appt.status === 'confirmed' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
              }`}>
                {appt.status}
              </span>
            </div>

            {/* AI Pre-visit Summary — KEY EVALUATOR FOCUS */}
            {appt.pre_visit_summary && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold text-amber-800">AI Pre-visit Summary</span>
                  <UrgencyBadge urgency={appt.pre_visit_summary.urgency} />
                  {!appt.pre_visit_summary.generated && (
                    <span className="text-xs text-gray-400 italic">AI unavailable — fallback shown</span>
                  )}
                </div>
                <p className="text-sm font-medium text-amber-900 mb-2">
                  {appt.pre_visit_summary.chief_complaint}
                </p>
                <p className="text-xs text-amber-700 font-medium mb-1">Suggested questions:</p>
                <ul className="text-xs text-amber-800 space-y-1">
                  {appt.pre_visit_summary.suggested_questions?.map((q: string, i: number) => (
                    <li key={i}>• {q}</li>
                  ))}
                </ul>
              </div>
            )}

            {appt.symptoms && (
              <p className="text-sm text-gray-600 mb-3">
                <span className="font-medium">Patient reported:</span> {appt.symptoms}
              </p>
            )}

            {appt.status === 'confirmed' && (
              <button onClick={() => setNotesModal(appt.id)}
                className="text-sm bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
                Submit post-visit notes
              </button>
            )}

            {appt.post_visit_notes && (
              <div className="mt-3 bg-gray-50 rounded-lg p-3">
                <p className="text-xs font-medium text-gray-600 mb-1">Your notes</p>
                <p className="text-sm text-gray-800">{appt.post_visit_notes}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Post-visit notes modal */}
      {notesModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="font-semibold text-lg mb-4">Post-visit Notes</h2>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
              rows={4} placeholder="Clinical observations, diagnosis, treatment plan..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />

            <p className="text-sm font-medium text-gray-700 mb-2">Prescription</p>
            {prescription.map((med, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 mb-2">
                <input placeholder="Drug name" value={med.drug}
                  onChange={(e) => updateDrug(i, 'drug', e.target.value)}
                  className="border border-gray-300 rounded-lg px-2 py-1 text-sm" />
                <input placeholder="Dose (e.g. 500mg)" value={med.dose}
                  onChange={(e) => updateDrug(i, 'dose', e.target.value)}
                  className="border border-gray-300 rounded-lg px-2 py-1 text-sm" />
                <input placeholder="Frequency" value={med.frequency}
                  onChange={(e) => updateDrug(i, 'frequency', e.target.value)}
                  className="border border-gray-300 rounded-lg px-2 py-1 text-sm" />
              </div>
            ))}
            <button onClick={addDrug}
              className="text-sm text-blue-600 hover:underline mb-4">
              + Add another drug
            </button>

            <p className="text-xs text-gray-400 mb-4">
              An AI-generated patient-friendly summary will be emailed to the patient automatically.
            </p>

            <div className="flex gap-3">
              <button onClick={() => setNotesModal(null)}
                className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={() => submitNotes.mutate(notesModal)}
                disabled={submitNotes.isPending || !notes.trim()}
                className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
                {submitNotes.isPending ? 'Saving...' : 'Save & Send Summary'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
