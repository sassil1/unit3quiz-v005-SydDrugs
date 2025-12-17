export function DrugSelect({ drugs, value, onChange }) {
  return (
    <label className="drugSelect">
      <span className="drugSelectLabel">Segment by drug</span>
      <select
        className="drugSelectInput"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="__ALL__">All drugs</option>
        {(drugs ?? []).map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
    </label>
  )
}


