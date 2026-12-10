/** A repository call that did what was asked, carrying its result. */
export interface Succeeded<T> {
  ok: true;
  value: T;
}

/**
 * A repository call that could not go ahead for a known, domain-level reason (a taken email, a
 * missing row, ...). Outages and bugs are not outcomes: they still throw.
 */
export interface Failed<R extends string> {
  ok: false;
  reason: R;
}

/**
 * What repositories return when a call can fail in a way the service must react to. The service
 * turns each reason into an AppError; repositories never know about HTTP.
 */
export type Outcome<T, R extends string> = Succeeded<T> | Failed<R>;
