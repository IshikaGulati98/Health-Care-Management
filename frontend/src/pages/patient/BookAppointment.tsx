import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { doctorsApi } from '../../api/doctors';
import { appointmentsApi } from '../../api/appointments';
import Spinner from '../../components/common/Spinner';

type Step = 'pick-slot' | 'symptoms' | 'confirm';

export default function BookAppointment() {
  const { doctorId } = useParams<{ doctorId: string }>();
  const navigate = useNavigate();

  const [step, setStep]           = useState<Step>('pick-slot');
  const [date, setDate]           = useState('');
  const [selectedSlot, setSlot]   = useState<any>(null);
  const [symptoms, setSymptoms]   = useState('');
  const [loading, setLoading]     = useState(false);

  const { data: doctor } = useQuery({
    queryKey: ['doctor', doctorId],
    queryFn:  () => doctorsApi.getProfile(doctorId!).then((r) => r.data.data),
    enabled:  !!doctorId,
  });

  const { data: slots, isLoading: slotsLoading, refetch } = useQuery({
    queryKey: ['slots', doctorId, date],
    queryFn:  () => doctorsApi.getSlots(doctorId!, date).then((r) => r.data.data),
    enabled:  !!date,
  });

  const handleHoldSlot = async (slot: any) => {
    try {
      await appointmentsApi.holdSlot(slot.id);
      setSlot(slot);
      setStep('symptoms');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Slot no longer available');
      refetch();
    }
  };

  const handleBook = async () => {
    if (!selectedSlot) return;
    setLoading(true);
    try {
      await appointmentsApi.book({ slot_id: selectedSlot.id, symptoms });
      toast.success('Appointment booked! Check your email for confirmation.');
      navigate('/patient/appointments');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Booking failed');
      setStep('pick-slot');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      {doctor && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <h1 className="text-xl font-semibold">Book with Dr. {doctor.name}</h1>
          <p className="text-sm text-blue-600">{doctor.specialisation}</p>
        </div>
      )}

      {/* Step 1: Pick slot */}
      {step === 'pick-slot' && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="font-semibold mb-4">Select a date</h2>
          <input type="date" value={date} min={new Date().toISOString().split('T')[0]}
            onChange={(e) => setDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500" />

          {slotsLoading && <Spinner />}

          {slots && (
            <div className="grid grid-cols-3 gap-2 mt-2">
              {slots.map((slot: any) => (
                <button key={slot.id} onClick={() => handleHoldSlot(slot)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm hover:border-blue-500 hover:bg-blue-50 transition-colors">
                  {new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </button>
              ))}
              {slots.length === 0 && date && (
                <p className="col-span-3 text-sm text-gray-500">No available slots for this date.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 2: Symptoms */}
      {step === 'symptoms' && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="font-semibold mb-1">Describe your symptoms</h2>
          <p className="text-sm text-gray-500 mb-4">
            Our AI will generate a pre-visit summary for your doctor. You have 10 minutes.
          </p>
          <textarea value={symptoms} onChange={(e) => setSymptoms(e.target.value)}
            rows={5} placeholder="E.g. Persistent headache for 3 days, mild fever, fatigue..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          <div className="flex gap-3 mt-4">
            <button onClick={() => setStep('pick-slot')}
              className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">
              Back
            </button>
            <button onClick={() => setStep('confirm')}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === 'confirm' && selectedSlot && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="font-semibold mb-4">Confirm appointment</h2>
          <div className="space-y-2 text-sm mb-6">
            <div className="flex justify-between">
              <span className="text-gray-500">Doctor</span>
              <span className="font-medium">Dr. {doctor?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Date & Time</span>
              <span className="font-medium">
                {new Date(selectedSlot.start_time).toLocaleString()}
              </span>
            </div>
            {symptoms && (
              <div>
                <span className="text-gray-500">Symptoms</span>
                <p className="text-gray-800 mt-1 text-xs bg-gray-50 rounded p-2">{symptoms}</p>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-400 mb-4">
            You'll receive a confirmation email and a Google Calendar invite.
          </p>
          <div className="flex gap-3">
            <button onClick={() => setStep('symptoms')}
              className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">
              Back
            </button>
            <button onClick={handleBook} disabled={loading}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
