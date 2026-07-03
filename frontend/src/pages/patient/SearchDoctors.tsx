import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { doctorsApi } from '../../api/doctors';
import Spinner from '../../components/common/Spinner';

export default function SearchDoctors() {
  const [search, setSearch] = useState({ specialisation: '', name: '' });
  const [params, setParams]  = useState({});
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['doctors', params],
    queryFn:  () => doctorsApi.search(params).then((r) => r.data.data),
  });

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-6">Find a Doctor</h1>

      <div className="bg-white border border-gray-200 rounded-xl p-4 flex gap-3 mb-6">
        <input placeholder="Specialisation (e.g. Cardiology)" value={search.specialisation}
          onChange={(e) => setSearch({ ...search, specialisation: e.target.value })}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <input placeholder="Doctor name" value={search.name}
          onChange={(e) => setSearch({ ...search, name: e.target.value })}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <button onClick={() => setParams(search)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          Search
        </button>
      </div>

      {isLoading && <Spinner />}

      <div className="grid gap-4">
        {data?.map((doctor: any) => (
          <div key={doctor.id}
            className="bg-white border border-gray-200 rounded-xl p-5 flex items-center justify-between hover:border-blue-300 transition-colors">
            <div>
              <h2 className="font-semibold text-gray-900">Dr. {doctor.name}</h2>
              <p className="text-sm text-blue-600">{doctor.specialisation}</p>
              {doctor.bio && <p className="text-sm text-gray-500 mt-1">{doctor.bio}</p>}
              <p className="text-xs text-gray-400 mt-1">Slot duration: {doctor.slot_duration} min</p>
            </div>
            <button
              onClick={() => navigate(`/patient/book/${doctor.id}`)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
              Book
            </button>
          </div>
        ))}
        {data?.length === 0 && (
          <p className="text-center text-gray-500 py-8">No doctors found. Try different filters.</p>
        )}
      </div>
    </div>
  );
}
