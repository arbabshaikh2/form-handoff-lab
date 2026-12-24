# Project showcase — Form Handoff Lab

## The problem

A business pays for a website or sales funnel, but its contact form silently loses fields in the connector or CRM. The frontend can show a success message even when the downstream record is incomplete. Manually checking logs across platforms is tedious, and a missing capture must never be called a success.

## The solution

A portable local tool for comparing three captured JSON records against a field-level data contract. The user defines expected mappings and normalization between form, webhook and CRM. The system reports exactly which stage lost or modified an input, and exports a QA report without customer values.

## Demo

Synthetic scenario: an example service inquiry includes contact information, a $2,500 budget, explicit consent and campaign attribution. The webhook loses the phone; the final CRM record changes the budget to $250 and consent to false. The tool raises three clear failures. A corrected record passes; no CRM evidence yields an incomplete verdict.

## Potential users

- Agencies shipping WordPress, Shopify and GoHighLevel funnels.
- Developers integrating custom forms into CRMs or workflow platforms.
- QA teams writing acceptance checks before a client website launch.

## Engineering credibility

A shared deterministic engine powers both the browser workbench and Node CLI. Field-level mappings support nested records and common normalizations. The test suite exercises positive, negative and unknown cases, input validation, and report redaction. No data is transmitted to a remote service.

The UI uses fictional fixtures. This independent portfolio project is not claimed as deployed client work, and has no asserted adoption or revenue.

## Live demo and source

- https://arbabshaikh2.github.io/form-handoff-lab/
- https://github.com/arbabshaikh2/form-handoff-lab
