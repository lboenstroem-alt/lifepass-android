/**
 * The catalogue the Plans screen is showing: iOS `PlansViewModel.catalog` and
 * `loadCatalog()`, in a small store so the screen, its info sheet and the
 * checkout (which re-reads it after `product_not_on_sale`) share one value.
 *
 * ONE PER VISIT. iOS builds a fresh view model each time the plans sheet
 * opens, so every visit starts with no catalogue (the built-in passes without
 * those off sale, no prices) until its own read answers. The screen does the
 * same here: `resetPlanCatalog()` when it opens and when it closes, so a
 * price read an hour ago is never shown as today's (a price that differs from
 * the website's is worse than none).
 *
 * A FAILED READ. A failure must never stop the plans screen rendering, so it
 * never throws: the visitor passes simply show their built-in list with no
 * price, as before. The memberships cannot: since the new packages they come
 * from the catalogue alone (the built-in Base, Plus and Max are closed to new
 * members), so a read that failed with nothing on screen is kept as
 * `failure`, the reason in the member's words, for the memberships tab to say
 * so with "Try again" (`retryPlanCatalog`). A re-read that fails keeps the
 * catalogue already on screen and says nothing: the cards must not fall back
 * to the built-in pass list (which still has passes taken off sale) because
 * one refresh did not answer.
 *
 * A read still out when the visit ends is abandoned (iOS's `.task` is
 * cancelled when the sheet goes): nobody is left to show its answer.
 */
import { create } from 'zustand';

import { HttpStatusError, isCancellation, knownDisconnected, ProblemError, TransportError } from '../../api';

import { fetchPlanCatalog, type PlanCatalog } from './catalog';

/**
 * Why the read failed, as the string key of the app's own error line:
 * `error.offline` (no connection), `error.network` (no answer, a timeout),
 * `error.server` (a 5xx, `503 package_launch_unavailable` included) or
 * `error.generic` (anything else, an answer that did not read).
 */
export type CatalogFailureKey = 'error.offline' | 'error.network' | 'error.server' | 'error.generic';

interface CatalogState {
  /** Null until a read has answered this visit; kept through a failed re-read. */
  readonly catalog: PlanCatalog | null;
  /** Set when a read failed with no catalogue on screen; cleared by the next read. */
  readonly failure: CatalogFailureKey | null;
}

const useCatalogStore = create<CatalogState>()(() => ({ catalog: null, failure: null }));

/** Bumped by every reset: an answer for an earlier visit is dropped. */
let visit = 0;
/** Cancels the reads of the visit on screen; aborted (and replaced) by every reset. */
let visitReads: AbortController | null = null;
/** The newest read whose answer has been applied this visit (a slower, older answer never replaces it). */
let appliedRead = 0;
let reads = 0;

/** The catalogue on screen (re-renders when it changes). */
export function usePlanCatalog(): PlanCatalog | null {
  return useCatalogStore((state) => state.catalog);
}

/** Why the last read failed while nothing was on screen, else null (re-renders when it changes). */
export function usePlanCatalogFailure(): CatalogFailureKey | null {
  return useCatalogStore((state) => state.failure);
}

/** The catalogue on screen, outside React. */
export function currentPlanCatalog(): PlanCatalog | null {
  return useCatalogStore.getState().catalog;
}

/** Why the last read failed while nothing was on screen, outside React. */
export function currentPlanCatalogFailure(): CatalogFailureKey | null {
  return useCatalogStore.getState().failure;
}

/** The error line for a failed read. */
export function catalogFailureKey(error: unknown): CatalogFailureKey {
  if (error instanceof TransportError) {
    return error.transport === 'offline' || knownDisconnected() ? 'error.offline' : 'error.network';
  }
  const status = error instanceof ProblemError ? (error.status ?? error.httpStatus) : error instanceof HttpStatusError ? error.httpStatus : 0;
  if (status >= 500) return 'error.server';
  return 'error.generic';
}

/**
 * `GET /catalog/plans` into the store. Never throws; resolves once the read
 * has answered (or failed), so a caller (or a test) can wait for it.
 */
export async function loadPlanCatalog(): Promise<void> {
  const myVisit = visit;
  reads += 1;
  const myRead = reads;
  visitReads ??= new AbortController();
  try {
    const fresh = await fetchPlanCatalog({ signal: visitReads.signal });
    if (myVisit !== visit || myRead < appliedRead) return;
    appliedRead = myRead;
    useCatalogStore.setState({ catalog: fresh, failure: null });
  } catch (error) {
    // Whatever is on screen stays (see the file comment); with nothing on
    // screen the memberships tab says why. A read the visit walked away from
    // says nothing.
    if (myVisit !== visit || myRead < appliedRead || isCancellation(error)) return;
    if (useCatalogStore.getState().catalog === null) useCatalogStore.setState({ failure: catalogFailureKey(error) });
  }
}

/** "Try again" after a failed read: back to loading, then a fresh read. */
export function retryPlanCatalog(): Promise<void> {
  useCatalogStore.setState({ failure: null });
  return loadPlanCatalog();
}

/** A new visit (or the end of one): no catalogue, and any read still out is dropped. */
export function resetPlanCatalog(): void {
  visitReads?.abort();
  visitReads = null;
  visit += 1;
  appliedRead = reads;
  useCatalogStore.setState({ catalog: null, failure: null });
}

/** Puts a catalogue on screen directly (tests and dev screens; the app reads it). */
export function setPlanCatalogForTests(catalog: PlanCatalog | null): void {
  useCatalogStore.setState({ catalog, failure: null });
}
