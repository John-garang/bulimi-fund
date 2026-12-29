/* Bulimi website script: menu, forms, gallery, copy button */
{
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ===== Menu ===== */
  const nav = $('.nav');
  const menuBtn = $('.menu-btn');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.textContent = open ? 'Close' : 'Menu';
  };
  if (menuBtn) {
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  }
  const sub = $('.has-sub');
  const setSub = open => {
    sub.classList.toggle('open', open);
    $('.sub-btn', sub).setAttribute('aria-expanded', open);
  };
  if (sub) $('.sub-btn', sub).addEventListener('click', () => setSub(!sub.classList.contains('open')));
  document.addEventListener('click', e => {
    if (e.target.closest('.site-head')) return;
    if (menuBtn) setMenu(false);
    if (sub) setSub(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (nav && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    if (sub && sub.classList.contains('open')) { setSub(false); $('.sub-btn', sub).focus(); }
  });

  /* ===== Message box ===== */
  const showMessage = (title, text) => {
    let box = $('#message-box');
    if (!box) {
      box = document.createElement('dialog');
      box.id = 'message-box';
      box.innerHTML = '<h2></h2><p></p><form method="dialog"><button class="btn">Close</button></form>';
      document.body.append(box);
    }
    $('h2', box).textContent = title;
    $('p', box).textContent = text;
    box.showModal();
  };

  /* ===== Forms, sent with EmailJS ===== */
  const EMAILJS = {
    key: 'LZd1RA5HBREo5mSjS',
    service: 'service_tqvce7p',
    contact: 'template_g10gjam',
    newsletter: 'template_ynrnrhp',
    src: 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js',
  };
  let mailer;
  // The mail library loads only when somebody starts to fill in a form.
  const loadMailer = () => mailer ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = EMAILJS.src;
    s.onload = () => { emailjs.init({ publicKey: EMAILJS.key }); resolve(emailjs); };
    s.onerror = () => { mailer = undefined; reject(new Error('Mail library did not load')); };
    document.head.append(s);
  });

  const today = () => new Date().toLocaleDateString('en-GB');
  const lines = (title, rows) => [title, '-'.repeat(title.length), ...rows.map(([k, v]) => `${k}: ${v || 'Not provided'}`),
    '', `Submitted from: ${location.pathname}`, `Date: ${today()}`].join('\n');

  const bindForm = (form, template, build, title, text) => {
    const btn = $('button[type="submit"]', form);
    const label = btn.textContent;
    const msg = $('.form-msg', form);
    form.addEventListener('focusin', () => loadMailer().catch(() => {}), { once: true });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      msg.textContent = '';
      btn.disabled = true;
      btn.textContent = 'Sending…';
      const v = Object.fromEntries(new FormData(form));
      try {
        await (await loadMailer()).send(EMAILJS.service, template, build(v));
        form.reset();
        showMessage(title, text);
      } catch (err) {
        console.error('Form not sent:', err);
        msg.textContent = 'Your message was not sent. Check your connection and try again, or email admin@bulimifund.com or WhatsApp +256 788 370 505.';
      } finally {
        btn.disabled = false;
        btn.textContent = label;
      }
    });
  };

  const contact = $('#contact-form');
  if (contact) {
    const type = new URLSearchParams(location.search).get('type');
    const select = contact.elements.enquiry_type;
    if (type && [...select.options].some(o => o.text === type)) select.value = type;
    bindForm(contact, EMAILJS.contact, v => ({
      ...v,
      formatted_body: lines('New Contact Enquiry — Bulimi', [
        ['Name', v.from_name], ['Email', v.from_email], ['Phone', v.phone], ['Organisation', v.organisation],
        ['Enquiry type', v.enquiry_type], ['District', v.district], ['Country', v.country], ['Message', v.message],
      ]),
    }), 'Message received', 'Thank you for writing to us. The Bulimi team will be in touch with you shortly.');
  }

  const farmer = $('#farmer-registration-form');
  if (farmer) {
    bindForm(farmer, EMAILJS.contact, v => ({
      from_name: v.full_name, from_email: '', phone: v.phone, organisation: '', enquiry_type: 'Farmer Registration',
      district: v.district, country: 'Uganda', message: v.message,
      formatted_body: lines('New Farmer Registration — Bulimi', [
        ['Name', v.full_name], ['Phone / WhatsApp', v.phone], ['Village / Parish', v.village_parish], ['District', v.district],
        ['Available acres', v.acres], ['Land arrangement', v.land_arrangement], ['Questions', v.message],
      ]),
    }), 'Registration received', 'Thank you for registering your interest. The Bulimi team will contact you with the next steps.');
  }

  const partner = $('#partner-enquiry-form');
  if (partner) {
    bindForm(partner, EMAILJS.contact, v => ({
      from_name: v.full_name, from_email: v.email, phone: v.phone, organisation: v.organisation, enquiry_type: 'Partnership Enquiry',
      district: '', country: '', message: v.message,
      formatted_body: lines('New Partnership Enquiry — Bulimi', [
        ['Name', v.full_name], ['Organisation', v.organisation], ['Email', v.email], ['Phone', v.phone],
        ['Interest', v.partnership_interest], ['Message', v.message],
      ]),
    }), 'Enquiry received', 'Thank you for your interest in partnering with Bulimi. Our team will read your enquiry and get back to you.');
  }

  $$('.newsletter-form').forEach(form => bindForm(form, EMAILJS.newsletter, v => ({
    ...v,
    formatted_body: lines('New Newsletter Subscriber — Bulimi', [['Name', v.subscriber_name], ['Email', v.subscriber_email]]),
    page: location.pathname,
    date: today(),
  }), 'You are subscribed', 'Thank you for signing up. We will keep you updated on Bulimi’s progress.'));

  /* ===== Copy the merchant code ===== */
  const copyBtn = $('#copy-merchant-code');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('#bulimi-merchant-code').textContent.trim());
        copyBtn.textContent = 'Code copied';
      } catch {
        copyBtn.textContent = 'Press and hold the code to copy it';
      }
      setTimeout(() => { copyBtn.textContent = 'Copy merchant code'; }, 2500);
    });
  }

  /* ===== Gallery ===== */
  const shots = $$('.shots button');
  if (shots.length) {
    const box = document.createElement('dialog');
    box.className = 'shot';
    box.innerHTML = '<img alt=""><div><p></p><form method="dialog"><button class="btn">Close</button></form></div>';
    document.body.append(box);
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    shots.forEach(b => b.addEventListener('click', () => {
      const img = $('img', b);
      $('img', box).src = b.dataset.full;
      $('img', box).alt = img.alt;
      $('p', box).textContent = $('figcaption', b.closest('figure')).textContent;
      box.showModal();
    }));
  }

  /* ===== The cocoa tree grows when it comes into view ===== */
  $$('.grow').forEach(el => {
    if (!('IntersectionObserver' in window)) return;
    el.classList.add('wait');
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.classList.remove('wait');
      seen.disconnect();
    }, { threshold: .3 });
    seen.observe(el);
  });
}
