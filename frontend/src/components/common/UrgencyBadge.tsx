const colours = {
  Low:    'bg-green-100 text-green-800',
  Medium: 'bg-yellow-100 text-yellow-800',
  High:   'bg-red-100 text-red-800',
};

export default function UrgencyBadge({ urgency }: { urgency: 'Low' | 'Medium' | 'High' }) {
  return (
    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${colours[urgency]}`}>
      {urgency} Urgency
    </span>
  );
}
