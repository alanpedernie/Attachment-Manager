/**
 * PhoneInput
 *
 * A country-code selector + local-number text field.
 * Normalises the combined value to E.164 and reports it via onChange.
 *
 * Supported countries (expandable):
 *   🇸🇴 Somaliland  +252
 *   🇩🇰 Denmark     +45
 *   🇬🇧 UK          +44
 */

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface PhoneCountry {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { code: "SL", name: "Somaliland", dialCode: "+252", flag: "🇸🇴" },
  { code: "DK", name: "Denmark",    dialCode: "+45",  flag: "🇩🇰" },
  { code: "GB", name: "United Kingdom", dialCode: "+44", flag: "🇬🇧" },
];

/** Convert a local display number + dial code into E.164 format. */
export function toE164(localNumber: string, dialCode: string): string {
  const prefix = dialCode.replace("+", "");
  let digits = localNumber.replace(/\D/g, "");
  if (!digits) return "";
  // Strip leading zero (common in UK/DK)
  if (digits.startsWith("0")) digits = digits.slice(1);
  // Already includes country code — just add the +
  if (digits.startsWith(prefix)) return `+${digits}`;
  return `+${prefix}${digits}`;
}

/** Parse an E.164 string back into {country, localDisplay}. */
export function fromE164(e164: string): { country: PhoneCountry; localDisplay: string } {
  for (const c of PHONE_COUNTRIES) {
    const prefix = c.dialCode.replace("+", "");
    if (e164.startsWith(`+${prefix}`)) {
      return { country: c, localDisplay: e164.slice(prefix.length + 1) };
    }
  }
  return { country: PHONE_COUNTRIES[0], localDisplay: e164.replace(/^\+\d{1,4}/, "") };
}

interface PhoneInputProps {
  /** Current value in E.164 format (or empty string). */
  value: string;
  /** Called with the new E.164 string on every change. */
  onChange: (e164: string) => void;
  /** ISO-like country code to pre-select (SL | DK | GB). */
  defaultCountry?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
}

export function PhoneInput({
  value,
  onChange,
  defaultCountry = "SL",
  required = false,
  placeholder,
  className,
  id,
}: PhoneInputProps) {
  const defaultC = PHONE_COUNTRIES.find((c) => c.code === defaultCountry) ?? PHONE_COUNTRIES[0];
  const { country: currentCountry, localDisplay } = value
    ? fromE164(value)
    : { country: defaultC, localDisplay: "" };

  function handleCountryChange(code: string) {
    const country = PHONE_COUNTRIES.find((c) => c.code === code) ?? PHONE_COUNTRIES[0];
    onChange(localDisplay ? toE164(localDisplay, country.dialCode) : "");
  }

  function handleLocalChange(e: React.ChangeEvent<HTMLInputElement>) {
    onChange(toE164(e.target.value, currentCountry.dialCode));
  }

  return (
    <div className={`flex gap-2 ${className ?? ""}`}>
      <Select value={currentCountry.code} onValueChange={handleCountryChange}>
        <SelectTrigger className="w-36 shrink-0">
          <SelectValue>
            <span className="flex items-center gap-1.5">
              <span>{currentCountry.flag}</span>
              <span className="font-mono text-sm">{currentCountry.dialCode}</span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {PHONE_COUNTRIES.map((c) => (
            <SelectItem key={c.code} value={c.code}>
              <span className="flex items-center gap-2">
                <span>{c.flag}</span>
                <span>{c.name}</span>
                <span className="text-muted-foreground font-mono text-xs">{c.dialCode}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        id={id}
        required={required}
        value={localDisplay}
        onChange={handleLocalChange}
        placeholder={placeholder ?? "Phone number"}
        className="flex-1"
        inputMode="tel"
        type="tel"
      />
    </div>
  );
}
