import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { appointmentsApi } from '../../api/appointments';
import UrgencyBadge from '../../components/common/UrgencyBadge';
import Spinner from '../../components/common/Spinner';

const STATUS_COLOURS: Record<string, string> = {
  confirmed:   'bg-blue-100 text-blue-800',
  completed:   'bg-green-100 text-green-800',
  cancelled:   'bg-red-100 text-red-800',
  rescheduled: 'bg-yellow-100 text-yellow-800',
};

export default function MyAppointments() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['my-appointments'],
    queryFn:  () => appointmentsApi.myAppointments().then((r) => r.data.data),
  });

  const cancel = useMutation({
    mutationFn: (id: string) => appointmentsApi.cancel(id),
    onSuccess:  () => { toast.success('Appointment cancelled'); qc.invalidateQueries({ queryKey: ['my-appointments'] }); },
    onError:    (err: any) => toast.error(err.response?.data?.message || 'Cancel failed'),
  });

  if (isLoading) return <Spinner size="lg" />;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-6">My Appointments</h1>
      <div className="space-y-4">
        {data?.map((appt: any) => (
          <div key={appt.id} className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="font-semibold">Dr. {appt.doctor_name}</h2>
                <p className="text-sm text-gray-500">
                  {new Date(appt.start_time).toLocaleString()}
                </p>
              </div>
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLOURS[appt.status]}`}>
                {appt.status}
              </span>
            </div>

            {/* Pre-visit AI summary */}
            {appt.pre_visit_summary && (
              <div className="bg-blue-50 rounded-lg p-3 mb-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-medium text-blue-700">AI Pre-visit Summary</span>
                  <UrgencyBadge urgency={appt.pre_visit_summary.urgency} />
                  {!appt.pre_visit_summary.generated && (
                    <span className="text-xs text-gray-400">(fallback)</span>
                  )}
                </div>
                <p className="text-sm text-blue-800">{appt.pre_visit_summary.chief_complaint}</p>
              </div>
            )}

            {/* Post-visit summary */}
            {appt.post_visit_summary && (
              <div className="bg-green-50 rounded-lg p-3 mb-3">
                <p className="text-xs font-medium text-green-700 mb-1">Post-visit Summary</p>
                <p className="text-sm text-green-900 whitespace-pre-line">{appt.post_visit_summary}</p>
              </div>
            )}

            {appt.status === 'confirmed' && (
              <button onClick={() => cancel.mutate(appt.id)}
                className="text-sm text-red-500 hover:text-red-700 mt-1">
                Cancel appointment
              </button>
            )}
          </div>
        ))}
        {data?.length === 0 && (
          <p className="text-center text-gray-500 py-12">No appointments yet.</p>
        )}
      </div>
    </div>
  );
}
