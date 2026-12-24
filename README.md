# Form Handoff Lab

**Catch lost or altered lead fields before a funnel goes live.** A zero-dependency, browser-local and CLI audit utility for web developers, analytics specialists and CRM implementation teams.

[Live workbench](https://arbabshaikh2.github.io/form-handoff-lab/) · [Use cases](SHOWCASE.md) · [Download source](https://github.com/arbabshaikh2/form-handoff-lab/archive/refs/heads/main.zip)

## Why this exists

A form may accept a submission even though a downstream system drops a phone number, changes a budget or loses a consent field. Existing form providers and workflow tools offer their own testing and delivery logs; this project focuses on a portable, evidence-based comparison across systems.

Real examples of the problem space: [HighLevel's official field capture and mapping changes](https://ideas.gohighlevel.com/announcements/enhanced-form-tracking-custom-field-capture), [Shopify's community report of a contact email without the submitted values](https://community.shopify.com/t/contact-form-field-inputs-not-included-with-email/153234). These are references, not endorsements, and this is not affiliated with either service.

## Run locally

No installation or subscription required for the workbench. Download the source, unpack it, open `index.html` in a modern browser, or serve the folder on localhost using a static web server. All scripts and styles are local. No external network data calls, telemetry or storage of pasted payloads.

1. Load **Broken handoff**; observe three failures across webhook and CRM.
2. Load **Healthy handoff**; all 18 checks pass.
3. Load **Missing CRM evidence**; six checks are unverified, never presented as a pass.
4. Paste synthetic or redacted captures and edit the field contract.
5. Download the value-redacted JSON or Markdown audit report. The evidence bundle export, when explicitly accepted, includes raw input: do not use genuine customer records or secrets.

## CLI and tests

Requires Node.js 18 or later. There are no npm dependencies.

```sh
npm test
node cli.js --fixture healthy
node cli.js --fixture broken --markdown
node cli.js --fixture missing
node cli.js my-evidence.json --markdown
```

Exit codes: 0 pass; 1 fail; 2 incomplete; 3 invalid input. This makes the same engine useful for CI on approved synthetic fixture captures. Input is a JSON document with `contract` (array) and `payloads` (object containing `form`, `webhook`, `crm`). A missing downstream stage is `null`.

Example field mapping:

```json
{
  "label": "Email",
  "form": "/email",
  "webhook": "/contact/email",
  "crm": "/email",
  "type": "email",
  "normalize": "email",
  "required": true
}
```

Field paths are JSON Pointers. Nested fields, array indexes and escapes (~0, ~1) are supported. Types: string, email, phone, number, boolean. Normalization options: exact, trim, email, phone, number, boolean. For boolean consent use optional `mustBeTrue: true`. Optional absent source fields are skipped; if present, they must survive. Phone normalization removes common formatting but does not infer country codes; email validation checks syntax only. Malformed JSON, missing required source fields and wrong types are explicit errors. Report outputs exclude payload values, but mapping paths and field labels are included.

## Architecture

- `engine.js`: deterministic validation, normalization, mapping and report formatting; shared by the CLI and UI.
- `fixtures.js`: reproducible synthetic healthy, broken and missing-evidence examples.
- `index.html`, `style.css`, `app.js`: responsive standalone workbench, accessible tabs, filter and downloads.
- `cli.js`: offline command line interface with exit codes.
- `test.js`: regression tests for data loss, missing evidence, consent, input constraints, normalization and redacted output.

No provider calls, live form submissions, CRM writes or authentication. A PASS proves equality of the supplied captured evidence only. It does not promise deliverability, independent verification, security, or a production SLA. A real QA run must use owner-approved synthetic test data and actual captures from each stage.

Independent open-source project by Arbab Shaikh. Synthetic examples, no client data. MIT.
