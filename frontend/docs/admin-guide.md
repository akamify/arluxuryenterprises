# AR CLEAN administration

Open `/admin/login` and use your assigned administrator account.

## Daily workflows

- **Dashboard:** collected revenue, recent orders, stock alerts and reviews awaiting moderation. Pending COD amounts are excluded from revenue. Reports use India business dates; the twelve-month chart includes the current month.
- **Combo Products:** edit and publish the combo, or unpublish it. Expand **Saved drafts** to resume or delete an autosaved product. Publishing still respects the configured product limit.
- **Inventory:** update whole-pack stock and the low-stock threshold. A threshold of zero is supported. If a checkout changes stock while you are editing, refresh before saving. Product-editor saves also check for stale stock.
- **Orders:** inspect customer details, payment information and the status timeline. Confirm the next status only after completing the corresponding step. Cancellation restores reserved stock once. Paid cancellations are flagged for refund follow-up; the panel does not automatically issue refunds.
- **Shipping:** choose **Edit shipping** to save the courier, tracking number, optional tracking URL and internal note. Customers' order records use these saved details. Tracking links accept only HTTP/HTTPS URLs.
- **Payments:** inspect recorded online payments and cash orders. On a **delivered COD order**, choose **Record collection**, enter a receipt/reference, and confirm that the full amount has already been received. This records an existing collection; it does not charge a customer. Repeating the operation does not count payment twice.
- **Reviews:** search by customer, text or product, filter by status, and approve/reject/delete reviews.
- **FAQs:** add, reorder, hide or edit questions. Active FAQs update the storefront after cache revalidation.
- **Team & access:** create accounts, manage roles/status and reset another member's password. Password resets revoke that member's old sessions. Use **Change password** for your own account; your own role and status cannot be removed accidentally.
- **Settings:** save business and invoice information, media assets and optional service configuration. Save is available at the top of the page. Upload/save operations disable the form while running, and unsaved changes trigger a browser unload warning.

## Interaction and access

The workspace supports desktop, tablet and small mobile layouts. Shipping,
payment and activity records become labeled cards on small screens. Other wide
tables scroll inside their panels. Dialogs trap focus using native modal
behavior, support Escape when idle, lock background scroll and restore focus.
Destructive actions use a confirmation dialog. Product-editor Close asks before
discarding unsaved edits.

Admin form controls use 16px text to avoid automatic focus zoom on mobile.
Touch layouts use larger controls, keyboard scroll margins and safe-area
padding; normal pinch-to-zoom remains available. Change password uses a
full-width form and guidance panel on desktop, with a single-column mobile
layout, individual visibility buttons and live password requirements.

Searches are debounced and old list requests are cancelled. Pagination adjusts
when the last record on a page is removed. Refresh, loading, empty, error and
success states remain visible without replacing the entire workspace.

Admin tabs use a compact loading indicator after a short delay instead of a
generic skeleton table. Fast requests show no loader flash. Reports and lists
can immediately reuse a snapshot from the last minute while checking the server
again; the thin progress bar signals longer requests. Refresh and analytics
range changes preserve the existing content. Snapshots live only in this tab's
memory, and writes, sign-out or denied access clear them. Editable settings and
product records, stock editing and team access always start with fresh server data.

SUPER_ADMIN manages the team/settings. MANAGER manages commerce and stock.
SUPPORT can process orders and moderate reviews, while shipping edits, stock
changes and cash collection require a manager or super administrator. CONTENT
manages catalog content/FAQs/reviews and can inspect inventory. API permissions
are checked independently of hidden or disabled buttons.

Media uploads, customer OTP email and online payment operations require the
corresponding provider credentials described in [backend.md](backend.md).
Real provider delivery, capture and refunds must be verified in the configured
provider environment. Automated tests use a separate disposable database and
stub provider requests.
