import { forwardRef } from "react";

export const FormField = forwardRef(function FormField({
  label,
  name,
  error,
  optional,
  help,
  children,
  type = "text",
  as: Component = "input",
  className = "",
  ...inputProperties
}, ref) {
  const errorId = error ? `${name}-error` : undefined;
  const helpId = help ? `${name}-help` : undefined;
  const describedBy = [errorId, helpId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="form-field">
      <label htmlFor={name} className="form-field-label">
        <span>{label}{inputProperties.required && <span className="required-mark" aria-hidden="true"> *</span>}</span>
        {optional && <span className="form-field-optional">Optional</span>}
      </label>
      {Component === "select" ? (
        <div className="select-wrapper">
          <select
            ref={ref}
            id={name}
            name={name}
            className="form-field-select"
            aria-invalid={!!error}
            aria-describedby={describedBy}
            {...inputProperties}
          />
        </div>
      ) : Component === "textarea" ? (
        <textarea
          ref={ref}
          id={name}
          name={name}
          className={`form-field-textarea ${className}`}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          {...inputProperties}
        />
      ) : (
        <input
          ref={ref}
          id={name}
          name={name}
          type={type}
          className={`form-field-input ${className}`}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          {...inputProperties}
        />
      )}
      {help && (
        <p className="form-field-help" id={helpId}>
          {help}
        </p>
      )}
      {error && (
        <p className="form-field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
});

FormField.displayName = "FormField";

export function FormFieldCheckbox({ label, name, error, help, ...inputProperties }) {
  const errorId = error ? `${name}-error` : undefined;

  return (
    <div className="form-field">
      <label className="checkbox-label" htmlFor={name}>
        <input
          id={name}
          name={name}
          type="checkbox"
          className="form-field-checkbox"
          aria-invalid={!!error}
          aria-describedby={errorId}
          {...inputProperties}
        />
        <span>{label}</span>
      </label>
      {help && <p className="form-field-help">{help}</p>}
      {error && <p className="form-field-error" id={errorId}>{error}</p>}
    </div>
  );
}

export default FormField;
