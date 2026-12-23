import { FREQS } from './freqs';

export default function FreqPicker({ value, onChange, name, disabled }) {
  return (
    <fieldset className="freq" disabled={disabled}>
      <legend className="freq__legend">Daily case by email</legend>
      <div className="freq__row">
        {FREQS.map(f => (
          <label key={f.id} className={`freq__opt ${value === f.id ? 'is-on' : ''}`}>
            <input type="radio" name={name} value={f.id} checked={value === f.id} onChange={() => onChange(f.id)} />
            {f.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
