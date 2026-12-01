/** Every error the library throws, with a stable code to branch on. */
export class PlazosError extends Error {
  override readonly name: string = "PlazosError";
  constructor(
    readonly code:
      | "invalid-date"
      | "invalid-amount"
      | "invalid-unit"
      | "invalid-regime"
      | "unknown-territory"
      | "no-territory"
      | "no-data-for-year",
    message: string,
  ) {
    super(message);
  }
}

export class NoDataForYearError extends PlazosError {
  override readonly name = "NoDataForYearError";
  constructor(
    readonly year: number,
    readonly available: readonly number[],
  ) {
    super(
      "no-data-for-year",
      `No calendar of non-working days for ${year}. This version of plazos-es has ` +
        `${available.join(", ")}: update it to a version with ${year}.`,
    );
  }
}
