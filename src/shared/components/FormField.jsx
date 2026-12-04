export default function FormField({
  label,
  name,
  error,
  optional,
  ...inputProperties
}) {
  return (
    <div className="form-field">
      <label htmlFor={name}>
        {label}
        {optional && <span className="optional">Optional</span>}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={!!error}
        aria-describedby={error ? name + "-error" : undefined}
        {...inputProperties}
      />
      {error && (
        <p className="field-error" id={name + "-error"}>
          {error}
        </p>
      )}
    </div>
  );
}
