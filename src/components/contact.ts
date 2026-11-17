import { contact } from '../content/content';

/**
 * B2B inquiry form: real validation and a real submission flow.
 *
 * ── Integration point ────────────────────────────────────────────────
 * Set VITE_FORM_ENDPOINT (see .env.example) to any endpoint that accepts a JSON POST
 * — e.g. Formspree, Basin, Getform, a serverless function or your CRM's webhook.
 * The payload shape is `InquiryPayload` below. A 2xx response counts as success.
 *
 * Without an endpoint, NOTHING is sent and we say so plainly, then offer to open the
 * visitor's email app with the inquiry pre-filled. We never show a fake success state.
 */
export interface InquiryPayload {
  inquiryType: string; fullName: string; company: string; email: string; phone: string;
  country: string; volume: string; message: string; source: string; submittedAt: string;
}

const ENDPOINT = (import.meta.env.VITE_FORM_ENDPOINT as string | undefined)?.trim() || '';

const TYPE_LABEL: Record<string, string> = {
  'private-label': 'Private label', 'custom-formulation': 'Custom formulation',
  'bulk-wholesale': 'Bulk wholesale', other: 'Other',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\d][\d\s()+.-]{5,}$/;

type Errors = Partial<Record<keyof InquiryPayload, string>>;

function validate(d: InquiryPayload): Errors {
  const e: Errors = {};
  if (!d.inquiryType) e.inquiryType = 'Choose the type of inquiry.';
  if (d.fullName.length < 2) e.fullName = 'Enter your full name.';
  if (d.company.length < 2) e.company = 'Enter your brand or company name.';
  if (!EMAIL_RE.test(d.email)) e.email = 'Enter a valid email address, like name@company.com.';
  if (d.phone && !PHONE_RE.test(d.phone)) e.phone = 'Enter a valid phone number, including country code.';
  if (d.country.length < 2) e.country = 'Enter your country.';
  if (d.message.length < 20) e.message = 'Tell us a little more about the project (at least 20 characters).';
  return e;
}

let formEl: HTMLFormElement | null = null;

/** Called from product cards and CTAs to pre-select an inquiry type / product. */
export function prefillInquiry(type: string, product?: string) {
  if (!formEl) return;
  const radio = formEl.querySelector<HTMLInputElement>(`input[name="inquiryType"][value="${type}"]`);
  if (radio) radio.checked = true;
  const msg = formEl.querySelector<HTMLTextAreaElement>('[name="message"]')!;
  if (product && !msg.value.trim()) {
    msg.value = `We're interested in the ${product} formula for our brand. `;
  }
  // focus after the smooth scroll has had time to land
  window.setTimeout(() => formEl!.querySelector<HTMLInputElement>('[name="fullName"]')?.focus({ preventScroll: true }), 700);
}

export function initContact() {
  const form = document.querySelector<HTMLFormElement>('[data-form]');
  if (!form) return;
  formEl = form;
  const statusEl = form.querySelector<HTMLElement>('[data-form-status]')!;
  const label = form.querySelector<HTMLElement>('[data-submit-label]')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  let touched = false;

  document.querySelectorAll<HTMLElement>('[data-inquiry-type]').forEach((a) =>
    a.addEventListener('click', () => prefillInquiry(a.dataset.inquiryType === 'custom' ? 'custom-formulation' : 'other')));

  const read = (): InquiryPayload => {
    const f = new FormData(form);
    const v = (k: string) => String(f.get(k) ?? '').trim();
    return {
      inquiryType: v('inquiryType'), fullName: v('fullName'), company: v('company'), email: v('email'),
      phone: v('phone'), country: v('country'), volume: v('volume'), message: v('message'),
      source: location.href, submittedAt: new Date().toISOString(),
    };
  };

  const show = (errors: Errors) => {
    form.querySelectorAll<HTMLElement>('[data-error-for]').forEach((p) => {
      const key = p.dataset.errorFor as keyof InquiryPayload;
      const msg = errors[key] || '';
      p.textContent = msg;
      const inputs = form.querySelectorAll<HTMLElement>(`[name="${key}"]`);
      inputs.forEach((i) => { if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
    });
  };

  // live re-validation after the first attempt
  form.addEventListener('input', () => { if (touched) show(validate(read())); });
  form.addEventListener('change', () => { if (touched) show(validate(read())); });

  const setStatus = (html: string, kind: 'ok' | 'error' | 'info', focus = true) => {
    statusEl.innerHTML = html;
    statusEl.dataset.kind = kind;
    if (focus) statusEl.focus({ preventScroll: false });
  };

  const mailto = (d: InquiryPayload) => {
    const subject = `Manufacturing inquiry: ${TYPE_LABEL[d.inquiryType] || 'General'} (${d.company})`;
    const header = [
      `Inquiry type: ${TYPE_LABEL[d.inquiryType] || d.inquiryType}`,
      `Name: ${d.fullName}`, `Brand / company: ${d.company}`, `Email: ${d.email}`,
      d.phone && `Phone: ${d.phone}`, `Country: ${d.country}`, d.volume && `Estimated requirement: ${d.volume}`,
    ].filter(Boolean).join('\n');
    const body = `${header}\n\n${d.message}`;
    return `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    touched = true;
    const d = read();
    if ((new FormData(form).get('website') as string)?.trim()) return; // honeypot
    const errors = validate(d);
    show(errors);
    const first = Object.keys(errors)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      setStatus(`Please check the ${Object.keys(errors).length === 1 ? 'highlighted field' : `${Object.keys(errors).length} highlighted fields`}.`, 'error', false);
      return;
    }

    if (!ENDPOINT) {
      setStatus(
        `<p><strong>Online submission isn't connected yet, so your inquiry has not been sent.</strong></p>
         <p>You can send it by email instead. We've prepared it for you.</p>
         <p class="form__status-actions"><a class="btn btn--dark" href="${mailto(d)}"><span>Open in your email app</span></a>
         <a class="link" href="tel:${contact.phoneHref.replace('tel:', '')}">or call ${contact.phoneDisplay}</a></p>`, 'info');
      return;
    }

    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    label.textContent = 'Sending…';
    const ctrl = new AbortController();
    const timeout = window.setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(d), signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      touched = false;
      form.classList.add('is-sent');
      setStatus(`<p><strong>Thank you, ${escapeHtml(d.fullName.split(' ')[0])}. Your inquiry has been received.</strong></p><p>Our team will review it and reply to ${escapeHtml(d.email)}.</p>`, 'ok');
    } catch {
      setStatus(
        `<p><strong>We couldn't send your inquiry just now.</strong> Nothing was lost: try again, or send it by email.</p>
         <p class="form__status-actions"><a class="btn btn--dark" href="${mailto(d)}"><span>Send by email</span></a></p>`, 'error');
    } finally {
      window.clearTimeout(timeout);
      button.disabled = false;
      form.removeAttribute('aria-busy');
      label.textContent = 'Send inquiry';
    }
  });
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
