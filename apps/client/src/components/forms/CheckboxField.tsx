import { useId, type InputHTMLAttributes } from "react";

interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

/** Casilla con su texto visible; el área de pulsación incluye la etiqueta. */
export function CheckboxField({ label, id, ...props }: CheckboxFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <div className="flex items-center gap-2">
      <input id={inputId} type="checkbox" className="h-4 w-4 accent-bosque" {...props} />
      <label htmlFor={inputId} className="text-sm font-medium text-fg">
        {label}
      </label>
    </div>
  );
}
