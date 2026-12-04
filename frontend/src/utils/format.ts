export interface FormattingConfig {
  locale: string;
  currency: string;
  maximum_fraction_digits: number;
}

const DEFAULT_CONFIG: FormattingConfig = {
  locale: "en-IN",
  currency: "INR",
  maximum_fraction_digits: 2,
};

let activeConfig: FormattingConfig = { ...DEFAULT_CONFIG };

export function configureFormatting(next?: Partial<FormattingConfig> | null): void {
  if (!next) return;
  activeConfig = {
    locale: next.locale?.trim() || DEFAULT_CONFIG.locale,
    currency: next.currency?.trim() || DEFAULT_CONFIG.currency,
    maximum_fraction_digits:
      typeof next.maximum_fraction_digits === "number" && next.maximum_fraction_digits >= 0
        ? next.maximum_fraction_digits
        : DEFAULT_CONFIG.maximum_fraction_digits,
  };
}

export function getFormattingConfig(): FormattingConfig {
  return { ...activeConfig };
}

export function formatNumber(
  value: number | null | undefined,
  cfg: Partial<FormattingConfig> = activeConfig,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const locale = cfg.locale || activeConfig.locale;
  const maxFrac = cfg.maximum_fraction_digits ?? activeConfig.maximum_fraction_digits;
  return new Intl.NumberFormat(locale, { maximumFractionDigits: maxFrac }).format(value);
}

export function formatCurrency(
  value: number | null | undefined,
  currency?: string,
  cfg: Partial<FormattingConfig> = activeConfig,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const unit = (currency || cfg.currency || activeConfig.currency).toUpperCase();
  return `${formatNumber(value, cfg)} ${unit}`;
}

export function formatFindingClaim(
  claim: string,
  cfg: Partial<FormattingConfig> = activeConfig,
): string {
  return claim.replace(
    /(\d[\d,]*(?:\.\d+)?)\s*(INR|USD|EUR|sqft)\b/gi,
    (_full, rawNum: string, unit: string) => {
      const parsed = Number(rawNum.replace(/,/g, ""));
      if (!Number.isFinite(parsed)) return _full;
      return `${formatNumber(parsed, cfg)} ${unit}`;
    },
  );
}
