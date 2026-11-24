import type { EventDetails } from "@/modules/events/contracts";
import { formatINR } from "@/modules/expenses/money";
import {
  vendorCategories,
  vendorCategoryLabels,
  type VendorDetails,
  type VendorFilters,
} from "../contracts";
import { ArchiveVendorButton } from "./archive-vendor-button";
import styles from "./vendors.module.css";

export function vendorListHref(filters: VendorFilters, page = 1) {
  const query = new URLSearchParams();
  if (filters.includeArchived) query.set("includeArchived", "true");
  if (filters.search) query.set("search", filters.search);
  if (filters.category) query.set("category", filters.category);
  if (filters.eventId) query.set("eventId", filters.eventId);
  if (filters.limit !== 20) query.set("limit", String(filters.limit));
  if (page > 1) query.set("page", String(page));
  return query.size ? `/app/vendors?${query}` : "/app/vendors";
}

export function VendorList({
  vendors,
  events,
  filters,
  totals,
  linkedPaise,
  pagination,
  filterError,
}: {
  vendors: (VendorDetails & { paidPaise: number })[];
  events: EventDetails[];
  filters: VendorFilters;
  totals: { count: number; agreedPaise: number };
  linkedPaise: number;
  pagination: { page: number; totalPages: number };
  filterError?: string;
}) {
  const filtered = Boolean(
    filters.search || filters.category || filters.eventId,
  );
  const resetHref = filters.includeArchived
    ? "/app/vendors?includeArchived=true"
    : "/app/vendors";
  const eventNames = new Map(events.map((event) => [event.id, event]));
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>My Vendors</h1>
          <p>
            Manage contacts, agreed prices, and payments for your wedding
            vendors.
          </p>
        </div>
        <a className="button button-primary" href="/app/vendors/new">
          + Add vendor
        </a>
      </header>
      <nav aria-label="Vendor status" className={styles.tabs}>
        <a
          href={vendorListHref({ ...filters, includeArchived: false })}
          aria-current={!filters.includeArchived ? "page" : undefined}
        >
          Active vendors
        </a>
        <a
          href={vendorListHref({ ...filters, includeArchived: true })}
          aria-current={filters.includeArchived ? "page" : undefined}
        >
          Archived vendors
        </a>
      </nav>
      <form
        action="/app/vendors"
        method="get"
        className={styles.filters}
        aria-label="Filter vendors"
      >
        <label>
          Search vendors
          <input
            type="search"
            name="search"
            maxLength={100}
            placeholder="Vendor name or contact"
            defaultValue={filters.search}
          />
        </label>
        <label>
          Category
          <select name="category" defaultValue={filters.category ?? ""}>
            <option value="">All categories</option>
            {vendorCategories.map((category) => (
              <option key={category} value={category}>
                {vendorCategoryLabels[category]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Wedding event
          <select name="eventId" defaultValue={filters.eventId ?? ""}>
            <option value="">All events</option>
            {events.map(({ id, name, archivedAt }) => (
              <option key={id} value={id}>
                {name}
                {archivedAt ? " (archived)" : ""}
              </option>
            ))}
          </select>
        </label>
        {filters.includeArchived && (
          <input type="hidden" name="includeArchived" value="true" />
        )}
        {filters.limit !== 20 && (
          <input type="hidden" name="limit" value={filters.limit} />
        )}
        <div className={styles.actions}>
          <button className={styles.secondary} type="submit">
            Apply filters
          </button>
          <a className={styles.link} href={resetHref}>
            Reset filters
          </a>
        </div>
        {filterError && (
          <p className={styles.error} role="alert">
            {filterError}
          </p>
        )}
      </form>
      <dl className={styles.stats}>
        <div>
          <dt>Active vendors</dt>
          <dd>{totals.count}</dd>
        </div>
        <div>
          <dt>Agreed prices for active vendors</dt>
          <dd>
            {Number.isSafeInteger(totals.agreedPaise)
              ? formatINR(totals.agreedPaise)
              : "Total too large to display"}
          </dd>
        </div>
        <div>
          <dt>Paid in linked expenses</dt>
          <dd>{formatINR(linkedPaise)}</dd>
        </div>
      </dl>
      {vendors.length > 0 ? (
        <ul className={styles.cards} aria-label="Vendor directory">
          {vendors.map((vendor) => (
            <li className={styles.card} key={vendor.id}>
              <div>
                <div className={styles.tags}>
                  <span>{vendorCategoryLabels[vendor.category]}</span>
                  <span data-archived={Boolean(vendor.archivedAt)}>
                    {vendor.archivedAt ? "Archived" : "Active"}
                  </span>
                </div>
                <h2>{vendor.name}</h2>
                <div className={styles.contacts}>
                  {vendor.contactPerson && <span>{vendor.contactPerson}</span>}
                  {vendor.phone && <span>{vendor.phone}</span>}
                  {vendor.email && (
                    <a className={styles.link} href={`mailto:${vendor.email}`}>
                      {vendor.email}
                    </a>
                  )}
                  {vendor.website && (
                    <a
                      className={styles.link}
                      href={vendor.website}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {vendor.website}
                    </a>
                  )}
                  {vendor.address && <span>{vendor.address}</span>}
                </div>
                {vendor.eventIds.length > 0 && (
                  <ul
                    className={styles.tags}
                    aria-label="Linked wedding events"
                  >
                    {vendor.eventIds.map((id) => {
                      const event = eventNames.get(id);
                      return (
                        <li key={id}>
                          {event?.name ?? "Event unavailable"}
                          {event?.archivedAt ? " (archived)" : ""}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {vendor.notes && <p className={styles.notes}>{vendor.notes}</p>}
              </div>
              <div className={styles.cardSide}>
                <dl className={styles.pricing}>
                  <div>
                    <dt>Agreed price</dt>
                    <dd>
                      {vendor.totalAgreedCostPaise === null
                        ? "Not specified"
                        : formatINR(vendor.totalAgreedCostPaise)}
                    </dd>
                  </div>
                  <div>
                    <dt>Paid to date</dt>
                    <dd>{formatINR(vendor.paidPaise)}</dd>
                  </div>
                </dl>
                <div className={styles.actions}>
                  {vendor.paidPaise > 0 && (
                    <a
                      className={styles.link}
                      href={`/app/expenses?vendorId=${vendor.id}`}
                    >
                      View payments
                    </a>
                  )}
                  {!vendor.archivedAt && (
                    <>
                      <a
                        className={styles.secondary}
                        aria-label={`Edit ${vendor.name}`}
                        href={`/app/vendors/${vendor.id}/edit`}
                      >
                        Edit
                      </a>
                      <ArchiveVendorButton vendor={vendor} />
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <section className={styles.empty}>
          <h2>
            {filtered
              ? "No vendors match these filters"
              : filters.includeArchived
                ? "No archived vendors"
                : "No active vendors yet"}
          </h2>
          <p>
            {filtered
              ? "Try a different search, category, or event."
              : filters.includeArchived
                ? "Vendors you archive will appear here."
                : "Add a vendor to keep their contact information and payments together."}
          </p>
          {filtered && (
            <a className={styles.secondary} href={resetHref}>
              Reset filters
            </a>
          )}
          {!filtered && !filters.includeArchived && (
            <a className="button button-primary" href="/app/vendors/new">
              Add your first vendor
            </a>
          )}
        </section>
      )}
      {pagination.totalPages > 1 && (
        <nav aria-label="Vendor pages" className={styles.pagination}>
          {pagination.page > 1 && (
            <a
              className={styles.link}
              href={vendorListHref(filters, pagination.page - 1)}
            >
              Previous
            </a>
          )}
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          {pagination.page < pagination.totalPages && (
            <a
              className={styles.link}
              href={vendorListHref(filters, pagination.page + 1)}
            >
              Next
            </a>
          )}
        </nav>
      )}
    </div>
  );
}
