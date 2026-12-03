# DECISIONS

## Architecture
One FastAPI service serves the API and a plain HTML/JS dashboard, with no login (as the brief requires). Each lead is saved first, then goes through Groq extraction, Pydantic validation, grounding (values the raw text does not support are removed), live DNS and website checks, rule-based routing, and an outbound webhook. The LLM never chooses the status. Supabase (Postgres, one JSON column per lead) stores data; memory storage is for local testing. Each step is added to the lead's execution trace.

## 1. Batch concurrency and rate limits
CSV rows run in a background task, 2 at a time, with at least 2.5 s between Groq calls; HTTP 429 waits follow `Retry-After`, capped at 30 s. A row that crashes is tried 3 times, then marked FAILED. If only AI extraction fails, the lead is kept as NEEDS_REVIEW. Invalid rows are reported at upload without stopping valid ones. **Trade-off:** large files are slow, and a server restart interrupts a batch.

## 2. Deduplication
A SHA-256 hash of the lower-cased, space-normalised text has a unique database constraint, covering UI, CSV and API. A per-hash lock handles simultaneous requests. Resubmitting a lead whose extraction failed processes it again. **Trade-off:** reworded copies are missed, and identical text from two people is merged.

## 3. LLM reliability
Replies are validated in code. Harmless type differences (budget as a number, confidence as "90%") are converted; invalid values are rejected and the error is sent back to the model. After at most 3 attempts, a fallback keeps only an email found in the text and sends the lead to review (gibberish is rejected). The confidence score is the model's own estimate, not a calibrated probability.

## 4. Security and input hardening
Keys stay in server environment variables. Input size, type and CSV rows are checked. Website and webhook URLs must be http/https on ports 80/443 and resolve to public addresses; website redirects are re-checked. Lead text is displayed as text, and CSV formulas are neutralised. **Limits:** DNS rebinding is not fully prevented, and anyone with the link can read leads or change the webhook.

## Routing judgement
A free-email sender with a live company website can be auto-qualified, following the "business email or live website" wording. A website answering 401, 403 or 429 counts as live; a domain with an address record but no MX record counts as able to receive mail. **Risk:** these favour qualification, and a sender could name a company they do not belong to.

## A real bug found and fixed
A sales lead with a $10,000 budget went to review as "extraction failed". The trace showed the model returned the budget as a number while the schema required text, and identical retries repeated the error. I added type conversion, retries that include the validation error, a clearer prompt, budget comparison by value, and regression tests.

## With two more weeks
Check that a website belongs to the sender; add per-visitor rate limits; pin DNS results to close the rebinding gap; use a durable job queue# DECISIONS

## Architecture
One FastAPI service serves the API and a plain HTML/JS dashboard, with no login (as the brief requires). Each lead is saved first, then goes through Groq extraction, Pydantic validation, grounding (values the raw text does not support are removed), live DNS and website checks, rule-based routing, and an outbound webhook. The LLM never chooses the status. Supabase (Postgres, one JSON column per lead) stores data; memory storage is for local testing. Each step is added to the lead's execution trace.

## 1. Batch concurrency and rate limits
CSV rows run in a background task, 2 at a time, with at least 2.5 s between Groq calls; HTTP 429 waits follow `Retry-After`, capped at 30 s. A row that crashes is tried 3 times, then marked FAILED. If only AI extraction fails, the lead is kept as NEEDS_REVIEW. Invalid rows are reported at upload without stopping valid ones. **Trade-off:** large files are slow, and a server restart interrupts a batch.

## 2. Deduplication
A SHA-256 hash of the lower-cased, space-normalised text has a unique database constraint, covering UI, CSV and API. A per-hash lock handles simultaneous requests. Resubmitting a lead whose extraction failed processes it again. **Trade-off:** reworded copies are missed, and identical text from two people is merged.

## 3. LLM reliability
Replies are validated in code. Harmless type differences (budget as a number, confidence as "90%") are converted; invalid values are rejected and the error is sent back to the model. After at most 3 attempts, a fallback keeps only an email found in the text and sends the lead to review (gibberish is rejected). The confidence score is the model's own estimate, not a calibrated probability.

## 4. Security and input hardening
Keys stay in server environment variables. Input size, type and CSV rows are checked. Website and webhook URLs must be http/https on ports 80/443 and resolve to public addresses; website redirects are re-checked. Lead text is displayed as text, and CSV formulas are neutralised. **Limits:** DNS rebinding is not fully prevented, and anyone with the link can read leads or change the webhook.

## Routing judgement
A free-email sender with a live company website can be auto-qualified, following the "business email or live website" wording. A website answering 401, 403 or 429 counts as live; a domain with an address record but no MX record counts as able to receive mail. **Risk:** these favour qualification, and a sender could name a company they do not belong to.

## A real bug found and fixed
A sales lead with a $10,000 budget went to review as "extraction failed". The trace showed the model returned the budget as a number while the schema required text, and identical retries repeated the error. I added type conversion, retries that include the validation error, a clearer prompt, budget comparison by value, and regression tests.

## With two more weeks
Check that a website belongs to the sender; add per-visitor rate limits; pin DNS results to close the rebinding gap; use a durable job queue; measure extraction accuracy on labelled leads.
.

